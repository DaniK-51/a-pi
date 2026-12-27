/**
 * The hub action table: everything an external controller can do to the session, mirroring what
 * a human does in the TUI (send a prompt, steer, follow up, abort, compact, rename, switch
 * model/thinking/tools, manage sessions, read state/transcript). Every action answers a plain
 * `{ok: true, ...}` / `{ok: false, error}` result; nothing here throws.
 */

import { closeSync, existsSync, openSync, readSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import type { ThinkingLevel } from "@danik-51/a-pi-agent-core";
import type { Model } from "@danik-51/a-pi-ai";
import type { ExtensionAPI, ExtensionContext } from "../../core/extensions/types.ts";
import type { SessionOpOutcome, SessionOps } from "./session-ops.ts";
import { type SpokeState, summarizeEntry } from "./wire.ts";

/** Thinking levels accepted by `set_thinking`: the `ThinkingLevel` values. */
const THINKING_LEVELS: readonly ThinkingLevel[] = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];

/**
 * The extension API cannot intercept or answer `ctx.ui.*` dialogs: only the notification-only
 * `ui_prompt_start`/`ui_prompt_end` events are observable. `ui_response` says so honestly.
 */
export const UI_INTERCEPT_ERROR =
	"pi extension API cannot intercept or answer ctx.ui dialogs in TUI mode: extensions cannot " +
	"override ctx.ui or inject a response into another extension's dialog. Only notification-only " +
	"ui_prompt_start/ui_prompt_end events (kind, title) are observable.";

export interface SpokeActionDeps {
	pi: ExtensionAPI;
	/** The current extension context, captured from event handlers. */
	getCtx: () => ExtensionContext | undefined;
	sessionOps: SessionOps;
	/** Push a fresh state snapshot to the hub after a visible change. */
	pushState: () => void;
}

export class SpokeActions {
	private readonly deps: SpokeActionDeps;
	/** Model set through `set_model` or observed in `model_select`, `provider/id` form. */
	private modelOverride: string | null = null;
	/** Session id after a session operation, when no context reports one. */
	private sessionId: string | null = null;

	constructor(deps: SpokeActionDeps) {
		this.deps = deps;
	}

	/** Track the model reported by `set_model` and `model_select`/`session_start` events. */
	noteModel(model: Model<any> | undefined): void {
		if (model) this.modelOverride = formatModel(model);
	}

	/** Session id for registration: the context's, else the last one a session op produced. */
	currentSessionId(): string {
		const fromContext = this.deps.getCtx()?.sessionManager.getSessionId();
		return fromContext ?? this.sessionId ?? `pid-${process.pid}`;
	}

	snapshotState(): SpokeState {
		const { pi, getCtx } = this.deps;
		const ctx = getCtx();
		const manager = ctx?.sessionManager;
		return {
			idle: ctx?.isIdle() ?? null,
			pending: ctx?.hasPendingMessages() ?? null,
			model: this.modelOverride ?? formatModel(ctx?.model),
			thinkingLevel: pi.getThinkingLevel(),
			usage: ctx?.getContextUsage() ?? null,
			sessionId: manager?.getSessionId() ?? this.sessionId,
			sessionName: manager?.getSessionName() ?? null,
			sessionFile: manager?.getSessionFile() ?? null,
			cwd: manager?.getCwd() ?? process.cwd(),
		};
	}

	/** Run one hub action and return its result object. Never throws. */
	async run(action: string, params: Record<string, unknown>): Promise<Record<string, unknown>> {
		try {
			return await this.runChecked(action, params);
		} catch (error) {
			return { ok: false, error: error instanceof Error ? error.message : String(error) };
		}
	}

	private async runChecked(action: string, p: Record<string, unknown>): Promise<Record<string, unknown>> {
		const { pi, getCtx, sessionOps, pushState } = this.deps;
		const ctx = getCtx();
		switch (action) {
			// --- input ---
			case "message": {
				const text = p.text ?? p.message;
				if (!nonEmptyString(text)) return { ok: false, error: "text must be a non-empty string" };
				pi.sendUserMessage(text);
				return { ok: true };
			}
			case "steer": {
				const text = p.text ?? p.message;
				if (!nonEmptyString(text)) return { ok: false, error: "text must be a non-empty string" };
				pi.sendMessage(
					{ customType: "pi-spoke", content: text, display: true },
					{ deliverAs: "steer", triggerTurn: true },
				);
				return { ok: true };
			}
			case "follow_up": {
				const text = p.text ?? p.message;
				if (!nonEmptyString(text)) return { ok: false, error: "text must be a non-empty string" };
				pi.sendMessage(
					{ customType: "pi-spoke", content: text, display: true },
					{ deliverAs: "followUp", triggerTurn: true },
				);
				return { ok: true };
			}
			case "command": {
				const command = p.command;
				if (!nonEmptyString(command)) return { ok: false, error: "command must be a non-empty string" };
				pi.sendUserMessage(command, { expandPromptTemplates: true });
				return { ok: true };
			}
			// --- control ---
			case "abort": {
				if (!ctx) return { ok: false, error: "abort not available" };
				ctx.abort();
				return { ok: true };
			}
			case "compact": {
				if (!ctx) return { ok: false, error: "compact not available" };
				ctx.compact();
				return { ok: true };
			}
			case "set_name": {
				const name = p.name;
				if (!nonEmptyString(name, 200))
					return { ok: false, error: "name must be a non-empty string (<=200 chars)" };
				pi.setSessionName(name);
				pushState();
				return { ok: true };
			}
			case "set_model": {
				const requested = p.model;
				if (!nonEmptyString(requested, 200)) return { ok: false, error: "model must be a non-empty string" };
				const registry = ctx?.modelRegistry;
				if (!registry) return { ok: false, error: "model registry not available" };
				const model = resolveModel(registry, requested.trim(), ctx?.model);
				if (!model) return { ok: false, error: `unknown model: ${requested}` };
				const applied = await pi.setModel(model);
				if (!applied) {
					return {
						ok: false,
						error: `setModel returned false for ${formatModel(model)} (authentication not configured?)`,
					};
				}
				this.modelOverride = formatModel(model);
				pushState();
				return { ok: true, model: formatModel(model) };
			}
			case "set_thinking": {
				const level = p.level;
				if (!isThinkingLevel(level)) {
					return { ok: false, error: `invalid thinking level; allowed: ${THINKING_LEVELS.join(", ")}` };
				}
				pi.setThinkingLevel(level);
				pushState();
				return { ok: true, level: pi.getThinkingLevel() };
			}
			case "set_tools": {
				const tools = p.tools;
				if (!isStringArray(tools)) {
					return { ok: false, error: "tools must be an array of non-empty strings" };
				}
				pi.setActiveTools(tools);
				return { ok: true, tools };
			}
			// --- sessions (through the internal command: only a command ctx has session control) ---
			case "new_session": {
				const parentSession = p.parentSession ?? nestedParentSession(p.options);
				const params: Record<string, unknown> = {};
				if (parentSession !== undefined) {
					if (!nonEmptyString(parentSession, 4096))
						return { ok: false, error: "parentSession must be a non-empty string" };
					params.parentSession = parentSession;
				}
				return this.runSessionOp(sessionOps, "new_session", params);
			}
			case "switch_session": {
				const path = p.path;
				if (!nonEmptyString(path, 4096)) return { ok: false, error: "path must be a non-empty string" };
				const trimmed = path.trim();
				// Preflights: a failed switchSession in TUI goes to pi's fatal handler (process.exit),
				// and a missing session cwd opens a TUI dialog no hub can answer.
				if (!isExistingFile(trimmed)) return { ok: false, error: `session file not found: ${trimmed}` };
				const sessionCwd = readSessionHeaderCwd(trimmed);
				if (sessionCwd && !existsSync(resolveLocalPath(sessionCwd))) {
					return { ok: false, error: `session cwd does not exist: ${sessionCwd}` };
				}
				return this.runSessionOp(sessionOps, "switch_session", { path: trimmed });
			}
			case "fork": {
				const entryId = p.entryId;
				if (!nonEmptyString(entryId)) return { ok: false, error: "entryId must be a non-empty string" };
				const rawPosition = p.position ?? nestedPosition(p.options);
				if (rawPosition !== undefined && rawPosition !== "before" && rawPosition !== "at") {
					return { ok: false, error: 'position must be "before" or "at"' };
				}
				const position = rawPosition ?? "before";
				const manager = ctx?.sessionManager;
				if (!manager) return { ok: false, error: "no active session context" };
				// Preflight: an invalid fork throws in runtimeHost.fork, a fatal exit in pi.
				const entry = manager.getEntry(entryId);
				if (!entry) return { ok: false, error: `unknown entryId: ${entryId}` };
				if (position === "before" && (entry.type !== "message" || entry.message.role !== "user")) {
					return { ok: false, error: 'entryId must reference a user message when position is "before"' };
				}
				const sessionFile = manager.getSessionFile();
				if (sessionFile && !isExistingFile(sessionFile)) {
					return { ok: false, error: "this session has not been saved yet: send a message before forking" };
				}
				const params: Record<string, unknown> = { entryId };
				if (rawPosition !== undefined) params.position = rawPosition;
				return this.runSessionOp(sessionOps, "fork", params);
			}
			// --- answering ctx.ui.* from outside (honestly: the extension API cannot) ---
			case "ui_response":
				return { ok: false, code: "ui_interception_unsupported", error: UI_INTERCEPT_ERROR };
			// --- sensors ---
			case "get_state":
				return { ok: true, state: this.snapshotState() };
			case "get_usage":
				return { ok: true, usage: ctx?.getContextUsage() ?? null };
			case "get_messages": {
				const entries = ctx?.sessionManager.buildContextEntries() ?? [];
				return { ok: true, count: entries.length, entries: entries.map(summarizeEntry) };
			}
			default:
				return { ok: false, error: `unknown action: ${action}` };
		}
	}

	private async runSessionOp(
		sessionOps: SessionOps,
		op: "new_session" | "switch_session" | "fork",
		params: Record<string, unknown>,
	): Promise<Record<string, unknown>> {
		const outcome: SessionOpOutcome = await sessionOps.run(op, params);
		if (outcome.ok && outcome.session.sessionId) this.sessionId = outcome.session.sessionId;
		return outcome.ok
			? { ok: true, result: outcome.result, session: outcome.session }
			: { ok: false, error: outcome.error };
	}
}

function isThinkingLevel(value: unknown): value is ThinkingLevel {
	return THINKING_LEVELS.some((level) => level === value);
}

function formatModel(model: Model<any> | undefined): string | null {
	if (!model) return null;
	return model.provider ? `${model.provider}/${model.id}` : model.id;
}

/** Resolve a requested model `provider/id` or plain id against the registry. */
function resolveModel(
	registry: ExtensionContext["modelRegistry"],
	requested: string,
	current: Model<any> | undefined,
): Model<any> | undefined {
	const slash = requested.indexOf("/");
	if (slash > 0) {
		const found = registry.find(requested.slice(0, slash), requested.slice(slash + 1));
		if (found) return found;
	}
	const matches = registry.getAll().filter((m) => m.id === requested || `${m.provider}/${m.id}` === requested);
	if (matches.length === 0) return undefined;
	return matches.find((m) => m.provider === current?.provider) ?? matches[0];
}

function nestedParentSession(options: unknown): unknown {
	if (options && typeof options === "object" && !Array.isArray(options)) {
		return (options as { parentSession?: unknown }).parentSession;
	}
	return undefined;
}

function nestedPosition(options: unknown): unknown {
	if (options && typeof options === "object" && !Array.isArray(options)) {
		return (options as { position?: unknown }).position;
	}
	return undefined;
}

function nonEmptyString(value: unknown, max = 200000): value is string {
	return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => nonEmptyString(item));
}

// The path helpers mirror pi's path normalization (utils/paths.ts): `~/`, `file://`, and
// relative paths against process.cwd().
function resolveLocalPath(input: string): string {
	let p = input;
	if (p === "~") p = homedir();
	else if (p.startsWith("~/")) p = join(homedir(), p.slice(2));
	else if (p.startsWith("file://")) {
		try {
			p = fileURLToPath(p);
		} catch {
			return input;
		}
	}
	return isAbsolute(p) ? resolvePath(p) : resolvePath(process.cwd(), p);
}

function isExistingFile(input: string): boolean {
	try {
		const p = resolveLocalPath(input);
		return existsSync(p) && statSync(p).isFile();
	} catch {
		return false;
	}
}

/** The cwd from a session file's header line; null when the file cannot be read or parsed. */
function readSessionHeaderCwd(input: string): string | null {
	let fd: number | null = null;
	try {
		fd = openSync(resolveLocalPath(input), "r");
		const buf = Buffer.alloc(8192);
		const bytes = readSync(fd, buf, 0, buf.length, 0);
		if (bytes <= 0) return null;
		const text = buf.subarray(0, bytes).toString("utf8");
		const nl = text.indexOf("\n");
		const line = nl === -1 ? text : text.slice(0, nl);
		const header = JSON.parse(line) as { type?: unknown; cwd?: unknown };
		if (header.type !== "session") return null;
		return typeof header.cwd === "string" && header.cwd.length > 0 ? header.cwd : null;
	} catch {
		return null;
	} finally {
		if (fd !== null) {
			try {
				closeSync(fd);
			} catch {
				/* ignore */
			}
		}
	}
}
