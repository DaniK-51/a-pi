// The restore's entry (`restore-card.tsx`, `RestoreBackup` given `entry`) in a page: the entry, not the card, to A-Pi's owner
// while the backup says the A-Pi is new; nothing once the A-Pi is in use, nor to someone who isn't the owner.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SessionWorkspace } from "@danik-51/a-pi-roam/v1/sessions";
import type { ComponentPage } from "@danik-51/a-pi-roam/v1/testing/component";
import { waitFor } from "@testing-library/dom";
import { absent, present, worldPage } from "../../../test/world-page.tsx";
import { RestoreCard } from "../restore-card.tsx";

describe("the restore's entry", () => {
	/**
	 * The entry's page, as the owner (`owner`) or an Admin of A-Pi, who manages the backup but is no owner, on an A-Pi new or in
	 * use (`isNew`).
	 */
	async function offered(isNew: boolean, owner: boolean): Promise<ComponentPage> {
		const { page } = await worldPage(
			{ as: owner ? "owner" : "outsider", builtIns: ["things", "environments", "backup"] },
			async ({ pi, place, role, team }) => {
				if (!owner) await role(pi, "admin");
				if (!isNew) await place("Deploy fix", team, SessionWorkspace, { model: null, location: null });
				return {};
			},
		);
		page.render(<RestoreCard entry={<p data-offer="">Restore it from a backup</p>} />);
		return page;
	}

	/** How often the page asked whether the A-Pi is new. */
	const asked = (page: ComponentPage) => page.calls.log.filter(({ method }) => method === "isNew").length;

	it("shows the entry, not the card, to the owner of a new A-Pi", async () => {
		await offered(true, true);
		await present("[data-offer]");
		assert.ok(absent("[data-backup-restore]"), "no card");
	});

	it("shows nothing once the A-Pi is in use", async () => {
		const page = await offered(false, true);
		await waitFor(() => assert.ok(asked(page) > 0, "asked"));
		await page.loaded();
		assert.ok(absent("[data-offer]"), "no offer");
	});

	it("shows nothing to someone who isn't the owner, and asks nothing", async () => {
		const page = await offered(true, false);
		await page.loaded();
		assert.ok(absent("[data-offer]"), "no offer");
		assert.equal(asked(page), 0);
	});
});
