#!/usr/bin/env node
/**
 * Release script for a-pi
 *
 * Usage:
 *   node scripts/release.mjs <major|minor|patch|x.y.z>
 *   node scripts/release.mjs --continue
 *
 * The release runs as checkpointed phases:
 *
 *   preflight -> catalog -> bump -> artifacts -> tests -> gate -> tag -> next-cycle -> push
 *
 * Every completed phase is recorded in .artifacts/release-state.json (gitignored). A run that dies (network loss,
 * crash) resumes at the first phase that did not complete with `node scripts/release.mjs --continue` instead of
 * starting over; the log names each phase as it runs. The checkpoint is removed when the release completes. A fresh
 * run refuses to start while a checkpoint exists: continue it or delete the file to start over.
 *
 * Phase contents:
 * 1. preflight: npm 11+ (the release rewrites package-lock.json), clean worktree, every public workspace package
 *    registered on npm
 * 2. catalog: pin the newest model catalog for Nix and build with it (before versions change, so the pin lands in the
 *    release commit and a failure leaves the worktree clean)
 * 3. bump: set the version (idempotent: a version command that already ran is not repeated) and move [Unreleased]
 *    changelog sections to [version] - date
 * 4. artifacts: regenerate release artifacts (model data, install lock)
 * 5. tests: checks, offline build, the test suite (PI_RELEASE_SKIP_TESTS=1 skips it), packed consumer install
 * 6. gate: the a-pi-hub integration e2e (scripts/release-integration-gate.mjs)
 * 7. tag: commit "Release vX" and tag vX (skips what already exists after a crash)
 * 8. next-cycle: add fresh [Unreleased] sections and commit them
 * 9. push: push main and the tag; CI publication and the pi.dev announcement follow the tag push
 *
 * The release's own commits carry PI_ALLOW_LOCKFILE_CHANGE=1 in their environment only: the pre-commit hook blocks
 * lockfile commits, and the release rewrites package-lock.json itself.
 */

import { execSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { clearState, readState, runPhases, statePath, writeState } from "./release-phases.mjs";
import { getPublicWorkspacePackages } from "./release-packages.mjs";
import { hydrateModelCatalogBytes, updateModelCatalogPin } from "./update-model-catalog-pin.mjs";

const BUMP_TYPES = new Set(["major", "minor", "patch"]);
const SEMVER_RE = /^\d+\.\d+\.\d+$/;
// The pre-commit hook blocks lockfile commits without this. Set for the release's own commits only, never exported.
const COMMIT_ENV = { ...process.env, PI_ALLOW_LOCKFILE_CHANGE: "1" };

const cliArgs = process.argv.slice(2);
const continueRun = cliArgs.includes("--continue");
const releaseTarget = cliArgs.find((arg) => arg !== "--continue");

function usage() {
	console.error("Usage: node scripts/release.mjs <major|minor|patch|x.y.z>");
	console.error("       node scripts/release.mjs --continue");
	process.exit(1);
}

if (continueRun) {
	if (releaseTarget) usage();
} else if (!releaseTarget || (!BUMP_TYPES.has(releaseTarget) && !SEMVER_RE.test(releaseTarget))) {
	usage();
}

function run(cmd, options = {}) {
	console.log(`$ ${cmd}`);
	try {
		return execSync(cmd, { encoding: "utf-8", stdio: options.silent ? "pipe" : "inherit", ...options });
	} catch (e) {
		if (!options.ignoreError) {
			throw new Error(`Command failed: ${cmd}`);
		}
		return null;
	}
}

function getVersion() {
	const pkg = JSON.parse(readFileSync("packages/ai/package.json", "utf-8"));
	return pkg.version;
}

/** The version a fresh run releases: the bump applied to the current version, or an explicit one. */
function versionOfTarget(target) {
	if (SEMVER_RE.test(target)) return target;
	const [major, minor, patch] = getVersion().split(".").map(Number);
	if (target === "major") return `${major + 1}.0.0`;
	if (target === "minor") return `${major}.${minor + 1}.0`;
	return `${major}.${minor}.${patch + 1}`;
}

function compareVersions(a, b) {
	const aParts = a.split(".").map(Number);
	const bParts = b.split(".").map(Number);

	for (let i = 0; i < 3; i++) {
		const diff = (aParts[i] || 0) - (bParts[i] || 0);
		if (diff !== 0) {
			return diff;
		}
	}

	return 0;
}

function assertPackagesAreRegisteredWithNpm() {
	const packageNames = getPublicWorkspacePackages().map((pkg) => pkg.name);
	const unregisteredPackages = [];

	console.log("Checking npm package registration...");
	for (const packageName of packageNames) {
		const result = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["view", packageName, "version", "--json"], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		});

		if (result.status === 0 && result.stdout.trim()) {
			console.log(`  ${packageName}`);
			continue;
		}

		const output = [result.stdout, result.stderr, result.error?.message].filter(Boolean).join("\n");
		if (output.includes("E404") || output.includes("404 Not Found")) {
			unregisteredPackages.push(packageName);
			continue;
		}

		throw new Error(output ? `Failed to query npm registration for ${packageName}\n${output}` : `Failed to query npm registration for ${packageName}`);
	}

	if (unregisteredPackages.length > 0) {
		throw new Error(`The following public workspace packages are not registered on npm:\n${unregisteredPackages.map((packageName) => `  ${packageName}`).join("\n")}\nRegister them before running a release.`);
	}

	console.log("  All public workspace packages are registered on npm\n");
}

const MODEL_CATALOG_PIN = "nix/model-catalog.json";

// Release tags are immutable, so the tagged Nix pin must already build the
// release. Pin the newest catalog unconditionally (`--if-stale` only avoids pin
// churn on main), then run the Nix build's steps: hydrate the checkout's model
// data from it and build offline. This catches e.g. source that references a
// model the catalog lacks. On failure, restore the committed pin so the
// worktree is clean for a rerun.
async function pinAndBuildWithNewestModelCatalog() {
	const root = process.cwd();
	const committedPin = readFileSync(MODEL_CATALOG_PIN, "utf8");
	const restored = `${MODEL_CATALOG_PIN} was restored. Run \`npm run generate:models\` to restore local model data, then rerun the release.`;
	let revision;
	let result;
	try {
		const pin = await updateModelCatalogPin(root);
		revision = pin.revision;
		console.log(`  Pinned model catalog ${revision}`);
		hydrateModelCatalogBytes(root, pin.bytes);
		console.log("$ npm run build:offline");
		const npm = process.platform === "win32" ? "npm.cmd" : "npm";
		result = spawnSync(npm, ["run", "build:offline"], { stdio: "inherit" });
	} finally {
		if (result?.status !== 0) writeFileSync(MODEL_CATALOG_PIN, committedPin);
	}
	// Only a build that ran and exited non-zero says anything about the catalog.
	if (result.error || result.signal) {
		const cause = result.error ? result.error.message : `it was stopped by ${result.signal}`;
		throw new Error(`npm run build:offline did not complete: ${cause}.\n${restored}`);
	}
	if (result.status !== 0) {
		throw new Error(
			`the build with the newest published model catalog ${revision} failed; the Nix build of the release tag would fail too.\n` +
				"If the errors concern model IDs, types, or APIs, the catalog predates main: publish one from main (Publish Model Catalog workflow).\n" +
				"Otherwise fix the build (e.g. run `npm ci --ignore-scripts` if node_modules is out of date).\n" +
				restored,
		);
	}
}

function shellQuote(value) {
	return `'${value.replace(/'/g, `'\\''`)}'`;
}

function removeStaleWorkspaceLockEntries() {
	const workspaceVersions = new Map(
		getPublicWorkspacePackages().map((pkg) => [pkg.name, pkg.version]),
	);
	const lockPath = "package-lock.json";
	const lock = JSON.parse(readFileSync(lockPath, "utf8"));
	let removed = 0;

	for (const [path, pkg] of Object.entries(lock.packages)) {
		if (!path.startsWith("packages/") || pkg.link === true) {
			continue;
		}
		for (const [name, version] of workspaceVersions) {
			if (path.endsWith(`/node_modules/${name}`) && pkg.version !== version) {
				delete lock.packages[path];
				removed++;
				break;
			}
		}
	}

	if (removed > 0) {
		writeFileSync(lockPath, `${JSON.stringify(lock, null, "\t")}\n`);
		console.log(`Removed ${removed} stale workspace package lock ${removed === 1 ? "entry" : "entries"}.`);
	}
}

function stageChangedFiles() {
	const output = run("git ls-files -m -o -d --exclude-standard", { silent: true });
	const paths = [...new Set((output || "").split("\n").map((line) => line.trim()).filter(Boolean))];
	if (paths.length === 0) {
		return;
	}

	run(`git add -- ${paths.map(shellQuote).join(" ")}`);
}

function getChangelogs() {
	return getPublicWorkspacePackages()
		.map(({ directory }) => join(directory, "CHANGELOG.md"))
		.filter((path) => existsSync(path));
}

function updateChangelogsForRelease(version) {
	const date = new Date().toISOString().split("T")[0];
	const changelogs = getChangelogs();

	for (const changelog of changelogs) {
		const content = readFileSync(changelog, "utf-8");

		if (!content.includes("## [Unreleased]")) {
			console.log(`  Skipping ${changelog}: no [Unreleased] section`);
			continue;
		}

		const updated = content.replace(
			"## [Unreleased]",
			`## [${version}] - ${date}`
		);
		writeFileSync(changelog, updated);
		console.log(`  Updated ${changelog}`);
	}
}

function addUnreleasedSection() {
	const changelogs = getChangelogs();
	const unreleasedSection = "## [Unreleased]\n\n";

	for (const changelog of changelogs) {
		const content = readFileSync(changelog, "utf-8");

		// Already added, by an earlier run or by a run that resumed here.
		if (content.includes("## [Unreleased]")) {
			continue;
		}

		// Insert after "# Changelog\n\n"
		const updated = content.replace(
			/^(# Changelog\n\n)/,
			`$1${unreleasedSection}`
		);
		writeFileSync(changelog, updated);
		console.log(`  Added [Unreleased] to ${changelog}`);
	}
}

// Phase bodies. Every one is safe to rerun after a crash inside it: the version command is not repeated once the
// version is set, the changelog updates skip what is already done, and the tag phase commits and tags only what is
// missing.

async function preflight() {
	// The release rewrites package-lock.json. npm 10 (bundled with Node 22) drops the `libc`
	// fields that tell npm which native packages are glibc and which are musl builds.
	console.log("Checking npm version...");
	const npmVersion = run("npm --version", { silent: true }).trim();
	if (Number(npmVersion.split(".")[0]) < 11) {
		throw new Error(
			`the release needs npm 11 or newer to write package-lock.json; found npm ${npmVersion}.\n` +
				"Run `npm install -g npm@11` or use a Node version that bundles npm 11 or newer.",
		);
	}
	console.log(`  npm ${npmVersion}\n`);

	console.log("Checking for uncommitted changes...");
	const status = run("git status --porcelain", { silent: true });
	if (status && status.trim()) {
		throw new Error(`Uncommitted changes detected. Commit or stash first.\n${status}`);
	}
	console.log("  Working directory clean\n");

	assertPackagesAreRegisteredWithNpm();
}

async function catalog() {
	console.log("Pinning and building with the newest model catalog for Nix...");
	await pinAndBuildWithNewestModelCatalog();
}

async function bump(state) {
	if (getVersion() === state.version) {
		console.log(`Version is already ${state.version}; the version step from an interrupted run is not repeated.`);
	} else if (BUMP_TYPES.has(state.target)) {
		console.log(`Bumping version (${state.target})...`);
		run(`npm run version:${state.target}`);
	} else {
		console.log(`Setting explicit version (${state.target})...`);
		run(`npm version ${state.target} --workspace packages --no-git-tag-version --no-workspaces-update && node scripts/sync-versions.js && npm install --package-lock-only --ignore-scripts`);
	}
	if (getVersion() !== state.version) {
		throw new Error(`expected version ${state.version} after the version step, found ${getVersion()}.`);
	}
	console.log(`  New version: ${state.version}\n`);

	// npm version can temporarily install the previous workspace versions before
	// sync-versions updates inter-package ranges. Remove those stale lock entries,
	// refresh the lockfile, then hydrate from the final dependency graph.
	removeStaleWorkspaceLockEntries();
	run("npm install --package-lock-only --ignore-scripts");
	run("npm ci --ignore-scripts");
	// sync-versions gave A-Pi Roam the new version: its example plugin (the scaffold's output) pins it.
	run("npm run examples:write --workspace apps/roam");

	console.log("Updating CHANGELOG.md files...");
	updateChangelogsForRelease(state.version);
}

async function artifacts() {
	console.log("Regenerating release artifacts...");
	// CATALOG_SOURCES_DIR makes generate:models build from recorded sources (packages/ai/catalog/README.md,
	// "Offline generation"), so the release does not depend on reaching the upstream catalogs.
	run("npm run generate:models");
	run("npm run check:model-data");
	run("npm run install-lock:coding-agent");
}

async function tests() {
	console.log("Running checks...");
	run("npm run check");
	console.log();

	console.log("Building packages for tests...");
	run("npm run build:offline");
	console.log();

	// PI_RELEASE_SKIP_TESTS=1 skips the test suite, e.g. when it already passed in `npm run release:local`
	// and an overloaded machine makes timing-sensitive tests fail. Checks and the install check still run.
	if (process.env.PI_RELEASE_SKIP_TESTS === "1") {
		console.log("Skipping tests (PI_RELEASE_SKIP_TESTS=1)\n");
	} else {
		console.log("Running tests...");
		run("./test.sh");
		console.log();
	}

	console.log("Checking the packed coding-agent consumer install...");
	run("npm run check:package-install");
}

async function gate() {
	// The a-pi-hub integration e2e against the built workspace a-pi. A red run stops the
	// release. It runs even under PI_RELEASE_SKIP_TESTS: this is the release gate, not the suite.
	console.log("Running the a-pi-hub integration e2e against the built workspace a-pi...");
	run("node scripts/release-integration-gate.mjs");
}

async function tagRelease(state) {
	console.log("Committing and tagging...");
	const tag = `v${state.version}`;
	const releaseSubject = `Release v${state.version}`;
	const headSubject = run("git log -1 --pretty=%s", { silent: true }).trim();
	if (headSubject === releaseSubject) {
		console.log("  The release commit already exists (an earlier run died before tagging).");
	} else {
		stageChangedFiles();
		run(`git commit -m "${releaseSubject}"`, { env: COMMIT_ENV });
	}
	// A crash between the tag and the checkpoint must not wedge every resumed run on the existing tag;
	// one left by hand must not be released silently either.
	const existingTag = run(`git rev-parse -q --verify refs/tags/${tag}^{commit}`, { silent: true, ignoreError: true });
	if (existingTag) {
		const head = run("git rev-parse HEAD", { silent: true }).trim();
		if (existingTag.trim() !== head) {
			throw new Error(
				`the ${tag} tag exists at ${existingTag.trim()}, not at the release commit ${head}. Delete the tag (or ${statePath(root)} to start over) and resume.`,
			);
		}
		console.log(`  The ${tag} tag already exists (an earlier run died before the checkpoint); keeping it.`);
	} else {
		run(`git tag ${tag}`);
	}
}

async function nextCycle() {
	console.log("Adding [Unreleased] sections for next cycle...");
	addUnreleasedSection();
	console.log();

	console.log("Committing changelog updates...");
	const status = run("git status --porcelain", { silent: true });
	if (status && status.trim()) {
		stageChangedFiles();
		run(`git commit -m "Add [Unreleased] section for next cycle"`, { env: COMMIT_ENV });
	} else {
		console.log("  Nothing to commit: the changelog updates are already committed.");
	}
}

async function push(state) {
	console.log("Pushing to remote...");
	run("git push origin main");
	run(`git push origin v${state.version}`);
}

/** The recorded run state, or undefined when none is recorded. A corrupt checkpoint is a clean refusal, not a stack trace. */
function readCheckpointOrExit(dir) {
	try {
		return readState(dir);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exit(1);
	}
}

// Main flow
console.log("\n=== Release Script ===\n");

const root = process.cwd();
let state;
if (continueRun) {
	state = readCheckpointOrExit(root);
	if (!state) {
		console.error(`No release run is recorded in ${statePath(root)}; nothing to continue.`);
		console.error("Start one with: node scripts/release.mjs <major|minor|patch|x.y.z>");
		process.exit(1);
	}
	console.log(`Continuing release v${state.version} (target ${state.target}).`);
	console.log(`Completed phases: ${state.completed.length > 0 ? state.completed.join(", ") : "none"}\n`);
} else {
	const existing = readCheckpointOrExit(root);
	if (existing) {
		console.error(`A release run for v${existing.version} is already recorded in ${statePath(root)} (completed: ${existing.completed.join(", ") || "none"}).`);
		console.error("Continue it with `node scripts/release.mjs --continue`, or delete the file to start over.");
		process.exit(1);
	}
	if (SEMVER_RE.test(releaseTarget) && compareVersions(releaseTarget, getVersion()) <= 0) {
		console.error(`Error: explicit version ${releaseTarget} must be greater than current version ${getVersion()}.`);
		process.exit(1);
	}
	state = { target: releaseTarget, version: versionOfTarget(releaseTarget), completed: [] };
	writeState(root, state);
	console.log(`Release v${state.version} (target ${state.target}); progress is checkpointed in ${statePath(root)}.\n`);
}

const phases = [
	{ name: "preflight", run: preflight },
	{ name: "catalog", run: catalog },
	{ name: "bump", run: bump },
	{ name: "artifacts", run: artifacts },
	{ name: "tests", run: tests },
	{ name: "gate", run: gate },
	{ name: "tag", run: tagRelease },
	{ name: "next-cycle", run: nextCycle },
	{ name: "push", run: push },
];

try {
	await runPhases(root, phases, state);
} catch {
	process.exit(1);
}
clearState(root);

console.log(`=== Prepared release v${state.version}; CI publication and pi.dev announcement start after the tag push ===`);
