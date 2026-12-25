// The machine picker's probe on the server (test code): its box kind, always ready.

import { constant, defineFacet } from "@dani-k-51/a-pi-roam/v1";
import { thingServer } from "@dani-k-51/a-pi-roam/v1/server";
import { ProbeBox } from "./contract.ts";

export default defineFacet((host) => {
	thingServer(host, ProbeBox, {
		implement: () => ({ status: constant("ready" as const), label: () => constant("a box") }),
	});
});
