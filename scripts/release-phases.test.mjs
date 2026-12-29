// Tests for the release's resumable phases: completions are checkpointed, a failing phase stops the run without
// losing them, and a later run skips the completed phases and retries the failed one.

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { clearState, readState, runPhases, statePath, writeState } from "./release-phases.mjs";

function tempRoot(t) {
	const root = mkdtempSync(join(tmpdir(), "pi-release-phases-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	return root;
}

function phases(names, ran) {
	return names.map((name) => ({
		name,
		run: async () => {
			ran.push(name);
			if (name.startsWith("fail")) throw new Error(`${name} broke`);
		},
	}));
}

test("runs every phase in order and checkpoints each completion", async (t) => {
	const root = tempRoot(t);
	const state = { target: "patch", version: "1.2.3", completed: [] };
	const ran = [];

	await runPhases(root, phases(["bump", "artifacts", "tests"], ran), state);

	assert.deepEqual(ran, ["bump", "artifacts", "tests"]);
	assert.deepEqual(state.completed, ["bump", "artifacts", "tests"]);
	assert.deepEqual(readState(root), { target: "patch", version: "1.2.3", completed: ["bump", "artifacts", "tests"] });
});

test("a failing phase keeps the earlier completions and reports how to resume", async (t) => {
	const root = tempRoot(t);
	const state = { target: "patch", version: "1.2.3", completed: [] };
	const ran = [];

	await assert.rejects(
		() => runPhases(root, phases(["bump", "fail-tests", "tag"], ran), state),
		/bump broke|fail-tests broke/,
	);
	assert.deepEqual(ran, ["bump", "fail-tests"]);
	assert.deepEqual(readState(root), { target: "patch", version: "1.2.3", completed: ["bump"] });
});

test("a resumed run skips completed phases and retries the failed one", async (t) => {
	const root = tempRoot(t);
	const firstRun = { target: "patch", version: "1.2.3", completed: [] };
	let fail = true;
	const ran = [];
	const phasesOnDisk = ["bump", "tests", "tag"].map((name) => ({
		name,
		run: async () => {
			ran.push(name);
			if (name === "tests" && fail) throw new Error("tests broke");
		},
	}));

	await assert.rejects(() => runPhases(root, phasesOnDisk, firstRun), /tests broke/);

	fail = false;
	const resumed = readState(root);
	await runPhases(root, phasesOnDisk, resumed);

	assert.deepEqual(ran, ["bump", "tests", "tests", "tag"], "bump ran once; tests ran again after it failed");
	assert.deepEqual(resumed.completed, ["bump", "tests", "tag"]);
});

test("the state round-trips and can be cleared", (t) => {
	const root = tempRoot(t);
	assert.equal(readState(root), undefined);

	writeState(root, { target: "minor", version: "2.0.0", completed: ["preflight"] });
	assert.deepEqual(readState(root), { target: "minor", version: "2.0.0", completed: ["preflight"] });

	clearState(root);
	assert.equal(existsSync(statePath(root)), false);
	assert.equal(readState(root), undefined);
});

test("a checkpoint that is not a release state is refused, not guessed at", (t) => {
	const root = tempRoot(t);
	writeState(root, { unexpected: true });

	assert.throws(() => readState(root), /is not a release state/);
});
