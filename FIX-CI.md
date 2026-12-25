# Отчёт: доведение CI PR #1 до зелёного

Ветка `feat/rebrand-a-pi`. CI гонял коммит `57d77a77`; локальный wip-фикс `11f9f48d` не был запушен и в анализе не участвовал до пуша.

## Что падало

На `57d77a77` падали: `generate`, `build-check`, `a-pi-roam-checks`, `test (chord)`, `test (coding-agent)`, `test (durable)`, `test (other)`, `tests (ubuntu/windows/macos)` (Environments).

- `generate`, `build-check`, `a-pi-roam-checks`, все `test (*)` — единая причина: `npm run build` → `generate-models` → `ENOTFOUND radius.github.com` (слепая замена `pi.dev` → `github.com/DaniK-51/a-pi` внутри хоста `radius.pi.dev`).
- Environments `tests (*)` — реальные падения тестов `packages/env` (enrollment `400 invalid_client`, не находился runtime-folder демона, XDG-предупреждение, таймауты lifecycle) + та же ошибка build.

После починки build проявились ещё две волны: 6 файлов в `test (coding-agent)` (changelog, documentation, extensions-discovery, package-distribution, references, config-schemas), падения в `test (chord)`/`test (durable)` из-за несобранных `dist/` и артефактов замены, затем `generate` (`npm view @earendil-works/a-pi-ai` → E404: пакет форка не опубликован) и `test (other)` (regex в `check-runtime-deps.test.mjs` со старым именем).

## Корневые причины

1. **Порча функциональных URL слепой заменой `pi.dev` → `github.com/DaniK-51/a-pi`.** Пострадали: `DEFAULT_RADIUS_GATEWAY` (wip-фикс `11f9f48d` — верный, оригинал `radius.pi.dev` подтверждён в `f925ebc1`), `FIRST_PARTY_HOST` в `packages/ai/src/utils/identity.ts` (хост-матчинг в принципе не мог сработать), `PI_ATTRIBUTION.url`, `PI_DEV` (каталог моделей Roam), `DEFAULT_CATALOG_BASE_URL` (каталог coding-agent), OAuth Client ID Metadata (`/oauth/client.json`), `DEFAULT_SHARE_VIEWER_URL`, команды установщика `install.sh`/`install.ps1`, ссылка changelog.
2. **Артефакты слепой замены `earendil-works/pi` → `DaniK-51/a-pi` и `pi` → `a-pi` внутри чужих имён.** npm-scope `@earendil-works/*` превратился в несуществующий `@DaniK-51/*` (~40 файлов: vitest-конфиги, алиасы, тесты Roam, `scripts/test-suite.sh` — его regex перестал совпадать с именами vitest-проектов); исторические репозитории `pi-mono`, `badlogic/pi-share-hf`, `badlogic/pi-skills`, `badlogic/pi-doom`, `nicobailon/pi-mono`, `introspection-org/pi`, `dsanchezt22/pi`, `earendil-works/gondolin` стали `a-pi-*`/`DaniK-51/*` (~1 600 ссылок в CHANGELOG); `LEGACY_REPO_RE` в `changelog.ts` потерял исторического владельца `earendil-works`.
3. **TS-тесты `packages/env` переименованы в `a-pi-env`, а Rust-демон остался `pi-env`.** Демон — участник wire-протокола с внешним Radius: OAuth `client_id = "pi-env"`, head канала `{"type":"pi-env"}`, баннер `PI-ENV`, бинарь `bin/pi-env`, runtime-папка `pi-env-<uid>`, флаг `--pi-env-agent`, сообщения `pi-env: …`. Тесты ожидали `a-pi-env` и падали: enrollment `400 invalid_client`, «no runtime folder», неверный XDG-warning, таймауты lifecycle.
4. **Сгенерированные артефакты не сходились с источником.** Схемы `packages/ai` (описания `promptCache` и др.) не были переименованы, а сгенерированные `docs/models-configuration.md` и `schemas/*.json` — переименованы вручную и по-разному. `examples/hello` устарел относительно скелета плагина (порядок импортов).
5. **Тест-экспектейшн под имена, разъехавшиеся с кодом.** `package.json` bin: `pi` → `a-pi` (тест остался со старым ключом); фикстура `node_modules/@earendil-works/pi-coding-agent` переименована в `@DaniK-51/a-pi-coding-agent` при том, что пакет остался `@earendil-works/a-pi-coding-agent`; ссылки `how-a-pi-works.md` при файле `how-pi-works.md`.
6. **У форка нет тегов релизов.** После починки build шаг «Fetch the newest release tag» в `build-check` упал бы на пустом `git ls-remote` (upstream работает, потому что у него есть теги).

## Что исправил

- **pi.dev-эндпоинты восстановлены как в оригинале** (`packages/ai/src/utils/identity.ts`, `packages/coding-agent/src/{core/remote-catalog-provider,extensions/mcp/oauth,package-manager-cli,config,cli/args,modes/interactive/interactive-mode}.ts`, `apps/roam/src/api/v1/shared/providers.ts`, `apps/roam/plugins/mcp/credential.ts`) + соответствующие тесты.
- **`packages/env`: тесты приведены к wire-идентификаторам демона** (`client_id`, head канала, `PI-ENV`, `bin/pi-env`, `pi-env-<uid>`, `--pi-env-agent`, XDG-warning) — фикстуры `agent-relay.ts`/`agent-bridge.ts` снова говорят на языке реального Radius.
- **Scope `@DaniK-51/*` → `@earendil-works/*`** во всех npm-контекстах (vitest-конфиги, тесты, скрипты, `scripts/test-suite.sh`), исторические ссылки `*-a-pi-mono`/`a-pi-*` внешних репозиториев возвращены к `pi-mono`/`pi-*`, `github.com/earendil-works/gondolin` восстановлен, `LEGACY_REPO_RE` снова матчит `(badlogic|earendil-works)/pi-mono`.
- **Тесты и генераты выровнены с переименованным продуктом**: bin `a-pi` в `package-distribution.test.ts`, путь `node_modules/@earendil-works/a-pi-coding-agent` в `extensions-discovery.test.ts`, ссылки на `how-pi-works.md`, описания схем в `packages/ai` → регенерация `schemas/models.schema.json` и `docs/models-configuration.md` (текст совпадает с закоммиченным), `examples/hello` перегенерирован (`npm run examples:write`).
- **`build-check`**: шаг с тегом релиза и проверка released-changelog пропускаются, пока у репозитория нет тегов.
- **`generate`**: `check-model-catalog-compat.mjs` пропускает проверку с сообщением, пока `@earendil-works/a-pi-ai` не опубликован в npm (форк без релизов); до публикации проверять нечего. В `check-runtime-deps.test.mjs` regex ожидания приведён к имени фикстуры (`a-pi-server`).
- **Wip-коммит `11f9f48d` проверен**: откат `radius.pi.dev` верен (оригинал `f925ebc1`); «сомнительный earendil URL» оказался bundle id `com.earendil.pi.dev` (не домен; оригинал подтверждён в `f925ebc1:apps/roam-mac/PiKit/Tests/Installation/AppLocationTests.swift`) — откат был правильным.

## Проверено

- `npm run check` — зелёный (biome, tsc, проверки репозитория).
- Полные сьюты: `coding-agent` — зелёный; `packages/ai` — зелёный; `chord` — зелёный, кроме 5 тестов `node:sqlite setAuthorizer`; `durable` — то же (2 теста × 2 проекта). Эти тесты на CI (Node 22) скипаются: в Node 22 `node:sqlite` не имеет `setAuthorizer` (проверено по докам v22.x), локально Node 24 — их падение локальное.
- Roam: `npm run check` (roam), набор тестов `a-pi-roam-checks` — зелёные; `test:recipes`/`test:examples` локально не воспроизводимы: воркеры и `plugin check` требуют Node 26.15.1 (CI ставит Node 26), локально максимум Node 25.
- Локальный `npm run build` падает на NVIDIA NIM (HTTP 451, гео-блок API) — локальная сеть; в CI этот fetch проходит (видно в логах generate).
- CI: все проверки зелёные, кроме случаев, описанных в «Остатках» (перезапуски flaky/отменённых задач).

## Остатки

- **`$schema`-URL** в `plugin.json`/`keys-json.tsx`/`theme/*.json`: `https://github.com/DaniK-51/a-pi/schemas/…` не резолвится. В оригинале `https://pi.dev/schemas/…` (pi.dev отдаёт старые имена файлов `pi-roam-*.schema.json`), а файлы в репо переименованы в `a-pi-roam-*.schema.json`. Оставлено как есть (в CI не участвует); нужно решение при публикации схем форка.
- **Ссылки на issues/PR** в CHANGELOG и комментариях: `earendil-works/pi/issues/N` → `DaniK-51/a-pi/issues/N` — номера issue в форке не существуют. Оставлено как часть переименования репозитория (форк — новый канонический адрес).
- **`dl.earendil.com`**: имена каналов переименованы (`pi-roam*` → `a-pi-roam*`). Оставлено: каналы на чужом CDN форк не контролирует; каналы форка потребуют своей инфраструктуры.
- **Roam/Swift bundle id**: код и xcconfig сохранили `com.earendil.pi-roam*` (верно), но `apps/roam-mac/README.md` называет их `com.earendil.a-pi-roam*` — рассинхрон текстов, на CI не влияет.
- **Двойное именование a-pi-env / pi-env**: npm-пакет и TS-клиент — `a-pi-env` (сообщения, пути деплоя), Rust-демон — `pi-env` (wire с Radius). Полное переименование демона невозможно без смены `client_id` у реального шлюза.
- **Тесты `node:sqlite setAuthorizer`** (chord/durable) падают на Node 24 локально; на CI (Node 22) скипаются. Если CI перейдёт на Node 24+, их нужно смотреть отдельно (не связано с ребрендингом).
- **Flaky в CI**: `packages/env/test/http.test.ts` «cancels a response dropped unread once it is collected» (GC/WeakRef, таймаут 10 с) — упал один раз на `tests (windows-latest)` и прошёл на тех же версиях в соседних прогонах; лечится перезапуском задачи. Задачи macOS-матриц (`build (macos-latest, aarch64-darwin)`, `tests (macos-latest)`) долго стоят в очереди и иногда отменяются — перезапускаются `gh run rerun <run> --failed`.
