// The agent kit's server facet (test code): a kit has no state of its own.

import { defineFacet } from "@dani-k-51/a-pi-roam/v1";
import { thingServer } from "@dani-k-51/a-pi-roam/v1/server";
import { KitKind } from "./contract.ts";

export default defineFacet((host) => thingServer(host, KitKind, { implement: () => ({}) }));
