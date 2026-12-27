// A copy of this checkout's A-Pi Roam (`apps/roam` without `dist`) that a test or a bench edits, base files included, and
// runs as `a-pi-roam server` (testing.md rule 12): `<root>/apps/roam` beside the repository's `package.json` and
// `package-lock.json`, with `<root>/node_modules` a directory of links: `@danik-51/a-pi-roam` to the copy, every other
// entry of `@danik-51` and of `@earendil-works` to the repository's (linking the whole scope would resolve A-Pi Roam to
// the checkout, and an edit of the copy would change nothing that runs). Removed by `remove`.

import { cp, mkdir, mkdtemp, readdir, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** A copy of A-Pi Roam: its `apps/roam`, and Node's arguments that run its command from source. */
export type CopiedApp = {
	/** The copy's `apps/roam`. */
	readonly app: string;
	/** Node's arguments that run the copy's command (with `launch` of `support.ts`). */
	readonly command: readonly string[];
	/** Removes the copy. */
	remove(): Promise<void>;
};

/** This checkout's `apps`. */
const APPS = fileURLToPath(new URL("../..", import.meta.url));

/** The repository's `node_modules`. */
const MODULES = fileURLToPath(new URL("../../../node_modules/", import.meta.url));

/** Copies A-Pi Roam into a new temporary directory, with its package links. */
export async function copyApp(): Promise<CopiedApp> {
	const root = await realpath(await mkdtemp(join(tmpdir(), "a-pi-roam-copy-")));
	try {
		const app = join(root, "apps", "roam");
		const source = join(APPS, "roam");
		// Its release build (`dist`) stays behind: the copy runs from source. So does a packed release's folder
		// (`.packed-page-*`, test/build-release.test.ts), which another test process makes and removes in the checkout
		// while this copy runs: a copy that met it listed and then gone failed with ENOENT.
		const dist = resolve(source, "dist");
		const copied = (path: string): boolean => resolve(path) !== dist && !basename(path).startsWith(".packed-page-");
		await cp(source, app, { recursive: true, filter: copied });
		const modules = join(root, "node_modules");
		const scopes = ["@danik-51", "@earendil-works"] as const;
		for (const scope of scopes) await mkdir(join(modules, scope), { recursive: true });
		for (const entry of await readdir(MODULES)) {
			if (entry !== "@danik-51" && entry !== "@earendil-works")
				await symlink(join(MODULES, entry), join(modules, entry));
		}
		for (const scopeName of scopes) {
			for (const entry of await readdir(join(MODULES, scopeName))) {
				const target =
					scopeName === "@danik-51" && entry === "a-pi-roam"
						? app
						: await realpath(join(MODULES, scopeName, entry));
				await symlink(target, join(modules, scopeName, entry));
			}
		}
		// The repository's manifest and lockfile: a restart of the copy checks its lockfile against what is installed
		// (`start-check.ts`), the repository's `node_modules/.package-lock.json` through the links.
		for (const file of ["package.json", "package-lock.json"]) await cp(join(APPS, "..", file), join(root, file));
		return {
			app,
			command: ["--conditions=source", "--disable-warning=ExperimentalWarning", join(app, "src", "bin.ts")],
			remove: () => rm(root, { recursive: true, force: true }),
		};
	} catch (error) {
		await rm(root, { recursive: true, force: true });
		throw error;
	}
}
