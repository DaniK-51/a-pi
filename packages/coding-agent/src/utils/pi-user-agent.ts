import { formatUserAgent } from "@earendil-works/a-pi-ai";

/** pi's `User-Agent` for its own requests to github.com/DaniK-51/a-pi, ending in its client token `a-pi-coding-agent`. */
export function getPiUserAgent(version: string): string {
	return formatUserAgent({ userAgent: "detailed", version, client: "a-pi-coding-agent" });
}
