// The boot smoke's plugin (`test/boot.test.ts`), in a launched A-Pi's user root: the command `boot.document` makes a
// document in A-Pi by server code, as a plugin does (`makeThing`), and answers its id and A-Pi's. A-Pi's id is not offered to
// a plugin's server code before the roots' reader (`rootsOf`, ERNDL-1248), so the test reads it from the launched
// store and leaves it in the data directory's `boot-pi`.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { contribute, defineFacet, type PluginName, plugin, type WorkspaceId } from "@danik-51/a-pi-roam/v1";
import { DocumentKind } from "@danik-51/a-pi-roam/v1/markdown-documents";
import { makeThing, ServerCommands, ServerRuntime, Things } from "@danik-51/a-pi-roam/v1/server";

export default defineFacet((host) => {
	contribute(host, plugin("roam-test-boot").id("document"), (self) => {
		const runtime = self.registry(ServerRuntime);
		const things = self.get(Things, {});
		self.contribute(ServerCommands, {
			name: "boot.document",
			run: async (ctx) => {
				const pi = (await readFile(join(runtime.value.dataDir, "boot-pi"), "utf8")).trim();
				const { thing } = await makeThing(
					things,
					DocumentKind,
					{
						workspace: pi as WorkspaceId,
						name: "Boot",
						input: {},
						// Its own plugin name: the name the test server loads it by.
						by: { kind: "plugin", plugin: "roam-test-boot" as PluginName },
					},
					ctx,
				);
				return { pi, document: thing };
			},
		});
	});
});
