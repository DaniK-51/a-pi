import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./release-integration-gate.mjs", import.meta.url));
const GATE_TEMP_PREFIX = "a-pi-integration-gate-";

/** A workspace root with a stub a-pi build at packages/coding-agent/dist/bundle/cli.js. */
function workspace(t) {
	const root = mkdtempSync(join(tmpdir(), "pi-integration-gate-workspace-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const cli = join(root, "packages", "coding-agent", "dist", "bundle", "cli.js");
	mkdirSync(join(root, "packages", "coding-agent", "dist", "bundle"), { recursive: true });
	writeFileSync(cli, '#!/bin/sh\necho "a-pi-stub $*"\n');
	chmodSync(cli, 0o755);
	return root;
}

/** A git repository standing in for a-pi-hub, holding the given test-integration.sh (or none). */
function hubRepository(t, testScript) {
	const root = mkdtempSync(join(tmpdir(), "pi-integration-gate-hub-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	if (testScript === undefined) {
		writeFileSync(join(root, "README.md"), "# a-pi-hub\n");
	} else {
		writeFileSync(join(root, "test-integration.sh"), testScript);
	}
	const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "ignore" });
	git("init", "--quiet");
	git("add", ".");
	git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--quiet", "-m", "hub");
	return root;
}

function runGate(root, env) {
	return spawnSync(process.execPath, [script], {
		cwd: root,
		encoding: "utf8",
		env: { ...process.env, ...env },
	});
}

test("stops the release when the hub has no test-integration.sh", (t) => {
	const root = workspace(t);
	const hub = hubRepository(t, undefined);

	const result = runGate(root, { A_PI_HUB_E2E_REPO: hub });

	assert.equal(result.status, 1);
	assert.match(result.stderr, /test-integration\.sh is missing/);
});

test("runs test-integration.sh with the workspace a-pi build and scrubs the hub environment", (t) => {
	const root = workspace(t);
	const recordPath = join(root, "record.txt");
	const hub = hubRepository(
		t,
		`#!/usr/bin/env bash
set -eu
{
	echo "A_PI_BIN=$A_PI_BIN"
	echo "HOME=$HOME"
	echo "HOME-FILE=$( [ -f "$HOME/.config/a-pi-hub/env" ] && echo present || echo absent )"
	echo "A_PI_HUB_URL=\${A_PI_HUB_URL-unset}"
	echo "A_PI_HUB_TOKEN=\${A_PI_HUB_TOKEN-unset}"
	echo "PI_OFFLINE=\${PI_OFFLINE-unset}"
} > "$RECORD_PATH"
"$A_PI_BIN" hello >> "$RECORD_PATH"
`,
	);
	const before = readdirSync(tmpdir()).filter((name) => name.startsWith(GATE_TEMP_PREFIX)).length;

	const result = runGate(root, {
		A_PI_HUB_E2E_REPO: hub,
		RECORD_PATH: recordPath,
		A_PI_HUB_URL: "ws://live-hub:8788/spoke",
		A_PI_HUB_TOKEN: "live-secret",
		PI_OFFLINE: "1",
	});

	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /integration gate: passed/);
	const record = readFileSync(recordPath, "utf8");
	assert.ok(record.includes(`A_PI_BIN=${join(root, "packages", "coding-agent", "dist", "bundle", "cli.js")}`));
	assert.match(record, /a-pi-stub hello/);
	assert.ok(!record.includes(`HOME=${homedir()}\n`), "the test runs with a scratch HOME, not the user's");
	assert.match(record, /HOME-FILE=absent/);
	assert.match(record, /A_PI_HUB_URL=unset/);
	assert.match(record, /A_PI_HUB_TOKEN=unset/);
	assert.match(record, /PI_OFFLINE=unset/);
	assert.equal(readdirSync(tmpdir()).filter((name) => name.startsWith(GATE_TEMP_PREFIX)).length, before);
});

test("stops the release when the integration test fails", (t) => {
	const root = workspace(t);
	const hub = hubRepository(t, "#!/usr/bin/env bash\nexit 23\n");

	const result = runGate(root, { A_PI_HUB_E2E_REPO: hub });

	assert.equal(result.status, 1);
	assert.match(result.stderr, /test-integration\.sh failed/);
});

test("stops the release when the workspace has no a-pi build", (t) => {
	const root = mkdtempSync(join(tmpdir(), "pi-integration-gate-empty-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const hub = hubRepository(t, "#!/usr/bin/env bash\nexit 0\n");

	const result = runGate(root, { A_PI_HUB_E2E_REPO: hub });

	assert.equal(result.status, 1);
	assert.match(result.stderr, /no built a-pi/);
	assert.match(result.stderr, /npm run build:offline/);
});
