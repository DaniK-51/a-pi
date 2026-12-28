/**
 * Spoke environment contract: decides whether the built-in spoke runs and resolves its hub
 * connection settings from the environment and the hub's config file.
 *
 * The hub starts sessions with `A_PI_HUB_URL` (ws://host:port/spoke), `A_PI_HUB_TOKEN`
 * (session-binding registration token), and `A_PI_SPOKE_NAME`. The legacy pi-spoke names
 * `PIHUB_URL`, `PI_SPOKE_TOKEN`, and `PI_SPOKE_NAME` are accepted as fallbacks; the new names
 * win whenever both are set. With no URL in the environment the spoke dials the default hub at
 * `ws://127.0.0.1:8788/spoke`, so a plain `a-pi` run is a spoke whenever a hub is there.
 *
 * When the environment leaves the URL unset or the registration token unset or empty, the spoke
 * falls back to the hub's config file `~/.config/a-pi-hub/env` (dotenv-like `KEY=value` lines,
 * `#` comments, mode 0600, written by the a-pi-hub installer): `A_PI_HUB_URL` and
 * `A_PI_HUB_SPOKE_TOKEN`, the shared secret for manually launched spokes. That is what makes a
 * plain `a-pi` run register with the hub from a shell or launcher that never saw the hub's
 * environment. The environment wins over the file: a set URL name decides even when empty
 * (`A_PI_HUB_URL=""` opts out), and only an unset or empty token lets the file's token in. The
 * file's `A_PI_HUB_API_TOKEN` is a hub-side secret the spoke never reads, and a missing file
 * changes nothing.
 *
 * Spoke is off when `A_PI_SPOKE` is one of `off`, `0`, `false`, `no` (any case), when the
 * resolved URL is empty (`A_PI_HUB_URL=""` is the per-run opt-out), or when `PI_OFFLINE` is set
 * (`--offline`): offline mode disables startup network operations for the whole CLI.
 */

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Default hub endpoint when neither the environment nor the hub config file names one. */
export const DEFAULT_HUB_URL = "ws://127.0.0.1:8788/spoke";

export type SpokeConfig =
	| { kind: "disabled"; reason: "disabled-by-env" | "offline" | "no-hub-url" }
	| { kind: "enabled"; hubUrl: string; token: string | undefined; name: string | undefined };

export type EnabledSpokeConfig = Extract<SpokeConfig, { kind: "enabled" }>;

/** Parsed key/value contents of the hub config file; keys it does not set are absent. */
export type HubEnvFile = Partial<Record<string, string>>;

const OFF_VALUES = new Set(["off", "0", "false", "no"]);

/**
 * Resolve the spoke configuration from an environment and the hub config file. Pure: the
 * extension passes `process.env` and `loadHubEnvFile()`, tests pass plain objects. The
 * environment wins over the file; only an unset URL name and unset-or-empty token names let the
 * file in.
 */
export function resolveSpokeConfig(env: Record<string, string | undefined>, hubEnvFile: HubEnvFile = {}): SpokeConfig {
	const offValue = env.A_PI_SPOKE?.trim().toLowerCase();
	if (offValue !== undefined && OFF_VALUES.has(offValue)) {
		return { kind: "disabled", reason: "disabled-by-env" };
	}
	// PI_OFFLINE is the CLI-wide "no startup network operations" switch (see `--offline`),
	// truthy as main.ts reads it: 1, true, yes.
	const offline = env.PI_OFFLINE;
	if (offline === "1" || offline?.toLowerCase() === "true" || offline?.toLowerCase() === "yes") {
		return { kind: "disabled", reason: "offline" };
	}
	// Presence semantics for the URL: a name that is set wins even when empty, and an empty URL
	// is an explicit opt-out rather than a fall-through to the legacy name or the file. The
	// file's URL is value semantics: an empty entry means unconfigured, not an opt-out.
	const rawUrl = env.A_PI_HUB_URL !== undefined ? env.A_PI_HUB_URL : env.PIHUB_URL;
	const fileUrl = hubEnvFile.A_PI_HUB_URL?.trim();
	const hubUrl = rawUrl !== undefined ? rawUrl.trim() : fileUrl || DEFAULT_HUB_URL;
	if (hubUrl === "") {
		return { kind: "disabled", reason: "no-hub-url" };
	}
	return {
		kind: "enabled",
		hubUrl,
		token: firstNonEmpty(env.A_PI_HUB_TOKEN, env.PI_SPOKE_TOKEN, hubEnvFile.A_PI_HUB_SPOKE_TOKEN),
		name: firstNonEmpty(env.A_PI_SPOKE_NAME, env.PI_SPOKE_NAME),
	};
}

/**
 * Parse the hub config file's text: `KEY=value` lines (a shell-style `export ` prefix is
 * accepted) and `#` comments. A value loses one layer of matching quotes (the dotenv
 * convention); lines without a `KEY` before `=` are skipped.
 */
export function parseHubEnvFile(text: string): HubEnvFile {
	const entries: HubEnvFile = {};
	for (const line of text.split("\n")) {
		const trimmed = line.trim();
		if (trimmed === "" || trimmed.startsWith("#")) continue;
		const entry = trimmed.replace(/^export\s+/, "");
		const separator = entry.indexOf("=");
		if (separator <= 0) continue;
		let value = entry.slice(separator + 1).trim();
		const quote = value[0];
		if ((quote === '"' || quote === "'") && value.length >= 2 && value.endsWith(quote)) {
			value = value.slice(1, -1);
		}
		entries[entry.slice(0, separator).trim()] = value;
	}
	return entries;
}

/**
 * Read the hub config file `~/.config/a-pi-hub/env`. Empty when the file is missing or
 * unreadable: the environment alone then decides, as it did before the file existed.
 */
export function loadHubEnvFile(): HubEnvFile {
	try {
		return parseHubEnvFile(readFileSync(join(homedir(), ".config", "a-pi-hub", "env"), "utf8"));
	} catch {
		return {};
	}
}

function firstNonEmpty(...values: (string | undefined)[]): string | undefined {
	return values.find((value) => value !== undefined && value !== "");
}
