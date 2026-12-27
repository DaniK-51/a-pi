// Session workers compile the same checkout at each fresh A-Pi. Share their bytecode within one test run, not the A-Pi's
// other caches (a provider's model catalog, for one). The runner owns and removes the target, each A-Pi its link alone.

import { mkdir, symlink } from "node:fs/promises";
import { join } from "node:path";

/** Links a fresh A-Pi's worker compile cache to this run's before its first fork. Outside the runner nothing is shared. */
export async function warmWorkers(cacheDir: string): Promise<void> {
	const shared = process.env.PI_ROAM_TEST_WORKER_CACHE;
	if (shared === undefined) return;
	await mkdir(cacheDir, { recursive: true, mode: 0o700 });
	// A junction needs no privilege to create symbolic links on Windows. Never replace an A-Pi's existing cache.
	await symlink(shared, join(cacheDir, "workers"), process.platform === "win32" ? "junction" : "dir");
}
