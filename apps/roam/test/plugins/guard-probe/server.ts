// The guard probe on the server: a guard that answers nothing.

import { defineFacet } from "@dani-k-51/a-pi-roam/v1";
import { thingServer } from "@dani-k-51/a-pi-roam/v1/server";
import { GuardKind } from "./contract.ts";

export default defineFacet((host) => thingServer(host, GuardKind, { implement: () => ({}) }));
