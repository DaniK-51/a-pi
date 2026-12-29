import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
	DEFAULT_RADIUS_GATEWAY,
	getRadiusClassifierModelsFromConfig,
	getRadiusImageModelsFromConfig,
	getRadiusModelsFromConfig,
	loadRadiusGatewayConfig,
} from "../../src/providers/radius-config.ts";
import type { ClassifierModel, ImageModel, Model } from "../../src/types.ts";
import {
	MODELS_DEV_DECISIONS_URL,
	MODELS_DEV_URL,
	type ModelsDevDecisionMetadata,
	type ModelsDevV2Catalog,
} from "./models-dev.ts";
import { fetchOpenRouterCatalog, type OpenRouterCatalog } from "./openrouter.ts";
import { type AiGatewayCatalog, fetchAiGatewayCatalog } from "./vercel-ai-gateway.ts";

export const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";

export interface RadiusCatalog {
	chat: Model<"pi-messages">[];
	images: ImageModel<"pi-image">[];
	classifiers: ClassifierModel<"pi-decision">[];
}

/** Everything fetched from upstream before the catalog is built. */
export interface CatalogSources {
	modelsDev: ModelsDevV2Catalog;
	modelsDevDecisions: Record<string, ModelsDevDecisionMetadata>;
	openRouter: OpenRouterCatalog;
	aiGateway: AiGatewayCatalog;
	/** Live NVIDIA NIM ids, keyed by both the raw and the normalized id. */
	nvidiaModelIds: Map<string, string>;
	radius: RadiusCatalog;
}

/** Where the generator gets its sources: the network (default), or recorded files. */
export interface CatalogSourcesLocation {
	/** Build from `<sourcesDir>/catalog-sources.json` and fetch nothing. */
	sourcesDir?: string | undefined;
	/** Record the fetched sources into `<snapshotDir>/catalog-sources.json`. */
	snapshotDir?: string | undefined;
}

/** The recorded sources file name inside a sources or snapshot directory. */
export const CATALOG_SOURCES_FILE = "catalog-sources.json";

/** CatalogSources as the recorded file's JSON: `nvidiaModelIds` is a Map, recorded as its entry list. */
interface RecordedCatalogSources extends Omit<CatalogSources, "nvidiaModelIds"> {
	nvidiaModelIds: [string, string][];
}

/** The sources serialized as the recorded file's content. */
export function serializeCatalogSources(sources: CatalogSources): string {
	const recorded: RecordedCatalogSources = { ...sources, nvidiaModelIds: [...sources.nvidiaModelIds] };
	return `${JSON.stringify(recorded, null, 2)}\n`;
}

/** The sources from the recorded file's content. */
export function deserializeCatalogSources(recorded: string): CatalogSources {
	const parsed = JSON.parse(recorded) as RecordedCatalogSources;
	return { ...parsed, nvidiaModelIds: new Map(parsed.nvidiaModelIds) };
}

/** The recorded sources in `dir`. A missing file is an error: generation needs every source, never a partial set. */
export function readCatalogSources(dir: string): CatalogSources {
	const path = join(dir, CATALOG_SOURCES_FILE);
	if (!existsSync(path)) {
		throw new Error(
			`${path} does not exist. Record it first: run \`node catalog/generate.ts --snapshot-dir ${dir}\` on a network that reaches the upstream catalogs.`,
		);
	}
	return deserializeCatalogSources(readFileSync(path, "utf8"));
}

/** Record `sources` into `dir/catalog-sources.json` for later offline generation. */
export function writeCatalogSources(dir: string, sources: CatalogSources): void {
	mkdirSync(dir, { recursive: true });
	writeFileSync(join(dir, CATALOG_SOURCES_FILE), serializeCatalogSources(sources));
}

async function fetchJson<T>(url: string, label: string): Promise<T> {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${label} returned ${response.status}`);
	return (await response.json()) as T;
}

export function normalizeNvidiaModelId(modelId: string): string {
	return modelId.toLowerCase().replaceAll("_", ".");
}

async function fetchNvidiaModelIds(): Promise<Map<string, string>> {
	const data = await fetchJson<{ data?: { id: string }[] }>(`${NVIDIA_BASE_URL}/models`, "NVIDIA NIM API");
	const modelIds = new Map<string, string>();
	for (const model of data.data ?? []) {
		modelIds.set(model.id, model.id);
		modelIds.set(normalizeNvidiaModelId(model.id), model.id);
	}
	return modelIds;
}

export async function fetchRadiusCatalog(): Promise<RadiusCatalog> {
	const config = await loadRadiusGatewayConfig(DEFAULT_RADIUS_GATEWAY);
	const chat = getRadiusModelsFromConfig("radius", config);
	if (chat.length === 0) throw new Error("Radius API returned no models");
	return {
		chat,
		images: getRadiusImageModelsFromConfig("radius", config),
		classifiers: getRadiusClassifierModelsFromConfig("radius", config),
	};
}

/**
 * Load every upstream source. With `location.sourcesDir` the recorded file is read and nothing is fetched; with
 * `location.snapshotDir` the fetched sources are recorded. In strict mode any fetch failure aborts generation;
 * otherwise a failed source contributes nothing.
 */
export async function loadCatalogSources(
	strict: boolean,
	location: CatalogSourcesLocation = {},
): Promise<CatalogSources> {
	if (location.sourcesDir) {
		if (location.snapshotDir) {
			throw new Error(
				"CATALOG_SOURCES_DIR reads recorded sources; unset it to fetch and record them with --snapshot-dir",
			);
		}
		console.log(`Reading catalog sources from ${join(location.sourcesDir, CATALOG_SOURCES_FILE)}...`);
		return readCatalogSources(location.sourcesDir);
	}

	async function load<T>(label: string, fetcher: () => Promise<T>, fallback: T): Promise<T> {
		try {
			console.log(`Fetching ${label}...`);
			return await fetcher();
		} catch (error) {
			console.error(`Failed to fetch ${label}:`, error);
			if (strict) throw error;
			return fallback;
		}
	}

	const modelsDev = await load(
		"models.dev catalog",
		() => fetchJson<ModelsDevV2Catalog>(MODELS_DEV_URL, "models.dev API"),
		{},
	);
	const modelsDevDecisions = await load(
		"models.dev decision models",
		() => fetchJson<Record<string, ModelsDevDecisionMetadata>>(MODELS_DEV_DECISIONS_URL, "models.dev decision API"),
		{},
	);
	const nvidiaModelIds = modelsDev.nvidia?.models
		? await load("NVIDIA NIM models", fetchNvidiaModelIds, new Map<string, string>())
		: new Map<string, string>();
	const openRouter = await load("OpenRouter models", fetchOpenRouterCatalog, {
		chat: [],
		images: [],
		classifiers: [],
	});
	if (strict && openRouter.images.length === 0) throw new Error("OpenRouter API returned no usable image models");
	const aiGateway = await load("Vercel AI Gateway models", fetchAiGatewayCatalog, { chat: [], classifiers: [] });
	const radius = await load("Radius models", fetchRadiusCatalog, {
		chat: [],
		images: [],
		classifiers: [],
	});

	const sources: CatalogSources = { modelsDev, modelsDevDecisions, openRouter, aiGateway, nvidiaModelIds, radius };
	if (location.snapshotDir) {
		writeCatalogSources(location.snapshotDir, sources);
		console.log(`Recorded catalog sources in ${join(location.snapshotDir, CATALOG_SOURCES_FILE)}`);
	}
	return sources;
}
