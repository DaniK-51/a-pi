/**
 * Session operations bridge: runs the hub's `new_session`/`switch_session`/`fork` actions
 * through pi's session control.
 *
 * Only a command handler receives an `ExtensionCommandContext` with `ctx.newSession()`,
 * `ctx.switchSession()`, and `ctx.fork()`, so the bridge registers one internal command
 * (`pi-spoke-session`) and dispatches it through `pi.sendUserMessage(..., {expandPromptTemplates:
 * true})`: the command runs out of the transcript and the LLM never sees it. Its argument is the
 * id of the operation waiting below; without a matching id the command is a no-op.
 *
 * The command name is also the takeover key: `builtin:spoke` is replaceable, so an installed
 * standalone pi-spoke extension that registers `pi-spoke-session` replaces the built-in spoke
 * instead of both dialing the hub.
 */

import { randomUUID } from "node:crypto";
import type { ExtensionAPI, ExtensionCommandContext, ReplacedSessionContext } from "../../core/extensions/types.ts";

export const SESSION_COMMAND = "pi-spoke-session";
const SESSION_OP_TIMEOUT_MS = 30000;

export type SessionOp = "new_session" | "switch_session" | "fork";

/** Whether a hub action name is one of the session operations this bridge runs. */
export function isSessionOp(action: string): action is SessionOp {
	return action === "new_session" || action === "switch_session" || action === "fork";
}

/** Facts of the session in place after a replacement; plain data only, the old ctx is stale. */
export interface SessionFacts {
	sessionId: string | null;
	sessionFile: string | null;
	sessionName: string | null;
	cwd: string | null;
}

type WithSession = (ctx: ReplacedSessionContext) => Promise<void>;

export type SessionOpOutcome = { ok: true; result: unknown; session: SessionFacts } | { ok: false; error: string };

interface PendingSessionOp {
	op: SessionOp;
	params: Record<string, unknown>;
	started: boolean;
	resolve: (outcome: SessionOpOutcome) => void;
	timer: ReturnType<typeof setTimeout>;
}

export class SessionOps {
	private readonly pi: ExtensionAPI;
	private readonly pending = new Map<string, PendingSessionOp>();
	private inFlight = false;

	constructor(pi: ExtensionAPI) {
		this.pi = pi;
	}

	/** Register the internal bridge command. Called once, during extension load. */
	register(): void {
		this.pi.registerCommand(SESSION_COMMAND, {
			description: "Internal spoke session control (used by hub new_session/switch_session/fork actions)",
			handler: async (args: string, commandCtx: ExtensionCommandContext) => {
				const opId = args.trim();
				const pending = opId ? this.pending.get(opId) : undefined;
				if (!pending || pending.started) return;
				pending.started = true;
				try {
					pending.resolve(await this.execute(pending.op, pending.params, commandCtx));
				} catch (error) {
					pending.resolve({ ok: false, error: error instanceof Error ? error.message : String(error) });
				} finally {
					clearTimeout(pending.timer);
					this.pending.delete(opId);
				}
			},
		});
	}

	/** True when no session operation is dispatched or running. */
	isIdle(): boolean {
		return !this.inFlight && this.pending.size === 0;
	}

	/** True while a session operation this bridge ran is still going. */
	isActive(): boolean {
		return !this.isIdle();
	}

	/** Run one session operation through the internal command. Never rejects. */
	run(op: SessionOp, params: Record<string, unknown>): Promise<SessionOpOutcome> {
		if (!this.isIdle()) {
			return Promise.resolve({ ok: false, error: "another session operation is already in progress" });
		}
		this.inFlight = true;
		const opId = randomUUID();
		return new Promise((resolve) => {
			// Settle once: a timeout may resolve an operation whose command handler still runs,
			// and its late resolve must not clear the flag of an operation started since.
			let settled = false;
			const finish = (outcome: SessionOpOutcome) => {
				if (settled) return;
				settled = true;
				this.inFlight = false;
				resolve(outcome);
			};
			const timer = setTimeout(() => {
				if (!this.pending.delete(opId)) return;
				finish({ ok: false, error: `${op} timed out after ${SESSION_OP_TIMEOUT_MS}ms` });
			}, SESSION_OP_TIMEOUT_MS);
			timer.unref?.();
			this.pending.set(opId, {
				op,
				params,
				started: false,
				resolve: (outcome) => {
					clearTimeout(timer);
					this.pending.delete(opId);
					finish(outcome);
				},
				timer,
			});
			const failDispatch = (error: unknown) => {
				const pending = this.pending.get(opId);
				if (pending) {
					this.pending.delete(opId);
					clearTimeout(pending.timer);
				}
				finish({
					ok: false,
					error: `failed to dispatch ${op}: ${error instanceof Error ? error.message : String(error)}`,
				});
			};
			try {
				this.pi.sendUserMessage(`/${SESSION_COMMAND} ${opId}`, { expandPromptTemplates: true });
			} catch (error) {
				failDispatch(error);
			}
		});
	}

	/**
	 * Reject every operation still going, for a `session_shutdown` that ends them (quit or
	 * reload). A replacement this bridge caused is handled by the caller: it keeps the link
	 * alive for the ack instead and lets the operation resolve normally.
	 */
	failPending(reason: string): void {
		for (const [opId, pending] of this.pending) {
			this.pending.delete(opId);
			clearTimeout(pending.timer);
			pending.resolve({ ok: false, error: `session_shutdown (${reason}) interrupted ${pending.op}` });
		}
	}

	/** Execute in the command handler, where pi provides the real command context. */
	private async execute(
		op: SessionOp,
		params: Record<string, unknown>,
		commandCtx: ExtensionCommandContext,
	): Promise<SessionOpOutcome> {
		const post: { facts: SessionFacts | null } = { facts: null };
		const withSession = async (nextCtx: ReplacedSessionContext) => {
			post.facts = captureSessionFacts(nextCtx);
		};
		let result: { cancelled: boolean };
		switch (op) {
			case "new_session": {
				const options: { parentSession?: string; withSession?: WithSession } = { withSession };
				if (params.parentSession !== undefined) {
					options.parentSession = String(params.parentSession);
				}
				result = await commandCtx.newSession(options);
				break;
			}
			case "switch_session":
				result = await commandCtx.switchSession(String(params.path), { withSession });
				break;
			case "fork": {
				const options: { position?: "before" | "at"; withSession?: WithSession } = { withSession };
				if (params.position !== undefined) {
					options.position = params.position === "at" ? "at" : "before";
				}
				result = await commandCtx.fork(String(params.entryId), options);
				break;
			}
		}
		if (result.cancelled) return { ok: false, error: `${op} cancelled` };
		if (!post.facts) {
			// The command context ran the no-op handlers of a mode without session control.
			return { ok: false, error: `${op} did not run: session control is unavailable in this pi mode` };
		}
		return { ok: true, result, session: post.facts };
	}
}

/** Facts of the replacement session. `nextCtx` is the fresh context `withSession` receives. */
function captureSessionFacts(nextCtx: ReplacedSessionContext): SessionFacts {
	const manager = nextCtx.sessionManager;
	return {
		sessionId: manager.getSessionId(),
		sessionFile: manager.getSessionFile() ?? null,
		sessionName: manager.getSessionName() ?? null,
		cwd: manager.getCwd(),
	};
}
