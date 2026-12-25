// Spanish catalog for pi.preferences.

import type { MessagesOf, Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/preferences";

export const catalog = {
	namespace: "pi.preferences",
	locale: "es",
	messages: {
		saveFailed: "No se pudo guardar tu preferencia. Vuelve a intentarlo.",
	} satisfies Partial<MessagesOf<typeof messages>>,
} satisfies Translation;
