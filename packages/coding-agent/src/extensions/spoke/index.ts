/**
 * Built-in spoke: a-pi as a spoke of the session manager hub. A plain `a-pi` run registers
 * itself with the hub (WebSocket) and then behaves exactly like pi: the hub and its controllers
 * see the transcript and events (sensors) and can drive the session (actions) through the same
 * API the TUI uses, while the terminal keeps its standard UI (the hub connection state in the
 * footer's status line is the one visible element).
 *
 * On by default and non-invasive: without a hub nothing happens (silent reconnect with
 * backoff), and `A_PI_SPOKE=off`, an empty `A_PI_HUB_URL`, or `PI_OFFLINE` disable it entirely,
 * leaving no trace in the session. Connection settings come from the environment, falling back
 * to the hub config file `~/.config/a-pi-hub/env`. See config.ts for the contract.
 *
 * Registered as `builtin:spoke` (see extensions/index.ts): `a-pi config` and `-builtin:spoke`
 * in the `extensions` setting disable it like any built-in extension, and a standalone pi-spoke
 * extension that registers the internal `pi-spoke-session` command replaces it.
 */

import type { ExtensionAPI, ExtensionContext } from "../../core/extensions/types.ts";
import { SpokeActions } from "./actions.ts";
import { type EnabledSpokeConfig, loadHubEnvFile, resolveSpokeConfig } from "./config.ts";
import { subscribeSpokeEvents } from "./events.ts";
import { type ActionOutcome, HubLink, type LinkStatus } from "./hub-link.ts";
import { isSessionOp, SessionOps } from "./session-ops.ts";
import type { RegisterMessage } from "./wire.ts";

/** The footer status key of the hub connection (the status line shows the text, not the key). */
const HUB_STATUS_KEY = "spoke-hub";

export default function spokeExtension(pi: ExtensionAPI): void {
	const config = resolveSpokeConfig(process.env, loadHubEnvFile());
	if (config.kind !== "enabled") return;

	let ctx: ExtensionContext | undefined;
	// A refused registration (a bad token) must stay visible while the link keeps retrying behind it.
	let lastHubError: string | undefined;
	const sessionOps = new SessionOps(pi);
	const link = new HubLink(config.hubUrl, {
		register: () => buildRegister(config, actions),
		state: () => actions.snapshotState(),
		onAction: async (action, params): Promise<ActionOutcome> => {
			// Only the action that actually started the session operation may retire the link
			// after its ack: a parallel action rejected with "already in progress" may not.
			const ownsSessionOp = isSessionOp(action) && sessionOps.isIdle();
			const result = await actions.run(action, params);
			return { kind: ownsSessionOp ? "retire" : "ack", result };
		},
		onStatus: (status: LinkStatus) => {
			let text: string | undefined;
			switch (status.kind) {
				case "connected":
					lastHubError = undefined;
					text = "hub: connected";
					break;
				case "error":
					lastHubError = status.message;
					text = `hub: error: ${status.message}`;
					break;
				case "retrying":
					text = lastHubError ? `hub: error: ${lastHubError} (retrying)` : "hub: retrying";
					break;
				case "stopped":
					break;
			}
			ctx?.ui.setStatus(HUB_STATUS_KEY, text);
		},
	});
	const actions = new SpokeActions({
		pi,
		getCtx: () => ctx,
		sessionOps,
		pushState: () => link.sendState(actions.snapshotState()),
	});

	sessionOps.register();
	subscribeSpokeEvents(pi, {
		link,
		actions,
		captureCtx: (eventCtx) => {
			ctx = eventCtx;
		},
	});

	pi.on("session_start", (_event, startCtx) => {
		ctx = startCtx;
		actions.noteModel(startCtx.model);
		link.start();
	});

	pi.on("session_shutdown", (event) => {
		// The captured ctx belongs to this session and goes stale the moment a replacement starts:
		// status updates after this point have no footer to speak to.
		ctx = undefined;
		const isReplacement = event.reason === "new" || event.reason === "resume" || event.reason === "fork";
		// A replacement this spoke's own session operation caused must still deliver the
		// operation's ack: the link closes right after it. Everything else ends the link now.
		const retiring = isReplacement && !sessionOps.isIdle() && link.retireAfterAck();
		if (!retiring) {
			sessionOps.failPending(event.reason);
			link.stop();
		}
	});
}

function buildRegister(config: EnabledSpokeConfig, actions: SpokeActions): RegisterMessage {
	const state = actions.snapshotState();
	return {
		kind: "register",
		sessionId: state.sessionId ?? actions.currentSessionId(),
		name: state.sessionName || config.name || null,
		cwd: state.cwd ?? process.cwd(),
		model: state.model,
		pid: process.pid,
		// Dropped from the frame when unset, like the reference spoke.
		token: config.token,
		state,
	};
}
