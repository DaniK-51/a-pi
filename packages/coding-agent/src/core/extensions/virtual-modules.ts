import * as bundledPiAgentCore from "@earendil-works/a-pi-agent-core";
import * as bundledPiAiModels from "@earendil-works/a-pi-ai/models";
import * as bundledPiAiOauth from "@earendil-works/a-pi-ai/oauth";
import * as bundledPiAiProviders from "@earendil-works/a-pi-ai/providers/all";
import * as bundledPiTui from "@earendil-works/a-pi-tui";
import * as bundledTypebox from "typebox";
import * as bundledTypeboxCompile from "typebox/compile";
import * as bundledTypeboxValue from "typebox/value";
// This import is safe because loader.ts exports are not re-exported from index.ts.
// Extensions can therefore import from @earendil-works/a-pi-coding-agent.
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
	"@earendil-works/a-pi-agent-core": bundledPiAgentCore,
	"@earendil-works/a-pi-tui": bundledPiTui,
	// Extensions resolve the a-pi-ai root to the compat entrypoint (a strict
	// superset of the core entrypoint) plus TypeBox's Type, Static and TSchema:
	// existing extensions using the old global API and a-pi-ai's former TypeBox
	// re-exports keep working.
	"@earendil-works/a-pi-ai": bundledPiAiExtensionView,
	"@earendil-works/a-pi-ai/compat": bundledPiAiExtensionView,
	"@earendil-works/a-pi-ai/models": bundledPiAiModels,
	"@earendil-works/a-pi-ai/oauth": bundledPiAiOauth,
	"@earendil-works/a-pi-ai/providers/all": bundledPiAiProviders,
	"@earendil-works/a-pi-coding-agent": bundledPiCodingAgent,
	"@mariozechner/a-pi-agent-core": bundledPiAgentCore,
	"@mariozechner/a-pi-tui": bundledPiTui,
	"@mariozechner/a-pi-ai": bundledPiAiExtensionView,
	"@mariozechner/a-pi-ai/compat": bundledPiAiExtensionView,
	"@mariozechner/a-pi-ai/models": bundledPiAiModels,
	"@mariozechner/a-pi-ai/oauth": bundledPiAiOauth,
	"@mariozechner/a-pi-ai/providers/all": bundledPiAiProviders,
	"@mariozechner/a-pi-coding-agent": bundledPiCodingAgent,
};
