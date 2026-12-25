// A machine's kept terminals (`KeptTerminals`): a-pi-env's kept terminal calls bound to one a-pi-env connection.

import {
	attachTerminal,
	type Connection,
	closeTerminal,
	listTerminals,
	openTerminal,
} from "@earendil-works/a-pi-roam/v1/server";
import type { KeptTerminals } from "./contract.server.ts";

/** The kept terminals of the machine behind `connection`. */
export function keptTerminals(connection: Connection): KeptTerminals {
	return {
		open: (options) => openTerminal(connection, options),
		attach: (options) => attachTerminal(connection, options),
		list: (scope) => listTerminals(connection, scope),
		close: (scope, id) => closeTerminal(connection, scope, id),
	};
}
