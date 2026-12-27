# PR #2 (`fix/rename-remnants`) — Standards Review

Scope: `git diff main...fix/rename-remnants` (2,346 files) and the 21 commit messages, checked against `AGENTS.md`, `CONTRIBUTING.md`, and the Fowler smell list. Mechanical brand sweeps (translation catalogs, docs prose, UI strings, workflow renames) sampled 3-5 files per pattern; every non-mechanical hunk (Windows channel, Radius handshake, package aliases, release scripts, schema generators, tests) read in full. `npm run check` run on the branch: green (Biome, tsc, repo checks), so tooling-covered issues are excluded below.

## Hard violations of documented standards

1. **Commit scope format** (AGENTS.md, Git: "Message format: `{feat,fix,docs}[(ai,tui,agent,coding-agent)]: <commit message>`"). Types are all within `{feat,fix,docs}` (good), but scopes go outside the documented list and are often combined: `fix(roam,env)`, `feat(roam-mac,roam-windows)`, `fix(scripts,ci)`, `docs(coding-agent,ai,durable)`, `docs(env,roam)`. If the parenthetical is exhaustive this is a violation; note that `main`'s own history (`fix(roam)`, `ci(release)`, `fix(coding-agent,ai,roam)`) does the same, so this may be accepted practice. Judgement on interpretation, letter of the standard is not met.

2. **Single-call-site helper** (AGENTS.md, Code Quality: "Inline single-line helpers that have only one call site."). `apps/roam/scripts/generate-schemas.ts` adds:
   ```ts
   /** The schemas' published name on pi.dev (`$id`): the original pi.dev names, while the files here carry ours. */
   function publishedName(file: string): string {
       return file.replace(/^a-pi-roam/, "pi-roam");
   }
   ```
   One call site, one line; the rule says inline it (the doc comment can move to the `$id` line). Minor.

3. **The branch's own article rule, applied inconsistently** (commits `7524142b`/`3ce44c43`: "an A-Pi", "an a-pi-*"; `c65c11cc` claims "the article sweep's last victims"). Two diff-introduced errors survive in the final tree:
   - `apps/roam-mac/PiKit/Sources/Pi/PiRoamCommand.swift:151` — `/// a a-pi-roam the app runs: ...`
   - `apps/roam-mac/PiKit/Tests/Pi/ThisMacSourceTests.swift:264` — `/// The list's deadline: a a-pi-roam from source ...`

   Both lines were rewritten by `be47563e` ("pi-roam" -> "a-pi-roam") after the article sweep; "a pi-roam" became "a a-pi-roam". Language, not tooling-controlled.

Everything else checked clean against documented rules: no direct edit of `models.generated.ts`/`catalog/`, no staged `providers/data`, lockfile untouched, `install-lock` description change mirrored in `scripts/generate-coding-agent-install-lock.mjs`, changelog edit confined to an existing `## [Unreleased]` line, erasable TS only, no `any`, no inline imports, generated schemas changed together with their sources.

## Judgement calls (smells)

1. **Duplicated Code (stale edit artifact)** — `packages/coding-agent/src/extensions/mcp/oauth.ts:165-166` carries two consecutive doc comments; the old one was not removed when the new one was written:
   ```ts
   /** pi's client identity for sign-in and refresh. */
   /** pi's client identity for sign-in and refresh: a distribution's own name, else the wire name `pi`. */
   const CLIENT_NAME = DISTRIBUTION_NAME ?? "pi";
   ```

2. **Duplicated Code** — `loader.ts` `getAliases()` and `virtual-modules.ts` `VIRTUAL_MODULES` now repeat the same 8-entry block three times (`@danik-51`, `@earendil-works`, `@mariozechner`); the same shape also repeats per scope in `resource-loader.ts`. A map over the three scopes would remove the repetition. Likewise `build-binaries.yml` repeats the same 8-asset list in four hunks (`binary_assets`, `release_assets`, `expected_assets`). Data tables, so a mild call.

3. **Primitive Obsession / Mysterious Name** — brand literals are hardcoded beside the constants that exist for exactly this: `interactive-mode.ts` `crashReportInstructions()` mixes `` `run \`${APP_NAME} -r\`` `` with a literal `"start a-pi and"`; the trust message says "restart a-pi", the onboarding says "A-Pi can explain ... extend A-Pi". `be1f5e4c`/`4ef1c987` establish `APP_NAME`/`DISTRIBUTION_NAME` as the naming authority ("whatever APP_NAME shows"), so a distribution build (`piConfig.name`) prints its own name in some strings and "a-pi" in others.

4. **Inconsistent wire-naming policy** — the MCP wire "stays pi" and the Radius wire "stays pi-env" (`4ef1c987`, `d2dc6b6a`, documented per "group 3.2"), but the Windows sign-in channel's wire was renamed both sides to `a-pi-roam-<hash>` / HMAC label `a-pi-roam-channel-v1`, while its sibling route in the same protocol stays `/_pi-roam/`. The label embeds "v1" but its value changed, so an old client against a new server fails the proof silently. The commit documents the choice ("the client now speaks the server's names"); the server side predates this branch. Policy asymmetry, not a rule violation.

5. **Working artifacts at repo root** — `RENAME-AUDIT.md`, `RENAME-AUDIT-2.md`, `RENAME-AUDIT-3.md`, `RENAME-CONSOLIDATED.md` (commits `c63c7d48`, `efed90f4`) are internal QA reports in Russian. Every other repo document (README, docs/, CHANGELOGs) is English and CONTRIBUTING treats repo-facing text as a public artifact; these read as PR-description material rather than repository docs.

6. **Changelog** — `CONTRIBUTING.md`: "Do not edit `CHANGELOG.md`. Changelog entries are added by maintainers." vs one line edited in `packages/env/CHANGELOG.md` (a typo fix inside an existing `## [Unreleased]` entry). AGENTS.md's own Changelog section governs in-repo work and the edit follows it; suppressed, noted for completeness.

## Commit messages

English throughout, no emojis, informative and concise with real bodies; types within `{feat,fix,docs}`. Only the scope issue in Hard violation 1 applies.

## Smells sampled and not found

No Message Chains, Feature Envy, Repeated Switches, Middle Man or Refused Bequest material in the changed code; the mechanical sweeps (catalogs de/ja, workflow renames, docs prose, `.pi` -> `.a-pi` git-moves, `pi-test.*` -> `a-pi-test.*` with all references updated) are internally consistent in the samples taken.
