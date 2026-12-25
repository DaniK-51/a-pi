// French catalog for pi.git.

import type { MessagesOf, Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/git";

export const catalog = {
	namespace: "pi.git",
	locale: "fr",
	messages: {
		failed: (words: string) => `Échec de Git : ${words}`,
		badRevision: "Cette plage ne fait plus partie des révisions du dépôt : actualisez.",
	} satisfies Partial<MessagesOf<typeof messages>>,
} satisfies Translation;
