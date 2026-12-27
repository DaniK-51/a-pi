// The base page's own texts (everything that reaches the page is a message): what it says signed out, in a browser too
// old for it, and when no plugin fills its root. The first two have no host and the third no chrome (whose plugins
// follow the reader's language), so they read the first catalog, English.

import { defineMessages } from "@danik-51/chord";

/** The page's messages, by key. */
export const messages = defineMessages("pi.page", {
	en: {
		signedOut: "Signed out",
		signInHere: "Open a sign-in link to use A-Pi here.",
		ownerLink: "On the computer A-Pi runs on, the command a-pi-roam login makes a new sign-in link.",
		tooOld: "This browser is too old for A-Pi Roam",
		updateBrowser: "Open A-Pi Roam in a current Chrome, Safari or Firefox, or update this browser.",
		noRoot: "A-Pi's page couldn't load its frame",
		noRootRepair:
			"On the computer A-Pi runs on, a-pi-roam status and the server's log say what failed. Fix it, run a-pi-roam apply, then reload this page.",
	},
});
