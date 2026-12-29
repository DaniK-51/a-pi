// RPC stdin-EOF behavior: a closed stdin ends the process, and the exit says so on stderr. A silent exit is
// indistinguishable from a crash, and a spawn whose stdin was never open exits at once without any trace.

import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentSessionRuntime } from "../src/core/agent-session-runtime.ts";
import { runRpcMode } from "../src/modes/rpc/rpc-mode.ts";

const rpcIo = vi.hoisted(() => ({
	outputLines: [] as string[],
	lineHandler: undefined as ((line: string) => void) | undefined,
}));

vi.mock("../src/core/output-guard.js", () => ({
	flushRawStdout: vi.fn(async () => {}),
	takeOverStdout: vi.fn(),
	waitForRawStdoutBackpressure: vi.fn(async () => {}),
	writeRawStdout: (line: string) => {
		rpcIo.outputLines.push(line);
	},
}));

vi.mock("../src/modes/interactive/theme/theme.js", () => ({ theme: {} }));

vi.mock("../src/utils/shell.js", () => ({ killTrackedDetachedChildren: vi.fn() }));

vi.mock("../src/modes/rpc/jsonl.js", () => ({
	attachJsonlLineReader: vi.fn((_stream: NodeJS.ReadableStream, onLine: (line: string) => void) => {
		rpcIo.lineHandler = onLine;
		return () => {};
	}),
	serializeJsonLine: (value: unknown) => `${JSON.stringify(value)}\n`,
}));

/** A runtime host with the session surface runRpcMode touches; no run is ever started in these tests. */
async function startRpcMode(): Promise<{ runtimeHost: AgentSessionRuntime }> {
	rpcIo.outputLines = [];
	rpcIo.lineHandler = undefined;

	const session = {
		subscribe: () => () => {},
		agent: { subscribe: () => () => {} },
		bindExtensions: async () => {},
		isIdle: true,
	};
	const runtimeHost = {
		session,
		setRebindSession: vi.fn(),
		dispose: vi.fn(async () => {}),
	} as unknown as AgentSessionRuntime;

	vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
	void runRpcMode(runtimeHost);
	// The line handler is attached last: only then has runRpcMode registered its stdin listeners.
	await vi.waitFor(() => expect(rpcIo.lineHandler).toBeDefined());
	return { runtimeHost };
}

function stderrText(): string {
	return vi
		.mocked(console.error)
		.mock.calls.map((args) => args.map(String).join(" "))
		.join("\n");
}

describe("RPC stdin EOF", () => {
	afterEach(() => {
		rpcIo.outputLines = [];
		rpcIo.lineHandler = undefined;
	});

	it("warns when stdin closes before any command was received", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { runtimeHost } = await startRpcMode();

		process.stdin.emit("end");
		await vi.waitFor(() => expect(runtimeHost.dispose).toHaveBeenCalled());

		expect(stderrText()).toContain("stdin closed before any command was received");
	});

	it("still warns when only unparseable input arrived: no command was received", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { runtimeHost } = await startRpcMode();

		rpcIo.lineHandler?.("{not json");
		process.stdin.emit("end");
		await vi.waitFor(() => expect(runtimeHost.dispose).toHaveBeenCalled());

		expect(stderrText()).toContain("stdin closed before any command was received");
	});

	it("reports a plain shutdown when stdin closes after commands", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { runtimeHost } = await startRpcMode();

		rpcIo.lineHandler?.(JSON.stringify({ id: "1", type: "get_state" }));
		await vi.waitFor(() => expect(rpcIo.outputLines.length).toBeGreaterThan(0));

		process.stdin.emit("end");
		await vi.waitFor(() => expect(runtimeHost.dispose).toHaveBeenCalled());

		expect(stderrText()).toContain("stdin closed; shutting down.");
		expect(stderrText()).not.toContain("before any command was received");
	});
});
