// The agent tools (target §6, §18): every kind that gives the agents a set of tools implements the agent tools
// interface, so a place's Settings shows them all under its one heading, "Agent tools"; and each is seeded in A-Pi, so
// every session gets its tools until a place hides or overrides it.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ContextToolsKind } from "@danik-51/a-pi-roam/v1/context";
import { PluginToolsKind } from "@danik-51/a-pi-roam/v1/control";
import { DocsToolsKind } from "@danik-51/a-pi-roam/v1/docs";
import { AgentTools, CodemodeKind, PlacesToolsKind } from "@danik-51/a-pi-roam/v1/harness";
import { ModelToolsKind } from "@danik-51/a-pi-roam/v1/model-tools";
import { PortsKind } from "@danik-51/a-pi-roam/v1/ports";
import { SubagentToolsKind } from "@danik-51/a-pi-roam/v1/subagents";
import { TerminalToolsKind } from "@danik-51/a-pi-roam/v1/terminals";
import { CodingToolsKind } from "@danik-51/a-pi-roam/v1/tools";
import { ReviewToolsKind } from "@danik-51/a-pi-roam/v1/vcs";

/** Every kind giving the agents a set of tools. */
const KINDS = [
	CodingToolsKind,
	ModelToolsKind,
	SubagentToolsKind,
	CodemodeKind,
	ContextToolsKind,
	PlacesToolsKind,
	DocsToolsKind,
	TerminalToolsKind,
	ReviewToolsKind,
	PluginToolsKind,
	PortsKind,
];

describe("the agent tools", () => {
	it("are every tools kind, each implementing the agent tools interface and overriding", () => {
		assert.deepEqual(
			KINDS.filter(({ info }) => info.interface?.name !== AgentTools.name || !info.override).map(({ name }) => name),
			[],
		);
	});

	it("are seeded in A-Pi", () => {
		assert.deepEqual(
			KINDS.filter(({ info }) => info.seed === undefined).map(({ name }) => name),
			[],
		);
	});
});
