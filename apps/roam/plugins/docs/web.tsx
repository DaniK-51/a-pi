// The docs plugin on the page: its tools kind's page (`switchesPage`: its switches in Settings) and its texts.

import { defineFacet, Translations } from "@dani-k-51/a-pi-roam/v1";
import { CheckRow, DescriptionIcon } from "@dani-k-51/a-pi-roam/v1/web";
import { switchesPage } from "@dani-k-51/a-pi-roam/v1/web/harness";
import { DOCS_SWITCHES, DocsToolsKind } from "./contract.ts";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	switchesPage(self, DocsToolsKind, {
		makeRow: CheckRow,
		title: messages.message("kindTitle"),
		icon: DescriptionIcon,
		switches: DOCS_SWITCHES,
		note: messages.message("toolsNote"),
		hiddenLine: messages.message("toolsHidden"),
		labels: {
			list: { label: messages.message("toolList") },
			read: { label: messages.message("toolRead") },
		},
	});
});
