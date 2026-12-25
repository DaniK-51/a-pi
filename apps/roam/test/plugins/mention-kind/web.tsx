// The mention kind probe on the page: cards in the composer's "Things here", with their kind's title.

import { defineFacet, Translations } from "@danik-51/a-pi-roam/v1";
import { DescriptionIcon } from "@danik-51/a-pi-roam/v1/web";
import { thingMention } from "@danik-51/a-pi-roam/v1/web/mentions";
import { CardKind, messages } from "./contract.ts";

export default defineFacet((_host, self) => {
	thingMention(self, CardKind, { title: messages.message("cards"), icon: DescriptionIcon });
	self.contribute(Translations, messages.translations);
});
