# Отчёт: аудит остатков переименования `pi` -> `a-pi`

Ветка: `audit/rename-remnants` от `main` (`5d2c9a15`). Только аудит и отчёт; код не изменялся.
Границы: `/home/daniyar/a-pi`, tracked-файлы (без `node_modules`, `.git`, `package-lock.json`).
Неотслеживаемый `PLAN-SMOOTH-RELEASE.md` в рабочем дереве не трогался и в отчёт не включён.

## Что проверял (метод/grep'ы)

- История: `git log --oneline`, `git show f925ebc1:<path>` (состояние до ребрендинга) для сверки того,
  что было заменено слепо (`add1be2c`) и что уже откатывали (`e7e4f81f`, `2d9294ba`, `1d6f3a61`, `3c782ac8`).
- Имена и метаданные: все `package.json` (`name`, `bin`, `repository`, `piConfig`), `package-lock.json`,
  `packages/coding-agent/install-lock/`, `LICENSE`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `AGENTS.md`,
  `flake.nix`, `nix/package.nix`, `scripts/*`, `.github/workflows/*`, `.github/ISSUE_TEMPLATE/*`.
- Поиски (ripgrep, исключая `.git`, `node_modules`, `package-lock.json`):
  - `pi\.dev|earendil|dani-k-51|@earendil-works|@mariozechner`
  - `\bpi\b`, `\bPi\b`, `Pi Roam`, `Pi Roam Dev`
  - `pi-test|a-pi-test|pi-\.(sh|ps1|bat)`
  - `--a-pi\b`, `--pi\b`
  - `\.a-pi\b|~/\.pi\b|\.config/a-pi|\.config/pi\b|/etc/pi|/etc/a-pi`
  - `github\.com/DaniK-51/a-pi/(install|logo|docs/latest|session|api|schemas)`
  - `@mariozechner/a-pi|@mariozechner/pi`
  - `a-pi-test|how-pi-works|pi-images|pi-env`
  - отдельно смотрел `apps/roam-mac`, `apps/roam-windows`, `apps/roam`, `packages/env`, `packages/coding-agent`,
    `packages/ai`, `packages/durable`, `packages/chord`, `packages/evals`.
- Проверки на отсутствие/наличие:
  - `dani-k-51` (через дефис): в tracked-файлах **0 совпадений**; npm scope везде `@danik-51/*`.
  - Все workspace-пакеты: `@danik-51/a-pi-*` (Chord — `@danik-51/chord`), приложение — `@danik-51/a-pi-roam`,
    bin coding-agent — `"a-pi": "dist/bundle/cli.js"`.
  - Файлы `a-pi-test.*` в корне **отсутствуют**; есть `pi-test.sh`, `pi-test.ps1`, `pi-test.bat`.
  - Файлы `install.sh` / `install.ps1` / `logo-auto.svg` в репозитории **отсутствуют**.
  - Каталог `.a-pi/` в репозитории **отсутствует**; есть `.pi/` (`extensions/`, `prompts/`, `skills/`, `git/`, `npm/`).
  - `how-pi-works.md` существует (переименования файла не было).

## Осознанные остатки (норма, не трогать)

- **Внешние npm-пакеты и пространства имён**: `@earendil-works/elanor-react`, `@earendil-works/elanor-markdown`,
  `@earendil-works/design-tokens` (где используется), `@earendil-works/gondolin`, `@earendil-works/pi-images`
  (`packages/durable/src/images/pi-images/*`, `packages/durable/test/images-pi-images.test.ts`),
  `@earendil-works/*` в `.npmrc:3`. Это чужие/внешние имена, не бренд форка.
- **Сервисные URL и инфраструктура Earendil**: `https://pi.dev`, `https://radius.pi.dev`, `https://dl.earendil.com`,
  `https://pkg.earendil.com`, `https://rfc.earendil.com`, `security@earendil.com`, `https://radius.earendil.com`.
  Важно: в коде эти адреса **должны** оставаться `pi.dev`/`radius.pi.dev` (каталог моделей, OAuth CIMD, share viewer,
  installer API, version check, changelog URL, Nix catalog URL, gateway) — см. `packages/ai/src/utils/identity.ts:29,115`,
  `packages/coding-agent/src/{config.ts:617,utils/version-check.ts:5,core/remote-catalog-provider.ts:14,package-manager-cli.ts:56,1329-1330}`,
  `packages/ai/src/providers/radius-config.ts:5`, `apps/roam/src/api/v1/shared/providers.ts:21,36`,
  `packages/env/daemon/src/agent/mod.rs:49`, `packages/env/daemon/src/agent/net.rs:101-150`,
  `apps/roam/plugins/radius/gateway.ts:5`, `apps/roam/plugins/mcp/credential.ts:23`.
- **Исторические ссылки на апстрим**: `badlogic/pi-share-hf`, `badlogic/pi-skills`, `badlogic/pi-doom`,
  `badlogic/pi-mono`, `earendil-works/gondolin`, `earendil-works/pi-*` в исторических записях и `LEGACY_REPO_RE`
  (`scripts/release-notes.mjs:12`), ссылки `x.com/badlogicgames/...`, `huggingface.co/datasets/badlogicgames/pi-mono`.
- **Кодовые идентификаторы `pi`**:
  - пространство имён плагинов `pi.*` (`pi.things.*`, `pi.coding.app`, `pi.markdown-documents.*`, `pi.user`, ...);
  - объект расширения/импорт `pi` (`import pi from ...`), `PI_*` переменные окружения
    (`PI_CODING_AGENT_DIR`, `PI_OFFLINE`, `PI_PACKAGE_DIR`, `PI_ROAM_*`, `PI_GOOGLE_AI_ULTRA_CLIENT` и т.п.);
  - `piConfig` в `package.json`, `pi-version`, `pi.` в конфиге плагинов, `pi.json` как имя конфиг-файла A-Pi Roam
    (зафиксировано в `apps/roam/docs/names.md` и `apps/roam/src/config/pi-config.ts`);
  - протокол каталога моделей: `User-Agent: pi/<version>` (`packages/ai/src/utils/identity.ts:100,106`),
    `PI_USER_AGENT_RE = /^pi\//` и `pi-version` (`scripts/model-catalog-protocol.ts:35,120-140`), тесты
    `scripts/model-catalog-protocol.test.ts`, `packages/ai/test/identity.test.ts`. Это wire-контракт `pi.dev`.
- **Rust-демон `pi-env` и wire с Radius**: `client_id = "pi-env"` (`packages/env/daemon/src/agent/oauth.rs:10`),
  head `{"type":"pi-env"}` (`packages/env/daemon/src/agent/channel.rs:2,49,85-89`),
  `pi-server.host.v5` / `pi-server.channel.v1` (`packages/env/daemon/src/agent/relay.rs:29-30`),
  `--pi-env-agent` (`packages/env/daemon/src/agent/service.rs:227`), `PI-ENV`/bin `pi-env`, runtime `pi-env-<user>`,
  `DEFAULT_NAME = "pi-env"` (`service.rs:399,516,597`). Полное переименование без согласования с Radius невозможно.
- **Roam bundle-id** `com.earendil.pi-roam*` в `apps/roam-mac/Config/App.xcconfig:10,13` и связанных тестах —
  осознанное сохранение идентификатора (см. FIX-CI), но рассинхрон с README вынесен в реальные хвосты ниже.
- **Копирайт** `LICENSE` (`Copyright (c) 2026 Earendil Inc.`) и исторические упоминания Earendil Works не переименовывались.
- `pi.` / `earendil.` как зарезервированные префиксы имён плагинов (`apps/roam/docs/names.md`, проверка
  `apps/roam/test/plugin.test.ts:147`) — норма.

## Реальные хвосты (файл:строка + что не так)

### 1. Документация/README разошлись с фактическим CLI, конфигом и путями

- **`APP_NAME` всё ещё `pi`, а не `a-pi`.** `packages/coding-agent/src/config.ts:604` (`APP_NAME: piConfigName || "pi"`),
  `packages/coding-agent/package.json:6-8` (`piConfig` без `"name"`). Из-за этого `--help`, сообщения и TUI печатают
  `pi`, а не `a-pi`: `packages/coding-agent/src/cli/args.ts:343` (`${APP_NAME} update ... Update pi`),
  `packages/coding-agent/src/cli/setup.ts:5-7`, `packages/coding-agent/src/rpc-entry.ts:8`,
  `packages/coding-agent/src/package-manager-cli.ts:81,90,140,149,153,232,683,814`,
  `packages/coding-agent/src/modes/interactive/interactive-mode.ts:348,376,1388-1389,2410,2420,2447-2452`.
  Тесты фиксируют старое имя: `packages/coding-agent/test/program-status-reporter.test.ts:54`,
  `packages/coding-agent/test/startup-ui-program-status.test.ts:97,115,140,157,168,178`,
  `packages/coding-agent/test/config-schemas.test.ts:212`.
- **Каталог конфигурации: код `~/.pi/agent` / `.pi`, доки `~/.a-pi/agent` / `.a-pi`.**
  `packages/coding-agent/src/config.ts:606` (`CONFIG_DIR_NAME = ".pi"`), `:626-651` (`~/.pi/agent`),
  `packages/coding-agent/package.json:7` (`"configDir": ".pi"`), `packages/coding-agent/src/cli/startup-ui.ts:39-40,146`
  (`OFFICIAL_APP_NAME = "pi"`, `OFFICIAL_CONFIG_DIR_NAME = ".pi"`); при этом
  `packages/coding-agent/docs/configuration.md:3,26-37`, `docs/cli.md:101,164,309,353-358`,
  `docs/environment-variables.md:81`, `docs/security.md:39-51`, `docs/sessions.md:66`, `docs/themes.md:63,134` и
  `SECURITY.md:60-61` описывают `~/.a-pi/agent` и `.a-pi/*`. Скрипты статистики и примеры тоже на `.pi`:
  `scripts/read-tool-stats.mjs:9`, `scripts/edit-tool-stats.mjs:9-10`, `scripts/session-context-stats.mjs:9-11,40`,
  `scripts/stats.ts:134`, `scripts/cost.ts:38`, `scripts/session-transcripts.ts:165,251`;
  скрипт миграции `packages/coding-agent/scripts/migrate-sessions.sh:3,5,12`.
- **Флаги `--a-pi` в доках и `--pi` в коде.** Документация и README повсеместно пишут `--a-pi`:
  `apps/roam/README.md:48,50,125,274`, `apps/roam/docs/developing.md:25,31-37,69,134-174,204`,
  `apps/roam/docs/migrate.md:42-43,52,60-68,83-84`, `apps/roam-mac/README.md:260,266,314,693,829,835,878,898`,
  `apps/roam-windows/README.md:16,19-20,247,338,370`, `apps/roam/plugins/sign-in/README.md:85`,
  `packages/evals/lab/README.md:27` (`--a-pi-root`), `packages/env/docs/agent.md:252` (`--a-pi-env-agent`).
  Фактический код принимает только `--pi`: `apps/roam/src/bin.ts:92,95,165,928,1229`,
  `apps/roam/src/files.ts:26`, `apps/roam-windows/Pi.Core/PiChoice.cs:9,15,42,50,110`,
  `apps/roam-mac/Makefile:5,19`, `apps/roam-mac/PiKit/Sources/Pi/Pi.swift:137,145`; тесты:
  `apps/roam/test/command.test.ts` (много `--pi`), `apps/roam/test/support.ts:288,297`,
  `apps/roam/test/login-command.test.ts:59,144,170,290`, `apps/roam-windows/Pi.Core.Tests/PiChoiceTests.cs`,
  `apps/roam-mac/PiKit/Tests/Window/PiMenuRowTests.swift:74-75`, `apps/roam-mac/PiKit/Tests/Pi/LocalPiTests.swift:261`.
- **Пути платформ: код/фикстуры `Pi`/`pi`, доки `A-Pi`/`a-pi`.**
  `packages/env/src/paths.ts:1-12,33-58,73-90` (`~/.config/pi`, `Application Support/Pi`, `%LOCALAPPDATA%\Pi`,
  `.../pi`), `packages/env/daemon/src/paths.rs:47-60,206` (те же `Pi`/`pi`), фикстура
  `packages/env/docs/platform-paths.json:2,16-181,191-205` и тесты `packages/env/test/paths.test.ts:49-77`
  закрепляют `Pi`/`pi`. При этом `packages/env/docs/paths.md:3,27-39,64-86,129-135` и `apps/roam/README.md:54-65`
  описывают `A-Pi`/`a-pi`; `apps/roam/src/config/places.ts:33,105` и `apps/roam/src/files.ts` читают `/etc/pi` и
  `~/.config/pi` в противоположность `apps/roam/docs/*` (`/etc/a-pi`), тесты тоже на `/etc/pi`
  (`apps/roam/test/command.test.ts:405`, `apps/roam/test/release/release.test.ts:89`, `apps/roam/test/config/places.test.ts:9-12`,
  `apps/roam/test/root-set.test.ts:27` и др.).
- **Rust `pi-env` в доках переименован в `a-pi-env`, хотя wire остался `pi-env`.**
  `packages/env/daemon/src/agent/oauth.rs:10` (`client_id = "pi-env"`), `channel.rs:2,49,85-89` (`{"type":"pi-env"}`),
  `relay.rs:55` (`"This machine runs pi-env without Pi."`), но
  `packages/env/docs/agent.md:66,89,91,172,183,252`, `packages/env/docs/protocol.md:7,284`, `packages/env/docs/http.md:40`
  и `packages/env/docs/paths.md:34-36` описывают `a-pi-env`, `client_id=a-pi-env`, `{"type":"a-pi-env"}`,
  `bin/a-pi-env`, `--a-pi-env-agent`; тесты ожидают старое (`packages/env/test/agent.test.ts:467`).
- **Ветка `.pi/` в репозитории существует, а ссылки в инструкциях ведут в `.a-pi/`.**
  `AGENTS.md:136,157` ссылаются на `.a-pi/skills/interactive-testing.md` и `.a-pi/skills/release.md`;
  `.pi/skills/github-work.md:8,12-14` — на `.a-pi/prompts/*.md`. Реально есть `.pi/skills/...` и `.pi/prompts/...`;
  `.a-pi/` в репозитории нет (сломанные ссылки).
- **`APP_NAME`/`a-pi` в Windows installer/launcher.** `packages/coding-agent/src/package-manager-cli.ts:140` строит
  `${APP_NAME}.cmd` (`pi.cmd`), но `bin` пакета — `a-pi`, значит npm кладёт `.bin/a-pi.cmd`; комментарий на `:81`
  и тесты `packages/coding-agent/test/package-command-paths.test.ts:75,903` всё ещё про `pi.cmd`.
- **README ссылается на несуществующий `a-pi-test.sh`.** `README.md:110`, `packages/coding-agent/README.md:79,82`,
  `.pi/skills/interactive-testing.md:12,19`, `packages/evals/lab/README.md:27` — ожидают `a-pi-test.sh`;
  фактический файл — `pi-test.sh` (+ `pi-test.ps1`, `pi-test.bat`); `packages/evals/lab/lab.ts:143` запускает
  `pi-test.sh`, т.е. README и код лаборатории расходятся между собой. Ссылки внутри `pi-test.bat:9,13` тоже на `pi-test.ps1`.

### 2. Сломанные URL после слепой замены `pi.dev` -> `github.com/DaniK-51/a-pi`

Всего шаблон `github.com/DaniK-51/a-pi/(install|logo|docs/latest|session|api|schemas)` дал ~225 строк.
Часть из них — валидные ссылки на репозиторий, но следующие не резолвятся/семантически неверны:

- Установщик: `README.md:28,34`, `packages/coding-agent/README.md:28,34`,
  `packages/coding-agent/docs/quickstart.md:12,16,131` — `curl https://github.com/DaniK-51/a-pi/install.sh`,
  `irm .../install.ps1`, при этом в репозитории нет `install.sh`/`install.ps1`. В коде установщика правильные
  `pi.dev`-адреса (`packages/coding-agent/src/package-manager-cli.ts:1329-1330`).
  `apps/roam/docs/install.md:15-16,28-32,298-300` аналогично ведёт на `github.com/DaniK-51/a-pi/roam/install.sh`
  (в репозитории такого файла нет; текст сам противоречив: «served by github.com/... (`public/roam/install.sh`)»).
- Логотип: `README.md:3`, `packages/coding-agent/README.md:3` — `https://github.com/DaniK-51/a-pi/logo-auto.svg`
  (файла `logo-auto.svg` нет; было `https://pi.dev/logo-auto.svg`).
- Документация: `README.md:54` — `https://github.com/DaniK-51/a-pi/docs/latest` (не страница документации; было
  `https://pi.dev/docs/latest`).
- `$schema` и JSON Schema `$id`: `apps/roam/schemas/a-pi-roam*.schema.json:3`,
  `apps/roam/scripts/generate-schemas.ts:18`, `packages/coding-agent/schemas/*.schema.json:3`,
  `packages/coding-agent/scripts/generate-schemas.ts:22`, `packages/coding-agent/scripts/generate-references.ts:61`,
  `packages/coding-agent/src/core/mcp-config-schema.ts:2`, `packages/coding-agent/src/modes/interactive/theme/{light,dark}.json:2`,
  docs (`packages/coding-agent/docs/{settings,mcp,models,models-configuration,keybindings,themes}.md`) и десятки
  `plugin.json` (включая `apps/roam/plugins/*/plugin.json`, `apps/roam/test/plugins/*/plugin.json`,
  `apps/roam/src/plugin-kit/templates.ts:129`, `apps/roam/examples/hello/plugin.json:2`) — URL
  `https://github.com/DaniK-51/a-pi/schemas/...` не совпадает с фактическими путями (`packages/coding-agent/schemas`,
  `apps/roam/schemas`) и не отдаётся как raw; FIX-CI уже фиксировал это как нерешённое.
- `/share`-ссылки: `.pi/extensions/import-repro.ts:13,300`, `.github/workflows/issue-analysis.yml:46,569` —
  `https://github.com/DaniK-51/a-pi/session/#...` должно быть `https://pi.dev/session/#...` (как в
  `packages/coding-agent/src/config.ts:617`).
- Телеметрия/установка в CHANGELOG: `packages/coding-agent/CHANGELOG.md:3438,3452` —
  `https://github.com/DaniK-51/a-pi/install?version=...` (было `pi.dev/install?...`);
  `CHANGELOG.md:505,783,170,186` и др. — `github.com/DaniK-51/a-pi/install.ps1`, `/schemas/...`, `/issues/N`,
  которые в форке не существуют.
- Скрипты/комментарии с искажённым текстом: `scripts/model-catalog-protocol.ts:2,8,11`
  («shared by pi and github.com/DaniK-51/a-pi», «DaniK-51/github.com/DaniK-51/a-pi»), `scripts/update-model-catalog-pin.mjs:30`,
  `scripts/check-model-catalog-compat.mjs:5,132`, `scripts/release.mjs:20,352`, `scripts/preview-packages.mjs:2`
  («pi's packages»), `.github/workflows/issue-analysis.yml:624,659` («Pi issue analysis ...»).
  В `scripts/session-transcripts.ts:80` уже функциональный вызов `spawn("pi", ...)`, хотя CLI теперь `a-pi`.

### 3. Бренд `Pi`/`pi` остался в UI, сообщениях, доках, комментариях и именах

- **A-Pi Roam (веб) — массово.** `Pi Roam` встречается в 733 файлах репозитория (из них 230 в `apps/roam/plugins`,
  187 в `apps/roam/test`, 87 в `apps/roam/src`, 73 в `apps/roam-mac/PiKit`, 40 строк в `.github/workflows`).
  Видимые пользователю строки (не только комментарии):
  - `apps/roam/src/bin.ts:92,95,152-155,165-168,196,279,564,751,1559` — usage/вывод/сообщения «Pi Roam» и «Pi»;
  - `apps/roam/src/installable.ts:71` — `apple-mobile-web-app-title` = `Pi Roam`;
  - `apps/roam/plugins/onboarding/messages.ts:11,27-29,38,41,43,67,73,75,78,80-91` («Build your Pi», «With Pi Roam ...»,
    «~/.config/pi/...», `.pi/skills`);
  - `apps/roam/plugins/home/messages.ts:19,22,37,58,60,77`; `apps/roam/plugins/transcript/messages.ts:177-204,234-235`;
    `apps/roam/plugins/sign-in/messages.ts:19-48`; `apps/roam/plugins/backup/messages.ts:17,62,65-125`;
    `apps/roam/plugins/ssh/messages.ts:19-111`; `apps/roam/plugins/mcp/messages.ts:24-74`;
    `apps/roam/plugins/chrome/messages.ts:166,173,197,221,252`; `apps/roam/plugins/sessions/messages.ts:46`;
    `apps/roam/plugins/files/messages.ts:126,128`; `apps/roam/plugins/commands/messages.ts:22-69`;
    `apps/roam/plugins/secrets/messages.ts:14-46`; `apps/roam/plugins/ports/messages.ts:29,52`;
    `apps/roam/plugins/terminals/messages.ts:67`; `apps/roam/plugins/things/page-messages.ts:113,248`;
    `apps/roam/plugins/control/messages.ts:121,138`; `apps/roam/plugins/control/worker.ts:492-508` (тексты инструментов);
    `apps/roam/plugins/docs/docs-tools.ts:11,19,32`;
  - серверные сообщения об ошибках: `apps/roam/src/required-plugins.ts:199,206,223,340`,
    `apps/roam/src/plugin-policy.ts:363`, `apps/roam/src/things/tree.ts:217`, `apps/roam/src/plugin-kit/commands.ts:132`,
    `apps/roam/plugins/sign-in/messages.ts:31-48`, `apps/roam/plugins/ssh/messages.ts:95-111`;
  - переводы: `apps/roam/plugins/translations/catalogs/*` — 1478 строк с `Pi` (de/fr/es/ja/ko/zh),
    например `de/chrome.ts:155,161`, `fr/chrome.ts:172,251,287,323`;
  - тесты ожидают старый бренд: `apps/roam/plugins/docs/test/worker.test.ts:172`,
    `apps/roam/plugins/docs/test/server.test.ts:214,479` (`title: "Pi Roam"`), `apps/roam/test/files.test.ts` и др.
- **CLI/TUI A-Pi (coding-agent) — бренд Pi в строках и логотипе.**
  `packages/coding-agent/src/modes/interactive/interactive-mode.ts:438` (Intro «Radius ... for Pi by ... Pi»),
  `:1186,1236` («Pi can explain ...», «Ask it how to use or extend Pi»), `:1487` (`Pi works best with csi-u`),
  `:2410` (`start pi and`), `:4570` (`restart pi`), `:6815` (`within Pi`), `components/pi-logo.ts:36` (fallback «Pi»),
  `packages/coding-agent/src/core/system-prompt.ts:175,181` («inside pi», «Pi documentation»),
  `packages/coding-agent/src/extensions/mcp/runtime.ts:398` (`name: "pi"`),
  `packages/coding-agent/src/core/project-trust.ts:26` (через `APP_NAME` = `pi`),
  `packages/coding-agent/src/utils/version-check.ts`/`packages/coding-agent/src/core/remote-catalog-provider.ts`
  (комментарии «Pi»).
- **Attribution/identity противоречит README.** `packages/ai/src/utils/identity.ts:27-32`:
  `PI_ATTRIBUTION = { name: "pi", url: "https://pi.dev", ... }`, тогда как `packages/ai/README.md:458` заявляет
  `{ name: "a-pi", url: "https://github.com/DaniK-51/a-pi" }`, а `packages/durable/README.md:80` — что заголовки
  «name a-pi». Тесты фиксируют `pi` (`packages/coding-agent/test/sdk-client-identity.test.ts:142,163`,
  `packages/ai/test/identity.test.ts:129-163`).
- **macOS-приложение (apps/roam-mac) всё ещё называется Pi Roam.**
  `Config/App.xcconfig:9,10,12,13` (`PI_PRODUCT_NAME_dev = Pi Roam Dev`, `PI_PRODUCT_NAME_public = Pi Roam`,
  `com.earendil.pi-roam.dev`, `com.earendil.pi-roam`), строки разрешений `:38-49` («Pi Roam does not ...»),
  `App/PiApp.swift:40` (`WindowGroup("Pi Roam", id: "pi", ...)`), `PiKit/Sources/AppName.swift:1-16`,
  `Window/AboutPanel.swift:1,10`, `Window/PiMenuContent.swift:157,172`, `Window/PiMenuRow.swift:107`,
  `Resources/Localizable.xcstrings` (десятки строк «Pi isn't reachable.», «Pi switcher's value»,
  «Sign Pi out of Radius?» и т.д.), 2056 строк с `\bPi\b` в Swift-файлах.
  При этом `README.md:1,249,305,324-340,716-723,1111-1112` описывает `A-Pi Roam.app`, `A-Pi Roam Dev.app`,
  `com.earendil.a-pi-roam*`; тесты/скрипты уже ждут новое имя:
  `scripts/test/sign-app.sh:166` (ждёт `com.earendil.a-pi-roam`), `scripts/test/lib.sh:54`
  (`com.earendil.a-pi-roam.dev`), `scripts/variant.sh:9` (комментарий `com.earendil.a-pi-roam.dev`), тогда как
  `Config/*.xcconfig` и `PiKit/Sources/Logger+Pi.swift:25`, `PiKit/Tests/...:22-24` используют `pi-roam`.
  Также имя фреймворка/схемы/файлов `PiKit`, `Pi.xcodeproj`, `PiApp.swift`, `PiUITests` не переименовано.
- **Windows-приложение (apps/roam-windows) всё ещё Pi Roam/Pi.exe/Pi.Core.**
  `Package/variants.conf:21,30` (`PI_DISPLAY_NAME_* = Pi Roam*`), `:22,31`
  (`PI_ALIAS_* = pi-roam-dev-app`, `pi-roam-app`), `Package/AppxManifest.xml:28-29`
  (`Application Id="Pi"`, `Executable="Pi.exe"`), проекты/каталоги `Pi/`, `Pi.Core/`, `Pi.UITests/`,
  `Pi.Core/AppVariant.cs`, `Pi.Core/PiChoice.cs:1,7,15,29-110` (`--pi`), `Pi.Core/PageSignIn.cs:2,45`
  (`localStorage["pi.sign-in"]`), `Pi/Pi.csproj`, `Pi/PiWindow.xaml.cs`, ~1004 строки с `\bPi\b` в `*.cs`.
  При этом `README.md:1-20,240,247,338,360,370` описывает `A-Pi Roam`, `A-Pi.exe`, `A-Pi.Core/*`, `--a-pi`,
  алиасы `a-pi-roam-dev-app`/`a-pi-roam-app` — прямой рассинхрон с `variants.conf` и кодом.
- **Обновление/установка/релиз-скрипты и Nix.**
  - `scripts/local-release.mjs:55-67,127-132,147-160` — `createPiShim` создаёт shim `pi`/`pi.cmd`/`pi.ps1` поверх
    `node_modules/.bin/pi`, которого больше нет (bin-ключ `a-pi`); архивы/сообщения всё ещё `pi-*`, `pi.exe`.
  - `scripts/build-binaries.sh:3,130,135-137,170-175,184-198` — бинарь `pi`/`pi.exe`, архивы `pi-<platform>.*`,
    комментарий «Build pi binaries».
  - `packages/coding-agent/package.json:35` — `build:binary` пишет `dist/pi`.
  - `flake.nix:2,44,45` — `description = "Pi coding agent"`, `meta.description = "Pi coding agent"`,
    `program = ".../bin/pi"`; `nix/package.nix:127-128,149,155,170` — wrapper `$out/bin/pi`, `$out/lib/pi`,
    `mainProgram = "pi"` при bin-ключе `a-pi`.
  - `scripts/create-source-archive.sh:111` — `archive_root="pi-${version}"`;
    `.github/workflows/build-binaries.yml:64,73-74,109,171-185,237,267` — `pi-${VERSION}-source.tar.gz`,
    `pi-${platform}`; README при этом обещает `a-pi-${VERSION}-source.tar.gz` и каталог `a-pi-${VERSION}`
    (`README.md:158-161`). `scripts/auto-pi.sh:11,13` и инструкции `~/.local/bin/pi` (файл тоже `auto-pi.sh`);
    `scripts/smoke-test-codemode-binary.mjs:54` (`<pi-binary>`).
  - `scripts/session-transcripts.ts:80` — `spawn("pi", ...)`.
  - `.github/workflows/a-pi-roam-release.yml:20,144,156-159` и `apps/roam/test/release/release.test.ts:89,94-99,182-189`
    используют `/etc/pi`, тогда как docs используют `/etc/a-pi` (см. п.1).
- **GitHub workflows/шаблоны/доки с брендом Pi Roam.**
  `.github/ISSUE_TEMPLATE/package-report.yml:2,8,18,27` («Pi package», «Pi core»);
  `.github/workflows/a-pi-roam-release.yml:1,6,17,23,37,74,95,161-170`,
  `.github/workflows/a-pi-roam-mac-release.yml:1,11,20,25-26,54,360,374,516,553,748`,
  `.github/workflows/a-pi-roam-windows-release.yml:1,9,28,39,49,57,80-81,112,137,406-994` (в т.ч. имена артефактов
  `Pi-publish.zip`, `Pi-symbols-*`, `Pi-contents-*`, `Pi.appinstaller`, `Pi.exe`, `Pi.Core`);
  `.github/workflows/a-pi-roam-tests.yml:1,3` (`name: Pi Roam tests`);
  `.github/workflows/issue-analysis.yml:624,659`; `scripts/release-packages.test.mjs:29,31`;
  `scripts/sync-versions.js:6,88` и `sync-versions.test.mjs:95`; `scripts/check.mjs:2`;
  `scripts/check-model-type-comparison.mjs:3`; `scripts/publish-release-announcement.mjs:117-378` (сообщения «Pi ...»);
  `scripts/tool-stats.ts:159,165` (видимый HTML «Pi Tool Stats»);
  `packages/chord/src/node/files/index.ts:3`, `.../host-exports.ts:10`, `packages/chord/src/store/schema.ts:88`
  (комментарии «Pi Roam»); `packages/env/daemon/src/agent/service.rs:207,217,379-383` (ищет приложение `"Pi Roam"`,
  `"Pi Roam Dev"`, хотя docs/README называют `A-Pi Roam*`), `packages/env/src/connection.ts:569`,
  `packages/env/daemon/src/main.rs:1,126`, `packages/env/daemon/src/kept/unix.rs:166`, `pty/conpty.rs:66`;
  `packages/evals/src/harness.ts:265,269,388,425`, `packages/evals/evals/*.eval.ts:35,47` (сообщения «Pi ...»).
- **Описания пакетов/метаданные.** `packages/telemetry/package.json:4` (`... for pi`);
  `apps/roam/package.json:4` (`"description": "Pi Roam: ..."`), `scripts/release.mjs:3` (`Release script for pi-mono`),
  `nix/package.nix:28` (URL `pi.dev` — норма, но комментарии/описания «Pi» см. выше).
- **Пакетные доки/примеры/комментарии.** `packages/coding-agent/docs/index.md:17`, `docs/sessions.md:54`,
  `docs/docs.json:16` и `packages/coding-agent/docs/how-pi-works.md` — имя файла и ссылки остались `how-pi-works.md`
  (решение FIX-CI: ссылки восстановлены под фактическое имя; сам файл не переименован).
  `packages/ai/src/auth/oauth/openai-chatgpt.ts:17` (`AGENT_NAME_HINT = "Pi"`),
  `packages/ai/src/auth/oauth/openai-codex.ts:290` (`originator = "pi"`), `xai.ts:151` (`referrer: "pi"`),
  `packages/ai/src/types.ts:237,246,627,910,920` (комментарии «Pi ...»), `packages/ai/test/identity.test.ts:115-219`
  (ожидания `pi a-pi-*` — для wire с pi.dev это норма, но соседние тексты/аттрибуция противоречат README),
  `packages/agent/src/types.ts:364` (`declare module "@mariozechner/agent"` — исторический пример?),
  `packages/coding-agent/examples/sdk/*.ts` компилируют `~/.pi/agent`.

### 4. Слепое переименование сломало исторические `@mariozechner/*`-алиасы

Старый upstream-scope `@mariozechner/pi-*` остался в коде как legacy-совместимость, но его имена пакетов
переименованы в несуществующие `@mariozechner/a-pi-*`:

- `packages/coding-agent/src/core/extensions/virtual-modules.ts:34-41`
  (`@mariozechner/a-pi-agent-core`, `.../a-pi-tui`, `.../a-pi-ai`, `.../a-pi-coding-agent`);
- `packages/coding-agent/src/core/extensions/loader.ts:120-127`;
- `packages/coding-agent/src/core/resource-loader.ts:66-69`;
- `packages/coding-agent/vitest.config.ts:37-40`;
- `packages/coding-agent/src/modes/interactive/theme/theme.ts:649`
  (`THEME_KEY_OLD = Symbol.for("@mariozechner/a-pi-coding-agent:theme")`; до ребрендинга было
  `@mariozechner/pi-coding-agent:theme`, см. `f925ebc1`);
- `packages/coding-agent/examples/tsconfig.json:193`;
- тест `packages/coding-agent/test/suite/regressions/11156-pi-ai-models-virtual-module.test.ts:14-15` проверяет
  «legacy @mariozechner scope», ожидая `@mariozechner/a-pi-ai/models` (должно быть `@mariozechner/pi-ai/models`);
- тестовые фикстуры: `packages/coding-agent/test/config.test.ts:261-462` (`@mariozechner/a-pi-coding-agent` в
  pnpm/yarn/bun install-фикстурах; при этом ожидаемый новый scope остался `@new-scope/pi`),
  `scripts/sync-versions.test.mjs:55,91`;
- исторические CHANGELOG-записи также повсеместно переписаны на `@mariozechner/a-pi-*`:
  `packages/coding-agent/CHANGELOG.md` (десятки строк, напр. :2880, :3581, :5710, :6451),
  `packages/agent/CHANGELOG.md:819`, `packages/ai/CHANGELOG.md:1847,1930,1939,2065,2516`, `packages/tui/CHANGELOG.md:833`.

Дополнительно: старые алиасы `@earendil-works/pi-*` из `virtual-modules.ts`, `loader.ts`, `resource-loader.ts`
исчезли полностью (в `f925ebc1` они были). Если это намеренный breaking change — стоит зафиксировать; если нет —
legacy-алиасы `@earendil-works/pi-*` тоже пропали.

### 5. Прочие рассинхроны имён/ссылок

- `apps/roam-windows/README.md:247` утверждает, что `pi.exe` — команда coding agent; но bin coding-agent теперь `a-pi`
  (`packages/coding-agent/package.json:9-11`), а `Pi.exe` в приложении — Windows-приложение.
- `packages/env/docs/agent.md:252,254` ищет `A-Pi Roam.app`, `A-Pi Roam Dev.app`, но `packages/env/daemon/src/agent/service.rs:217,379-383`
  ищет `Pi Roam`, `Pi Roam Dev`; реальные `App.xcconfig:9,12` создают `Pi Roam*`.
- `apps/roam-mac/scripts/test/lib.sh:54` и `scripts/test/sign-app.sh:166` подменяют/проверяют
  `com.earendil.a-pi-roam.dev` / `com.earendil.a-pi-roam`, а `Config/App.xcconfig:10,13` и
  `PiKit/Tests/Installation/AppLocationTests.swift:24,135,153` — `com.earendil.pi-roam*`.
- `packages/coding-agent/docs/themes.md:61` ведёт на `tree/main/...` (валидный путь), но `:98` и остальные доки —
  на несуществующий `/schemas/...` (см. п.2).
- `scripts/local-release.mjs` и `FIX-RELEASE.md` «Что осталось» уже знают о shim `pi`; в этом аудите подтверждено, что
  это не исправлено.
- `packages/chord/src/store/schema.ts:88`/`packages/chord/test/store/import.test.ts:92` — комментарии «Pi Roam»
  при фактическом имени продукта A-Pi Roam.
- `packages/env/daemon/src/agent/relay.rs:55` (`"This machine runs pi-env without Pi.\n"`) и
  `packages/env/test/agent.test.ts:467` — видимый текст 404 и тест ожидают «Pi», а docs — «A-Pi» (`agent.md:172`).

## Уже починено

- **npm scope `@danik-51/*`** — все workspace-пакеты переведены (`06f47af3`), ошибочного `@dani-k-51` в tracked-файлах
  нет (проверено grep'ом по репо и lock/install-lock). `packages/coding-agent/package.json` — `@danik-51/a-pi-coding-agent`;
  `apps/roam/package.json` — `@danik-51/a-pi-roam`.
- **CLI bin `a-pi`** — `packages/coding-agent/package.json:9-11` `"bin": { "a-pi": "dist/bundle/cli.js" }`;
  smoke-фикстура и скрипт выровнены (`854a7bea`, `c95c19d4`, `1274621b`): `scripts/coding-agent-smoke.mjs:35`
  читает `manifest.bin["a-pi"]`, `scripts/coding-agent-smoke.test.mjs:36` — `bin: { "a-pi": ... }`;
  `scripts/coding-agent-smoke.mjs:6` — `@danik-51/a-pi-coding-agent`.
- **Восстановлены `pi.dev`-сервисы** (`e7e4f81f`): `packages/ai/src/utils/identity.ts`, `packages/ai/test/identity.test.ts`,
  `packages/coding-agent/src/{config.ts,cli/args.ts,core/remote-catalog-provider.ts,extensions/mcp/oauth.ts,package-manager-cli.ts,modes/interactive/interactive-mode.ts}`,
  `apps/roam/src/api/v1/shared/providers.ts`, `apps/roam/plugins/mcp/credential.ts` и тесты — `pi.dev`/`radius.pi.dev`
  снова на месте (кроме перечисленных выше остатков в README/схемах/исторических ссылках).
- **Восстановлены scope и исторические репозитории** (`2d9294ba`): `@earendil-works/*` для внешних пакетов,
  `pi-mono`/`badlogic/pi-share-hf`/`earendil-works/gondolin` в CHANGELOG/README, `LEGACY_REPO_RE` в
  `packages/coding-agent/src/utils/changelog.ts`; `@earendil-works/pi-images` и `elanor-*` не тронуты.
- **`packages/env` выровнен с Rust-демоном `pi-env`** (`1d6f3a61`): тесты `client_id`, head канала, `PI-ENV`,
  `bin/pi-env`, `pi-env-<uid>`, `--pi-env-agent` снова соответствуют wire настоящего демона.
- **Сгенерированные артефакты/тесты ребрендинга выровнены** (`3c782ac8`): схемы/доки `packages/ai`, `examples/hello`,
  `package-distribution.test.ts`, `extensions-discovery.test.ts`, ссылки `how-pi-works.md`.
- **Релизный gate и macOS-инфраструктура**: `20706802` (macOS build jobs non-blocking), `189114a3` (macOS убран из
  release gate; darwin CLI-бинари при этом собираются cross-compile на ubuntu), `5d2c9a15` (pi.dev-анонс non-blocking),
  `854a7bea` (smoke-test fixture bin key). Это исправления CI/релиза, а не переименование самого macOS-приложения
  (остатки см. выше).
- **`FIX-RELEASE.md`/`FIX-CI.md`** уже фиксируют: cost-guard тесты Node 24, flaky `remote-abort`, `node_modules/@danik-51/a-pi-coding-agent`
  и путь `packages/coding-agent/src/core/client-identity.ts` (в этих местах новых расхождений нет).

## Рекомендации (что починить и как)

**P0 — сломанное поведение/сборка:**

1. **Вернуть legacy-алиасы `@mariozechner/pi-*`** в `virtual-modules.ts:34-41`, `loader.ts:120-127`,
   `resource-loader.ts:66-69`, `vitest.config.ts:37-40`, `theme.ts:649`, `examples/tsconfig.json:193`,
   тестах `11156-...` и `config.test.ts`; либо осознанно удалить legacy-поддержку и убрать её из доков/тестов.
   Проверить также `@earendil-works/pi-*` (вернуть как legacy-алиасы или зафиксировать удаление в breaking changes).
2. **Выровнять `a-pi`/`pi` в runtime-идентификаторах CLI.** Явно решить и сделать одним способом:
   `package.json piConfig.name`/`src/config.ts` (`APP_NAME`, `CONFIG_DIR_NAME`, `~/.a-pi/agent`, `.a-pi`),
   `startup-ui.ts` `OFFICIAL_*`, `package-manager-cli.ts` (`${APP_NAME}.cmd`), тесты `app: "pi"`, скрипты
   `scripts/*stats*` и `migrate-sessions.sh`. Сейчас bin называется `a-pi`, а help/ошибки/пути — `pi`/`.pi`.
   Учесть миграцию существующих пользователей (`~/.pi` -> `~/.a-pi`, `.pi` -> `.a-pi`, Windows `pi.cmd` -> `a-pi.cmd`).
3. **Выбрать один публичный флаг Roam и путь конфигов.** Либо добавить/поддержать `--a-pi` (плюс совместимость с
   `--pi`), либо переписать docs/README/тесты на `--pi`; то же для `/etc/a-pi` vs `/etc/pi` и
   `~/.config/a-pi` vs `~/.config/pi` (`packages/env/src/paths.ts`, `daemon/src/paths.rs`, `platform-paths.json`,
   `apps/roam/src/config/places.ts`, docs `paths.md`/`apps/roam/README.md`/`developing.md`/`migrate.md`).
   Важно: `platform-paths.json` и `paths.test.ts`/`files.test.ts` уже падают, если менять только одну сторону.
4. **Починить релизные имена.** `scripts/local-release.mjs` (shim `a-pi`, `.bin/a-pi`, архивы `a-pi-*`),
   `scripts/build-binaries.sh`, `packages/coding-agent/package.json:35` (`dist/a-pi`), `nix/package.nix` +
   `flake.nix` (`bin/a-pi`, `lib/a-pi`, `mainProgram`), `scripts/create-source-archive.sh:111` + workflow
   `build-binaries.yml` + README (`a-pi-${VERSION}`), `scripts/auto-pi.sh` (или переименовать в `auto-a-pi.sh`),
   `scripts/session-transcripts.ts:80` (`spawn("a-pi")`), `pi-test.*` -> `a-pi-test.*` и ссылки на них
   (`README.md`, `packages/coding-agent/README.md`, `.pi/skills/interactive-testing.md`, `apps/roam/docs`).
   Пока не менять `pi-env` wire-идентификаторы Rust-демона и не трогать внешние `@earendil-works/*`.
5. **Синхронизировать имена приложений и bundle/alias.** Определиться, переименовываются ли macOS/Windows-приложения
   реально (сейчас docs/README говорят `A-Pi Roam`, `A-Pi Roam.app`, `com.earendil.a-pi-roam*`, `A-Pi.exe`,
   `A-Pi.Core`, `--a-pi`, `a-pi-roam-*-app`; код — `Pi Roam`, `Pi Roam.app`, `com.earendil.pi-roam*`, `Pi.exe`,
   `Pi.Core`, `--pi`, `pi-roam-*-app`). При переименовании обновить и `packages/env/daemon/src/agent/service.rs`
   (`APPS`), `relay.rs` (`OWNER_HTTP_TEXT`), `apps/roam-mac/scripts/test/*`, `apps/roam-windows/Workflows/*`,
   READMEs; если bundle ID остаётся `com.earendil.pi-roam*` — исправить README/скрипты/тесты, а не код.
6. **Починить сломанные ссылки, созданные заменой `pi.dev`.** Вернуть `pi.dev`/`raw.githubusercontent` или
   корректные пути для: install-скриптов (`README.md:28,34` и др.), `logo-auto.svg`, `docs/latest`,
   `$schema`/`$id` (схемы и generator'ы), `/session/#...` (`.pi/extensions/import-repro.ts`,
   `.github/workflows/issue-analysis.yml`), `/install?version=` в CHANGELOG; исправить искажённый текст
   `scripts/model-catalog-protocol.ts:2,8,11` и `scripts/update-model-catalog-pin.mjs:30`.
   `$schema`-URL — отдельное решение: либо опубликовать схемы по `github.com/DaniK-51/a-pi/schemas/...`, либо оставить
   `pi.dev/schemas/pi-roam-*.schema.json`/перейти на raw-пути репозитория (не забыть `apps/roam/test/schemas.test.ts`,
   `plugin.json` fixtures и `packages/coding-agent/scripts/generate-schemas.ts`).

**P1 — бренд и доки (после решения P0):**

7. **Пройти по UI/сообщениям и заменить оставшийся бренд `Pi`/`Pi Roam` на `A-Pi`/`A-Pi Roam`**:
   `apps/roam/plugins/*/messages.ts`, `apps/roam/plugins/translations/catalogs/*` (все локали), `apps/roam/src/bin.ts`,
   `required-plugins.ts`, `plugin-policy.ts`, `installable.ts`, `plugins/docs/docs-tools.ts`, `control/worker.ts`,
   `packages/coding-agent/src/modes/interactive/interactive-mode.ts`, `pi-logo.ts`, `system-prompt.ts`,
   `extensions/mcp/runtime.ts`, `packages/evals/*`, `scripts/publish-release-announcement.mjs`, `tool-stats.ts`;
   обновить ожидания тестов (`docs/test/*.test.ts`, `files.test.ts`, `startup-ui-program-status.test.ts`,
   `sdk-client-identity.test.ts`, `agent.test.ts` и т.п.).
8. **Доки/README/workflows/комментарии**: заменить оставшиеся `Pi Roam`/`Pi` в `apps/roam/docs/*`,
   `.github/workflows/*`, `.github/ISSUE_TEMPLATE/*`, `scripts/*`, `packages/env/docs/*`, `packages/chord/*`;
   исправить `.pi` vs `.a-pi` ссылки в `AGENTS.md` и `.pi/skills/github-work.md` (либо переименовать `.pi` в `.a-pi`,
   либо вернуть ссылки на `.pi`).
9. **Attribution/identity**: привести `PI_ATTRIBUTION.name/url` (`packages/ai/src/utils/identity.ts:27-32`) и
   `packages/ai/README.md:458`/`packages/durable/README.md:80` к одному решению (бренд `a-pi` vs совместимость с
   `pi.dev`); учесть, что `User-Agent: pi/<version>` и `pi-version` — wire-контракт `pi.dev`, их менять нельзя
   без поддержки на сервере. `packages/coding-agent/src/extensions/mcp/runtime.ts:398` (`name: "pi"`) и OAuth hints
   (`openai-chatgpt.ts:17`, `openai-codex.ts:290`, `xai.ts:151`) — по тому же решению.
10. **CHANGELOG**: не переписывать released-секции произвольно; отдельно решить, восстанавливать ли в них
    искажённые `@mariozechner/a-pi-*` и ссылки `github.com/DaniK-51/a-pi/issues/N` на исторические
    `@mariozechner/pi-*` / `github.com/.../pi-mono/issues/N` (сейчас в одном файле смешаны оба варианта), и
    зафиксировать это правило в `AGENTS.md`/скрипте релиза.
11. **Мелочи**: `scripts/release.mjs:3` (`pi-mono`), `scripts/preview-packages.mjs:2`, комментарии
    `packages/env/src/connection.ts:569`, `packages/env/daemon/src/main.rs:1`, `kept/unix.rs:166`, `pty/conpty.rs:66`;
    `packages/coding-agent/docs/how-pi-works.md` (переименовать файл и ссылки либо оставить как осознанное имя —
    сейчас ссылки на него корректны); `apps/roam/docs/target-api.md`/др. — огромный объём `Pi`-текста, чистить
    отдельным массовым проходом с ревью, чтобы не задеть `pi.*`-идентификаторы.
