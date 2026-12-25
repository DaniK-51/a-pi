// The locked machine's page facet (test code): its kind registered on the page.

import { defineFacet } from "@dani-k-51/a-pi-roam/v1";
import { thingPage } from "@dani-k-51/a-pi-roam/v1/web";
import { Vault } from "./contract.ts";

export default defineFacet((_host, self) => {
	thingPage(self, Vault);
});
