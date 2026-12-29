/**
 * Spoke activation and sensors end to end (extensions/spoke/index.ts and events.ts): the
 * register frame the hub gets, the off switches, silent operation without a hub, and the
 * event frames forwarded while a run streams.
 */

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEventBus } from "../src/core/event-bus.ts";
import { createExtensionRuntime, loadExtensionFromFactory } from "../src/core/extensions/loader.ts";
import spokeExtension from "../src/extensions/spoke/index.ts";
import { startFakeHub } from "./spoke-test-hub.ts";
import { createSpokeTestSession, neutralizeContractEnv, type SpokeTestSession } from "./spoke-test-session.ts";

let session: SpokeTestSession | undefined;

afterEach(async () => {
	await session?.cleanup();
	session = undefined;
});

/** Event rows the hub received, by event name. */
function eventFrames(test: SpokeTestSession): Array<Record<string, unknown>> {
	return test.hub.received
		.map(({ message }) => message as { kind?: string; event?: Record<string, unknown> })
		.filter((message) => message.kind === "event")
		.map((message) => message.event as Record<string, unknown>);
}

describe("spoke activation", () => {
	it("registers the internal session command by default (dialing needs a session_start)", async () => {
		vi.stubEnv("PI_OFFLINE", undefined);
		neutralizeContractEnv();
		const extension = await loadExtensionFromFactory(
			spokeExtension,
			process.cwd(),
			createEventBus(),
			createExtensionRuntime(),
			"builtin:spoke",
		);
		expect(extension.commands.get("pi-spoke-session")).toBeTruthy();
	});

	it("registers nothing when A_PI_SPOKE is off", async () => {
		vi.stubEnv("PI_OFFLINE", undefined);
		neutralizeContractEnv();
		vi.stubEnv("A_PI_SPOKE", "off");
		const extension = await loadExtensionFromFactory(
			spokeExtension,
			process.cwd(),
			createEventBus(),
			createExtensionRuntime(),
			"builtin:spoke",
		);
		expect(extension.commands.size).toBe(0);
	});

	it("registers nothing in offline mode", async () => {
		vi.stubEnv("PI_OFFLINE", "1");
		neutralizeContractEnv();
		const extension = await loadExtensionFromFactory(
			spokeExtension,
			process.cwd(),
			createEventBus(),
			createExtensionRuntime(),
			"builtin:spoke",
		);
		expect(extension.commands.size).toBe(0);
	});

	it("does not connect when disabled, and stays quiet without a hub", async () => {
		session = await createSpokeTestSession({ env: { A_PI_SPOKE: "off" } });
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(session.hub.registers).toHaveLength(0);

		// The session works like plain pi even though no spoke is attached.
		const model = session.runtimeHost.session.model;
		await session.runtimeHost.session.prompt("hello");
		expect(session.runtimeHost.session.messages.some((m) => m.role === "user")).toBe(true);
		expect(model).toBeTruthy();
	});

	it("does not connect when the hub URL is empty", async () => {
		session = await createSpokeTestSession({ env: { A_PI_HUB_URL: "" } });
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(session.hub.registers).toHaveLength(0);
	});

	it("works like plain pi with no hub listening, without errors or noise", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		const server = createServer();
		await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
		const port = (server.address() as AddressInfo).port;
		await new Promise<void>((resolve) => server.close(() => resolve()));
		session = await createSpokeTestSession({ env: { A_PI_HUB_URL: `ws://127.0.0.1:${port}/spoke` } });
		await session.runtimeHost.session.prompt("hello");
		await vi.waitFor(() =>
			expect(session?.runtimeHost.session.messages.some((m) => m.role === "assistant")).toBe(true),
		);
		expect(errors).not.toHaveBeenCalled();
	});
});

describe("spoke registration", () => {
	it("sends session facts, the A_PI_* token and name", async () => {
		session = await createSpokeTestSession({
			env: { A_PI_HUB_TOKEN: "tok-9", A_PI_SPOKE_NAME: "hub-name" },
		});
		const register = await session.waitRegistered(0);
		expect(register).toMatchObject({
			kind: "register",
			name: "hub-name",
			model: "faux/faux-1",
			token: "tok-9",
		});
		expect(register.sessionId).toBe(session.runtimeHost.session.sessionManager.getSessionId());
		expect(register.cwd).toBe(session.runtimeHost.session.sessionManager.getCwd());
		expect(typeof register.pid).toBe("number");
		expect(register.state).toMatchObject({ model: "faux/faux-1" });
	});

	it("accepts the legacy pi-spoke names", async () => {
		session = await createSpokeTestSession({
			legacyNames: true,
			env: { PI_SPOKE_TOKEN: "tok-old", PI_SPOKE_NAME: "old-name" },
		});
		const register = await session.waitRegistered(0);
		expect(register).toMatchObject({ token: "tok-old", name: "old-name" });
	});
});

describe("spoke hub status", () => {
	it("shows the hub connection in the footer status", async () => {
		session = await createSpokeTestSession();
		await session.waitRegistered(0);
		await vi.waitFor(() => expect(session?.statuses).toContainEqual(["spoke-hub", "hub: connected"]));
	});

	it("keeps a refused registration visible in the status while it retries", async () => {
		session = await createSpokeTestSession({ hub: await startFakeHub({ onRegister: "error" }) });
		await vi.waitFor(() =>
			expect(session?.statuses).toContainEqual(["spoke-hub", "hub: error: rejected by test hub (retrying)"]),
		);
	});
});

describe("spoke sensors", () => {
	it("forwards run events and keeps pushing state", async () => {
		session = await createSpokeTestSession();
		const test = session;
		await test.waitRegistered(0);
		const connection = test.hub.connections[0];
		await test.hub.request(connection, "message", { text: "hello there" });
		await vi.waitFor(() => {
			expect(eventFrames(test).some((event) => event.event === "agent_settled")).toBe(true);
		});
		expect(test.extensionErrors).toEqual([]);

		const names = eventFrames(test).map((event) => event.event);
		expect(names).toContain("agent_start");
		expect(names).toContain("turn_start");
		expect(names).toContain("message_start");
		expect(names).toContain("message_end");
		expect(names).toContain("turn_end");
		expect(names).toContain("agent_settled");

		const messageEnd = eventFrames(session).find((event) => event.event === "message_end");
		expect(messageEnd?.message).toMatchObject({ role: expect.any(String), text: expect.any(String) });

		const statePushes = session.hub.received.filter(({ message }) => (message as { kind?: string }).kind === "state");
		expect(statePushes.length).toBeGreaterThanOrEqual(names.length);
		const lastState = statePushes[statePushes.length - 1].message as { state: { idle: boolean } };
		expect(lastState.state.idle).toBe(true);
	});

	it("forwards ui prompts as notification-only events", async () => {
		session = await createSpokeTestSession({
			extensionFactories: [
				(pi) => {
					pi.registerCommand("spoke-test-ui", {
						description: "test dialog",
						handler: async (_args, commandCtx) => {
							await commandCtx.ui.select("Pick one", []);
						},
					});
				},
			],
		});
		const test = session;
		await test.waitRegistered(0);
		// A select dialog opened by an extension command: only kind and title are observable.
		await test.hub.request(test.hub.connections[0], "command", {
			command: "/spoke-test-ui",
		});
		await vi.waitFor(() => expect(eventFrames(test).some((event) => event.event === "ui_prompt_start")).toBe(true));
		const promptStart = eventFrames(test).find((event) => event.event === "ui_prompt_start");
		expect(promptStart).toMatchObject({ kind: "select", title: "Pick one" });
	});

	it("reports model changes in state pushes", async () => {
		session = await createSpokeTestSession();
		const test = session;
		await test.waitRegistered(0);
		const connection = test.hub.connections[0];
		// A real change: the session starts on faux-1 and switches to faux-2.
		expect(await test.hub.request(connection, "set_model", { model: "faux/faux-2" })).toEqual({
			ok: true,
			model: "faux/faux-2",
		});
		await vi.waitFor(() => expect(eventFrames(test).some((event) => event.event === "model_select")).toBe(true));
		const statePushes = test.hub.received
			.map(({ message }) => message as { kind?: string; state?: { model?: string } })
			.filter((message) => message.kind === "state");
		expect(statePushes.some((message) => message.state?.model === "faux/faux-2")).toBe(true);
	});
});
