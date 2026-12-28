// Catalog source recording and offline loading: CATALOG_SOURCES_DIR builds the model catalog from recorded sources,
// with no network access at all, so generation (and a release) does not depend on reaching the upstream catalogs.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	CATALOG_SOURCES_FILE,
	loadCatalogSources,
	readCatalogSources,
	writeCatalogSources,
} from "../catalog/sources/index.ts";

const tempDirs: string[] = [];

afterEach(() => {
	for (const dir of tempDirs.splice(0)) {
		rmSync(dir, { recursive: true, force: true });
	}
});

function tempDir(): string {
	const dir = mkdtempSync(join(tmpdir(), "pi-catalog-sources-"));
	tempDirs.push(dir);
	return dir;
}

const RADIUS_MODEL = {
	id: "radius-1",
	name: "Radius One",
	input: ["text"],
	cost: { input: 1, output: 2, cacheRead: 0, cacheWrite: 0 },
	contextWindow: 128000,
	reasoning: false,
	maxTokens: 4096,
};

/** Answers each upstream URL with the smallest payload its fetcher accepts; anything else is a bug. */
function stubUpstreamFetch(): void {
	vi.stubGlobal(
		"fetch",
		vi.fn(async (input: string | URL) => {
			const url = String(input);
			const respond = (payload: unknown) => ({ ok: true, json: async () => payload });
			if (url.startsWith("https://models.dev/experimental/")) return respond({});
			if (url.startsWith("https://models.dev/models.json")) return respond({});
			if (url.includes("openrouter.ai") && url.includes("output_modalities=image")) {
				return respond({
					data: [
						{
							id: "openrouter-image-1",
							name: "OpenRouter Image One",
							architecture: { output_modalities: ["image"], input_modalities: ["text"] },
						},
					],
				});
			}
			if (url.includes("openrouter.ai")) return respond({ data: [] });
			if (url.includes("ai-gateway.vercel.sh")) return respond({ data: [] });
			if (url.endsWith("/v1/config")) return respond({ baseUrl: "https://gw.example", models: [RADIUS_MODEL] });
			throw new Error(`the generator fetched ${url}; offline tests must not reach the network`);
		}),
	);
}

describe("catalog source snapshots", () => {
	it("records the fetched sources and later builds from them without fetching", async () => {
		const snapshotDir = tempDir();
		stubUpstreamFetch();
		const fetched = await loadCatalogSources(true, { snapshotDir });
		expect(fetched.openRouter.images.map((model) => model.id)).toEqual(["openrouter-image-1"]);
		expect(readCatalogSources(snapshotDir)).toEqual(fetched);

		const sourcesDir = tempDir();
		writeCatalogSources(sourcesDir, fetched);
		const fetchStub = vi.fn(async () => {
			throw new Error("the generator must not fetch when reading recorded sources");
		});
		vi.stubGlobal("fetch", fetchStub);
		const offline = await loadCatalogSources(true, { sourcesDir });
		expect(offline).toEqual(fetched);
		expect(offline.nvidiaModelIds).toEqual(new Map());
		expect(fetchStub).not.toHaveBeenCalled();
	});

	it("refuses a sources directory without the recorded file, and says how to record it", async () => {
		const sourcesDir = tempDir();

		await expect(loadCatalogSources(true, { sourcesDir })).rejects.toThrow(
			new RegExp(`${CATALOG_SOURCES_FILE} does not exist.*--snapshot-dir`),
		);
	});

	it("refuses to record while reading from recorded sources", async () => {
		const dir = tempDir();

		await expect(loadCatalogSources(true, { sourcesDir: dir, snapshotDir: dir })).rejects.toThrow(
			/unset it to fetch and record/,
		);
	});
});
