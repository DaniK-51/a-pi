// Spanish catalog for pi.git.

import type { MessagesOf, Translation } from "@dani-k-51/a-pi-roam/v1";
import type { messages } from "@dani-k-51/a-pi-roam/v1/git";

export const catalog = {
	namespace: "pi.git",
	locale: "es",
	messages: {
		failed: (words: string) => `Error de Git: ${words}`,
		badRevision: "Este rango ya no forma parte de las revisiones del repositorio: actualiza.",
	} satisfies Partial<MessagesOf<typeof messages>>,
} satisfies Translation;
