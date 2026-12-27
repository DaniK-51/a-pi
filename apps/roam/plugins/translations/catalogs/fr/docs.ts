// French catalog for pi.docs.

import type { MessagesOf, Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/docs";

export const catalog = {
	namespace: "pi.docs",
	locale: "fr",
	messages: {
		kindTitle: "Documentation",
		toolsNote: "Les agents peuvent consulter la documentation de A-Pi Roam et de ses plugins.",
		toolsHidden: "Désactivé ici : les agents d’ici et en dessous n’ont aucun outil de documentation.",
		toolList: "Lister les documents et leurs résumés",
		toolRead: "Lire les documents et leurs sections",
	} satisfies MessagesOf<typeof messages>,
} satisfies Translation;
