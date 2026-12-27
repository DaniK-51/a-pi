// The page a browser lands on when it comes back to A-Pi from a sign-in page: Auth's callback and every other return a
// flow serves itself (an MCP server's loopback listener). It says A-Pi received the reply, not that it signed in: the
// flow's exchange of the code is still ahead and may fail. The provider's own words stay out.

import { oauthPageHtml } from "@danik-51/a-pi-roam/v1/server";

/** What a return page says: the reply arrived, or the sign-in couldn't finish (a denial, a stray or broken return). */
export type ReturnOutcome = "received" | "failed";

/** The return page for `outcome`, in a-pi-ai's OAuth page with A-Pi's logo. */
export function returnPageHtml(outcome: ReturnOutcome): string {
	return outcome === "received"
		? oauthPageHtml({
				title: "Signing in",
				heading: "Almost done",
				message: "A-Pi received the reply. You can close this tab and go back to A-Pi to finish signing in.",
			})
		: oauthPageHtml({
				title: "Signing in",
				heading: "Signing in didn’t finish",
				message: "A-Pi couldn’t finish signing in. Go back to A-Pi and try again.",
			});
}
