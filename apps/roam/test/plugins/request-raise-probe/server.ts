// Registers the probe's Review form on the Things server.

import { defineFacet } from "@earendil-works/a-pi-roam/v1";
import { serveRequestTypes } from "@earendil-works/a-pi-roam/v1/server";
import { Review } from "./contract.ts";

export default defineFacet((_host, self) => serveRequestTypes(self, [Review]));
