// The commands plugin's shared contract (`@danik-51/a-pi-roam/v1/commands`): its message catalog, for translations; and
// the A-Pi's `keybindings.json` as every person reads it (`PiKeys`, its changes per command id), for page tests that load
// the plugin and serve it themselves.

export { messages } from "./messages.ts";
export { PiKeys, type StoredChange, type StoredChanges, type StoredKey } from "./own.ts";
