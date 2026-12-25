// The team plugin's words for an answer it can't have: the host's own where it gave some, else the base's
// `NotAvailable` (the words every host draws), so each of the plugin's places says it alike.

import { NotAvailable } from "@earendil-works/a-pi-roam/v1/web";
import { Text } from "@earendil-works/elanor-react";

/** An unavailable answer: `why` where the host gave it, else the base's Not available. */
export function Unavailable({ why }: { readonly why: string | undefined }) {
	return why === undefined ? <NotAvailable /> : <Text>{why}</Text>;
}
