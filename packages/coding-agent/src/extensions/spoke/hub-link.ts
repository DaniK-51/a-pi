/**
 * The spoke's WebSocket link to the hub: connection lifecycle, registration handshake,
 * heartbeat, and reconnect with exponential backoff.
 *
 * Non-invasive by construction: a missing or refusing hub only schedules the next attempt
 * (3s doubling to a 30s cap, reset by a confirmed registration). Nothing throws to the caller,
 * and every timer is unref'd so a one-shot run exits normally with no hub around. Every
 * connection state transition is reported through the `onStatus` hook (the owner shows it as
 * a resource status), and hub `error` frames (for example a refused registration) are also
 * logged to stderr. Replaces run in one socket: `retireAfterAck()` keeps the link open until
 * the ack for the session operation that replaced the session has gone out.
 */

import {
	MAX_EVENT_BYTES,
	parseHubMessage,
	type RegisterMessage,
	type SpokeEventPayload,
	type SpokeState,
	type SpokeToHubMessage,
} from "./wire.ts";

const RECONNECT_MS = 3000;
const RECONNECT_MAX_MS = 30000;
const HEARTBEAT_MS = 15000;
const HEARTBEAT_TIMEOUT_MS = 45000;

/** Delay before reconnect attempt `attempts` (0-based): 3s doubling to a 30s cap. */
export function reconnectDelayMs(attempts: number): number {
	return Math.min(RECONNECT_MS * 2 ** Math.min(attempts, 5), RECONNECT_MAX_MS);
}

type WebSocketListener = (event: unknown) => void;

interface WebSocketLike {
	readyState: number;
	send(data: string): void;
	close(code?: number, reason?: string): void;
	addEventListener(type: "open" | "message" | "error" | "close", listener: WebSocketListener): void;
	removeEventListener(type: "open" | "message" | "error" | "close", listener: WebSocketListener): void;
}

type WebSocketConstructor = new (url: string) => WebSocketLike;

function resolveWebSocketConstructor(): WebSocketConstructor | null {
	// Feature detection on the runtime's global (the same pattern as packages/ai's
	// getWebSocketConstructor); the installed WebSocket satisfies the shape, verified by use.
	const ctor = (globalThis as { WebSocket?: unknown }).WebSocket;
	return typeof ctor === "function" ? (ctor as unknown as WebSocketConstructor) : null;
}

/** How to answer a hub action: the result to ack with, and whether to close after the ack. */
export type ActionOutcome = { kind: "ack"; result: unknown } | { kind: "retire"; result: unknown };

/** The link's connection state, reported on every transition. */
export type LinkStatus =
	| { kind: "connected" }
	| { kind: "retrying"; attempt: number }
	| { kind: "error"; message: string }
	| { kind: "stopped" };

export interface HubLinkHooks {
	/** The registration frame for a freshly opened socket. */
	register(): RegisterMessage;
	/** Fresh state snapshot for `state` pushes. */
	state(): SpokeState;
	/** Run one hub action. Never rejects: failures come back as an `{ok: false}` result. */
	onAction(action: string, params: Record<string, unknown>): Promise<ActionOutcome>;
	/** Report a connection state transition. */
	onStatus(status: LinkStatus): void;
}

export class HubLink {
	private readonly hooks: HubLinkHooks;
	private readonly hubUrl: string;
	private socket: WebSocketLike | null = null;
	private wantConnect = false;
	private reconnectAttempts = 0;
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
	private lastSeen = 0;
	private retirePending = false;

	constructor(hubUrl: string, hooks: HubLinkHooks) {
		this.hubUrl = hubUrl;
		this.hooks = hooks;
	}

	/** Start connecting, or push fresh state when already connected. */
	start(): void {
		this.wantConnect = true;
		if (this.socket && this.socket.readyState === 1) {
			this.send({ kind: "state", state: this.hooks.state() });
			return;
		}
		this.connect();
	}

	/** Stop for good: close the socket and stop reconnecting. */
	stop(): void {
		this.wantConnect = false;
		this.retirePending = false;
		this.clearReconnect();
		this.clearHeartbeat();
		const socket = this.socket;
		this.socket = null;
		try {
			socket?.close();
		} catch {
			/* ignore */
		}
		this.hooks.onStatus({ kind: "stopped" });
	}

	/**
	 * The session this link serves was replaced by a session operation this spoke ran
	 * (`new_session`/`switch_session`/`fork`). The hub must see the operation's ack before the
	 * socket goes: stop reconnecting and close right after the ack for the operation in flight.
	 * Returns false when there is no socket to deliver the ack on.
	 */
	retireAfterAck(): boolean {
		if (!this.socket) return false;
		this.wantConnect = false;
		this.clearReconnect();
		this.retirePending = true;
		return true;
	}

	sendState(state: SpokeState): void {
		this.send({ kind: "state", state });
	}

	sendEvent(event: SpokeEventPayload): void {
		const socket = this.socket;
		if (!socket || socket.readyState !== 1) return;
		let frame = JSON.stringify({ kind: "event", event });
		if (frame.length > MAX_EVENT_BYTES) {
			// Oversized frames shrink to the event name and a one-line message preview.
			frame = JSON.stringify({
				kind: "event",
				event: { event: event.event, message: event.message?.text.slice(0, 200) },
			});
		}
		try {
			socket.send(frame);
		} catch {
			/* ignore */
		}
	}

	private send(message: SpokeToHubMessage): void {
		this.sendOn(this.socket, message);
	}

	private sendOn(socket: WebSocketLike | null, message: SpokeToHubMessage): void {
		if (!socket || socket.readyState !== 1) return;
		try {
			socket.send(JSON.stringify(message));
		} catch {
			/* ignore */
		}
	}

	private connect(): void {
		if (!this.wantConnect) return;
		if (this.socket && (this.socket.readyState === 0 || this.socket.readyState === 1)) return;
		this.clearReconnect();
		this.clearHeartbeat();
		const ctor = resolveWebSocketConstructor();
		if (!ctor) {
			this.scheduleReconnect();
			return;
		}
		let socket: WebSocketLike;
		try {
			socket = new ctor(this.hubUrl);
		} catch {
			this.scheduleReconnect();
			return;
		}
		this.socket = socket;
		this.lastSeen = Date.now();

		socket.addEventListener("open", () => {
			if (this.socket !== socket) {
				try {
					socket.close();
				} catch {
					/* ignore */
				}
				return;
			}
			this.lastSeen = Date.now();
			this.send(this.hooks.register());
			this.send({ kind: "state", state: this.hooks.state() });
			this.hooks.onStatus({ kind: "connected" });
			this.clearHeartbeat();
			this.heartbeatTimer = setInterval(() => {
				if (this.socket !== socket) return;
				if (Date.now() - this.lastSeen > HEARTBEAT_TIMEOUT_MS) {
					try {
						socket.close();
					} catch {
						/* ignore */
					}
					return;
				}
				this.send({ kind: "ping", t: Date.now() });
			}, HEARTBEAT_MS);
			this.heartbeatTimer.unref?.();
		});

		socket.addEventListener("message", (event) => {
			if (this.socket !== socket) return;
			void this.handleMessage(socket, event);
		});

		socket.addEventListener("close", () => {
			if (this.socket !== socket) return;
			this.socket = null;
			this.clearHeartbeat();
			if (this.wantConnect) this.scheduleReconnect();
		});

		socket.addEventListener("error", () => {
			// Close this socket only; a newer one must survive untouched.
			try {
				socket.close();
			} catch {
				/* ignore */
			}
		});
	}

	private async handleMessage(socket: WebSocketLike, event: unknown): Promise<void> {
		this.lastSeen = Date.now();
		const data = (event as { data?: unknown }).data;
		if (typeof data !== "string") return;
		const msg = parseHubMessage(data);
		if (!msg) return;
		switch (msg.kind) {
			case "ping":
				this.send({ kind: "pong", t: msg.t });
				return;
			case "pong":
				return;
			case "registered":
				// Confirmed registration resets the backoff.
				this.reconnectAttempts = 0;
				return;
			case "error":
				// For example a refused registration: report, log and keep going. The hub closes the
				// socket; the close handler schedules the next attempt with backoff.
				this.hooks.onStatus({ kind: "error", message: msg.error ?? "unknown" });
				console.error(`[spoke] hub error: ${msg.error ?? "unknown"}`);
				return;
			case "action": {
				const outcome = await this.hooks.onAction(msg.action, msg.params);
				// The ack goes to the connection the action arrived on: that is where the hub
				// awaits the aid, even when the link has reconnected while the action ran.
				this.sendOn(socket, { kind: "ack", aid: msg.aid, result: outcome.result });
				if (outcome.kind === "retire" && this.retirePending) {
					// The session was replaced by our own operation and this ack completed it:
					// the link's life ends here, on whichever socket it holds now (the receiving
					// one may have dropped and been replaced mid-operation).
					this.stop();
				}
				return;
			}
		}
	}

	private scheduleReconnect(): void {
		if (!this.wantConnect) return;
		this.clearReconnect();
		const delay = reconnectDelayMs(this.reconnectAttempts);
		this.reconnectAttempts++;
		this.hooks.onStatus({ kind: "retrying", attempt: this.reconnectAttempts });
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null;
			this.connect();
		}, delay);
		this.reconnectTimer.unref?.();
	}

	private clearReconnect(): void {
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
	}

	private clearHeartbeat(): void {
		if (this.heartbeatTimer) {
			clearInterval(this.heartbeatTimer);
			this.heartbeatTimer = null;
		}
	}
}
