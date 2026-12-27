// German catalog for pi.radius.

import { formatNumber, formatTime, type MessagesOf, type Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/radius";

const MOMENT: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

export const catalog = {
	namespace: "pi.radius",
	locale: "de",
	messages: {
		plugin: "Radius",
		connectionTitle: "Verbindung",
		radiusMachine: "Radius-Rechner",
		tickManage: "Verwalten",
		tickEdit: "Bearbeiten",
		signedOutHint:
			"Melde dieses A-Pi bei Radius an, um kostenlos Rechner zu verbinden und den Fernzugriff zu nutzen. Du kannst auch kostenpflichtige Modelle und Werkzeuge aktivieren.",
		signIn: "Bei Radius anmelden",
		signingIn: "Wird bei Radius angemeldet…",
		signedInAs: "Angemeldet als",
		lastSignedInAs: "Zuletzt angemeldet als",
		sessionEnded: "Melde dich erneut bei Radius an: Deine Anmeldung ist abgelaufen.",
		otherAccount: "Das Radius-Konto hat sich geändert. Melde dich erneut an.",
		apiKey: "Melde dich per Browser oder Code an; ein API-Schlüssel kann hier nicht verwendet werden.",
		signInEnded: "Diese Anmeldung wurde schon verwendet oder ist abgelaufen. Melde dich erneut an.",
		otherGateway: "Radius hat sich für dieses A-Pi geändert. Melde dich erneut an.",
		signOut: "Von Radius abmelden",
		signOutTitle: "Dieses A-Pi von Radius abmelden?",
		signOutHint:
			"Radius-Modelle, -Werkzeuge, -Rechner und der Fernzugriff funktionieren erst wieder, wenn du dich erneut anmeldest. Modellanbieter mit eigener Anmeldung funktionieren weiter.",
		signOutConfirm: "Abmelden",
		turnOnRemote: "Fernzugriff einschalten",
		remoteDeviceOpen: "Öffne dieses A-Pi auf dem anderen Gerät in Radius und melde dich dort bei Radius an.",
		remoteAddressLabel: "Dieses A-Pi in Radius",
		remoteAddressQr: "Dieses A-Pi in Radius als QR-Code",
		profileLabel: "Radius",
		profileLinked: "Verknüpft",
		profileAccount: "Kontoeinstellungen",
		openSettings: "Global → Radius-Verbindung öffnen",
		cancel: "Abbrechen",
		userIn: (user: string, organization: string) => `${user} (${organization})`,
		details: "Details",
		copied: "Kopiert",
		copy: "Kopieren",
		copyCommand: "Befehl kopieren",
		ownerOnly: "Nur ein Eigentümer dieses A-Pi kann es bei Radius anmelden.",
		ownerOnlyMachines:
			"Nur ein Eigentümer dieses A-Pi kann Rechner bei Radius hinzufügen oder ändern, welche davon in A-Pi erscheinen.",
		notSignedIn:
			"Dieses A-Pi ist nicht bei Radius angemeldet. Ein Eigentümer meldet es unter Global → Radius-Verbindung an.",
		accountFailed:
			"Dein Radius-Konto hat den Zugriff dieses A-Pi abgelehnt. Melde dich unter Global → Radius-Verbindung erneut an.",
		unreachable: "Radius ist von diesem Rechner nicht erreichbar. Prüfe das Netzwerk.",
		radiusFailed: "Radius konnte das gerade nicht ausführen. Die Details zeigen, was Radius geantwortet hat.",
		machines: "Deine Rechner bei Radius",
		syncSwitch: "Meine Radius-Rechner in A-Pi anzeigen",
		syncHint:
			"Jeder Rechner erscheint automatisch in A-Pi und verschwindet, wenn er Radius verlässt. Ein in A-Pi gelöschter Rechner bleibt entfernt, bis du ihn hier wieder hinzufügst.",
		modelsAndTools: "Modelle und Werkzeuge",
		modelsSwitch: "Radius-Modelle zu A-Pi hinzufügen",
		modelsHint: "Fügt einen Modellanbieter hinzu, der die Radius-Anmeldung dieses A-Pi nutzt.",
		ownerOnlyModels: "Nur ein Eigentümer dieses A-Pi kann Radius-Modelle ein- oder ausschalten.",
		modelsTitle: "Modelle",
		modelsSignedIn: "Über Global → Radius-Verbindung angemeldet",
		modelsSignedOut: "Global → Radius-Verbindung braucht eine Anmeldung",
		modelsSignIn: "Radius-Modelle nutzen die Anmeldung dieses A-Pi: Melde es unter Global → Radius-Verbindung an.",
		modelsOff: "Die Radius-Modelle sind für dieses A-Pi ausgeschaltet.",
		accountPolicyApplying:
			"Die Geräterichtlinie für das Radius-Konto dieses A-Pi wird angewendet. Versuche es gleich erneut.",
		modelsUnlisted: "Die Radius-Modelle lassen sich gerade nicht auflisten.",
		toolsSwitch: "Radius-Werkzeuge zu A-Pi hinzufügen",
		toolsHint: "Fügt den MCP-Server radius hinzu, damit Agenten mit dieser Anmeldung Radius-Werkzeuge nutzen können.",
		integrationHint:
			"Wenn du einen Schalter ausschaltest, wird der zugehörige Anbieter oder Server gelöscht. Löschst du ihn, schaltet sich auch sein Schalter aus.",
		ownerOnlyTools: "Nur ein Eigentümer dieses A-Pi kann ändern, ob es Radius-Werkzeuge in A-Pi gibt.",
		mcpSource: "das Radius-Konto dieses A-Pi",
		mcpSignedOut:
			"Dieses A-Pi ist nicht bei Radius angemeldet. Ein Eigentümer meldet es unter Global → Radius-Verbindung an.",
		noMachines: "Noch keine Rechner bei Radius.",
		listing: "Rechner werden bei Radius abgefragt…",
		online: "Online",
		offline: "Offline",
		unknown: "Unbekannt",
		lastSeen: (at: string) => `Zuletzt gesehen am ${formatTime(at, MOMENT)}`,
		inPi: "In A-Pi",
		deletedByHand: "In A-Pi gelöscht",
		notInPi: "Noch nicht in A-Pi",
		addBack: "Wieder hinzufügen",
		addToPi: "Zu A-Pi hinzufügen",
		addMachine: "Rechner hinzufügen",
		addHint:
			"Führe einen dieser Befehle auf dem Rechner aus, den du hinzufügen möchtest. Er installiert den Radius-Agenten (a-pi-env), der den Rechner mit Radius verbindet. Danach erscheint der Rechner hier unter deinen Rechnern und, solange der Schalter eingeschaltet ist, automatisch in A-Pi.",
		asking: "Code wird bei Radius angefragt…",
		expires: (at: string) => `Der Code ist einmalig bis ${formatTime(at, MOMENT)} gültig.`,
		shell: "macOS und Linux",
		powershell: "Windows (PowerShell, experimentell)",
		newCode: "Neuer Code",
		machine: "Rechner",
		machineId: "Radius-ID",
		copyMachineId: "Radius-ID kopieren",
		removeNamed: (name: string) => `„${name}“ aus Radius entfernen?`,
		atRadius: "Bei Radius",
		gone: "Nicht mehr bei Radius aufgeführt",
		ready: "Bereit",
		unavailable: "Nicht verfügbar",
		remove: "Aus Radius entfernen",
		removeTitle: "Diesen Rechner aus Radius entfernen?",
		removeHint:
			"Radius vergisst den Rechner und trennt seinen Agenten. Kein A-Pi erreicht ihn, bis er erneut hinzugefügt wird. Ist die Rechnersynchronisierung eingeschaltet, entfernt A-Pi ihn auch hier.",
		removeConfirm: "Entfernen",
		removed: "Aus Radius entfernt.",
		notListed: "Dieser Rechner gehört momentan nicht zu deinen Rechnern bei Radius.",
		isThisDevice: "Dieser Rechner ist dieses Gerät. In A-Pi heißt er „Dieses Gerät“.",
		thisDevice: "Dieses Gerät",
		deviceSwitch: "Dieses Gerät zu Radius hinzufügen",
		deviceHint:
			"Installiert den Radius-Agenten (a-pi-env) auf diesem Gerät, damit es einer deiner Rechner bei Radius ist und deine anderen A-Pis es erreichen. Ausschalten entfernt es aus Radius.",
		deviceSignedOut:
			"Melde dieses A-Pi unter Global → Radius-Verbindung bei Radius an, um dieses Gerät zu Radius hinzuzufügen.",
		deviceStopped: "Läuft nicht",
		deviceByHand: "Von Hand installiert",
		deviceVersion: (version: string) => `a-pi-env ${version}`,
		deviceOther: (gateway: string) =>
			`Der Radius-Agent dieses Geräts ist mit einem anderen Radius-Konto oder Radius verbunden (${gateway}). Ersetze ihn, um das Konto dieses A-Pi zu nutzen.`,
		deviceOtherNamed: (name: string, gateway: string) =>
			`Der Radius-Agent dieses Geräts ist als „${name}“ mit einem anderen Radius-Konto oder Radius verbunden (${gateway}). Ersetze ihn, um das Konto dieses A-Pi zu nutzen.`,
		deviceReplace: "Durch das Konto dieses A-Pi ersetzen",
		deviceReplaceTitle: "Radius-Agenten dieses Geräts ersetzen?",
		deviceReplaceHint:
			"A-Pi entfernt den Agenten des anderen Kontos (auch aus Radius, wo das geht) und fügt dieses Gerät mit dem Konto dieses A-Pi hinzu. Sitzungen anderer A-Pis auf diesem Gerät werden gestoppt.",
		deviceReplaceConfirm: "Ersetzen",
		deviceRemoveTitle: "Dieses Gerät aus Radius entfernen?",
		deviceRemoveHint:
			"Sein Radius-Agent wurde von Hand installiert. A-Pi entfernt dieses Gerät aus Radius und deinstalliert den Agenten. Sitzungen anderer A-Pis auf diesem Gerät werden gestoppt.",
		deviceRemoveConfirm: "Entfernen",
		deviceRevoked:
			"Dieses Gerät wurde bei Radius entfernt. Sein von Hand installierter Agent bleibt, wie er ist. Schalte dies ein, um das Gerät wieder hinzuzufügen, oder deinstalliere den Agenten.",
		deviceUninstall: "Agenten von diesem Gerät deinstallieren",
		deviceFailed:
			"Der Radius-Agent (a-pi-env) dieses Geräts ließ sich nicht verwenden. Die Details zeigen, was schiefging.",
		deviceChanged:
			"Der Radius-Agent dieses Geräts hat sich inzwischen geändert. Sieh ihn dir noch einmal an und versuche es dann erneut.",
		ownerOnlyDevice: "Nur ein Eigentümer dieses A-Pi kann dieses Gerät zu Radius hinzufügen oder dort entfernen.",
		signedInAgain: "Dieses A-Pi hat sich inzwischen neu bei Radius angemeldet. Versuche es erneut.",
		notAgent: "Nur der Agent einer Sitzung, der auf diesem Rechner arbeitet, darf sich mit ihm verbinden.",
		staleTarget: "Diese Verbindung zum Rechner ist nicht mehr gültig. Frage den Rechner erneut an.",
		machineOffline:
			"Der Rechner ist nicht mit Radius verbunden. Er ist ausgeschaltet oder im Ruhezustand, oder sein a-pi-env-Agent läuft nicht. Starte ihn und versuche es erneut.",
		machineRemoved: "Der Rechner wurde aus Radius entfernt. Registriere ihn erneut oder lösche ihn in A-Pi.",
		connectFailed: "Die Verbindung zum Rechner über Radius ist fehlgeschlagen. Die Details zeigen, was schiefging.",
		remote: "Fernzugriff",
		remoteSwitch: "Fernzugriff",
		remoteHint:
			"Öffne dieses A-Pi über Radius in jedem Browser. Auch Personen, mit denen du Inhalte teilst, können sich verbinden.",
		statusLabel: "Status",
		remoteOff: "Aus",
		remoteConnecting: "Verbindung wird hergestellt…",
		remoteOnline: "Online",
		remoteOffline: "Offline, neuer Versuch läuft",
		remoteOpen: "In Radius öffnen",
		ownerOnlyRemote: "Nur ein Eigentümer dieses A-Pi kann den Fernzugriff ein- oder ausschalten.",
		remoteName: "Name",
		remoteNameHint: "So nennt Radius dieses A-Pi. Lass das Feld leer, um den Namen dieses Geräts zu verwenden.",
		remoteNameSave: "Speichern",
		remoteNameLimit: (limit: number) => `Der Name darf höchstens ${formatNumber(limit)} Zeichen lang sein.`,
		ownerOnlyName: "Nur ein Eigentümer dieses A-Pi kann seinen Namen bei Radius ändern.",
		remoteFailed: "Radius hat dieses A-Pi abgelehnt. Die Details zeigen, was Radius geantwortet hat.",
		remoteNotEnabled:
			"Radius hat den Fernzugriff für dieses Konto noch nicht freigeschaltet. Frage deine Radius-Administration. Dieses A-Pi versucht es währenddessen weiter.",
		remoteTaken:
			"Eine andere Kopie dieses A-Pi ist bei Radius online. Dieses A-Pi geht online, sobald sie die Verbindung trennt.",
		remoteRateLimited: "Dieses A-Pi hat zu oft versucht, Radius zu erreichen. Es versucht es in einer Minute erneut.",
		remoteLost: "Dieses A-Pi hat die Verbindung zu Radius verloren. Es versucht es erneut.",
		remoteSignIn: "Radius",
		forwardsSignedOut:
			"Dieses A-Pi ist nicht bei Radius angemeldet und kann daher keine Ports weiterleiten. Ein Eigentümer meldet es unter Global → Radius-Verbindung an.",
		forwardsRemoteOff:
			"Der Fernzugriff ist aus, daher können die Ports dieses Geräts nicht weitergeleitet werden. Ein Eigentümer schaltet ihn unter Global → Radius-Verbindung ein.",
		noForward: "Diese Portweiterleitung gibt es nicht mehr.",
		tooManyForwards: (count: number) =>
			`Dieses Gerät hat schon ${formatNumber(count)} Portweiterleitungen. Schließe zuerst eine.`,
		ownPort: (port: number) => `Port ${port} gehört diesem A-Pi selbst. Er wird nie weitergeleitet.`,
		forwardsFailed:
			"Die Portweiterleitungen des Rechners waren nicht erreichbar. Die Details zeigen, was schiefging.",
		machineNoForwards:
			"Der Radius-Agent (a-pi-env) dieses Rechners ist zu alt, um Ports weiterzuleiten. Aktualisiere ihn auf dem Rechner.",
	} satisfies Partial<MessagesOf<typeof messages>>,
} satisfies Translation;
