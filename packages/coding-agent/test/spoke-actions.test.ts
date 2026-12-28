/**
 * The hub action table end to end: a real session with the built-in spoke, driven by action
 * frames from a fake hub (extensions/spoke/actions.ts and session-ops.ts).
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExtensionAPI } from "../src/core/extensions/types.ts";
import { SESSION_COMMAND } from "../src/extensions/spoke/session-ops.ts";
import { createSpokeTestSession, type SpokeTestSession } from "./spoke-test-session.ts";

let session: SpokeTestSession | undefined;

afterEach(async () => {
	await session?.cleanup();
	session = undefined;
});

/** The live connection the spoke registered on. */
async function connect(test: SpokeTestSession) {
	await test.waitRegistered(0);
	return test.hub.connections[test.hub.connections.length - 1];
}

describe("spoke actions", () => {
	it("message runs a prompt through the session", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		const result = await session.hub.request(connection, "message", { text: "hello there" });
		expect(result).toEqual({ ok: true });
		await vi.waitFor(() => {
			const messages = session?.runtimeHost.session.messages ?? [];
			expect(messages.some((m) => m.role === "user" && JSON.stringify(m.content).includes("hello there"))).toBe(
				true,
			);
			expect(messages.some((m) => m.role === "assistant")).toBe(true);
		});
	});

	it("rejects malformed input actions", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		expect(await session.hub.request(connection, "message", { text: "  " })).toEqual({
			ok: false,
			error: "text must be a non-empty string",
		});
		expect(await session.hub.request(connection, "command", {})).toEqual({
			ok: false,
			error: "command must be a non-empty string",
		});
		expect(await session.hub.request(connection, "steer", { text: "" })).toEqual({
			ok: false,
			error: "text must be a non-empty string",
		});
		expect(await session.hub.request(connection, "mystery", {})).toEqual({
			ok: false,
			error: "unknown action: mystery",
		});
	});

	it("command dispatches extension commands out of the transcript", async () => {
		const seen: string[] = [];
		session = await createSpokeTestSession({
			extensionFactories: [
				(pi: ExtensionAPI) => {
					pi.registerCommand("spoke-test-cmd", {
						description: "test probe",
						handler: async (args: string) => {
							seen.push(args);
						},
					});
				},
			],
		});
		const connection = await connect(session);
		const result = await session.hub.request(connection, "command", { command: "/spoke-test-cmd hello" });
		expect(result).toEqual({ ok: true });
		await vi.waitFor(() => expect(seen).toEqual(["hello"]));
		// The dispatched command is not in the transcript and not sent to the model.
		expect(session.runtimeHost.session.messages.some((m) => JSON.stringify(m).includes("spoke-test-cmd"))).toBe(
			false,
		);
	});

	it("set_name, set_thinking and set_tools apply and set_model resolves models", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		expect(await session.hub.request(connection, "set_name", { name: "renamed" })).toEqual({ ok: true });
		expect(session.runtimeHost.session.sessionManager.getSessionName()).toBe("renamed");

		// The faux model has no thinking support: the session clamps the level to "off".
		expect(await session.hub.request(connection, "set_thinking", { level: "high" })).toEqual({
			ok: true,
			level: "off",
		});
		expect(await session.hub.request(connection, "set_thinking", { level: "ludicrous" })).toEqual({
			ok: false,
			error: "invalid thinking level; allowed: off, minimal, low, medium, high, xhigh, max",
		});

		expect(await session.hub.request(connection, "set_model", { model: "faux/faux-1" })).toEqual({
			ok: true,
			model: "faux/faux-1",
		});
		expect(await session.hub.request(connection, "set_model", { model: "faux-1" })).toEqual({
			ok: true,
			model: "faux/faux-1",
		});
		expect(await session.hub.request(connection, "set_model", { model: "nope" })).toEqual({
			ok: false,
			error: "unknown model: nope",
		});

		expect(await session.hub.request(connection, "set_tools", { tools: ["read"] })).toEqual({
			ok: true,
			tools: ["read"],
		});
		expect(await session.hub.request(connection, "set_tools", { tools: [1] })).toEqual({
			ok: false,
			error: "tools must be an array of non-empty strings",
		});
	});

	it("get_state and get_usage report the session, get_messages follows the entry contract", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		await session.hub.request(connection, "message", { text: "hello there" });
		await vi.waitFor(() => {
			expect(session?.runtimeHost.session.messages.some((m) => m.role === "assistant")).toBe(true);
			expect(session?.runtimeHost.session.isIdle).toBe(true);
		});

		const state = (await session.hub.request(connection, "get_state", {})) as {
			ok: boolean;
			state: Record<string, unknown>;
		};
		expect(state.ok).toBe(true);
		expect(state.state).toMatchObject({
			idle: true,
			pending: false,
			model: "faux/faux-1",
			sessionId: session.runtimeHost.session.sessionManager.getSessionId(),
			cwd: session.runtimeHost.session.sessionManager.getCwd(),
		});

		const usage = await session.hub.request(connection, "get_usage", {});
		expect(usage).toMatchObject({ ok: true });

		const messages = (await session.hub.request(connection, "get_messages", {})) as {
			ok: boolean;
			count: number;
			entries: Array<Record<string, unknown>>;
		};
		expect(messages.ok).toBe(true);
		expect(messages.count).toBeGreaterThan(0);
		const userRow = messages.entries.find((e) => e.role === "user");
		expect(userRow).toMatchObject({ type: "message", role: "user", text: "hello there" });
		expect(typeof userRow?.id).toBe("string");
		expect(String(userRow?.preview).length).toBeLessThanOrEqual(200);
	});

	it("ui_response answers honestly and abort succeeds while idle", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		const uiResponse = (await session.hub.request(connection, "ui_response", {})) as { ok: boolean; code: string };
		expect(uiResponse.ok).toBe(false);
		expect(uiResponse.code).toBe("ui_interception_unsupported");
		expect(await session.hub.request(connection, "abort", {})).toEqual({ ok: true });
	});

	it("session op preflights fail without touching the session", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		const before = session.runtimeHost.session.sessionManager.getSessionId();

		expect(await session.hub.request(connection, "switch_session", { path: "/no/such/session.jsonl" })).toEqual({
			ok: false,
			error: "session file not found: /no/such/session.jsonl",
		});
		expect(await session.hub.request(connection, "switch_session", {})).toEqual({
			ok: false,
			error: "path must be a non-empty string",
		});
		expect(await session.hub.request(connection, "fork", { entryId: "missing" })).toEqual({
			ok: false,
			error: "unknown entryId: missing",
		});
		expect(await session.hub.request(connection, "new_session", { parentSession: " " })).toEqual({
			ok: false,
			error: "parentSession must be a non-empty string",
		});
		expect(session.runtimeHost.session.sessionManager.getSessionId()).toBe(before);
		expect(session.hub.registers).toHaveLength(1);
	});

	it("new_session replaces the session: ack on the old socket, register on a new one", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		const firstId = session.runtimeHost.session.sessionManager.getSessionId();

		const result = (await session.hub.request(connection, "new_session", {})) as {
			ok: boolean;
			session: { sessionId: string };
		};
		expect(result.ok).toBe(true);
		expect(result.session.sessionId).toBeTruthy();
		expect(result.session.sessionId).not.toBe(firstId);

		// The replacement's spoke instance registers on its own socket.
		const second = await session.waitRegistered(1);
		expect(second.sessionId).toBe(result.session.sessionId);
		expect(session.hub.registers).toHaveLength(2);
		// The old connection closes after delivering the ack.
		await vi.waitFor(() => expect(connection.closed).toBe(true));
	});

	it("fork and switch_session replace the session through the bridge", async () => {
		session = await createSpokeTestSession();
		const connection = await connect(session);
		await session.hub.request(connection, "message", { text: "hello there" });
		await vi.waitFor(() => {
			expect(session?.runtimeHost.session.messages.some((m) => m.role === "assistant")).toBe(true);
			expect(session?.runtimeHost.session.isIdle).toBe(true);
		});
		const firstFile = session.runtimeHost.session.sessionFile;
		expect(firstFile).toBeTruthy();
		const userEntry = session.runtimeHost.session.sessionManager
			.getEntries()
			.find((entry) => entry.type === "message" && entry.message.role === "user");
		expect(userEntry).toBeTruthy();

		const forked = (await session.hub.request(connection, "fork", { entryId: userEntry?.id })) as {
			ok: boolean;
			session: { sessionId: string };
		};
		expect(forked.ok).toBe(true);
		const forkedRegister = await session.waitRegistered(1);
		expect(forkedRegister.sessionId).toBe(forked.session.sessionId);

		const switched = (await session.hub.request(
			session.hub.connections[session.hub.connections.length - 1],
			"switch_session",
			{ path: firstFile },
		)) as { ok: boolean; session: { sessionId: string } };
		expect(switched.ok).toBe(true);
		await session.waitRegistered(2);
		expect(session.runtimeHost.session.sessionManager.getSessionFile()).toBe(firstFile);
	});
});

describe("spoke session bridge command", () => {
	it("is a no-op for a human and for unknown operation ids", async () => {
		session = await createSpokeTestSession();
		// The internal command stays usable and harmless when typed directly.
		expect(
			await session.hub.request(await connect(session), "command", { command: `/${SESSION_COMMAND} bogus-id` }),
		).toEqual({
			ok: true,
		});
		expect(session.hub.registers).toHaveLength(1);
	});
});
