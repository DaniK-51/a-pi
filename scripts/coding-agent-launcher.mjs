// The startup launchers of the coding-agent bundle (dist/bundle/cli.js, dist/bundle/rpc-entry.js): a Node.js version
// gate that runs before any bundled code, then the bundled runtime. A launcher must parse and run on every Node.js
// older than the version floor (that is the point of the gate), so it uses old syntax and imports nothing an old
// runtime lacks: a named import of a newer builtin API (like `enableCompileCache`) is a SyntaxError on old runtimes,
// before any of its own code runs. The floor comes from the coding-agent package's `engines.node`, the single declared
// requirement the README documents.

import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The coding-agent package manifest, the source of the Node.js version floor. */
const packageJsonPath = join(import.meta.dirname, "..", "packages", "coding-agent", "package.json");

/** The Node.js version floor of `engines.node` as `{ major, minor, patch }`, e.g. 22.19.0. */
export function readNodeVersionFloor() {
	const manifest = JSON.parse(readFileSync(packageJsonPath, "utf8"));
	const required = manifest.engines.node;
	const match = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(required);
	if (!match) {
		throw new Error(`Expected an exact ">=x.y.z" floor in engines.node, found ${JSON.stringify(required)}`);
	}
	return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

/** The `major.minor.patch` spelling of a version floor, for messages. */
export function formatVersionFloor(floor) {
	return `${floor.major}.${floor.minor}.${floor.patch}`;
}

/** The version gate source: exits 1 with the required and found versions when `process.versions.node` is below the floor. */
export function nodeGateSource(floor) {
	const required = formatVersionFloor(floor);
	return `var version = process.versions.node.split(".");
var found = [Number(version[0]), Number(version[1] || 0), Number(version[2] || 0)];
var required = [${floor.major}, ${floor.minor}, ${floor.patch}];
if (found[0] < required[0] || (found[0] === required[0] && (found[1] < required[1] || (found[1] === required[1] && found[2] < required[2])))) {
	process.stderr.write("A-Pi requires Node.js >= ${required} (found " + process.version + "). Install Node.js ${required} or newer: https://nodejs.org\\n");
	process.exit(1);
}
`;
}

/**
 * The launcher texts by file name inside the bundle directory. Each gates the Node.js version first, then loads its
 * bundled runtime through createRequire: a static import would parse (and fail on) the runtime before the gate runs.
 */
export function bundleLaunchers(floor) {
	const gate = nodeGateSource(floor);
	return {
		"cli.js": `#!/usr/bin/env node
import { createRequire } from "node:module";

${gate}
const require = createRequire(import.meta.url);
require("node:module").enableCompileCache();
require("./cli-runtime.js");
`,
		"rpc-entry.js": `#!/usr/bin/env node
import { createRequire } from "node:module";

${gate}
createRequire(import.meta.url)("./rpc-entry-runtime.js");
`,
	};
}
