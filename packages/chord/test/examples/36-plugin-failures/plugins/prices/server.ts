// The prices plugin's server facet: serves `Price`.

import { constant, defineFacet } from "@danik-51/chord";
import { Price } from "./contract.ts";

export default defineFacet((host) => host.serve(Price, () => ({ cents: constant(250) })));
