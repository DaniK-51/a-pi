import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export const workspaceSourcePaths = {
	chordIndex: fileURLToPath(new URL("./packages/chord/src/index.ts", import.meta.url)),
	chordContext: fileURLToPath(new URL("./packages/chord/src/context/index.ts", import.meta.url)),
	chordDelta: fileURLToPath(new URL("./packages/chord/src/delta/index.ts", import.meta.url)),
	chordJson: fileURLToPath(new URL("./packages/chord/src/json.ts", import.meta.url)),
	chordWatch: fileURLToPath(new URL("./packages/chord/src/watch.ts", import.meta.url)),
	chordOutput: fileURLToPath(new URL("./packages/chord/src/output.ts", import.meta.url)),
	chordSqlite: fileURLToPath(new URL("./packages/chord/src/sqlite/index.ts", import.meta.url)),
	chordSqliteNode: fileURLToPath(new URL("./packages/chord/src/sqlite/node.ts", import.meta.url)),
	chordSqliteCloudflare: fileURLToPath(new URL("./packages/chord/src/sqlite/cloudflare.ts", import.meta.url)),
	chordTelemetrySqlite: fileURLToPath(new URL("./packages/chord/src/telemetry-sqlite/index.ts", import.meta.url)),
	chordHttp: fileURLToPath(new URL("./packages/chord/src/node/http/index.ts", import.meta.url)),
	chordWorkers: fileURLToPath(new URL("./packages/chord/src/node/workers/index.ts", import.meta.url)),
	chordPlugins: fileURLToPath(new URL("./packages/chord/src/node/plugins/index.ts", import.meta.url)),
	chordPluginsRuntime: fileURLToPath(new URL("./packages/chord/src/node/plugins/runtime.ts", import.meta.url)),
	chordWeb: fileURLToPath(new URL("./packages/chord/src/web/index.ts", import.meta.url)),
	chordSurfaces: fileURLToPath(new URL("./packages/chord/src/node/surfaces/index.ts", import.meta.url)),
	chordReact: fileURLToPath(new URL("./packages/chord/src/react/index.ts", import.meta.url)),
	chordTui: fileURLToPath(new URL("./packages/chord/src/tui/index.ts", import.meta.url)),
	chordTuiLauncher: fileURLToPath(new URL("./packages/chord/src/node/tui/index.ts", import.meta.url)),
	telemetryIndex: fileURLToPath(new URL("./packages/telemetry/src/index.ts", import.meta.url)),
	telemetryTesting: fileURLToPath(new URL("./packages/telemetry/src/testing/index.ts", import.meta.url)),
	mcpIndex: fileURLToPath(new URL("./packages/mcp/src/index.ts", import.meta.url)),
	mcpConfigSchema: fileURLToPath(new URL("./packages/mcp/src/config-schema.ts", import.meta.url)),
	mcpOAuth: fileURLToPath(new URL("./packages/mcp/src/oauth/index.ts", import.meta.url)),
	mcpTesting: fileURLToPath(new URL("./packages/mcp/src/testing/index.ts", import.meta.url)),
	aiIndex: fileURLToPath(new URL("./packages/ai/src/index.ts", import.meta.url)),
	aiCompat: fileURLToPath(new URL("./packages/ai/src/compat.ts", import.meta.url)),
	aiModels: fileURLToPath(new URL("./packages/ai/src/models.ts", import.meta.url)),
	aiOAuth: fileURLToPath(new URL("./packages/ai/src/oauth.ts", import.meta.url)),
	aiApi: fileURLToPath(new URL("./packages/ai/src/api", import.meta.url)),
	aiProviders: fileURLToPath(new URL("./packages/ai/src/providers", import.meta.url)),
	aiUtils: fileURLToPath(new URL("./packages/ai/src/utils", import.meta.url)),
	agentIndex: fileURLToPath(new URL("./packages/agent/src/index.ts", import.meta.url)),
	codemodeIndex: fileURLToPath(new URL("./packages/codemode/src/index.ts", import.meta.url)),
	codemodeDeclarations: fileURLToPath(new URL("./packages/codemode/src/declarations.ts", import.meta.url)),
	codemodeDiscovery: fileURLToPath(new URL("./packages/codemode/src/discovery.ts", import.meta.url)),
	codemodeSource: fileURLToPath(new URL("./packages/codemode/src/source.ts", import.meta.url)),
	codingAgentIndex: fileURLToPath(new URL("./packages/coding-agent/src/index.ts", import.meta.url)),
	tuiIndex: fileURLToPath(new URL("./packages/tui/src/index.ts", import.meta.url)),
} as const;

/**
 * The test files under `root` matching `include` that need a fresh module graph: those that mock modules
 * (`vi.mock`, `vi.doMock`), whose mocks a worker shared by several files (`isolate: false`) would keep for the files
 * after them, and those that say so in a line `// vitest: isolated (<why>)` (they rely on module state no other file
 * touched). They run isolated in a project of their own and the rest share workers; a file moves by itself.
 */
export function isolatedTestFiles(root: string, include: readonly string[]): string[] {
	return globSync([...include], { cwd: root, exclude: (file) => file.includes("node_modules") }).filter((file) =>
		/\bvi\.(?:mock|doMock)\(|^\/\/ vitest: isolated\b/m.test(readFileSync(`${root}/${file}`, "utf8")),
	);
}

/** The setup file that resets the process between test files sharing a worker (`vitest.shared-setup.ts`). */
export const SHARED_WORKER_SETUP = fileURLToPath(new URL("./vitest.shared-setup.ts", import.meta.url));

export default defineConfig({
	resolve: {
		alias: [
			{ find: /^@danik-51\/chord$/, replacement: workspaceSourcePaths.chordIndex },
			{ find: /^@danik-51\/chord\/context$/, replacement: workspaceSourcePaths.chordContext },
			{ find: /^@danik-51\/chord\/delta$/, replacement: workspaceSourcePaths.chordDelta },
			{ find: /^@danik-51\/chord\/json$/, replacement: workspaceSourcePaths.chordJson },
			{ find: /^@danik-51\/chord\/watch$/, replacement: workspaceSourcePaths.chordWatch },
			{ find: /^@danik-51\/chord\/output$/, replacement: workspaceSourcePaths.chordOutput },
			{ find: /^@danik-51\/chord\/sqlite$/, replacement: workspaceSourcePaths.chordSqlite },
			{ find: /^@danik-51\/chord\/sqlite\/node$/, replacement: workspaceSourcePaths.chordSqliteNode },
			{ find: /^@danik-51\/chord\/sqlite\/cloudflare$/, replacement: workspaceSourcePaths.chordSqliteCloudflare },
			{ find: /^@danik-51\/chord\/telemetry-sqlite$/, replacement: workspaceSourcePaths.chordTelemetrySqlite },
			{ find: /^@danik-51\/chord\/http$/, replacement: workspaceSourcePaths.chordHttp },
			{ find: /^@danik-51\/chord\/workers$/, replacement: workspaceSourcePaths.chordWorkers },
			{ find: /^@danik-51\/chord\/plugins$/, replacement: workspaceSourcePaths.chordPlugins },
			{ find: /^@danik-51\/chord\/plugins\/runtime$/, replacement: workspaceSourcePaths.chordPluginsRuntime },
			{ find: /^@danik-51\/chord\/web$/, replacement: workspaceSourcePaths.chordWeb },
			{ find: /^@danik-51\/chord\/surfaces$/, replacement: workspaceSourcePaths.chordSurfaces },
			{ find: /^@danik-51\/chord\/react$/, replacement: workspaceSourcePaths.chordReact },
			{ find: /^@danik-51\/chord\/tui$/, replacement: workspaceSourcePaths.chordTui },
			{ find: /^@danik-51\/chord\/tui\/launcher$/, replacement: workspaceSourcePaths.chordTuiLauncher },
			{ find: /^@danik-51\/a-pi-telemetry$/, replacement: workspaceSourcePaths.telemetryIndex },
			{ find: /^@danik-51\/a-pi-telemetry\/testing$/, replacement: workspaceSourcePaths.telemetryTesting },
			{ find: /^@danik-51\/a-pi-mcp$/, replacement: workspaceSourcePaths.mcpIndex },
			{ find: /^@danik-51\/a-pi-mcp\/config-schema$/, replacement: workspaceSourcePaths.mcpConfigSchema },
			{ find: /^@danik-51\/a-pi-mcp\/oauth$/, replacement: workspaceSourcePaths.mcpOAuth },
			{ find: /^@danik-51\/a-pi-mcp\/testing$/, replacement: workspaceSourcePaths.mcpTesting },
			{ find: /^@danik-51\/a-pi-ai$/, replacement: workspaceSourcePaths.aiIndex },
			{ find: /^@danik-51\/a-pi-ai\/compat$/, replacement: workspaceSourcePaths.aiCompat },
		{ find: /^@danik-51\/a-pi-ai\/models$/, replacement: workspaceSourcePaths.aiModels },
			{ find: /^@danik-51\/a-pi-ai\/oauth$/, replacement: workspaceSourcePaths.aiOAuth },
			{
				find: /^@danik-51\/a-pi-ai\/utils\/(.+)$/,
				replacement: `${workspaceSourcePaths.aiUtils}/$1.ts`,
			},
			{
				find: /^@danik-51\/a-pi-ai\/api\/(.+)$/,
				replacement: `${workspaceSourcePaths.aiApi}/$1.ts`,
			},
			{
				find: /^@danik-51\/a-pi-ai\/providers\/(.+)$/,
				replacement: `${workspaceSourcePaths.aiProviders}/$1.ts`,
			},
			{ find: /^@danik-51\/a-pi-agent-core$/, replacement: workspaceSourcePaths.agentIndex },
			{ find: /^@danik-51\/a-pi-codemode$/, replacement: workspaceSourcePaths.codemodeIndex },
			{ find: /^@danik-51\/a-pi-codemode\/declarations$/, replacement: workspaceSourcePaths.codemodeDeclarations },
			{ find: /^@danik-51\/a-pi-codemode\/discovery$/, replacement: workspaceSourcePaths.codemodeDiscovery },
			{ find: /^@danik-51\/a-pi-codemode\/source$/, replacement: workspaceSourcePaths.codemodeSource },
			{ find: /^@danik-51\/a-pi-tui$/, replacement: workspaceSourcePaths.tuiIndex },
		],
	},
});
