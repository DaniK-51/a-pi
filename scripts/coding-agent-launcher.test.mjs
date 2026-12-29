// Tests for the generated coding-agent bundle launchers: the Node.js version gate rejects old runtimes with a clear
// message before any bundled code is parsed, and passes supported ones through to the runtime. The gate runs before
// the bundled runtime because it is the only code that can still run on an unsupported Node.js.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { bundleLaunchers, formatVersionFloor, nodeGateSource, readNodeVersionFloor } from "./coding-agent-launcher.mjs";

const tempDirs = [];

after(() => {
	for (const dir of tempDirs.splice(0)) {
		rmSync(dir, { recursive: true, force: true });
	}
});

/**
 * Writes `launcherName` and a runtime stub that prints `runtime output` to a temp directory, runs the launcher with
 * `process.versions.node` and `process.version` set to `version`, and returns the exit code, stdout and stderr.
 */
function runLauncher(launcherName, runtimeName, version) {
	const dir = mkdtempSync(join(tmpdir(), "a-pi-launcher-"));
	tempDirs.push(dir);
	const launcherPath = join(dir, launcherName);
	const spoofPath = join(dir, "spoof.mjs");
	writeFileSync(
		spoofPath,
		`Object.defineProperty(process.versions, "node", { value: ${JSON.stringify(version)} });
Object.defineProperty(process, "version", { value: ${JSON.stringify(`v${version}`)} });
`,
	);
	writeFileSync(join(dir, runtimeName), `process.stdout.write("runtime loaded\\n");\n`);
	writeFileSync(launcherPath, bundleLaunchers(readNodeVersionFloor())[launcherName]);
	try {
		const stdout = execFileSync(process.execPath, ["--import", spoofPath, launcherPath], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		});
		return { code: 0, stdout, stderr: "" };
	} catch (error) {
		return { code: error.status, stdout: error.stdout, stderr: error.stderr };
	}
}

describe("coding-agent bundle launchers", () => {
	test("the cli launcher reports the required and found versions on an old Node.js", () => {
		const floor = readNodeVersionFloor();
		const result = runLauncher("cli.js", "cli-runtime.js", "20.11.0");

		assert.equal(result.code, 1);
		assert.equal(result.stdout, "");
		assert.match(result.stderr, new RegExp(`A-Pi requires Node\\.js >= ${formatVersionFloor(floor)}`));
		assert.match(result.stderr, /found v20\.11\.0/);
	});

	test("the cli launcher runs the bundled runtime on a supported Node.js", () => {
		const floor = readNodeVersionFloor();
		const result = runLauncher("cli.js", "cli-runtime.js", formatVersionFloor(floor));

		assert.equal(result.code, 0);
		assert.equal(result.stdout, "runtime loaded\n");
	});

	test("the rpc-entry launcher gates and loads its runtime the same way", () => {
		const floor = readNodeVersionFloor();

		const rejected = runLauncher("rpc-entry.js", "rpc-entry-runtime.js", "18.0.0");
		assert.equal(rejected.code, 1);
		assert.equal(rejected.stdout, "");
		assert.match(rejected.stderr, new RegExp(`A-Pi requires Node\\.js >= ${formatVersionFloor(floor)}`));
		assert.match(rejected.stderr, /found v18\.0\.0/);

		const accepted = runLauncher("rpc-entry.js", "rpc-entry-runtime.js", formatVersionFloor(floor));
		assert.equal(accepted.code, 0);
		assert.equal(accepted.stdout, "runtime loaded\n");
	});

	test("a launcher imports nothing an old Node.js lacks", () => {
		// The regression this gate exists for: `import { enableCompileCache } from "node:module"` is a SyntaxError on
		// runtimes without that export, before any launcher statement runs. Only createRequire may be named-imported.
		for (const [name, text] of Object.entries(bundleLaunchers(readNodeVersionFloor()))) {
			const imports = [...text.matchAll(/^import \{([^}]*)\} from "([^"]+)";$/gm)].map((match) => [
				match[2],
				match[1].trim(),
			]);
			assert.deepEqual(imports, [["node:module", "createRequire"]], `${name} must only import createRequire`);
		}
	});

	test("the gate source compares major, minor and patch", () => {
		const gate = nodeGateSource({ major: 22, minor: 19, patch: 1 });

		const dir = mkdtempSync(join(tmpdir(), "a-pi-launcher-gate-"));
		tempDirs.push(dir);
		const gatePath = join(dir, "gate.mjs");
		const spoofPath = join(dir, "spoof.mjs");
		writeFileSync(gatePath, gate);
		const run = (version) => {
			writeFileSync(
				spoofPath,
				`Object.defineProperty(process.versions, "node", { value: ${JSON.stringify(version)} });
`,
			);
			try {
				execFileSync(process.execPath, ["--import", spoofPath, gatePath], { stdio: ["ignore", "pipe", "pipe"] });
				return 0;
			} catch (error) {
				return error.status;
			}
		};

		assert.equal(run("22.19.0"), 1, "a lower patch on the floor is rejected");
		assert.equal(run("22.18.9"), 1, "a lower minor is rejected");
		assert.equal(run("21.99.99"), 1, "a lower major is rejected");
		assert.equal(run("22.19.1"), 0, "the floor itself passes");
		assert.equal(run("22.20.0"), 0, "a newer minor passes");
		assert.equal(run("26.0.0"), 0, "a newer major passes");
	});
});
