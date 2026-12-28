/**
 * Spoke environment contract: decides whether the built-in spoke runs and resolves its hub
 * connection settings from the environment.
 *
 * The hub starts sessions with `A_PI_HUB_URL` (ws://host:port/spoke), `A_PI_HUB_TOKEN`
 * (session-binding registration token), and `A_PI_SPOKE_NAME`. The legacy pi-spoke names
 * `PIHUB_URL`, `PI_SPOKE_TOKEN`, and `PI_SPOKE_NAME` are accepted as fallbacks; the new names
 * win whenever both are set. With no URL in the environment the spoke dials the default hub at
 * `ws://127.0.0.1:8788/spoke`, so a plain `a-pi` run is a spoke whenever a hub is there.
 *
 * Spoke is off when `A_PI_SPOKE` is one of `off`, `0`, `false`, `no` (any case), when the
 * resolved URL is empty (`A_PI_HUB_URL=""` is the per-run opt-out), or when `PI_OFFLINE` is set
 * (`--offline`): offline mode disables startup network operations for the whole CLI.
 */

/** Default hub endpoint when the environment names none. */
export const DEFAULT_HUB_URL = "ws://127.0.0.1:8788/spoke";

export type SpokeConfig =
	| { kind: "disabled"; reason: "disabled-by-env" | "offline" | "no-hub-url" }
	| { kind: "enabled"; hubUrl: string; token: string | undefined; name: string | undefined };

export type EnabledSpokeConfig = Extract<SpokeConfig, { kind: "enabled" }>;

const OFF_VALUES = new Set(["off", "0", "false", "no"]);

/**
 * Resolve the spoke configuration from an environment. Pure: the extension passes
 * `process.env`, tests pass plain objects.
 */
export function resolveSpokeConfig(env: Record<string, string | undefined>): SpokeConfig {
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
	// is an explicit opt-out rather than a fall-through to the legacy name.
	const rawUrl = env.A_PI_HUB_URL !== undefined ? env.A_PI_HUB_URL : env.PIHUB_URL;
	const hubUrl = rawUrl !== undefined ? rawUrl.trim() : DEFAULT_HUB_URL;
	if (hubUrl === "") {
		return { kind: "disabled", reason: "no-hub-url" };
	}
	return {
		kind: "enabled",
		hubUrl,
		token: firstNonEmpty(env.A_PI_HUB_TOKEN, env.PI_SPOKE_TOKEN),
		name: firstNonEmpty(env.A_PI_SPOKE_NAME, env.PI_SPOKE_NAME),
	};
}

function firstNonEmpty(primary: string | undefined, legacy: string | undefined): string | undefined {
	const value = primary !== undefined && primary !== "" ? primary : legacy;
	return value !== undefined && value !== "" ? value : undefined;
}
