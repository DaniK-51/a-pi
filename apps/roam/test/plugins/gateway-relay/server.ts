// Another gateway's relay (as the Radius plugin is one): it knows the A-Pis whose ids start with `acme-` (`PiRelays`),
// each an A-Pi its sign-in lists, named by that id, and no other id.

import { contribute, defineFacet, plugin } from "@danik-51/a-pi-roam/v1";
import { PiRelays } from "@danik-51/a-pi-roam/v1/server";

/** The start of the ids of the A-Pis this relay knows. */
export const PREFIX = "acme-";

/** The maker of the plugin's names. */
const gatewayRelayPlugin = plugin("roam-test-gateway-relay");

export default defineFacet((host) => {
	contribute(host, gatewayRelayPlugin.id("relay"), (self) => {
		self.contribute(PiRelays, {
			lookUp: async (pi) =>
				pi.startsWith(PREFIX) ? { kind: "pi", relay: gatewayRelayPlugin.name, pi: { server: pi } } : undefined,
		});
	});
});
