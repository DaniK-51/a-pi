// The prices plugin's server facet: serves `Price`.

import { constant, defineFacet } from "@dani-k-51/chord";
import { Price } from "./contract.ts";

export default defineFacet((host) => host.serve(Price, () => ({ cents: constant(250) })));
