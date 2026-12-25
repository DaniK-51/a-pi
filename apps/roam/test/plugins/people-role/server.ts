// The people-role plugin on the server (test code): a desk that answers nothing.

import { defineFacet } from "@danik-51/a-pi-roam/v1";
import { thingServer } from "@danik-51/a-pi-roam/v1/server";
import { DeskKind } from "./contract.ts";

export default defineFacet((host) => thingServer(host, DeskKind, { implement: () => ({}) }));
