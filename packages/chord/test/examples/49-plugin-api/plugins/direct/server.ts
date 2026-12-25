// A plugin importing Chord directly: refused, pointing to the app's API (which re-exports what plugins may use).

import { defineFacet } from "@danik-51/chord";

export default defineFacet(() => {});
