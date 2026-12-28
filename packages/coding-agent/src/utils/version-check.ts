/**
 * Version checks for A-Pi itself: the latest release of `DaniK-51/a-pi`, so update
 * notifications and `a-pi update` always target our distribution and never upstream pi.
 *
 * GitHub Releases is the primary source because it carries the release note shown in the TUI;
 * the npm registry is the fallback for networks where the GitHub API is unreachable or rate
 * limited, and because that registry is what `a-pi update self` installs from. Offline mode
 * (`PI_OFFLINE`) skips all requests.
 */

import { compare, valid } from "semver";
import { fetchWithRetry } from "./management-http.ts";
import { getPiUserAgent } from "./pi-user-agent.ts";

const GITHUB_LATEST_RELEASE_URL = "https://api.github.com/repos/DaniK-51/a-pi/releases/latest";
const NPM_LATEST_VERSION_URL = "https://registry.npmjs.org/@danik-51/a-pi-coding-agent/latest";
const DEFAULT_VERSION_CHECK_TIMEOUT_MS = 10000;

export interface LatestRelease {
	version: string;
	note?: string;
}

/** What one version source answered: a release, nothing usable, or a network error. */
type SourceOutcome =
	| { kind: "release"; release: LatestRelease }
	| { kind: "unavailable" }
	| { kind: "error"; error: unknown };

/** Include useful errno details hidden behind Node's generic "fetch failed" error. */
export function formatVersionCheckError(error: unknown): string {
	const rootMessage = error instanceof Error && error.message ? error.message : String(error);
	const cause = error instanceof Error ? error.cause : undefined;
	const causes = cause instanceof AggregateError ? cause.errors : cause === undefined ? [] : [cause];
	const codes = causes
		.map((value) =>
			typeof value === "object" && value !== null && "code" in value && typeof value.code === "string"
				? value.code
				: undefined,
		)
		.filter((code): code is string => code !== undefined);

	if (codes.length > 0) return `${rootMessage} (${[...new Set(codes)].join(", ")})`;
	const causeMessage = causes.find(
		(value): value is Error => value instanceof Error && Boolean(value.message),
	)?.message;
	return causeMessage ? `${rootMessage} (cause: ${causeMessage})` : rootMessage;
}

export function comparePackageVersions(leftVersion: string, rightVersion: string): number | undefined {
	const left = valid(leftVersion.trim());
	const right = valid(rightVersion.trim());
	if (!left || !right) {
		return undefined;
	}
	return compare(left, right);
}

export function isNewerPackageVersion(candidateVersion: string, currentVersion: string): boolean {
	const comparison = comparePackageVersions(candidateVersion, currentVersion);
	if (comparison !== undefined) {
		return comparison > 0;
	}
	return candidateVersion.trim() !== currentVersion.trim();
}

/**
 * The latest A-Pi release: GitHub Releases first, the npm registry when GitHub has no usable
 * answer. Throws only when both sources had a network error, reporting the GitHub one.
 */
export async function getLatestRelease(
	currentVersion: string,
	options: { timeoutMs?: number; retry?: boolean } = {},
): Promise<LatestRelease | undefined> {
	if (process.env.PI_OFFLINE) return undefined;

	const github = await attemptSource(fetchGithubRelease(currentVersion, options));
	if (github.kind === "release") return github.release;
	const npm = await attemptSource(fetchNpmVersion(currentVersion, options));
	if (npm.kind === "release") return npm.release;
	if (github.kind === "error") throw github.error;
	if (npm.kind === "error") throw npm.error;
	return undefined;
}

export async function getLatestVersion(
	currentVersion: string,
	options: { timeoutMs?: number; retry?: boolean } = {},
): Promise<string | undefined> {
	return (await getLatestRelease(currentVersion, options))?.version;
}

export async function checkForNewVersion(currentVersion: string): Promise<LatestRelease | undefined> {
	if (process.env.PI_SKIP_VERSION_CHECK) return undefined;

	try {
		const latestRelease = await getLatestRelease(currentVersion);
		if (latestRelease && isNewerPackageVersion(latestRelease.version, currentVersion)) {
			return latestRelease;
		}
		return undefined;
	} catch {
		return undefined;
	}
}

async function attemptSource(source: Promise<SourceOutcome>): Promise<SourceOutcome> {
	try {
		return await source;
	} catch (error) {
		return { kind: "error", error };
	}
}

async function fetchGithubRelease(
	currentVersion: string,
	options: { timeoutMs?: number; retry?: boolean },
): Promise<SourceOutcome> {
	const response = await fetchWithRetry(
		GITHUB_LATEST_RELEASE_URL,
		{
			headers: {
				"User-Agent": getPiUserAgent(currentVersion),
				accept: "application/vnd.github+json",
			},
		},
		{
			maxRetries: options.retry ? 2 : 0,
			timeoutMs: options.timeoutMs ?? DEFAULT_VERSION_CHECK_TIMEOUT_MS,
		},
	);
	if (!response.ok) return { kind: "unavailable" };
	// Wire input from the GitHub API.
	const data = (await response.json()) as { tag_name?: unknown; body?: unknown };
	const version = typeof data.tag_name === "string" ? data.tag_name.trim().replace(/^v/, "") : "";
	if (!version) return { kind: "unavailable" };
	const note = typeof data.body === "string" && data.body.trim() ? data.body.trim() : undefined;
	return { kind: "release", release: { version, ...(note ? { note } : {}) } };
}

async function fetchNpmVersion(
	currentVersion: string,
	options: { timeoutMs?: number; retry?: boolean },
): Promise<SourceOutcome> {
	const response = await fetchWithRetry(
		NPM_LATEST_VERSION_URL,
		{
			headers: {
				"User-Agent": getPiUserAgent(currentVersion),
				accept: "application/json",
			},
		},
		{
			maxRetries: options.retry ? 2 : 0,
			timeoutMs: options.timeoutMs ?? DEFAULT_VERSION_CHECK_TIMEOUT_MS,
		},
	);
	if (!response.ok) return { kind: "unavailable" };
	// Wire input from the npm registry.
	const data = (await response.json()) as { version?: unknown };
	const version = typeof data.version === "string" ? data.version.trim() : "";
	if (!version) return { kind: "unavailable" };
	return { kind: "release", release: { version } };
}
