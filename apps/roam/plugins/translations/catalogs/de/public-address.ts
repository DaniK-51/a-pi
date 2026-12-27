// German catalog for pi.public-address.

import type { MessagesOf, Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/public-address";

export const catalog = {
	namespace: "pi.public-address",
	locale: "de",
	messages: {
		kindTitle: "Öffentliche Adresse",
		tickRead: "Lesen",
		tickEdit: "Bearbeiten",
		help: "Die Hostnamen, unter denen dieses A-Pi außer localhost antwortet: der Name, den ein Reverse Proxy oder Tunnel an dieses A-Pi weiterleitet.",
		hosts: "Hostnamen",
		none: "Noch keine.",
		add: "Hinzufügen",
		current: "Diese Seite",
		change: (host: string) => `${host} ändern`,
		remove: (host: string) => `${host} entfernen`,
		removeTitle: (host: string) => `${host} entfernen?`,
		removeText: "Anfragen dafür werden danach abgelehnt.",
		removeHere:
			"Diese Seite nutzt ihn: Sie funktioniert nicht mehr, sobald er entfernt ist. Öffne das A-Pi über localhost oder einen anderen Hostnamen, um weiterzumachen.",
		removeAct: "Entfernen",
		editTitle: "Hostnamen ändern",
		editText: "Anfragen für den alten Namen werden danach abgelehnt.",
		editHere:
			"Diese Seite nutzt ihn: Sie funktioniert nicht mehr, sobald er sich ändert. Öffne das A-Pi unter dem neuen Namen, um weiterzumachen.",
		hostName: "Hostname",
		save: "Speichern",
		cancel: "Abbrechen",
		others: (hosts: string) => `Andere Plugins erlauben: ${hosts}.`,
		onlyLocal: "Anfragen an andere Hostnamen werden abgelehnt; localhost funktioniert immer.",
		notHost:
			"Kein Hostname: Buchstaben, Ziffern, Punkte und Bindestriche sowie ein Port nach einem Doppelpunkt (example.com:8443).",
		already: "Schon in der Liste.",
		signInElsewhere: "Auf einem anderen Gerät anmelden",
		offerHost:
			"Andere Geräte erreichen dieses A-Pi unter einem Hostnamen, den ein Reverse Proxy oder Tunnel an dieses A-Pi weiterleitet, sobald er hier eingetragen ist.",
		offerOpen: "Hostnamen hinzufügen",
		tooMany: "Höchstens 32 Hostnamen.",
	} satisfies MessagesOf<typeof messages>,
} satisfies Translation;
