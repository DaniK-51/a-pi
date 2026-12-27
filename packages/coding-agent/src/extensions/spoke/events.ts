/**
 * Sensors: forwards the session's pi events to the hub as `event` frames and keeps the hub's
 * state snapshot fresh. Every forwarded event also pushes a state update, so an external
 * controller sees transcript activity and idle transitions as they happen. Token-level
 * `message_update` events are deliberately not forwarded.
 */

import type { ExtensionAPI, ExtensionContext } from "../../core/extensions/types.ts";
import type { SpokeActions } from "./actions.ts";
import type { HubLink } from "./hub-link.ts";
import { buildEventPayload, type ForwardedSpokeEvent } from "./wire.ts";

export interface SpokeEventSink {
	link: HubLink;
	actions: SpokeActions;
	/** Record the context each event carries; it is the only fresh context available. */
	captureCtx: (ctx: ExtensionContext) => void;
}

/** Subscribe the spoke sensors to the session's events. */
export function subscribeSpokeEvents(pi: ExtensionAPI, sink: SpokeEventSink): void {
	const forward = (event: ForwardedSpokeEvent, ctx: ExtensionContext): void => {
		sink.captureCtx(ctx);
		if (event.type === "model_select") sink.actions.noteModel(event.model);
		sink.link.sendEvent(buildEventPayload(event));
		sink.link.sendState(sink.actions.snapshotState());
	};

	pi.on("message_start", forward);
	pi.on("message_end", forward);
	pi.on("turn_start", forward);
	pi.on("turn_end", forward);
	pi.on("tool_execution_start", forward);
	pi.on("tool_execution_end", forward);
	pi.on("agent_start", forward);
	pi.on("agent_settled", forward);
	pi.on("session_info_changed", forward);
	pi.on("model_select", forward);
	pi.on("thinking_level_select", forward);
	// Notification-only events around ctx.ui.select/confirm/input/editor/custom: they carry kind
	// and title only (no options or text), and the extension API cannot answer such a dialog.
	pi.on("ui_prompt_start", forward);
	pi.on("ui_prompt_end", forward);
}
