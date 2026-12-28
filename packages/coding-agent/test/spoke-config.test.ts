/**
 * The spoke environment contract (extensions/spoke/config.ts): URL/token/name resolution,
 * the off switches, the legacy pi-spoke names, and the hub config file fallback.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	DEFAULT_HUB_URL,
	loadHubEnvFile,
	parseHubEnvFile,
	resolveSpokeConfig,
} from "../src/extensions/spoke/config.ts";

const tempDirs: string[] = [];

afterEach(() => {
	for (const dir of tempDirs.splice(0)) {
		rmSync(dir, { recursive: true, force: true });
	}
});

function writeHubEnvFile(content: string): string {
	const home = mkdtempSync(join(tmpdir(), "spoke-config-test-"));
	tempDirs.push(home);
	mkdirSync(join(home, ".config", "a-pi-hub"), { recursive: true });
	writeFileSync(join(home, ".config", "a-pi-hub", "env"), content);
	vi.stubEnv("HOME", home);
	return home;
}

describe("spoke config", () => {
	it("dials the default hub when the environment names none", () => {
		expect(resolveSpokeConfig({})).toEqual({
			kind: "enabled",
			hubUrl: DEFAULT_HUB_URL,
			token: undefined,
			name: undefined,
		});
	});

	it("reads the A_PI_* names the hub sends", () => {
		expect(
			resolveSpokeConfig({
				A_PI_HUB_URL: "ws://hub:9000/spoke",
				A_PI_HUB_TOKEN: "tok-1",
				A_PI_SPOKE_NAME: "task-1",
			}),
		).toEqual({ kind: "enabled", hubUrl: "ws://hub:9000/spoke", token: "tok-1", name: "task-1" });
	});

	it("accepts the legacy pi-spoke names", () => {
		expect(
			resolveSpokeConfig({
				PIHUB_URL: "ws://legacy:8788/spoke",
				PI_SPOKE_TOKEN: "tok-2",
				PI_SPOKE_NAME: "task-2",
			}),
		).toEqual({ kind: "enabled", hubUrl: "ws://legacy:8788/spoke", token: "tok-2", name: "task-2" });
	});

	it("prefers the A_PI_* names over the legacy ones", () => {
		const config = resolveSpokeConfig({
			A_PI_HUB_URL: "ws://new:1/spoke",
			PIHUB_URL: "ws://old:2/spoke",
			A_PI_HUB_TOKEN: "new-token",
			PI_SPOKE_TOKEN: "old-token",
			A_PI_SPOKE_NAME: "new-name",
			PI_SPOKE_NAME: "old-name",
		});
		expect(config).toEqual({ kind: "enabled", hubUrl: "ws://new:1/spoke", token: "new-token", name: "new-name" });
	});

	it("falls back to the legacy names when the A_PI_* values are empty", () => {
		const config = resolveSpokeConfig({
			A_PI_HUB_TOKEN: "",
			PI_SPOKE_TOKEN: "legacy-token",
			A_PI_SPOKE_NAME: "",
			PI_SPOKE_NAME: "legacy-name",
		});
		expect(config).toEqual({ kind: "enabled", hubUrl: DEFAULT_HUB_URL, token: "legacy-token", name: "legacy-name" });
	});

	it("is off when A_PI_HUB_URL is empty, without falling back to the legacy URL", () => {
		expect(resolveSpokeConfig({ A_PI_HUB_URL: "", PIHUB_URL: "ws://old:2/spoke" })).toEqual({
			kind: "disabled",
			reason: "no-hub-url",
		});
	});

	it("is off when only the legacy URL is empty", () => {
		expect(resolveSpokeConfig({ PIHUB_URL: "  " })).toEqual({ kind: "disabled", reason: "no-hub-url" });
	});

	it("is off when A_PI_SPOKE names an off value, in any case", () => {
		for (const value of ["off", "0", "false", "no", "OFF", " Off "]) {
			expect(resolveSpokeConfig({ A_PI_SPOKE: value, A_PI_HUB_URL: "ws://hub/spoke" })).toEqual({
				kind: "disabled",
				reason: "disabled-by-env",
			});
		}
	});

	it("stays on for other A_PI_SPOKE values", () => {
		expect(resolveSpokeConfig({ A_PI_SPOKE: "on" }).kind).toBe("enabled");
		expect(resolveSpokeConfig({ A_PI_SPOKE: "" }).kind).toBe("enabled");
	});

	it("is off in offline mode, before any URL resolution", () => {
		for (const value of ["1", "true", "yes", "TRUE"]) {
			expect(resolveSpokeConfig({ PI_OFFLINE: value })).toEqual({ kind: "disabled", reason: "offline" });
		}
		expect(resolveSpokeConfig({ PI_OFFLINE: "1", A_PI_HUB_URL: "ws://hub/spoke" })).toEqual({
			kind: "disabled",
			reason: "offline",
		});
		expect(resolveSpokeConfig({ PI_OFFLINE: "0" }).kind).toBe("enabled");
		expect(resolveSpokeConfig({ PI_OFFLINE: "" }).kind).toBe("enabled");
	});

	it("takes the URL and the token from the hub config file when the environment has none", () => {
		const config = resolveSpokeConfig({}, { A_PI_HUB_URL: "ws://file:9/spoke", A_PI_HUB_SPOKE_TOKEN: "shared" });
		expect(config).toEqual({ kind: "enabled", hubUrl: "ws://file:9/spoke", token: "shared", name: undefined });
	});

	it("prefers the environment over the hub config file", () => {
		const config = resolveSpokeConfig(
			{
				A_PI_HUB_URL: "ws://env:1/spoke",
				PIHUB_URL: "ws://legacy:2/spoke",
				A_PI_HUB_TOKEN: "env-token",
				PI_SPOKE_TOKEN: "legacy-token",
			},
			{ A_PI_HUB_URL: "ws://file:9/spoke", A_PI_HUB_SPOKE_TOKEN: "file-token" },
		);
		expect(config).toEqual({ kind: "enabled", hubUrl: "ws://env:1/spoke", token: "env-token", name: undefined });
	});

	it("lets an empty environment URL opt out even when the file names a hub", () => {
		expect(resolveSpokeConfig({ A_PI_HUB_URL: "" }, { A_PI_HUB_URL: "ws://file:9/spoke" })).toEqual({
			kind: "disabled",
			reason: "no-hub-url",
		});
	});

	it("falls back to the file token when the environment token names are empty", () => {
		const config = resolveSpokeConfig(
			{ A_PI_HUB_TOKEN: "", PI_SPOKE_TOKEN: "" },
			{ A_PI_HUB_SPOKE_TOKEN: "file-token" },
		);
		expect(config).toEqual({
			kind: "enabled",
			hubUrl: DEFAULT_HUB_URL,
			token: "file-token",
			name: undefined,
		});
	});

	it("dials the default hub when the file's URL is empty", () => {
		for (const value of ["", "   "]) {
			const config = resolveSpokeConfig({}, { A_PI_HUB_URL: value, A_PI_HUB_SPOKE_TOKEN: "shared" });
			expect(config).toEqual({
				kind: "enabled",
				hubUrl: DEFAULT_HUB_URL,
				token: "shared",
				name: undefined,
			});
		}
	});

	it("ignores file keys the spoke does not use, like the hub API token", () => {
		const config = resolveSpokeConfig({}, { A_PI_HUB_API_TOKEN: "api-secret", A_PI_HUB_SPOKE_TOKEN: "shared" });
		expect(config).toEqual({
			kind: "enabled",
			hubUrl: DEFAULT_HUB_URL,
			token: "shared",
			name: undefined,
		});
	});
});

describe("hub config file", () => {
	it("parses KEY=value lines, dropping comments and blank lines", () => {
		expect(
			parseHubEnvFile("# hub config\n\nA_PI_HUB_URL=ws://hub:8788/spoke\nA_PI_HUB_SPOKE_TOKEN=secret\n"),
		).toEqual({ A_PI_HUB_URL: "ws://hub:8788/spoke", A_PI_HUB_SPOKE_TOKEN: "secret" });
	});

	it("skips lines that are not KEY=value", () => {
		expect(parseHubEnvFile("garbage\n=no-key\n=\nA_PI_HUB_URL=ws://hub:8788/spoke\n")).toEqual({
			A_PI_HUB_URL: "ws://hub:8788/spoke",
		});
	});

	it("accepts a shell-style export prefix", () => {
		expect(parseHubEnvFile("export A_PI_HUB_URL=ws://hub:8788/spoke\nexport  A_PI_HUB_SPOKE_TOKEN=secret\n")).toEqual(
			{
				A_PI_HUB_URL: "ws://hub:8788/spoke",
				A_PI_HUB_SPOKE_TOKEN: "secret",
			},
		);
		expect(parseHubEnvFile("export=1\n")).toEqual({ export: "1" });
	});

	it("drops one layer of matching quotes from values", () => {
		expect(parseHubEnvFile(`A='s 1'\nB="d 2"\nC="unmatched\nD='x'y'`)).toEqual({
			A: "s 1",
			B: "d 2",
			C: '"unmatched',
			D: "x'y",
		});
	});

	it("keeps keys the spoke does not use", () => {
		expect(parseHubEnvFile("A_PI_HUB_API_TOKEN=api\nA_PI_HUB_SPOKE_TOKEN=shared\n")).toEqual({
			A_PI_HUB_API_TOKEN: "api",
			A_PI_HUB_SPOKE_TOKEN: "shared",
		});
	});

	it("loads ~/.config/a-pi-hub/env", () => {
		writeHubEnvFile("A_PI_HUB_URL=ws://file:9/spoke\nA_PI_HUB_SPOKE_TOKEN=shared\n");
		expect(loadHubEnvFile()).toEqual({ A_PI_HUB_URL: "ws://file:9/spoke", A_PI_HUB_SPOKE_TOKEN: "shared" });
	});

	it("is empty when the file is missing", () => {
		const home = mkdtempSync(join(tmpdir(), "spoke-config-test-"));
		tempDirs.push(home);
		vi.stubEnv("HOME", home);
		expect(loadHubEnvFile()).toEqual({});
	});

	it("is empty when the file holds no KEY=value lines", () => {
		writeHubEnvFile("\u0000\u0000 not an env file\n");
		expect(loadHubEnvFile()).toEqual({});
	});

	it("is empty when the file cannot be read", () => {
		const home = mkdtempSync(join(tmpdir(), "spoke-config-test-"));
		tempDirs.push(home);
		mkdirSync(join(home, ".config", "a-pi-hub", "env"), { recursive: true });
		vi.stubEnv("HOME", home);
		expect(loadHubEnvFile()).toEqual({});
	});
});
