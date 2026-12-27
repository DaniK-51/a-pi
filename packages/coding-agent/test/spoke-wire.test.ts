/**
 * The spoke wire contract (extensions/spoke/wire.ts): message/entry projections, transport
 * clipping, event rows, and hub frame parsing.
 */

import type { AgentMessage } from "@danik-51/a-pi-agent-core";
import { describe, expect, it } from "vitest";
import type { MessageEndEvent, ToolExecutionStartEvent } from "../src/core/extensions/types.ts";
import type { SessionEntry } from "../src/core/session-manager.ts";
import {
	buildEventPayload,
	clipForTransport,
	parseHubMessage,
	summarizeEntry,
	summarizeMessage,
} from "../src/extensions/spoke/wire.ts";

const userMessage = (content: string): AgentMessage => ({ role: "user", content, timestamp: 1 });

describe("summarizeMessage", () => {
	it("takes string content as text", () => {
		expect(summarizeMessage(userMessage("hello"))).toEqual({ role: "user", text: "hello" });
	});

	it("joins text blocks and strips [think]/[tool:*] artifacts", () => {
		const message: AgentMessage = {
			role: "user",
			content: [
				{ type: "text", text: "[think] reasoning" },
				{ type: "text", text: " the answer" },
				{ type: "text", text: "[tool:read] noise" },
			],
			timestamp: 1,
		};
		expect(summarizeMessage(message)?.text).toBe("reasoning the answer noise");
	});

	it("summarizes tool calls when no text is present", () => {
		const message: AgentMessage = {
			role: "assistant",
			content: [
				{ type: "toolCall", id: "t1", name: "bash", arguments: {} },
				{ type: "toolCall", id: "t2", name: "read", arguments: {} },
			],
			api: "anthropic-messages",
			provider: "anthropic",
			model: "m",
			usage: {
				input: 0,
				output: 0,
				cacheRead: 0,
				cacheWrite: 0,
				totalTokens: 0,
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
			},
			stopReason: "toolUse",
			timestamp: 1,
		};
		expect(summarizeMessage(message)).toEqual({
			role: "assistant",
			text: "→ bash → read",
			stopReason: "toolUse",
		});
	});

	it("shows an ellipsis for thinking-only messages and empty text for session-data messages", () => {
		const thinking: AgentMessage = {
			role: "assistant",
			content: [{ type: "thinking", thinking: "hmm" }],
			api: "anthropic-messages",
			provider: "anthropic",
			model: "m",
			usage: {
				input: 0,
				output: 0,
				cacheRead: 0,
				cacheWrite: 0,
				totalTokens: 0,
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
			},
			stopReason: "stop",
			timestamp: 1,
		};
		expect(summarizeMessage(thinking)?.text).toBe("…");
		const bash: AgentMessage = {
			role: "bashExecution",
			command: "ls",
			output: "file.txt",
			exitCode: 0,
			cancelled: false,
			truncated: false,
			timestamp: 1,
		};
		expect(summarizeMessage(bash)).toEqual({ role: "bashExecution", text: "" });
		expect(summarizeMessage(undefined)).toBeUndefined();
	});
});

describe("summarizeEntry", () => {
	it("projects the get_messages contract row", () => {
		const entry: SessionEntry = {
			type: "message",
			id: "e1",
			parentId: null,
			timestamp: "t",
			message: userMessage("hello"),
		};
		expect(summarizeEntry(entry)).toEqual({
			type: "message",
			role: "user",
			id: "e1",
			preview: "hello",
			text: "hello",
		});
	});

	it("clips preview to 200 and text to 200000 characters", () => {
		const entry: SessionEntry = {
			type: "message",
			id: "e2",
			parentId: null,
			timestamp: "t",
			message: userMessage("x".repeat(300_000)),
		};
		const row = summarizeEntry(entry);
		expect(row.preview).toHaveLength(200);
		expect(row.text).toHaveLength(200_000);
	});
});

describe("clipForTransport", () => {
	it("passes small values through and previews large ones", () => {
		expect(clipForTransport({ a: 1 }, 100)).toEqual({ a: 1 });
		const clipped = clipForTransport({ a: "x".repeat(50) }, 10);
		expect(clipped).toEqual({ truncated: true, preview: JSON.stringify({ a: "x".repeat(50) }).slice(0, 10) });
	});
});

describe("buildEventPayload", () => {
	it("carries the event name and fields, with the message summarized", () => {
		const event: MessageEndEvent = { type: "message_end", message: userMessage("hello") };
		expect(buildEventPayload(event)).toEqual({
			event: "message_end",
			type: "message_end",
			message: { role: "user", text: "hello" },
		});
	});

	it("clips long strings and args/results", () => {
		const event: ToolExecutionStartEvent = {
			type: "tool_execution_start",
			toolCallId: "t1",
			toolName: "bash",
			args: { command: "y".repeat(5000) },
		};
		const payload = buildEventPayload(event);
		expect(payload.event).toBe("tool_execution_start");
		expect(payload.toolName).toBe("bash");
		expect(payload.args).toEqual({ truncated: true, preview: expect.any(String) });
		expect(String((payload.args as { preview: string }).preview)).toHaveLength(2000);
	});

	it("clips long scalar fields to 1000 characters", () => {
		const event: ToolExecutionStartEvent = {
			type: "tool_execution_start",
			toolCallId: "z".repeat(2000),
			toolName: "bash",
			args: {},
		};
		expect(String(buildEventPayload(event).toolCallId)).toHaveLength(1000);
	});
});

describe("parseHubMessage", () => {
	it("parses the hub frame kinds", () => {
		expect(parseHubMessage(JSON.stringify({ kind: "registered", sessionId: "s1" }))).toEqual({
			kind: "registered",
			sessionId: "s1",
		});
		expect(parseHubMessage(JSON.stringify({ kind: "ping", t: 5 }))).toEqual({ kind: "ping", t: 5 });
		expect(parseHubMessage(JSON.stringify({ kind: "error", error: "no" }))).toEqual({ kind: "error", error: "no" });
		expect(
			parseHubMessage(JSON.stringify({ kind: "action", aid: "a1", action: "message", params: { text: "hi" } })),
		).toEqual({
			kind: "action",
			aid: "a1",
			action: "message",
			params: { text: "hi" },
		});
	});

	it("normalizes action params and drops malformed frames", () => {
		expect(parseHubMessage(JSON.stringify({ kind: "action", aid: 1, action: "get_state" }))).toEqual({
			kind: "action",
			aid: 1,
			action: "get_state",
			params: {},
		});
		expect(
			parseHubMessage(JSON.stringify({ kind: "action", aid: 1, action: "get_state", params: [1] })),
		).toMatchObject({
			params: {},
		});
		expect(parseHubMessage("not json")).toBeUndefined();
		expect(parseHubMessage("[1,2]")).toBeUndefined();
		expect(parseHubMessage(JSON.stringify({ kind: "action", aid: 1 }))).toBeUndefined();
		expect(parseHubMessage(JSON.stringify({ kind: "mystery" }))).toBeUndefined();
	});
});
