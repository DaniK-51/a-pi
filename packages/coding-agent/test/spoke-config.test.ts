/**
 * The spoke environment contract (extensions/spoke/config.ts): URL/token/name resolution,
 * the off switches, and the legacy pi-spoke names.
 */

import { describe, expect, it } from "vitest";
import { DEFAULT_HUB_URL, resolveSpokeConfig } from "../src/extensions/spoke/config.ts";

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
});
