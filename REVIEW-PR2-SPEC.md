# PR #2 review — spec axis (`fix/rename-remnants`)

ТЗ = Group 1 of `RENAME-CONSOLIDATED.md` (88 places); Group 2 is forbidden to touch. Method: all 21 commits read; every non-mechanical change inspected in substance (channel/HMAC vectors, daemon wire, payload pins, release scripts, Nix, legacy aliases, schema generators, tests); mechanical brand sweeps sampled 3–5 files per pattern.

## Coverage

High. All 9 functional breaks (1.1) repaired with both ends updated atomically: Windows pipe `a-pi-roam-*` + HMAC `a-pi-roam-channel-v1` with recomputed test vectors; Radius head `{"type":"pi-env"}` and the `--version` parser `^a-pi-env` against the daemon's `a-pi-env {VERSION}`; `payload-code.txt` matches CI/npm `bin/a-pi-env-darwin-*/a-pi-env`; Nix `bin/a-pi`; Windows launcher `${APP_NAME}.cmd`; `spawn("a-pi")`; both legacy alias families (`@mariozechner/pi-*`, `@earendil-works/pi-*`) restored in virtual-modules/loader/resource-loader/vitest/tsconfig. Sampled clusters of 1.2–1.15 are all present (CLI/TUI strings, config `.a-pi`, `--a-pi` flags, platform paths, Roam UI + translation catalogs, desktop `A-Pi` brand, URLs back to `pi.dev`, doc identifiers, release machinery `a-pi-<VERSION>`, `a-pi-test.*`, regenerated schemas, package metadata). Decided items verified: `$schema` = `https://pi.dev/schemas/pi-roam-*.schema.json` (local `a-pi-roam*` names — the accepted divergence), `announce-pi-dev-release` kept with `release.md` fixed to it, `auto-pi.sh` filename kept.

## (a) Not done or partial

1. **1.6.1 partial** — `packages/env/docs/protocol.md:262,284` still document the holder runtime as `<tmpdir>/a-pi-env-<user>` and `\\.\pipe\a-pi-env-<user>-<scope folder>-<id>`, while the daemon creates `pi-env-<user>` (`kept/place.rs:26`, `kept/windows.rs:420`) and `docs/paths.md:122` now says `pi-env-<user>`. Spec 1.6.1: "привести к реальному wire `pi-env`/`pi-server.*`: … `packages/env/docs/protocol.md:7,284`" — `:7` is fixed, `:284` (and `:262`) missed; the docs are now internally inconsistent.

## (b) Scope creep

None material. Group 2 untouched everywhere sampled: `identity.ts` (`pi/<version>`, pi.dev), service URLs, `pi.*`/`PI_*` identifiers, daemon wire (`client_id`, head, `pi-server.*`, `--pi-env-agent`, `DEFAULT_NAME`, `pi-env-<user>`), bundle id `com.earendil.pi-roam*`, `/_pi-roam/`+`/_p4/`, `LEGACY_REPO_RE`, LICENSE. Two notes: (i) the brief's decision "shim `pi`/`pi.cmd`/`pi.ps1` … оставлен для совместимости" does not match the tree — `scripts/local-release.mjs` writes only `a-pi` shims; that is what 1.1.5 requires ("`.pi/skills/release.md:20-31` ждёт `/tmp/a-pi-local-release/node/a-pi`"), so the code is right and the note stale. (ii) Borderline, argued in the implementer's favor: the daemon CLI identity went `pi-env` → `a-pi-env` (usage, `--version`, `bin/`) although 2.5 lists "usage `pi-env` (`daemon/src/main.rs:675-700`)" as keep-`pi`; 1.6.2 orders "выбрать одно имя CLI (wire-идентификаторы не трогать)" and the policy sends brand → `a-pi`, while every true wire name (2.5's reason: client_id, channel headers, service names) is preserved and paired consumers updated in the same commits.

## (c) Done wrong

1. **`packages/env/docs/protocol.md:262,284`** (also (a)) — contradicts "функциональное/внешнее/историческое/wire → `pi` (не трогать)": the pipe/runtime name is wire the code still speaks; the docs now lie and disagree with `paths.md`.
2. **`apps/roam/plugins/prompt/test/skills-found.test.ts:217`** — the loop fixture broke. Was `symlink(join(folder, "repo/app/.pi"), join(folder, "repo/app/.pi/skills/loop"))` under the title "a linked skill folder's target, and a link back to a folder holding it isn't followed"; now the link sits at `repo/app/.a-pi/skills/loop` but points at `repo/app/.pi`, which holds nothing — a dangling path, so the case no longer tests its title. The target should be `repo/app/.a-pi`.
3. **`apps/roam/plugins/prompt/test/templates-found.test.ts:86`** — "doesn't read pi's own prompts folder" still seeds `home/.pi/agent/prompts/pi.md`; pi's own prompts folder is now `~/.a-pi/agent/prompts` (`CONFIG_DIR_NAME = ".a-pi"`), so the negative assertion passes trivially and pins nothing.
