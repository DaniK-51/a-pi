#!/usr/bin/env node
/**
 * Release integration gate: runs the a-pi-hub end-to-end integration test
 * (test-integration.sh) against the a-pi built from this workspace.
 *
 * The gate clones a-pi-hub (shallow) into a temp directory and runs its
 * test-integration.sh with A_PI_BIN pointing at packages/coding-agent/dist/bundle/cli.js
 * — the build of this workspace, the code the release is about to ship, not a
 * published npm package. A red run stops the release: scripts/release.mjs runs
 * this gate before the release commit and tag. The clone is removed afterwards.
 *
 * Usage (from the repository root): node scripts/release-integration-gate.mjs
 *   A_PI_HUB_E2E_REPO  clone source (default https://github.com/DaniK-51/a-pi-hub);
 *                      point it at a mirror or a local checkout for offline runs
 *
 * The test must be self-contained (it starts its own hub on a free port) and must
 * never touch a live hub. The hub-related environment is scrubbed and the run gets a
 * scratch HOME below, so neither the live hub's connection settings and secrets nor
 * the user's hub env file (~/.config/a-pi-hub/env, which the spoke's file fallback
 * reads) can leak into the test.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const HUB_REPO = process.env.A_PI_HUB_E2E_REPO || "https://github.com/DaniK-51/a-pi-hub";
const CLONE_TIMEOUT_MS = 600_000;
const TEST_TIMEOUT_MS = 900_000;
const SCRUBBED_ENV = [
	"A_PI_HUB_URL",
	"A_PI_HUB_TOKEN",
	"A_PI_HUB_API_TOKEN",
	"A_PI_HUB_SPOKE_TOKEN",
	"PIHUB_URL",
	"PI_SPOKE_TOKEN",
	"PI_SPOKE_NAME",
	"A_PI_SPOKE",
	"PI_OFFLINE",
];

const repoRoot = process.cwd();
const aPiBin = resolve(repoRoot, "packages", "coding-agent", "dist", "bundle", "cli.js");

const workDir = mkdtempSync(join(tmpdir(), "a-pi-integration-gate-"));
const hubDir = join(workDir, "a-pi-hub");
try {
	if (!existsSync(aPiBin)) {
		throw new Error(`no built a-pi at ${aPiBin}; run \`npm run build:offline\` first (the gate tests the build of this workspace)`);
	}

	console.log(`integration gate: cloning ${HUB_REPO}`);
	try {
		execFileSync("git", ["clone", "--depth=1", HUB_REPO, hubDir], {
			stdio: "inherit",
			timeout: CLONE_TIMEOUT_MS,
		});
	} catch (error) {
		throw new Error(`could not clone ${HUB_REPO}`, { cause: error });
	}

	if (!existsSync(join(hubDir, "test-integration.sh"))) {
		throw new Error(
			`test-integration.sh is missing in ${HUB_REPO}. The a-pi-hub integration e2e must pass before a release; ` +
				"add test-integration.sh to a-pi-hub and rerun the release.",
		);
	}

	const env = { ...process.env, A_PI_BIN: aPiBin, HOME: join(workDir, "home") };
	for (const name of SCRUBBED_ENV) delete env[name];
	mkdirSync(env.HOME, { recursive: true });

	console.log(`integration gate: running a-pi-hub test-integration.sh with A_PI_BIN=${aPiBin}`);
	try {
		execFileSync("bash", ["test-integration.sh"], {
			cwd: hubDir,
			env,
			stdio: "inherit",
			timeout: TEST_TIMEOUT_MS,
		});
	} catch (error) {
		throw new Error("a-pi-hub test-integration.sh failed; the release stops here", { cause: error });
	}
	console.log("integration gate: passed");
} catch (error) {
	const cause = error instanceof Error ? error.cause : undefined;
	const detail = cause instanceof Error && cause.message ? ` (${cause.message})` : "";
	console.error(`integration gate: ${error instanceof Error ? error.message : String(error)}${detail}`);
	process.exitCode = 1;
} finally {
	rmSync(workDir, { recursive: true, force: true });
}
