// What a component test does with its A-Pi's Radius in the test process (`radius-service.ts`, or another module starting
// its servers with a stand-in Radius for their gateway).

import { BACKGROUND_CONTEXT as context } from "@danik-51/a-pi-roam/v1";
import { caseServer } from "@danik-51/a-pi-roam/v1/testing";
import { signInRadius } from "./radius-stand-in.ts";

/** Signs the case's A-Pi in to its Radius, as its owner does on the command line. */
export async function radiusSignedIn(): Promise<void> {
	await signInRadius(caseServer().host, context);
}
