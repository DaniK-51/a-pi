// The tour's Radius: the A-Pi's Radius thing, found among A-Pi's things and read (`useRadius`). The anywhere step and
// Share's tip read it.

import { idOf, type WorkspaceId } from "@danik-51/a-pi-roam/v1";
import { RadiusAccount } from "@danik-51/a-pi-roam/v1/radius";
import { type Held, type Read, useThing, useThings } from "@danik-51/a-pi-roam/v1/web";

/** The A-Pi's Radius thing reading `R`: loading, none (its plugin off), or held. */
export type RadiusHold<R extends Read<typeof RadiusAccount.contract>> =
	| { readonly kind: "loading" }
	| { readonly kind: "none" }
	| { readonly kind: "ready"; readonly held: Held<typeof RadiusAccount.contract, R> };

/** A-Pi `pi`'s Radius thing, reading `read` (see the file's head). */
export function useRadius<const R extends Read<typeof RadiusAccount.contract>>({
	pi,
	read,
}: {
	readonly pi: WorkspaceId;
	readonly read: R;
}): RadiusHold<R> {
	const listed = useThings(pi, { from: "here" });
	const id = listed.kind === "ready" ? listed.rows.map((row) => idOf(RadiusAccount, row)).find(Boolean) : undefined;
	const radius = useThing(RadiusAccount, pi, id, read);
	if (listed.kind === "loading" || (id !== undefined && radius.kind === "loading")) return { kind: "loading" };
	return radius.kind === "ready" ? { kind: "ready", held: radius.held } : { kind: "none" };
}
