/**
 * Spoke-to-hub wire contract: the JSON messages exchanged over the WebSocket and the pure
 * helpers that project session data onto it. Shared with the hub side (`get_messages` entries,
 * event payloads); keep the shapes stable.
 *
 * Hub -> spoke: `{kind: "registered"|"error"|"ping"|"pong"|"action", ...}`.
 * Spoke -> hub: `{kind: "register"|"state"|"event"|"ack"|"ping"|"pong", ...}`.
 * Unrecognized and malformed messages are ignored: the socket is a trust boundary, but a spoke
 * stays quiet rather than failing on a hub it does not fully understand.
 */

import type { AgentMessage } from "@danik-51/a-pi-agent-core";
import type {
	AgentSettledEvent,
	AgentStartEvent,
	MessageEndEvent,
	MessageStartEvent,
	ModelSelectEvent,
	SessionInfoChangedEvent,
	ThinkingLevelSelectEvent,
	ToolExecutionEndEvent,
	ToolExecutionStartEvent,
	TurnEndEvent,
	TurnStartEvent,
	UIPromptEndEvent,
	UIPromptStartEvent,
} from "../../core/extensions/types.ts";
import type { SessionEntry } from "../../core/session-manager.ts";

/** The largest event frame the spoke sends; larger payloads shrink to a one-line summary. */
export const MAX_EVENT_BYTES = 32 * 1024;
/** Contract for `get_messages` entries (shared with the hub's `parseSessionFile`). */
export const ENTRY_PREVIEW_CHARS = 200;
export const ENTRY_MAX_TEXT_CHARS = 200000;

/** Events forwarded to the hub as sensors. Token-level updates are left out on purpose. */
export type ForwardedSpokeEvent =
	| MessageStartEvent
	| MessageEndEvent
	| TurnStartEvent
	| TurnEndEvent
	| ToolExecutionStartEvent
	| ToolExecutionEndEvent
	| AgentStartEvent
	| AgentSettledEvent
	| SessionInfoChangedEvent
	| ModelSelectEvent
	| ThinkingLevelSelectEvent
	| UIPromptStartEvent
	| UIPromptEndEvent;

/** The session state snapshot sent in `register` and `state` messages. */
export interface SpokeState {
	idle: boolean | null;
	pending: boolean | null;
	model: string | null;
	thinkingLevel: string | null;
	usage: unknown;
	sessionId: string | null;
	sessionName: string | null;
	sessionFile: string | null;
	cwd: string | null;
}

/** A `get_messages` entry: transcript row projected for transport. */
export interface SpokeMessageEntry {
	type: string | undefined;
	role: string | undefined;
	id: string | null;
	preview: string;
	text: string;
}

/** An event row sent to the hub: the event name plus its projected fields. */
export interface SpokeEventPayload extends Record<string, unknown> {
	event: string;
	message?: { role: string; text: string; stopReason?: string };
}

export interface RegisterMessage {
	kind: "register";
	sessionId: string;
	name: string | null;
	cwd: string;
	model: string | null;
	pid: number;
	token?: string;
	state: SpokeState;
}

export type SpokeToHubMessage =
	| RegisterMessage
	| { kind: "state"; state: SpokeState }
	| { kind: "event"; event: SpokeEventPayload }
	| { kind: "ack"; aid: unknown; result: unknown }
	| { kind: "ping"; t: number }
	| { kind: "pong"; t: number };

/** An `action` request from the hub. `aid` is echoed back in the ack. */
export interface HubActionMessage {
	kind: "action";
	aid: unknown;
	action: string;
	params: Record<string, unknown>;
}

export type HubToSpokeMessage =
	| HubActionMessage
	| { kind: "registered"; sessionId?: string }
	| { kind: "error"; error?: string }
	| { kind: "ping"; t: number }
	| { kind: "pong"; t: number };

/** Project a message to `{role, text, stopReason}`, stripping `[think]`/`[tool:*]` artifacts. */
export function summarizeMessage(
	message: AgentMessage | undefined,
): { role: string; text: string; stopReason?: string } | undefined {
	if (!message) return undefined;
	const stopReason = message.role === "assistant" ? message.stopReason : undefined;
	return {
		role: message.role,
		text: summarizeMessageText(message),
		...(stopReason !== undefined ? { stopReason } : {}),
	};
}

function summarizeMessageText(message: AgentMessage): string {
	switch (message.role) {
		case "system":
		case "user":
		case "assistant":
		case "toolResult":
		case "custom": {
			const content = message.content;
			if (typeof content === "string") return content;
			const clean = (s: string) =>
				s
					.replace(/\[think\]/gi, "")
					.replace(/\[(?:tool|toolCall)[^\]]*\]/gi, "")
					.trim();
			const texts: string[] = [];
			for (const block of content) {
				if (block.type === "text") texts.push(block.text || "");
			}
			const text = clean(texts.join(""));
			if (text) return text;
			const acts = content
				.map((block) =>
					block.type === "toolCall" ? `→ ${block.name || "tool"}` : block.type === "thinking" ? "" : "",
				)
				.filter(Boolean)
				.join(" ");
			return acts || (content.some((block) => block.type === "thinking") ? "…" : "");
		}
		// Session-data messages (bash runs, summaries) carry no prompt text; the hub's disk
		// reader shows them with empty text, and so does the live contract.
		case "bashExecution":
		case "branchSummary":
		case "compactionSummary":
			return "";
	}
}

/** Project a session entry to the `get_messages` contract row. */
export function summarizeEntry(entry: SessionEntry): SpokeMessageEntry {
	const full = (summarizeMessage(entry.type === "message" ? entry.message : undefined)?.text || "").slice(
		0,
		ENTRY_MAX_TEXT_CHARS,
	);
	return {
		type: entry.type,
		role: entry.type === "message" ? entry.message.role : undefined,
		id: entry.id ?? null,
		preview: full.slice(0, ENTRY_PREVIEW_CHARS),
		text: full,
	};
}

/** JSON-size clip: values whose serialization exceeds `limit` shrink to a string preview. */
export function clipForTransport(value: unknown, limit = 2000): unknown {
	if (value === undefined) return undefined;
	try {
		const s = JSON.stringify(value);
		if (s === undefined) return undefined;
		if (s.length <= limit) return value;
		return { truncated: true, preview: s.slice(0, limit) };
	} catch {
		return { truncated: true, preview: String(value).slice(0, limit) };
	}
}

/**
 * Project an extension event onto the hub's event row: `{event: <type>, ...fields}` with
 * strings clipped to 1000 chars and `args`/`result` clipped to 2000.
 */
export function buildEventPayload(event: ForwardedSpokeEvent): SpokeEventPayload {
	// One generic projection over the event union: the wire row carries every field of every
	// forwarded event type, so TypeScript cannot type it more narrowly than a record.
	const record: Record<string, unknown> = { ...event };
	const { message, ...rest } = record;
	const out: SpokeEventPayload = { event: event.type };
	for (const [k, v] of Object.entries(rest)) {
		if (k === "args" || k === "result") continue;
		if (typeof v === "string") out[k] = v.length > 1000 ? v.slice(0, 1000) : v;
		else if (v === null || typeof v === "number" || typeof v === "boolean") out[k] = v;
		else out[k] = clipForTransport(v, 1000);
	}
	if (message) {
		// The record projection erased the event union's typing; the field is the event's message.
		out.message = summarizeMessage(message as AgentMessage);
	}
	if (rest.args !== undefined) out.args = clipForTransport(rest.args, 2000);
	if (rest.result !== undefined) out.result = clipForTransport(rest.result, 2000);
	return out;
}

/**
 * Parse one inbound frame. Returns undefined for anything that is not a well-formed
 * hub message: the socket is a trust boundary and a spoke ignores what it cannot use.
 */
export function parseHubMessage(raw: string): HubToSpokeMessage | undefined {
	let msg: unknown;
	try {
		msg = JSON.parse(raw);
	} catch {
		return undefined;
	}
	if (!msg || typeof msg !== "object" || Array.isArray(msg)) return undefined;
	const kind = (msg as { kind?: unknown }).kind;
	if (kind === "ping" || kind === "pong" || kind === "registered" || kind === "error") {
		return msg as HubToSpokeMessage;
	}
	if (kind === "action") {
		const action = (msg as { action?: unknown }).action;
		if (typeof action !== "string") return undefined;
		const params = (msg as { params?: unknown }).params;
		return {
			kind: "action",
			aid: (msg as { aid?: unknown }).aid,
			action,
			params:
				params && typeof params === "object" && !Array.isArray(params) ? (params as Record<string, unknown>) : {},
		};
	}
	return undefined;
}
