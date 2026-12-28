// Resumable phase execution for the release script: runs named phases in order, skipping the ones a checkpoint records
// as completed, and records each completion so a run that died (network loss, crash) continues at the first phase that
// did not complete instead of starting over. The checkpoint lives in .artifacts (gitignored): it survives the process
// but not a worktree that was cleaned or reset.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The checkpoint path under `root`. */
export function statePath(root) {
	return join(root, ".artifacts", "release-state.json");
}

/** The recorded run state: `{ target, version, completed }`, or undefined when no run is recorded. */
export function readState(root) {
	const path = statePath(root);
	if (!existsSync(path)) return undefined;
	const state = JSON.parse(readFileSync(path, "utf8"));
	// The checkpoint is script-owned JSON, written by writeState and read back only here.
	if (typeof state.target !== "string" || typeof state.version !== "string" || !Array.isArray(state.completed)) {
		throw new Error(`${path} is not a release state; delete it to start a fresh release.`);
	}
	return state;
}

/** Records `state` as the current run state. */
export function writeState(root, state) {
	const path = statePath(root);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${JSON.stringify(state, null, "\t")}\n`);
}

/** Removes the checkpoint after a completed run. */
export function clearState(root) {
	rmSync(statePath(root), { force: true });
}

/**
 * Runs `phases` (each `{ name, run }`) in order, skipping the names `state.completed` records, and appends each
 * completed name to `state.completed` (persisted after every phase). A phase that throws stops the run: its name and
 * the resume command are printed and the error is rethrown for the caller to exit with.
 */
export async function runPhases(root, phases, state) {
	for (const [index, phase] of phases.entries()) {
		const header = `=== Phase ${index + 1}/${phases.length}: ${phase.name} ===`;
		if (state.completed.includes(phase.name)) {
			console.log(`${header} (completed in an earlier run, skipping)\n`);
			continue;
		}
		console.log(`${header}\n`);
		try {
			await phase.run(state);
		} catch (error) {
			console.error(`\n=== Release stopped in phase "${phase.name}" ===`);
			console.error(error instanceof Error ? error.message : String(error));
			console.error(`Completed phases are kept in ${statePath(root)}.`);
			console.error("Resume with: node scripts/release.mjs --continue");
			throw error;
		}
		state.completed.push(phase.name);
		writeState(root, state);
		console.log();
	}
}
