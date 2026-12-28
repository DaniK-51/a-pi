/**
 * The hub link (extensions/spoke/hub-link.ts): registration handshake, action/ack flow with
 * retire-after-ack, heartbeat answers, silent reconnect with backoff, and clean stops.
 */

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HubLink, type HubLinkHooks, type LinkStatus, reconnectDelayMs } from "../src/extensions/spoke/hub-link.ts";
import type { RegisterMessage, SpokeState } from "../src/extensions/spoke/wire.ts";
import { type FakeHub, startFakeHub } from "./spoke-test-hub.ts";

const state: SpokeState = {
	idle: true,
	pending: false,
	model: "faux/faux-1",
	thinkingLevel: "medium",
	usage: { tokens: 10, contextWindow: 1000, percent: 1 },
	sessionId: "sess-1",
	sessionName: "name-1",
	sessionFile: "/tmp/sess-1.jsonl",
	cwd: "/tmp",
};

const register = (token?: string): RegisterMessage => ({
	kind: "register",
	sessionId: "sess-1",
	name: "name-1",
	cwd: "/tmp",
	model: "faux/faux-1",
	pid: 4242,
	token,
	state,
});

describe("reconnectDelayMs", () => {
	it("doubles from 3s to a 30s cap", () => {
		expect(reconnectDelayMs(0)).toBe(3000);
		expect(reconnectDelayMs(1)).toBe(6000);
		expect(reconnectDelayMs(2)).toBe(12000);
		expect(reconnectDelayMs(3)).toBe(24000);
		expect(reconnectDelayMs(4)).toBe(30000);
		expect(reconnectDelayMs(5)).toBe(30000);
		expect(reconnectDelayMs(50)).toBe(30000);
	});
});

describe("HubLink", () => {
	let hub: FakeHub | undefined;
	let link: HubLink | undefined;

	afterEach(async () => {
		link?.stop();
		link = undefined;
		await hub?.close();
		hub = undefined;
	});

	function startLink(hooks: Partial<HubLinkHooks> = {}, hubUrl?: string): HubLink {
		link = new HubLink(hubUrl ?? hub?.url ?? "", {
			register: () => register(),
			state: () => state,
			onAction: async () => ({ kind: "ack", result: { ok: true } }),
			onStatus: () => {},
			...hooks,
		});
		link.start();
		return link;
	}

	it("reports every connection state transition", async () => {
		hub = await startFakeHub({ onRegister: "error" });
		const statuses: LinkStatus[] = [];
		startLink({ onStatus: (status) => statuses.push(status) });

		await hub.waitFor(() => statuses.find((status) => status.kind === "retrying"), "retrying status");
		// A refused registration reports connected, the refusal, then the retry; a slow window may
		// already see the next attempt's connect, so the first three transitions are what is fixed.
		expect(statuses.slice(0, 3).map((status) => status.kind)).toEqual(["connected", "error", "retrying"]);
		expect(statuses[1]).toEqual({ kind: "error", message: "rejected by test hub" });

		link?.stop();
		expect(statuses.at(-1)).toEqual({ kind: "stopped" });
	});

	it("registers on connect and follows with a state push", async () => {
		hub = await startFakeHub();
		startLink();
		const frame = await hub.waitFor(() => hub?.registers[0], "register frame");
		expect(frame).toMatchObject({
			kind: "register",
			sessionId: "sess-1",
			name: "name-1",
			cwd: "/tmp",
			model: "faux/faux-1",
			pid: 4242,
			state,
		});
		await hub.waitFor(
			() => hub?.received.find(({ message }) => (message as { kind?: string }).kind === "state"),
			"state push",
		);
	});

	it("sends the registration token when configured", async () => {
		hub = await startFakeHub();
		startLink({ register: () => register("tok-1") });
		const frame = await hub.waitFor(() => hub?.registers[0], "register frame");
		expect(frame.token).toBe("tok-1");
	});

	it("acks actions with their result and keeps the connection", async () => {
		hub = await startFakeHub();
		startLink({ onAction: async () => ({ kind: "ack", result: { ok: true, value: 7 } }) });
		const connection = await hub.waitFor(() => hub?.connections[0], "connection");
		const result = await hub.request(connection, "get_state", {});
		expect(result).toEqual({ ok: true, value: 7 });
		expect(hub.connections).toHaveLength(1);
	});

	it("closes right after the ack of the operation that retired the link", async () => {
		hub = await startFakeHub();
		let retired = false;
		startLink({
			onAction: async () => {
				// The session replacement lands while the action runs.
				retired = link?.retireAfterAck() ?? false;
				return { kind: "retire", result: { ok: true } };
			},
		});
		const connection = await hub.waitFor(() => hub?.connections[0], "connection");
		const result = await hub.request(connection, "new_session", {});
		expect(result).toEqual({ ok: true });
		expect(retired).toBe(true);
		// The socket ends right after the ack: no reconnect follows (wantConnect is off).
		await vi.waitFor(() => expect(connection.closed).toBe(true));
		await new Promise((resolve) => setTimeout(resolve, 3500));
		expect(hub.registers).toHaveLength(1);
	});

	it("keeps the connection when the action did not retire the link", async () => {
		hub = await startFakeHub();
		startLink({
			onAction: async () => {
				link?.retireAfterAck();
				return { kind: "ack", result: { ok: true } };
			},
		});
		const connection = await hub.waitFor(() => hub?.connections[0], "connection");
		await hub.request(connection, "get_state", {});
		expect(connection.closed).toBe(false);
		// The same connection still round-trips actions.
		expect(await hub.request(connection, "get_state", {})).toEqual({ ok: true });
		expect(connection.closed).toBe(false);
	});

	it("answers hub pings with pongs", async () => {
		hub = await startFakeHub();
		startLink();
		const connection = await hub.waitFor(() => hub?.connections[0], "connection");
		connection.send({ kind: "ping", t: 99 });
		await hub.waitFor(
			() => hub?.received.find(({ message }) => (message as { kind?: string; t?: number }).t === 99),
			"pong",
		);
	});

	it("logs a refused registration and retries with backoff", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		hub = await startFakeHub({ onRegister: "error" });
		startLink();
		await vi.waitFor(() => expect(errors).toHaveBeenCalledWith("[spoke] hub error: rejected by test hub"));
		// The refusal closes the socket; the next attempt re-registers after the 3s backoff.
		const frame = await hub.waitFor(
			() => (hub && hub.registers.length >= 2 ? hub.registers[1] : undefined),
			"re-register",
		);
		expect(frame.sessionId).toBe("sess-1");
	});

	it("logs hub error frames and reconnects after the hub drops the socket", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		hub = await startFakeHub();
		startLink();
		const connection = await hub.waitFor(() => hub?.connections[0], "connection");
		connection.send({ kind: "error", error: "already registered" });
		await vi.waitFor(() => expect(errors).toHaveBeenCalledWith("[spoke] hub error: already registered"));
		connection.close();
		// First backoff is 3s: a fresh registration arrives after it.
		const frame = await hub.waitFor(
			() => (hub && hub.registers.length >= 2 ? hub.registers[1] : undefined),
			"re-register",
		);
		expect(frame.sessionId).toBe("sess-1");
	});

	it("stays silent and keeps working without a hub", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		const server = createServer();
		await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
		const port = (server.address() as AddressInfo).port;
		await new Promise<void>((resolve) => server.close(() => resolve()));
		startLink({}, `ws://127.0.0.1:${port}/spoke`);
		await new Promise((resolve) => setTimeout(resolve, 500));
		expect(errors).not.toHaveBeenCalled();
	});

	it("shrinks oversized event frames to a message preview", async () => {
		hub = await startFakeHub();
		startLink();
		await hub.waitFor(() => hub?.connections[0], "connection");
		link?.sendEvent({
			event: "message_end",
			message: { role: "user", text: "hello" },
			blob: "y".repeat(64 * 1024),
		});
		const frame = await hub.waitFor(
			() => hub?.received.find(({ message }) => (message as { kind?: string }).kind === "event"),
			"event frame",
		);
		expect(frame.message).toEqual({
			kind: "event",
			event: { event: "message_end", message: "hello" },
		});
	});

	it("stop() closes the socket and stops reconnecting", async () => {
		hub = await startFakeHub();
		const instance = startLink();
		await hub.waitFor(() => hub?.connections[0], "connection");
		instance.stop();
		await new Promise((resolve) => setTimeout(resolve, 3500));
		expect(hub.registers).toHaveLength(1);
	});
});
