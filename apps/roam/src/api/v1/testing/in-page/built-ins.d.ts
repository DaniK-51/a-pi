// The modules the component tests' bundle makes (`bundle.ts`): the page facets of the built-in plugins and of the plugin
// the test file is in, by plugin.
declare module "a-pi-roam-test:built-ins" {
	import type { PiRoamPrincipal, PluginFacet } from "@earendil-works/a-pi-roam/v1";
	const facets: Readonly<Record<string, () => Promise<{ readonly default: PluginFacet<PiRoamPrincipal>["facet"] }>>>;
	export default facets;
}
declare module "a-pi-roam-test:own" {
	import type { PiRoamPrincipal, PluginFacet } from "@earendil-works/a-pi-roam/v1";
	/** By the plugin's folder. */
	const facets: Readonly<Record<string, () => Promise<{ readonly default: PluginFacet<PiRoamPrincipal>["facet"] }>>>;
	export default facets;
}
