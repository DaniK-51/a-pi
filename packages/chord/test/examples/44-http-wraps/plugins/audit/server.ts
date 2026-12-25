// The audit plugin: no routes of its own, one wrap around every route (`scope: "all"`), outermost (`observe`).

import { defineFacet } from "@dani-k-51/chord";
import { Http } from "@dani-k-51/chord/http";

export default defineFacet((_host, self) =>
	self.contribute(Http, {
		wraps: [
			{
				name: "log",
				phase: "observe",
				scope: "all",
				wrap: async (request, next, ctx) => {
					const response = await next(request);
					const status = response.kind === "bytes" ? 200 : (response.status ?? 200);
					console.log(
						`   audit: ${ctx.principal === undefined ? "anonymous" : "someone"} ${request.method} ${request.path} ${status}`,
					);
					return response;
				},
			},
		],
	}),
);
