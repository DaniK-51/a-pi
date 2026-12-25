// The mention kind probe on the server: every card's title is "A card"; a pin has nothing.

import { constant, defineFacet } from "@dani-k-51/a-pi-roam/v1";
import { thingServer } from "@dani-k-51/a-pi-roam/v1/server";
import { CardKind, PinKind } from "./contract.ts";

export default defineFacet((host) => {
	thingServer(host, CardKind, { implement: () => ({ title: () => constant("A card") }) });
	thingServer(host, PinKind, { implement: () => ({}) });
});
