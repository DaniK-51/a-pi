/**
 * Session wiring for spoke integration tests: a real AgentSessionRuntime (faux provider,
 * in-memory credentials) with the built-in spoke extension loaded, bound like the RPC mode
 * binds it (command context actions plus a rebind on session replacement), and a fake hub to
 * dial. dispose() emits `session_shutdown`, which closes the spoke links.
 */

import { existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, registerFauxProvider } from "@danik-51/a-pi-ai/compat";
import { vi } from "vitest";
import {
	type AgentSessionRuntime,
	type CreateAgentSessionRuntimeFactory,
	createAgentSessionFromServices,
	createAgentSessionRuntime,
	createAgentSessionServices,
} from "../src/core/agent-session-runtime.ts";
import { AuthStorage } from "../src/core/auth-storage.ts";
import type { ExtensionUIContext, InlineExtension } from "../src/core/extensions/types.ts";
import { ModelRuntime } from "../src/core/model-runtime.ts";
import { SessionManager } from "../src/core/session-manager.ts";
import spokeExtension from "../src/extensions/spoke/index.ts";
import { type Theme, theme } from "../src/modes/interactive/theme/theme.ts";
import { type FakeHub, startFakeHub } from "./spoke-test-hub.ts";
import { allowNetwork } from "./test-network-env.ts";

/** The environment contract names: neutralized so ambient values (this repo runs sessions as
 * spokes) cannot leak into a test, then set per test. */
export const CONTRACT_ENV = [
	"A_PI_SPOKE",
	"A_PI_HUB_URL",
	"A_PI_HUB_TOKEN",
	"A_PI_SPOKE_NAME",
	"PIHUB_URL",
	"PI_SPOKE_TOKEN",
	"PI_SPOKE_NAME",
];

/** Stub the whole environment contract to unset, so ambient values cannot leak into a test. */
export function neutralizeContractEnv(): void {
	for (const name of CONTRACT_ENV) vi.stubEnv(name, undefined);
}

/** A no-op UI context like the runner's, so `ui_prompt_*` events fire around dialogs; `setStatus`
 * calls are recorded for footer status assertions. */
function testUiContext(statuses: Array<[string, string | undefined]>): ExtensionUIContext {
	return {
		select: async () => undefined,
		confirm: async () => false,
		input: async () => undefined,
		notify: () => {},
		onTerminalInput: () => () => {},
		setStatus: (key, text) => {
			statuses.push([key, text]);
		},
		setWorkingMessage: () => {},
		setWorkingVisible: () => {},
		setWorkingIndicator: () => {},
		setHiddenThinkingLabel: () => {},
		setWidget: () => {},
		setFooter: () => {},
		setHeader: () => {},
		setTitle: () => {},
		// The dialog methods never resolve to a value here, mirroring the runner's noOpUIContext.
		custom: async () => undefined as never,
		pasteToEditor: () => {},
		setEditorText: () => {},
		getEditorText: () => "",
		editor: async () => undefined,
		addAutocompleteProvider: () => {},
		setEditorComponent: () => {},
		getEditorComponent: () => undefined,
		get theme(): Theme {
			return theme;
		},
		getAllThemes: () => [],
		getTheme: () => undefined,
		setTheme: () => ({ success: false, error: "UI not available" }),
		getToolsExpanded: () => false,
		setToolsExpanded: () => {},
	};
}

export interface SpokeTestSession {
	hub: FakeHub;
	runtimeHost: AgentSessionRuntime;
	/** Extension errors the session reported, for assertions on silent failures. */
	extensionErrors: string[];
	/** The `setStatus` calls the extensions made (`[key, text]`, `text` undefined clears), in order. */
	statuses: Array<[string, string | undefined]>;
	/** The next `register` frame the hub receives (including those already in). */
	waitRegistered(index: number): Promise<Record<string, unknown>>;
	cleanup(): Promise<void>;
}

export interface SpokeTestSessionOptions {
	/** Reuse a running fake hub (the new session's spoke re-registers on it). */
	hub?: FakeHub;
	/** Extra environment for the extension (stubbed for the test). */
	env?: Record<string, string>;
	/** Point the legacy `PIHUB_URL` name at the hub instead of `A_PI_HUB_URL`. */
	legacyNames?: boolean;
	/** Extra extension factories, e.g. a probe command. */
	extensionFactories?: InlineExtension[];
	/** Responses for the faux provider. Default: one "ok" reply per prompt. */
	responses?: string[];
}

export async function createSpokeTestSession(options: SpokeTestSessionOptions = {}): Promise<SpokeTestSession> {
	// The suite runs offline by default (PI_OFFLINE=1 in vitest.config.ts): a spoke test is a
	// local network test, and the factory reads the environment when it loads.
	allowNetwork();
	neutralizeContractEnv();
	for (const [name, value] of Object.entries(options.env ?? {})) vi.stubEnv(name, value);

	const hub = options.hub ?? (await startFakeHub());
	if (options.legacyNames) vi.stubEnv("PIHUB_URL", hub.url);
	else if (options.env?.A_PI_HUB_URL === undefined && options.env?.PIHUB_URL === undefined) {
		vi.stubEnv("A_PI_HUB_URL", hub.url);
	}

	const tempDir = join(tmpdir(), `pi-spoke-${Date.now()}-${Math.random().toString(36).slice(2)}`);
	mkdirSync(tempDir, { recursive: true });

	const faux = registerFauxProvider({ models: [{ id: "faux-1" }, { id: "faux-2" }] });
	faux.setResponses((options.responses ?? ["ok"]).map((text) => fauxAssistantMessage(text)));
	try {
		const authStorage = AuthStorage.inMemory();
		await authStorage.modify(faux.getModel().provider, async () => ({ type: "api_key", key: "faux-key" }));
		const modelRuntime = await ModelRuntime.create({
			credentials: authStorage,
			modelsPath: join(tempDir, "models.json"),
		});
		const model = faux.getModel();
		modelRuntime.registerProvider(model.provider, {
			baseUrl: model.baseUrl,
			api: model.api,
			models: faux.models.map((fauxModel) => ({
				id: fauxModel.id,
				name: fauxModel.name,
				api: fauxModel.api,
				reasoning: fauxModel.reasoning,
				input: fauxModel.input,
				cost: fauxModel.cost,
				contextWindow: fauxModel.contextWindow,
				maxTokens: fauxModel.maxTokens,
				baseUrl: fauxModel.baseUrl,
			})),
		});

		const runtimeOptions = {
			agentDir: tempDir,
			modelRuntime,
			model,
			resourceLoaderOptions: {
				extensionFactories: [spokeExtension, ...(options.extensionFactories ?? [])],
				noSkills: true,
				noPromptTemplates: true,
				noThemes: true,
			},
		};
		const createRuntime: CreateAgentSessionRuntimeFactory = async ({ cwd, sessionManager, sessionStartEvent }) => {
			const services = await createAgentSessionServices({ ...runtimeOptions, cwd });
			return {
				...(await createAgentSessionFromServices({ services, sessionManager, sessionStartEvent, model })),
				services,
				diagnostics: services.diagnostics,
			};
		};
		const runtimeHost = await createAgentSessionRuntime(createRuntime, {
			cwd: tempDir,
			agentDir: tempDir,
			sessionManager: SessionManager.create(tempDir),
		});
		const extensionErrors: string[] = [];
		const statuses: Array<[string, string | undefined]> = [];

		// Bind like the RPC mode: command context actions give extension commands session control,
		// and a replaced session rebinds so its session_start reaches the new extension instance.
		const bind = () =>
			runtimeHost.session.bindExtensions({
				uiContext: testUiContext(statuses),
				mode: "rpc",
				onError: (error) => {
					extensionErrors.push(`${error.extensionPath} ${error.event}: ${error.error}`);
				},
				commandContextActions: {
					waitForIdle: () => runtimeHost.session.waitForIdle(),
					newSession: (newSessionOptions) => runtimeHost.newSession(newSessionOptions),
					fork: async (entryId, forkOptions) => {
						const result = await runtimeHost.fork(entryId, forkOptions);
						return { cancelled: result.cancelled };
					},
					navigateTree: (targetId, navigateOptions) => runtimeHost.session.navigateTree(targetId, navigateOptions),
					switchSession: (sessionPath, switchOptions) => runtimeHost.switchSession(sessionPath, switchOptions),
					reload: () => runtimeHost.session.reload(),
				},
			});
		runtimeHost.setRebindSession(async () => {
			await bind();
		});
		await bind();

		return {
			hub,
			runtimeHost,
			extensionErrors,
			statuses,
			async waitRegistered(index) {
				return hub.waitFor(() => hub.registers[index], `register #${index + 1}`);
			},
			async cleanup() {
				await runtimeHost.dispose();
				faux.unregister();
				await hub.close();
				if (existsSync(tempDir)) rmSync(tempDir, { recursive: true, force: true });
			},
		};
	} catch (error) {
		// A setup failure must not leak the global faux registration or the hub's sockets
		// into the next test file of the shared worker.
		faux.unregister();
		await hub.close();
		if (existsSync(tempDir)) rmSync(tempDir, { recursive: true, force: true });
		throw error;
	}
}
