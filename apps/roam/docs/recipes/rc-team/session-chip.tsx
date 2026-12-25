// A chip in every session's header (`SessionParts`, slot `header`: the coding app shows it after the gear).
import { Text } from "@dani-k-51/elanor-react";
import { useMessages } from "@dani-k-51/a-pi-roam/v1/web";
import type { SessionPartProps } from "@dani-k-51/a-pi-roam/v1/web/transcript";
import { messages } from "./messages.ts";

/** The chip for session `session`: the team plugin's mark on it. */
export function SessionChip({ session }: SessionPartProps) {
	const { t } = useMessages(messages);
	return <Text data-team-chip={session}>{t("chip")}</Text>;
}
