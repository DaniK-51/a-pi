import * as bundledPiAgentCore from "@danik-51/a-pi-agent-core";
import * as bundledPiAiModels from "@danik-51/a-pi-ai/models";
import * as bundledPiAiOauth from "@danik-51/a-pi-ai/oauth";
import * as bundledPiAiProviders from "@danik-51/a-pi-ai/providers/all";
import * as bundledPiTui from "@danik-51/a-pi-tui";
import * as bundledTypebox from "typebox";
import * as bundledTypeboxCompile from "typebox/compile";
import * as bundledTypeboxValue from "typebox/value";
// This import is safe because loader.ts exports are not re-exported from index.ts.
// Extensions can therefore import from @danik-51/a-pi-coding-agent.
import * as bundledPiCodingAgent from "../../index.ts";
import * as bundledPiAiExtensionView from "./a-pi-ai-extension-view.ts";

/** Modules available to extensions in source and compiled binary runtimes. */
export const VIRTUAL_MODULES: Record<string, unknown> = {
	typebox: bundledTypebox,
	"typebox/compile": bundledTypeboxCompile,
	"typebox/value": bundledTypeboxValue,
	"@sinclair/typebox": bundledTypebox,
	"@sinclair/typebox/compile": bundledTypeboxCompile,
	"@sinclair/typebox/value": bundledTypeboxValue,
	"@danik-51/a-pi-agent-core": bundledPiAgentCore,
	"@danik-51/a-pi-tui": bundledPiTui,
	// Extensions resolve the a-pi-ai root to the compat entrypoint (a strict
	// superset of the core entrypoint) plus TypeBox's Type, Static and TSchema:
	// existing extensions using the old global API and a-pi-ai's former TypeBox
	// re-exports keep working.
	"@danik-51/a-pi-ai": bundledPiAiExtensionView,
	"@danik-51/a-pi-ai/compat": bundledPiAiExtensionView,
	"@danik-51/a-pi-ai/models": bundledPiAiModels,
	"@danik-51/a-pi-ai/oauth": bundledPiAiOauth,
	"@danik-51/a-pi-ai/providers/all": bundledPiAiProviders,
	"@danik-51/a-pi-coding-agent": bundledPiCodingAgent,
	"@earendil-works/pi-agent-core": bundledPiAgentCore,
	"@earendil-works/pi-tui": bundledPiTui,
	"@earendil-works/pi-ai": bundledPiAiExtensionView,
	"@earendil-works/pi-ai/compat": bundledPiAiExtensionView,
	"@earendil-works/pi-ai/models": bundledPiAiModels,
	"@earendil-works/pi-ai/oauth": bundledPiAiOauth,
	"@earendil-works/pi-ai/providers/all": bundledPiAiProviders,
	"@earendil-works/pi-coding-agent": bundledPiCodingAgent,
	"@mariozechner/pi-agent-core": bundledPiAgentCore,
	"@mariozechner/pi-tui": bundledPiTui,
	"@mariozechner/pi-ai": bundledPiAiExtensionView,
	"@mariozechner/pi-ai/compat": bundledPiAiExtensionView,
	"@mariozechner/pi-ai/models": bundledPiAiModels,
	"@mariozechner/pi-ai/oauth": bundledPiAiOauth,
	"@mariozechner/pi-ai/providers/all": bundledPiAiProviders,
	"@mariozechner/pi-coding-agent": bundledPiCodingAgent,
};
