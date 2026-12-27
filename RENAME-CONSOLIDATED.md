# Сводный отчёт: остатки переименования `pi` -> `a-pi`

Ветка: `audit/consolidated` от `main` (`5d2c9a15`). Только сводка трёх аудитов; код не изменялся.
Границы: `/home/daniyar/a-pi`, tracked-файлы. Неотслеживаемый `PLAN-SMOOTH-RELEASE.md` не включён.

## Как сводил

Источники (все три прочитаны полностью):

- `RENAME-AUDIT.md` (ветка `audit/rename-remnants`) — ~50 находок: общий проход по метаданным, URL, путям, бренду;
- `RENAME-AUDIT-2.md` (ветка `audit/rename-remnants-2`) — 79 находок: UI/CLI-строки, тесты, генерируемые артефакты;
- `RENAME-AUDIT-3.md` (ветка `audit/rename-remnants-3`) — 34 находки: метаданные, ссылки/URL, конфиги, скрипты и workflow'и.

Метод:

1. Объединил все находки в один список мест («файл:строка + что не так»), при совпадении места из разных
   отчётов сливал в одну запись, перечисления строк складывал в объединение (например, для
   `packages/coding-agent/src/config.ts` — `:604-606,626-651` из всех отчётов).
2. Разложил по трём группам по критериям задания:
   - **Группа 1** — реальные хвосты переименования: видимый бренд `pi`/`Pi`, рассинхрон доки<->код (флаги, пути,
     конфиг-директория, имена), битые URL после слепой замены, сломанные идентификаторы/алиасы, тесты и
     генерируемые артефакты под старые имена, метаданные;
   - **Группа 2** — осознанные остатки с известной причиной (внешние пакеты, сервисные URL, wire-идентификаторы,
     bundle-id, история); каждая позиция снабжена причиной;
   - **Группа 3** — то, что нельзя уверенно отнести к 1 или 2: спорное, требующее решения, потенциально
     осознанное, мелочи.
3. Для пар «код vs доки» (например `--pi` vs `--a-pi`) запись стоит в Группе 1 как рассинхрон; направление фикса
   (переименовывать код или приводить доки к коду) — отдельное решение, оно помечено в записях. Позиции, где само
   решение «менять или нет» неочевидно, вынесены в Группу 3.
4. Ключевые функциональные разрывы перепроверил по коду текущего `main` (не только по отчётам):
   `apps/roam/plugins/radius/channel.ts:47` (head `{"type":"a-pi-env"}`), `apps/roam/plugins/radius/agent-cli.ts:95`
   (парсер `^a-pi-env`), `packages/env/daemon/src/agent/channel.rs:85-89` + `main.rs:689` (ждут `pi-env`),
   `apps/roam/src/local-pipe.ts:19-23` vs `apps/roam-windows/Pi.Core/LocalPiChannel.cs:61-74` (pipe-префиксы),
   `packages/coding-agent/src/core/extensions/virtual-modules.ts:34-41` (`@mariozechner/a-pi-*`),
   `scripts/local-release.mjs:55-68` (shim `pi`), `apps/roam-mac/scripts/pins/payload-code.txt:8-9` vs
   `.github/workflows/env-daemons.yml:100-114` (раскладка `a-pi-env-<platform>`) — всё подтверждено.

Дубли: ~163 находки трёх отчётов сведены к 111 уникальному месту. Чаще всего дублировались: `APP_NAME`/`.pi`
(все три отчёта), `--pi`/`--a-pi` (все три), `pi-env` vs `a-pi-env` (все три), битые URL установщика/`$schema`
(все три), `@mariozechner/*` (два), бренд `Pi Roam` в UI (два).

Уже исправлено в `main` до аудитов (в отчёт не переносится): скоупы `@danik-51/*`, bin `"a-pi"`,
восстановленные сервисные URL `pi.dev`/`radius.pi.dev`, wire-тесты env `pi-env`, smoke-фикстура bin-ключа,
`LEGACY_REPO_RE`, сгенерированная model-схема с `A-Pi`.

## Группа 1: нужно фиксить

### 1.1 Функциональные разрывы контрактов (чинить первыми)

1. **Windows-канал sign-in не совпадает**: `apps/roam/src/local-pipe.ts:19-23,99` создаёт pipe `\\.\pipe\a-pi-roam-…`
   и HMAC `a-pi-roam-channel-v1`, а `apps/roam-windows/Pi.Core/LocalPiChannel.cs:61-74` ищет `pi-roam-…` /
   `pi-roam-channel-v1`; тест `apps/roam-windows/Pi.Core.Tests/LocalPiChannelTests.cs:37-40` закрепляет старый
   префикс. Канал sign-in на Windows перестанет совпадать с сервером.
2. **Radius-handshake отклоняется**: `apps/roam/plugins/radius/channel.ts:47` шлёт head `{"type":"a-pi-env",…}`,
   демон принимает только `type == "pi-env"` (`packages/env/daemon/src/agent/channel.rs:49,85-89`).
3. **`version()` всегда падает**: `apps/roam/plugins/radius/agent-cli.ts:95-96` парсит `^a-pi-env (\S+)$`,
   демон печатает `pi-env {VERSION}` (`packages/env/daemon/src/main.rs:689`).
4. **Подпись payload macOS не найдёт Mach-O**: `apps/roam-mac/scripts/pins/payload-code.txt:8-9` ждёт
   `…/bin/pi-env-darwin-{arm64,x64}/pi-env`, а CI кладёт `a-pi-env-<platform>/a-pi-env`
   (`.github/workflows/env-daemons.yml:100-114`, `apps/roam-mac/scripts/sign-app.sh:129-130`).
5. **Локальный smoke-релиза сломан**: `scripts/local-release.mjs:55-68,127-132` — `createPiShim` пишет
   `pi`/`pi.cmd`/`pi.ps1` и симлинк на `node_modules/.bin/pi`, которого больше нет (bin — `a-pi`);
   `.pi/skills/release.md:20-31` ждёт `/tmp/a-pi-local-release/node/a-pi`.
6. **`scripts/session-transcripts.ts:80`** — `spawn("pi", …)`, CLI теперь `a-pi` (и `--analyze` в `:7,137,246`
   называет `pi`).
7. **Nix ставит `bin/pi`**: `flake.nix:2,44-51` (`program = ".../bin/pi"`), `nix/package.nix:120-170`
   (`pname = "pi"`, wrapper `$out/bin/pi`, `$out/lib/pi`, `mainProgram = "pi"`), проверка
   `./result/bin/pi` в `.github/workflows/nix.yml:130-133` — при npm bin `a-pi`; README/quickstart обещают
   `nix profile upgrade a-pi`.
8. **Windows launcher ищет `pi.cmd`**: `packages/coding-agent/src/package-manager-cli.ts:81,140` строит
   `${APP_NAME}.cmd` = `pi.cmd`, npm кладёт `.bin/a-pi.cmd`.
9. **Legacy-имена пакетов не резолвятся** — см. 1.11 (там же функциональный эффект).

### 1.2 coding-agent: имя `pi` в CLI/TUI/сообщениях и метаданных

1. `packages/coding-agent/src/config.ts:604-606` — `APP_NAME = piConfigName || "pi"`,
   `CONFIG_DIR_NAME = ".pi"`; `packages/coding-agent/package.json:6-8` — `piConfig` без `"name"`,
   `configDir: ".pi"`; при bin `"a-pi"` help/ошибки/TUI/`process.title` печатают `pi` (влияет на
   `src/core/project-trust.ts:26` и др.).
2. `packages/coding-agent/src/cli/args.ts:343,519` — help: `update [source|self|pi]`, `Update pi`,
   `Command pi update runs to update pi itself`.
3. `packages/coding-agent/src/cli/auth-command.ts:19-21,41-48,85` — usage зашит как `pi auth …`, путь
   `~/.pi/agent/auth.json` (соседние строки уже `${APP_NAME}`).
4. `packages/coding-agent/src/package-manager-cli.ts:81,90,140,149,153,232,325,393-410,683,814` —
   `Managed Pi`, `Update pi`, `updating pi`, цель `pi`.
5. `packages/coding-agent/src/modes/interactive/interactive-mode.ts:438,1186,1236,1487,2410,4570,6815` —
   «Radius … for Pi by the builders of Pi», «Pi can explain … extend Pi», «Pi works best with csi-u»,
   «start pi and», «restart pi», «within Pi».
6. `packages/coding-agent/src/core/system-prompt.ts:175-185` — «inside pi», «Pi documentation»,
   «When reading pi docs».
7. `packages/coding-agent/src/modes/interactive/components/pi-logo.ts:36` — fallback логотипа `"Pi"`.
8. `packages/coding-agent/src/core/slash-commands.ts:28` — `/bug`: «Report a bug to the Pi developers».
9. `packages/coding-agent/src/core/settings-schema.ts:239,315,427` — описания настроек «Pi to Radius»,
   ``Command `pi update` …``, «Pi-managed HTTP clients» (источник сгенерированных схем, см. 1.14).
10. `packages/coding-agent/src/cli/setup.ts:5-7`, `src/rpc-entry.ts:8` — `process.env.AI_AGENT = "pi"`, а
    `docs/environment-variables.md:15` и CHANGELOG обещают `AI_AGENT=a-pi` (направление фикса — решение).
11. `packages/coding-agent/docs/usage.md:92` — обещает `a-pi-debug.log`; код (`src/config.ts:696`) пишет
    `${APP_NAME}-debug.log` = `pi-debug.log`.
12. `packages/coding-agent/src/extensions/mcp/index.ts:886,1100`, `src/cli.ts:567` — подсказки про `.pi/mcp.json`,
    доки описывают `.a-pi/mcp.json`.

### 1.3 Конфиг-директория `.pi`/`~/.pi` против доков `.a-pi`/`~/.a-pi`

1. Код/метаданные: `packages/coding-agent/src/config.ts:606,626-651` (`~/.pi/agent`, `.pi`),
   `packages/coding-agent/package.json:7`, `src/cli/startup-ui.ts:39-40,146` (`OFFICIAL_APP_NAME = "pi"`,
   `OFFICIAL_CONFIG_DIR_NAME = ".pi"`) — против доков `~/.a-pi/agent`, `.a-pi/*`:
   `packages/coding-agent/docs/configuration.md:3,26-37`, `docs/cli.md:101,164,309,353-358`,
   `docs/mcp.md:32,101,142`, `docs/extensions.md:9,70,127-134,263,270,280`, `docs/security.md:39-51,70`,
   `docs/sessions.md:66`, `docs/themes.md:63,134`, `docs/environment-variables.md:81`,
   `docs/containerization.md:23,64,70,166-178`, `docs/session-format.md:11,18`, `docs/packages.md:21,31`,
   `SECURITY.md:60-61`, `AGENTS.md:63`. Решить направление с миграцией пользователей (`~/.pi` ↔ `~/.a-pi`).
2. Скрипты/примеры на `.pi` (согласованы с кодом, зависят от решения из п.1):
   `scripts/read-tool-stats.mjs:9,59`, `scripts/edit-tool-stats.mjs:9-10,68`,
   `scripts/session-context-stats.mjs:9-11,40`, `scripts/stats.ts:118,134`, `scripts/tool-stats.ts:21`,
   `scripts/cost.ts:38`, `scripts/session-transcripts.ts:165,251`, `scripts/coding-agent-smoke.mjs:21`,
   `packages/coding-agent/scripts/migrate-sessions.sh:3,5,12`, `packages/coding-agent/examples/sdk/*.ts`
   (компилируют `~/.pi/agent`).
3. **Битые относительные ссылки**: `AGENTS.md:136,157` — на `.a-pi/skills/interactive-testing.md` и
   `.a-pi/skills/release.md` (каталога `.a-pi/` нет, реально `.pi/skills/…`); `.pi/skills/github-work.md:8,12-14` —
   на `.a-pi/prompts/*.md` (реально `.pi/prompts/*.md`).

### 1.4 Флаги `--pi` в коде против `--a-pi` в доках

1. Доки требуют `--a-pi`: `apps/roam/README.md:48,50,125,274`; `apps/roam/docs/developing.md:25,31-37,67-69,134-174,204`;
   `apps/roam/docs/migrate.md:42-43,52,60-68,83-84`; `apps/roam/docs/target-api.md:10872`;
   `apps/roam-mac/README.md:260,266,314,693,829,835,878,898`; `apps/roam-windows/README.md:16,19-20,247,338,370`;
   `apps/roam/plugins/sign-in/README.md:85`.
2. Код принимает только `--pi`: `apps/roam/src/bin.ts:92,95,165,928,1229`, `apps/roam/src/files.ts:26`;
   `apps/roam-windows/Pi.Core/PiChoice.cs:9,15,29,42,50,110`; `apps/roam-mac/Makefile:5,19`,
   `apps/roam-mac/PiKit/Sources/Pi/Pi.swift:137,145`, `PiKit/Sources/Pi/LocalPi.swift:273-275`.
3. Тесты закрепляют `--pi`: `apps/roam/test/support.ts:288,297`; `apps/roam/test/command.test.ts`
   (`:134,519,555,567,570,736-737,942,948,1106,1110,1243,1256,1259,1307,1313,1324-1364`);
   `apps/roam/test/login-command.test.ts:59,144,170,290`; `apps/roam-windows/Pi.Core.Tests/PiChoiceTests.cs:20-54`;
   `apps/roam-mac/PiKit/Tests/Window/PiMenuRowTests.swift:74-75`, `PiKit/Tests/Pi/LocalPiTests.swift:261`,
   `AppTests/Support/PackagedApp.swift:281`. Смежное: `--a-pi-root` vs `--pi-root` (`packages/evals/lab/README.md:27`
   vs `packages/evals/lab/lab.ts:25,143`), `--a-pi-env-agent` vs `--pi-env-agent` (см. 1.6).

### 1.5 Пути данных платформ: `Pi`/`pi` против `A-Pi`/`a-pi`

1. Код/фикстуры: `packages/env/src/paths.ts:1-12,33-58,73-90`, `packages/env/daemon/src/paths.rs:47-60,206`
   (`~/.config/pi`, `Application Support/Pi`, `%LOCALAPPDATA%\Pi`, `…/pi`); `packages/env/docs/platform-paths.json:2,16-205`;
   `apps/roam/src/config/places.ts:33,84,94,105` (`/etc/pi`, `Application Support/Pi`, `HKLM\SOFTWARE\Policies\Pi`),
   `apps/roam/src/files.ts:26,45,437`, `apps/roam/src/bin.ts:96-100`; `apps/roam/plugins/mcp/file-servers.ts:678`,
   `plugins/mcp/files-settings.tsx:46` (`~/.config/pi/mcp.json`, `.pi/mcp.json`).
2. Доки описывают `A-Pi`/`a-pi`/`/etc/a-pi`: `packages/env/docs/paths.md:3,19-39,64-86,129-135`;
   `apps/roam/README.md:54-65,106-127,228`; `apps/roam/docs/developing.md:26,37-38,53`;
   `apps/roam/docs/a-pi-roam.md:48-49,65`; `apps/roam/plugins/mcp/README.md:15,92-93,146-169`;
   `apps/roam/plugins/prompt/README.md:13,46-52`; `apps/roam/plugins/providers/README.md:114-116,149`;
   `apps/roam/plugins/tools/README.md:80-81`; `apps/roam/plugins/commands/README.md:61-62`;
   `apps/roam/docs/target-api.md:10699,10723` и др. Workflow `.github/workflows/a-pi-roam-release.yml:20,144,156-159`
   использует `/etc/pi` (совпадает с кодом, не с доками).
3. Тесты закрепляют старые пути: `packages/env/test/paths.test.ts:49-77`, `packages/env/test/ssh.test.ts:87-88,145`,
   Rust-тест `daemon/src/paths.rs:206`; `apps/roam/test/config/places.test.ts:9-27`, `apps/roam/test/command.test.ts:405`,
   `apps/roam/test/required-plugins.test.ts:38,42,217-323`, `apps/roam/test/release/release.test.ts:89,92-99`,
   `apps/roam/test/plugin-policy.test.ts:218`, `apps/roam/test/config/config-reader.test.ts:517`,
   `apps/roam/plugins/prompt/test/*`, `apps/roam/plugins/mcp/test/*`.
4. Временные имена/розетки: доки `packages/env/docs/semantics.md:84` (`a-pi-output-…`) и
   `packages/env/docs/paths.md:120-122` (`a-pi-ssh-*`, `a-pi-radius-*`, `a-pi-env-<user>`) против кода
   `packages/env/daemon/src/exec.rs:213,221` (`pi-output-…`), `apps/roam/plugins/ssh/runtime.ts:67` (`pi-ssh-*`),
   `apps/roam/plugins/ssh/agent.ts:23` (`pi-ssh-agent-*`), `apps/roam/plugins/radius/relay.ts:56` (`pi-radius-*`),
   `packages/env/daemon/src/kept/place.rs:26`, `daemon/src/kept/windows.rs:420-426` (`pi-env-<user>`).

### 1.6 Имена `pi-env`/`a-pi-env`: доки, CLI, бинарь, сервисы (wire остаётся `pi-env`, см. 2.5)

1. Доки описывают wire как `a-pi-env`/`a-pi-server.*` — привести к реальному wire `pi-env`/`pi-server.*`:
   `packages/env/docs/agent.md:27,66,89,91,120,123,149,172,181,183,192,245` (`client_id=a-pi-env`,
   `{"type":"a-pi-env"}`, `a-pi-server.host.v5`/`a-pi-server.channel.v1`, `bin/a-pi-env`),
   `packages/env/docs/protocol.md:7,284`, `packages/env/docs/http.md:40`, `packages/env/README.md:6,120`,
   `apps/roam/docs/radius-sharing.md:7,332`, `apps/roam/docs/target-api.md:2727,6266`.
2. CLI демона: `packages/env/daemon/src/main.rs:1-3,675-700`, `daemon/src/agent/mod.rs:53-66,315,650,674` —
   usage/ошибки `pi-env …`; `packages/env/daemon/Cargo.toml:2` — пакет `a-pi-env`; выбрать одно имя CLI
   (wire-идентификаторы не трогать).
3. Устанавливаемый бинарь: `packages/env/daemon/src/agent/state.rs:24,103-108`, `agent/mod.rs:431,507` — кладут
   `bin/pi-env` (`pi-env.exe`); доки обещают `bin/a-pi-env`; тесты закрепляют `bin/pi-env`
   (`packages/env/test/agent.test.ts:187,972,988`, `test/agent-launchd.test.ts:112`).
4. Сервис macOS: `packages/env/daemon/src/agent/service.rs:207,217,227,379-383` ищет `Pi Roam`/`Pi Roam Dev` и
   передаёт `--pi-env-agent` (`apps/roam-mac/App/Info.plist:46`, `PiKit/Sources/PiEnvAgent.swift:14`); доки —
   `A-Pi Roam.app`/`--a-pi-env-agent` (`packages/env/docs/agent.md:251-254`, `apps/roam-mac/README.md:934`);
   тест закрепляет старое (`packages/env/test/agent-launchd.test.ts:48-59,94,111`). Синхронизировать с итоговым
   именем приложения (см. 1.8).
5. Видимый текст 404: `packages/env/daemon/src/agent/relay.rs:55` — «This machine runs pi-env without Pi.»;
   `packages/env/test/agent.test.ts:467` закрепляет «Pi», доки `agent.md:172` пишут «A-Pi»;
   `packages/env/test/agent-paths.test.ts:103-104` (`pi-env: warning`). Функциональные разрывы клиента Roam с
   демоном — 1.1.2-1.1.3.

### 1.7 Бренд `Pi Roam` в UI, сообщениях и переводах (A-Pi Roam)

1. Веб/CLI Roam: `apps/roam/src/server.ts:1302` (`<title>Pi Roam</title>`), `src/installable.ts:71`
   (`apple-mobile-web-app-title`), `src/web/messages.ts:13-14`, `src/bin.ts:92,95-101,152-196,279,564,751,1559`
   (usage «Pi Roam», «The Pi», «Print Pi Roam's version», «Pi Roam on …»).
2. Серверные сообщения об ошибках: `apps/roam/src/required-plugins.ts:199,206,223,340`, `src/plugin-policy.ts:363`,
   `src/things/tree.ts:217`, `src/plugin-kit/commands.ts:132`.
3. Сообщения плагинов (английские исходники, `Pi`/`Pi Roam`): `plugins/onboarding/messages.ts:11-91`
   («Build your Pi», `~/.config/pi/AGENTS.md`, `.pi/skills`), `plugins/home/messages.ts:19-77`,
   `plugins/transcript/messages.ts:177-235` («Message Pi…», «Send to Pi»), `plugins/sign-in/messages.ts:19-48`,
   `plugins/backup/messages.ts:17,62-125`, `plugins/ssh/messages.ts:19-111`, `plugins/mcp/messages.ts:24-74`,
   `plugins/chrome/messages.ts:49,166,173,197,221,252,258,287,328`, `plugins/commands/messages.ts:22-69`,
   `plugins/secrets/messages.ts:14-46`, `plugins/radius/messages.ts:19-178`,
   `plugins/public-address/messages.ts:11-36`, `plugins/files/messages.ts:126,128`, `plugins/ports/messages.ts:29,52`,
   `plugins/terminals/messages.ts:67`, `plugins/vcs/messages.ts:20`, `plugins/things/page-messages.ts:113-457`,
   `plugins/control/messages.ts:121,138`, `plugins/prompt/messages.ts:22,32`;
   тексты инструментов: `plugins/control/worker.ts:135-508`, `plugins/docs/docs-tools.ts:11,19,32`.
4. Переводы: `apps/roam/plugins/translations/catalogs/{de,fr,es,ja,ko,zh-Hans,zh-Hant}` — 151 файл, ~1070 строк
   `Pi`/`Pi Roam` (напр. `de/chrome.ts:155-246`, `fr/chrome.ts:172-323`, `es/onboarding.ts:76-81`,
   `zh-Hant/ssh.ts:106`), при том что глоссарии уже требуют `A-Pi` (`catalogs/de/GLOSSARY.md:26,40`,
   `catalogs/fr/GLOSSARY.md:17,45`); проверяются `check:translations` и `translations/test/catalogs.test.ts`.
5. Доки, отдаваемые docs-плагином, и тест-раннер: `apps/roam/plugins/docs/test/server.test.ts:214-215,479`
   (`title: "Pi Roam"`), `plugins/docs/test/worker.test.ts:172`; `apps/roam/scripts/test.ts:112-648`,
   `scripts/test-temp.ts:183-195` (сообщения «Pi Roam tests»); `apps/roam/test/test-plan.test.ts:130,471,476`,
   `test-temp.test.ts:247,251`; workflow `.github/workflows/a-pi-roam-tests.yml:1,3` (`name: Pi Roam tests`).

### 1.8 Desktop-приложения: `Pi Roam`/`Pi.exe` против `A-Pi Roam`/`A-Pi.exe` (направление — решение)

1. macOS product name: `apps/roam-mac/Config/App.xcconfig:9,12` (`Pi Roam Dev`/`Pi Roam`), `Makefile:17`,
   `PiKit/Sources/AppName.swift:1-16` (fallback «Pi Roam»), `App/PiApp.swift:40` (`WindowGroup("Pi Roam", id: "pi")`),
   `Window/AboutPanel.swift:1,10`, `Window/PiMenuContent.swift:157,172`, `Window/PiMenuRow.swift:107`,
   `Window/WindowCover.swift:118,135` («Start a Pi with pi-roam»),
   `PiKit/Sources/Resources/Localizable.xcstrings` (десятки строк «Pi isn't reachable.», «Sign Pi out of Radius?»;
   `:128-129` — ключ/комментарий с `Pi Roam`/`pi-roam`), ~2056 строк `\bPi\b` в Swift; README
   (`apps/roam-mac/README.md:1,249,304-305,324-340,716-723,1111-1112`) обещает `A-Pi Roam.app`.
2. macOS bundle id `com.earendil.pi-roam*` (сам id — см. 2.6), но скрипты/тесты ждут `com.earendil.a-pi-roam*`:
   `apps/roam-mac/scripts/test/lib.sh:54`, `scripts/test/sign-app.sh:166`, `scripts/variant.sh:9` (комментарий),
   README `:304-305,314,716` — против `Config/App.xcconfig:10,13`, `PiKit/Sources/Logger+Pi.swift:25`,
   `PiKit/Tests/Installation/AppLocationTests.swift:24,135,153`. Исправить скрипты/README под
   `com.earendil.pi-roam*` (решение из 2.6).
3. Windows: `apps/roam-windows/Package/variants.conf:20-35` (`Earendil.PiRoamDev`/`Earendil.PiRoam`,
   `Pi Roam Dev`/`Pi Roam`, alias `pi-roam-dev-app`/`pi-roam-app`, dl-каналы `pi-roam-windows*`),
   `Package/AppxManifest.xml:28-33` (`Application Id="Pi"`, `Executable="Pi.exe"`, `pi.exe`/`pi-roam`),
   `Pi.Core/AppVariant.cs:16,19`, ~1004 строки `\bPi\b` в `*.cs`; README (`apps/roam-windows/README.md:1-20,240-247,
   338,357-370`) обещает `A-Pi Roam`, `A-Pi.exe`, `A-Pi.Core/*` (несуществующие пути), alias `a-pi-roam-*-app`.
4. Релизная идентичность: `.github/workflows/a-pi-roam-mac-release.yml:1-748`,
   `.github/workflows/a-pi-roam-windows-release.yml:1-994` — артефакты `Pi-publish.zip`, `Pi-symbols-*`,
   `Pi-contents-*`, `Pi.appinstaller`, `Pi.exe`, `Pi.Core`, каналы `pi-roam-windows-*-release`,
   `TEST_CHANNEL_URL=…/pi-roam-windows-dev/…`; `apps/roam-windows/ci/sign-pack.ps1:62,71,81`,
   `Package/verify.ps1:43,165-175` — свести с выбранными именами.
5. Имена файлов/проектов не переименованы (`PiKit`, `Pi.xcodeproj`, `PiApp.swift`, `Pi/`, `Pi.Core/`, `Pi.UITests/`) —
   косметика, см. также 3.7; `packages/env/daemon/src/agent/service.rs:207,217,379-383` ищет приложение
   `"Pi Roam"`/`"Pi Roam Dev"` — синхронизировать с итоговым именем (см. 1.6.4).

### 1.9 Битые URL после слепой замены `pi.dev` -> `github.com/DaniK-51/a-pi`

1. Установщики (файлов в репозитории нет; рабочие адреса — `pi.dev/install.sh|install.ps1`,
   `packages/coding-agent/src/package-manager-cli.ts:1329-1330`): `README.md:28,34`,
   `packages/coding-agent/README.md:28,34`, `packages/coding-agent/docs/quickstart.md:12,16,131`
   (`…/install.sh`, `…/install.ps1`); `apps/roam/docs/install.md:15-16,28-32,297-300` (`…/roam/install.sh`,
   текст `:31` сам себе противоречит).
2. Логотип: `README.md:3`, `packages/coding-agent/README.md:3` — `…/logo-auto.svg` (файла нет; было
   `pi.dev/logo-auto.svg`).
3. Документация: `README.md:54` — `…/docs/latest` (не страница docs; было `pi.dev/docs/latest`).
4. Сервисы подменены на репозиторий (было `pi.dev`): `packages/coding-agent/docs/models.md:15` («overlay newer
   catalog data from github.com/…»), `docs/cli.md:297` (проверка версии ходит в `pi.dev/api/latest-version` —
   `src/utils/version-check.ts:5`), `packages/ai/README.md:452,458`, `README.md:66,176` («model catalog / installer»),
   `SECURITY.md:46`, `packages/env/docs/paths.md:14`, `apps/roam/plugins/providers/README.md:96,155`;
   скрипты/комментарии: `scripts/publish-model-catalog.mjs:27,230`, `scripts/model-catalog-minimum-version.mjs:2`,
   `scripts/check-model-catalog-compat.mjs:5,132`, `scripts/update-model-catalog-pin.mjs:30`,
   `scripts/model-catalog-protocol.ts:2,8,11` (в `:8` склейка `DaniK-51/github.com/DaniK-51/a-pi`),
   `scripts/release.mjs:20,352`; workflow'ы: `.github/workflows/publish-model-catalog.yml:70`, `nix.yml:5,83`,
   `build-binaries.yml:499` (шаг «Announce verified release on github.com/…» публикует в pi.dev-инфраструктуру);
   ~35 файлов с оборотами «github.com/DaniK-51/a-pi's/serves/answers/keeps» (напр.
   `apps/roam/plugins/providers/provider-catalog.ts:3,14,16,61,130`, `plugins/providers/pi-dev-catalog.ts:1,3,41`,
   `packages/ai/src/models.ts:207`).
5. `$schema`/`$id` (202 файла) не резолвятся и не совпадают с путями в репозитории:
   `apps/roam/schemas/a-pi-roam*.schema.json:3`, `apps/roam/scripts/generate-schemas.ts:18`,
   `packages/coding-agent/schemas/*.schema.json:3`, `scripts/generate-schemas.ts:22`,
   `scripts/generate-references.ts:61`, `src/core/mcp-config-schema.ts:2`,
   `src/modes/interactive/theme/{light,dark}.json:2`, `apps/roam/plugins/commands/keys-json.tsx:30`,
   `apps/roam/src/plugin-kit/templates.ts:129`, `apps/roam/examples/hello/plugin.json:2`, 175 `plugin.json`,
   `packages/coding-agent/docs/{settings,mcp,models,models-configuration,keybindings,themes}.md`;
   `packages/coding-agent/schemas/mcp.schema.json:295` («CIMD on github.com/…»). Решение: публиковать схемы по
   этим URL, raw-пути форка или вернуть `pi.dev/schemas/…`.
6. Share-ссылки `/session/#…` (должно быть `pi.dev/session/#…`, `src/config.ts:617`):
   `.pi/extensions/import-repro.ts:13,86,300`, `.github/workflows/issue-analysis.yml:46,569`.
7. Шаблоны issues: `.github/ISSUE_TEMPLATE/package-report.yml:2,8,18,27` («Pi package listed on github.com/…» —
   каталог пакетов был на `pi.dev`), `bug.yml:14` («validate first with `pi -ne`» — bin теперь `a-pi`).
8. `README.md:207` — «`github.com/DaniK-51/a-pi` domain graciously donated by» — бессмысленный текст после
   замены домена (в оригинале — `pi.dev`).

### 1.10 Сломанные идентификаторы и примеры в доках после слепой замены

1. `(a-pi: ExtensionAPI)` — невалидный JS/TS-идентификатор (далее в примерах `pi.on(…)`, `pi.registerTool(…)`):
   `packages/coding-agent/docs/extensions.md:76,193,222,1189,2176,2539,2704,3181`,
   `docs/custom-provider.md:39,58`, `docs/virtual-models.md:36`, `docs/tui.md:78`.
2. `packages/coding-agent/docs/extensions.md:1381,1407,1444,1478` — «captured old `a-pi`» вместо `pi`
   (реальная ошибка `src/core/extensions/runner.ts:736` говорит `captured pi`).
3. Ключ манифеста `"a-pi"` вместо `"pi"`: `packages/coding-agent/docs/packages.md:5,59,67,92`,
   `docs/extensions.md:297` — код читает только `pkg.pi` (`src/core/pi-manifest.ts:21-33`).
4. Несуществующие API/типы `a-pi-messages`, `a-pi-image`, `a-pi-decision`, `api/a-pi-image.lazy`,
   `Model<'a-pi-messages'>`: `packages/ai/README.md:353,894,900,911,919,932,950,1014,1020,1031,1039`,
   `packages/coding-agent/docs/models.md:229` — реально `pi-messages`/`pi-image`/`pi-decision`
   (`packages/ai/src/providers/radius-config.ts:13,22,31`, `src/api/pi-image.ts:81`, `*.lazy.ts`).
5. `packages/durable/README.md:164,302,306,322` — подпуть `/images/a-pi-images` не существует; реальные экспорты
   `./images/pi-images*` (`packages/durable/package.json:69-85`).
6. `packages/ai/README.md:450-458`, `packages/durable/README.md:80` — обещают `User-Agent: a-pi/<version>` и
   `PI_ATTRIBUTION = { name: "a-pi", url: github }`; код — wire `pi/<version>`, `name: "pi"`, `pi.dev`
   (`packages/ai/src/utils/identity.ts:27-31,100-101`, `packages/ai/test/identity.test.ts:64-90,129-152`,
   `packages/agent/test/agent.test.ts:1203-1226`) — README привести к wire (см. 2.4); решение по атрибуции — 3.2.
7. Невалидные примеры `k.a-pi`, `n.a-pi`, `things.a-pi`, `const a-pi`:
   `apps/roam/docs/recipes.md:195-208,565-573,846-847,1630,1650,2042,3013,4245-4246`,
   `apps/roam/docs/testing.md:445-446` — реально `k.pi`, `n.pi`, `things.pi`.
8. `apps/roam/docs/target-api.md:3350,3381,3725,7502,10663,10723`, `apps/roam/docs/names.md:18` —
   kind `pi.things.a-pi`/`pi.things.a-pi-relays`, `lookUp(a-pi, …)`, `a-pi: LayerRead<T>`; реально `pi.things.pi`
   (`apps/roam/src/things/workspace.ts:17`, `migrate/reset.ts:3389`, `migrate/prereset.ts:3488`),
   `pi.things.pi-relays` (`src/things/pi-relays.ts`).
9. Несуществующие имена файлов/роутов в доках: `apps/roam/docs/target-api.md:6211`,
   `docs/radius-sharing.md:155,275`, `docs/install.md:332` (`a-pi-relay.ts`, `a-pi-relays.ts`,
   `a-pi-relays.test.ts`; реально `plugins/radius/pi-relay.ts`, `src/things/pi-relays.ts`,
   `test/things/pi-relays.test.ts`); `docs/base.md:31` (`a-pi-config.ts`; реально `pi-config.ts`);
   `docs/plugins.md:920` (`a-pi-keys-server.ts`; реально `pi-keys-server.ts`);
   `docs/target-api.md:6204-6209`, `docs/radius-sharing.md:155` (`GET /v1/a-pi/servers`; код ходит
   `/v1/pi/servers` — `apps/roam/plugins/radius/radius-api.ts:61-261`).
10. Doc-идентификаторы `a-pi:<topic>` вместо `pi:<topic>`: `apps/roam/docs/a-pi-roam.md:69-79`,
    `apps/roam/docs/README.md:201-205`, `apps/roam/docs/harness.md:575-590`,
    `apps/roam/plugins/docs/README.md:10,35-49,74` — код `pi:<topic>` (`plugins/docs/docs-found.ts:86-87`,
    `docs-tools.ts:19,60`, `own.ts:24,91`, `identity-section.ts:22`; тесты ожидают `pi:a-pi-roam`, `pi:recipes`).
11. Грамматика после замены «A A-Pi»/«a A-Pi»/«A A-Pi's»: `apps/roam/README.md:123`, `apps/roam/docs/base.md:84`,
    `apps/roam/docs/README.md:201`, `packages/env/docs/paths.md:19,29,31-33,58,60,65-67,77-79,103,118,129-135`,
    `packages/env/docs/agent.md:136,257`, `SECURITY.md:55`, `packages/coding-agent/docs/containerization.md:163`.

### 1.11 Сломанные `@mariozechner/*`-алиасы

1. Legacy-совместимость `@mariozechner/pi-*` переписана слепой заменой на несуществующие
   `@mariozechner/a-pi-*` (до ребрендинга было `@mariozechner/pi-*`, см. `git show f925ebc1:<path>`); старые
   расширения/импорты больше не резолвятся:
   `packages/coding-agent/src/core/extensions/virtual-modules.ts:34-41`,
   `packages/coding-agent/src/core/extensions/loader.ts:120-127`,
   `packages/coding-agent/src/core/resource-loader.ts:66-69`, `packages/coding-agent/vitest.config.ts:37-40`,
   `packages/coding-agent/src/modes/interactive/theme/theme.ts:649` (`THEME_KEY_OLD = Symbol.for("@mariozechner/a-pi-coding-agent:theme")`),
   `packages/coding-agent/examples/tsconfig.json:193`; тесты/фикстуры:
   `packages/coding-agent/test/suite/regressions/11156-pi-ai-models-virtual-module.test.ts:14-15` (ждёт
   `@mariozechner/a-pi-ai/models` вместо `@mariozechner/pi-ai/models`), `packages/coding-agent/test/config.test.ts:261-462`
   (pnpm/yarn/bun install-фикстуры), `scripts/sync-versions.test.mjs:55,91`. Вернуть `@mariozechner/pi-*` или
   осознанно удалить legacy-поддержку и убрать её из доков/тестов. Судьба алиасов `@earendil-works/pi-*` — 3.3.

### 1.12 Релиз, сборка, Nix и скрипты: имена `pi` против `a-pi`

1. `scripts/build-binaries.sh:3,130,135-137,170-175,184-200` — бинарь `pi`/`pi.exe`, архивы `pi-<platform>.*`,
   wrapper-каталог `pi`, комментарий «Build pi binaries».
2. `.github/workflows/build-binaries.yml:64,73-74,94-99,109,171-185,237-277` — ассеты `pi-${VERSION}-source.tar.gz`,
   `pi-<platform>`; `scripts/create-source-archive.sh:111` — `archive_root="pi-${version}"`; README
   (`README.md:158-162`) обещает `a-pi-${VERSION}-source.tar.gz` и каталог `a-pi-${VERSION}`.
3. `packages/coding-agent/package.json:35` — `build:binary` пишет `dist/pi` (bin — `a-pi`).
4. `scripts/auto-pi.sh:4-6,11,13,36,62,70` — dev-wrapper: symlink `~/.local/bin/pi`, поиск `pi` в PATH,
   тексты «stable pi»; имя файла `auto-pi.sh` — переименовать или оставить как есть.
5. `scripts/local-release.mjs:50,55-68,147-160` — shim `pi`/`pi.cmd`/`pi.ps1`, архивы `pi-<platform>` (функционально —
   1.1.5); `.pi/skills/release.md:48` ссылается на job `announce-a-pi-dev-release`, фактический job —
   `announce-pi-dev-release` (`.github/workflows/build-binaries.yml:464,472,513,544-546`).
6. `scripts/release.mjs:3` («Release script for pi-mono»), `scripts/publish.mjs:41` («Publishing pi packages»),
   `scripts/preview-packages.mjs:2` («Preview builds of pi's packages»), `scripts/smoke-test-codemode-binary.mjs:54`
   (`<pi-binary>`).
7. `scripts/sync-versions.js:6,88` (+ `scripts/sync-versions.test.mjs:95`), `scripts/release-packages.test.mjs:29,31`,
   `scripts/check.mjs:2`, `scripts/check-model-type-comparison.mjs:3` — бренд в заголовках/сообщениях.
8. `scripts/publish-release-announcement.mjs:117-378` — анонсы «Pi …»; `scripts/tool-stats.ts:21,159,165` —
   видимый HTML «Pi Tool Stats».
9. `.github/workflows/issue-analysis.yml:46,415,624,659` — пользовательские команды `pi "/ir …"`/`pi "/is …"`
   (bin — `a-pi`), сообщения «Pi issue analysis …» (share_url `:569` — 1.9.6).
10. Dev-скрипты `pi-test.*` против доков `a-pi-test.*`: файлы в корне `pi-test.sh`, `pi-test.ps1`, `pi-test.bat`
    (`pi-test.bat:9,13` ссылается на `pi-test.ps1`); доки ожидают `a-pi-test.sh` и `--a-pi-root`:
    `README.md:110`, `packages/coding-agent/README.md:79,82`, `.pi/skills/interactive-testing.md:12,19`,
    `packages/evals/lab/README.md:27,29,35`; `packages/evals/lab/lab.ts:25,143` использует `--pi-root` и
    `pi-test.sh`; `test.sh:14,20,28-29` — temp-имена `pi-test.*`. Переименовать файлы или привести доки.

### 1.13 Тесты, закрепляющие старые имена и строки

1. `packages/coding-agent`: `test/program-status-reporter.test.ts:54`, `test/startup-ui-program-status.test.ts:97,115,140,157,168,178`
   (`app: "pi"`); `test/config-schemas.test.ts:57-58,212` («Pi Coding Agent Theme»);
   `test/session-file-invalid.test.ts:62` («not a valid pi session»); `test/resource-loader.test.ts:106,149`
   (`Run "pi remove …"`); `test/interactive-mode-bug-report-hint.test.ts:22` (``pi config``, ``pi -ne``);
   `test/subagent-extension.test.ts:461-468` (`pi.exe`, `join(binDir, "pi")`); `test/mcp-extension.test.ts:665`
   (`clientInfo.name = "pi"` — решение 3.2); `test/package-command-paths.test.ts:75-1328` (много: `pi.cmd`,
   `pi install`, `Updated pi`, `bin: { pi: … }`, `.pi/agent`); `test/package-manager.test.ts` (`.pi/agent`,
   `.pi/extensions`, `pi`-манифест); `test/settings-manager.test.ts:20,393,411` (`.pi`);
   `test/first-time-setup.test.ts:111` («colored pi logo»); `test/pi-user-agent.test.ts:9` — wire `pi/1.2.3`
   (ок, см. 2.4; но противоречит `packages/ai/README.md:450`).
2. `apps/roam`: `test/installable.test.ts:57,83`; `test/command.test.ts:405,510,759,1551`;
   `test/release/release.test.ts:89,92-99,155,173,244`; `plugins/docs/test/server.test.ts:210-215,459-521,479`,
   `plugins/docs/test/worker.test.ts:161-199,172`, `plugins/docs/test/web.test.tsx:43`, `plugins/docs/test/search.test.ts:76`
   (заголовок «Pi Roam», ID `pi:`); `plugins/onboarding/test/session-steps.test.tsx:315`;
   `plugins/host-bridge/test/route.test.ts:56`, `transport.test.ts:53`, `server.test.ts:84`;
   `plugins/ssh/test/runtime.test.ts:119-122`; `test/config/places.test.ts:9-27`, `test/required-plugins.test.ts:38,42,217-323`,
   `test/plugin-policy.test.ts:218`, `test/config/config-reader.test.ts:517`, `plugins/prompt/test/*`,
   `plugins/mcp/test/*` (`.config/pi`, `.pi`); `test/test-plan.test.ts:130,471,476`, `test-temp.test.ts:247,251`;
   `test/files.test.ts`.
3. `packages/env`: `test/paths.test.ts:49-77`; `test/ssh.test.ts:87-88,145`; `test/agent.test.ts:187,454-467,972,988,1075`;
   `test/agent-launchd.test.ts:48-59,94,111-112`; `test/agent-paths.test.ts:103-104`.
4. Desktop: `apps/roam-windows/Pi.Core.Tests/AppVariantTests.cs:16,22,33`, `PiChoiceTests.cs:20-54`,
   `LocalPiChannelTests.cs:37-40`; `apps/roam-mac/PiKit/Tests/AppNameTests.swift:22-24`,
   `Installation/AppMoveTests.swift:176-177`, `Installation/AppLocationTests.swift:24,135,153,248`,
   `Window/WindowCoverTests.swift:38,91,96,115-116`, `Pi/LocalPiTests.swift:261`, `Pi/LocalPisTests.swift:51,97,148`,
   `Pi/PiTests.swift:73-74`, `Window/PiMenuRowTests.swift:74-75`, `AppTests/LaunchTests.swift:111`,
   `AppTests/Support/PackagedApp.swift:62,281,338`, `UITests/PiUITests.swift:108,145,408,462,515,603`.

### 1.14 Генерируемые артефакты и фикстуры с брендом

1. `packages/coding-agent/schemas/settings.schema.json:16,275,680` («Pi to Radius», ``pi update``/«Pi itself»,
   «Pi-managed») — источник `src/core/settings-schema.ts:239,315,427` (см. 1.2.9).
2. `packages/coding-agent/schemas/theme.schema.json:346-347` и `src/modes/interactive/theme/theme-schema.ts:86-87` —
   `Pi Coding Agent Theme` / `Theme schema for Pi coding agent`; тест `test/config-schemas.test.ts:57-58` закрепляет.
3. `packages/coding-agent/schemas/mcp.schema.json:134,221-222,278,295` — `pi provider`, `Pi MCP Servers`,
   `pi coding agent`, `Default: pi`, «How pi identifies itself» (источник `src/core/mcp-config-schema.ts`).
4. `apps/roam/schemas/a-pi-roam-plugin.schema.json:21,136` — «Pi Roam's shipped plugins», «Pi Roam's icon set»
   (источник `apps/roam/src/plugin-manifest.ts:427,432`).
5. Переводы и `packages/env/docs/platform-paths.json` — см. 1.7.4 и 1.5.1. Перегенерировать схемы после правки
   источников (`npm run generate:schemas` в coding-agent и Roam).

### 1.15 Метаданные пакетов, README и сообщения инструментов

1. Описания пакетов: `apps/roam/package.json:4` («Pi Roam: one Pi per person…»), `apps/roam/plugins/package.json:4`
   («Pi Roam's built-in plugins…»), `packages/durable/package.json:4` («…runtime for Pi»),
   `packages/env/package.json:4` («…for Pi Durable…»), `packages/mcp/package.json:4` («…client for pi…»),
   `packages/telemetry/package.json:4` («…for pi»),
   `packages/coding-agent/install-lock/package.json:5` («Lockfile root used by the Pi installer and updater.» —
   эмитится `scripts/generate-coding-agent-install-lock.mjs:250`).
2. Сообщения/бренд в инструментах evals: `packages/evals/src/harness.ts:265,269,388,425`,
   `packages/evals/evals/*.eval.ts:35,47` («Pi …» в выводе).
3. README/доки с брендом и рассинхронами — разнесены по 1.2-1.12; LICENSE ок (см. 2.9); отдельного
   внимания требует `README.md:207` (1.9.8).

## Группа 2: не фиксим (известные причины)

### 2.1 Внешние npm-пакеты и скоупы `@earendil-works/*`

`@earendil-works/elanor-react`, `@earendil-works/elanor-markdown`, `@earendil-works/design-tokens`,
`@earendil-works/gondolin`, `@earendil-works/pi-images` (`packages/durable/src/images/pi-images/*`,
`packages/durable/test/images-pi-images.test.ts`), `@earendil-works/*` в `.npmrc:3`.
**Причина:** чужие внешние пакеты/пространства имён, не бренд форка; их имена нельзя менять из нашего репозитория.

### 2.2 Сервисные URL и инфраструктура Earendil

`https://pi.dev`, `https://radius.pi.dev`, `https://dl.earendil.com`, `https://pkg.earendil.com`,
`https://rfc.earendil.com`, `https://radius.earendil.com`, `security@earendil.com` — в коде эти адреса **должны**
оставаться как есть: `packages/ai/src/utils/identity.ts:29,115`, `packages/coding-agent/src/config.ts:617`,
`src/utils/version-check.ts:5`, `src/core/remote-catalog-provider.ts:14`, `src/package-manager-cli.ts:56,1329-1330`,
`packages/ai/src/providers/radius-config.ts:5`, `packages/ai/src/auth/oauth.ts:159-161`,
`apps/roam/src/api/v1/shared/providers.ts:21,36`, `apps/roam/plugins/mcp/credential.ts:23`,
`apps/roam/plugins/radius/gateway.ts:5`, `packages/env/daemon/src/agent/mod.rs:49`, `daemon/src/agent/net.rs:101-150`,
`nix/package.nix:28`.
**Причина:** это адреса живых внешних сервисов (каталог моделей, OAuth CIMD, share viewer, installer API,
version check, gateway); подмена их на URL репозитория уже была ошибкой — см. 1.9.4.

### 2.3 Кодовые идентификаторы `pi.*` и переменные окружения `PI_*`

Пространства имён плагинов `pi.*` (`pi.things.*`, `pi.coding.app`, `pi.markdown-documents.*`, `pi.user`, `pi.shared`),
объект расширения/импорт `pi` (`import pi`, `pi.on(…)`), `PI_*` переменные (`PI_CODING_AGENT_DIR`, `PI_OFFLINE`,
`PI_PACKAGE_DIR`, `PI_ROAM_*`, `PI_GOOGLE_AI_ULTRA_CLIENT`, `PI_SESSIONS_DIR` и др.), `piConfig` в `package.json`,
`pi.json` как имя конфиг-файла A-Pi Roam (`apps/roam/docs/names.md`, `apps/roam/src/config/pi-config.ts`),
зарезервированные префиксы `pi.`/`earendil.` (`apps/roam/docs/names.md:18`, `apps/roam/test/plugin.test.ts:147`).
**Причина:** кодовые идентификаторы и env-контракты оригинала, а не видимый бренд; переименование — breaking change
API/конфигов/расширений без выигрыша для пользователя.

### 2.4 Wire-протокол каталога моделей

`User-Agent: pi/<version>` и `pi-version` — `packages/ai/src/utils/identity.ts:100,106`,
`scripts/model-catalog-protocol.ts:35,120-140` (`PI_USER_AGENT_RE = /^pi\//`), тесты
`scripts/model-catalog-protocol.test.ts`, `packages/ai/test/identity.test.ts`, `packages/coding-agent/test/pi-user-agent.test.ts:9`.
**Причина:** wire-контракт с сервисом `pi.dev`; менять нельзя без поддержки на сервере (доки, обещающие
`a-pi/<version>`, — в 1.10.6).

### 2.5 Rust-демон `pi-env` и wire с Radius

`client_id = "pi-env"` (`packages/env/daemon/src/agent/oauth.rs:10`), head `{"type":"pi-env"}`
(`daemon/src/agent/channel.rs:2,49,85-89`), `pi-server.host.v5`/`pi-server.channel.v1`
(`daemon/src/agent/relay.rs:29-34`), `--pi-env-agent` (`daemon/src/agent/service.rs:227`), `PI-ENV`/bin `pi-env`,
runtime `pi-env-<user>`, `DEFAULT_NAME = "pi-env"` (`service.rs:34,399,516,597`), usage `pi-env`
(`daemon/src/main.rs:675-700`).
**Причина:** wire-протокол с Radius (client_id, заголовки канала, имена сервисов); полное переименование невозможно
без согласования с Radius. Рассинхрон клиента/доков с этим wire — 1.1.2-1.1.3 и 1.6.

### 2.6 Bundle-id `com.earendil.pi-roam*`

`apps/roam-mac/Config/App.xcconfig:10,13`, `PiKit/Sources/Logger+Pi.swift:25`,
`PiKit/Tests/Installation/AppLocationTests.swift:24,135,153`.
**Причина:** осознанное сохранение идентификатора (см. FIX-CI): bundle id — идентичность установки/обновлений
(Sparkle)/подписи, менять его — миграция для существующих пользователей. Несогласованность README/скриптов,
требующих `com.earendil.a-pi-roam*`, — в 1.8.2 (чинить скрипты/README, не id).

### 2.7 Legacy-маршруты `/_pi-roam/`, `/_p4/`

**Причина:** осознанно сохранённые маршруты совместимости со старыми клиентами (перечислены как норма в
`RENAME-AUDIT-2.md`).

### 2.8 Исторические ссылки на апстрим pi/earendil

`badlogic/pi-share-hf`, `badlogic/pi-skills`, `badlogic/pi-doom`, `badlogic/pi-mono`, `earendil-works/gondolin`,
`earendil-works/pi-*` в исторических записях, `x.com/badlogicgames/…`,
`huggingface.co/datasets/badlogicgames/pi-mono`, `LEGACY_REPO_RE` (`packages/coding-agent/src/utils/changelog.ts:12-13`).
**Причина:** история форка: ссылки на реальные репозитории/ресурсы апстрима, их адреса не менялись.

### 2.9 Копирайт и упоминания Earendil

`LICENSE` (`Copyright (c) 2026 Earendil Inc.`) и исторические упоминания Earendil Works.
**Причина:** юридический и исторический текст, к бренду форка отношения не имеет.

## Группа 3: прочее (неоднозначное, на усмотрение)

### 3.1 Исторические записи CHANGELOG (released-секции)

1. Ссылки на issue/PR апстрима, переписанные слепой заменой на фиктивные номера форка
   `github.com/DaniK-51/a-pi/issues|pull/<N>` (102 файла): `packages/coding-agent/CHANGELOG.md:11,27-32` и др.,
   `packages/tui/CHANGELOG.md`, `packages/tui/src/components/markdown.ts:135,199,219`, `packages/codemode/test/*.test.ts`,
   `packages/coding-agent/test/*.test.ts` и др. Исторические номера — `badlogic/pi-mono`/`earendil-works/pi-mono`.
2. `@mariozechner/a-pi-*` в исторических записях: `packages/coding-agent/CHANGELOG.md` (десятки строк, напр.
   `:2880,3581,5710,6451`), `packages/agent/CHANGELOG.md:819`, `packages/ai/CHANGELOG.md:1847,1930,1939,2065,2516`,
   `packages/tui/CHANGELOG.md:833`.
3. Телеметрийные URL в CHANGELOG: `packages/coding-agent/CHANGELOG.md:3438,3452` —
   `github.com/DaniK-51/a-pi/install?version=…` (было `pi.dev/install?…`); битые относительные ссылки
   (`CHANGELOG.md:1717,1736,2015,3243`).
**Почему здесь:** `RENAME-AUDIT-3.md` предлагает восстановить исторические ссылки, но `RENAME-AUDIT.md` указывает
на необходимость отдельного решения, а AGENTS.md запрещает менять released-секции CHANGELOG. Нужно решение:
восстанавливать исторические адреса/имена (исключение из правила неизменности) или принять записи как есть и
зафиксировать правило на будущее.

### 3.2 Identity/attribution: `PI_ATTRIBUTION`, OAuth-hints, MCP client name

1. `packages/ai/src/utils/identity.ts:27-32` — `PI_ATTRIBUTION = { name: "pi", url: "https://pi.dev", … }`:
   согласовано с wire (2.4), но противоречит `packages/ai/README.md:458` и `packages/durable/README.md:80`
   (расхождение README — 1.10.6; само решение «бренд `a-pi` vs совместимость с `pi.dev`» — здесь).
2. `packages/coding-agent/src/extensions/mcp/runtime.ts:398` — MCP client name `"pi"` (видно внешним MCP-серверам);
   тест `packages/coding-agent/test/mcp-extension.test.ts:665` закрепляет.
3. OAuth/идентификаторы провайдеров: `packages/ai/src/auth/oauth/openai-chatgpt.ts:17` (`AGENT_NAME_HINT = "Pi"`),
   `openai-codex.ts:290` (`originator = "pi"`), `xai.ts:151` (`referrer: "pi"`).
**Почему здесь:** привязаны к решению о том, чем представляется продукт внешним сервисам (бренд форка vs
wire/идентификаторы оригинала); `RENAME-AUDIT.md` относит их к тому же решению, что и атрибуцию.

### 3.3 Legacy-алиасы `@earendil-works/pi-*`

Исчезли из `packages/coding-agent/src/core/extensions/virtual-modules.ts`, `…/extensions/loader.ts`,
`…/resource-loader.ts` (в `f925ebc1` поддерживались наравне с `@mariozechner/pi-*`).
**Почему здесь:** если это намеренный breaking change — нужно зафиксировать в CHANGELOG/breaking changes; если нет —
вернуть как legacy-алиасы рядом с решением по 1.11. Требует решения владельца.

### 3.4 Фикстуры транскриптов `packages/coding-agent/test/fixtures/*.jsonl`

Содержат исторические `@mariozechner/pi-*`/`pi` в содержимом прошлых сессий.
**Почему здесь:** `RENAME-AUDIT-2.md` оценивает их как намеренные фикстуры исторических сессий («не трогал бы»),
но это не подтверждено явным решением — оставить как исторические данные или освежить.

### 3.5 `packages/coding-agent/docs/how-pi-works.md`

Имя файла с `pi`; ссылки на него сейчас корректны (FIX-CI восстановил их под фактическое имя).
**Почему здесь:** можно переименовать файл+ссылки, а можно оставить как осознанное имя документа; видимого
рассинхрона нет.

### 3.6 `packages/agent/src/types.ts:364`

`declare module "@mariozechner/agent"` — исторический пример/декларация с прежним скоупом.
**Почему здесь:** `RENAME-AUDIT.md` помечает вопросительным («исторический пример?»); нужна проверка намерения.

### 3.7 Мелочи и комментарии (не влияет на поведение)

1. Комментарии «Pi Roam»: `packages/chord/src/node/files/index.ts:3`, `packages/chord/src/node/host-exports.ts:10`,
   `packages/chord/src/store/schema.ts:88`, `packages/chord/test/store/import.test.ts:92`.
2. Комментарии «Pi»: `packages/env/src/connection.ts:569`, `packages/env/daemon/src/main.rs:1`,
   `daemon/src/kept/unix.rs:166`, `daemon/src/pty/conpty.rs:66`; `packages/ai/src/types.ts:237,246,627,910,920`;
   `packages/coding-agent/src/utils/version-check.ts`, `src/core/remote-catalog-provider.ts`.
3. `apps/roam/docs/target-api.md` и др. — объёмный `Pi`-текст в описаниях API: чистить отдельным массовым проходом
   с ревью, чтобы не задеть `pi.*`-идентификаторы (2.3).
4. `.github/workflows/build-binaries.yml:465` и соседние — добавленные русскоязычные/пояснительные комментарии,
   к переименованию не относятся; смешивают стиль.
**Почему здесь:** бренд только в комментариях/описательном тексте, на функциональность не влияет; правка —
косметика по усмотрению.

## Итог/счётчики

- **Группа 1 (нужно фиксить): 88 мест** в 15 подгруппах; из них **9 функциональных разрывов** (1.1) и сломанные
  алиасы (1.11) — чинить в первую очередь:
  - 1.1 функциональные разрывы — 9; 1.2 CLI/имя coding-agent — 12; 1.3 конфиг-директория — 3; 1.4 флаги — 3;
  - 1.5 пути данных — 4; 1.6 `pi-env`/`a-pi-env` — 5; 1.7 UI Roam — 5; 1.8 desktop-приложения — 5;
  - 1.9 битые URL — 8; 1.10 сломанные идентификаторы в доках — 11; 1.11 `@mariozechner/*` — 1;
  - 1.12 релиз/сборка/скрипты — 10; 1.13 тесты — 4 (кластера); 1.14 генерируемые артефакты — 5; 1.15 метаданные — 3.
- **Группа 2 (не фиксим): 9 позиций**, у каждой причина: внешние пакеты (2.1), сервисные URL (2.2), кодовые
  идентификаторы/env (2.3), wire каталога моделей (2.4), wire `pi-env` (2.5), bundle-id (2.6), legacy-маршруты (2.7),
  история апстрима (2.8), копирайт (2.9).
- **Группа 3 (прочее): 14 мест** в 7 подгруппах: CHANGELOG-история (3.1 — 3 кластера), identity/attribution (3.2 — 3),
  `@earendil-works/pi-*` алиасы (3.3), фикстуры транскриптов (3.4), `how-pi-works.md` (3.5), `types.ts:364` (3.6),
  мелочи/комментарии (3.7 — 4).
- **Дедупликация:** ~163 находки трёх отчётов → **111 уникальных мест** (88 + 9 + 14); каждое место упомянуто один раз,
  пересечения отчётов слиты, взаимосвязанные позиции снабжены перекрёстными ссылками (например, wire `pi-env`
  в 2.5, а его рассинхрон с доками/клиентом — в 1.1/1.6).
- **Масштаб хвостов (из отчётов):** `Pi Roam` — 733 файла (~2133 строки), из них переводы `catalogs/*` — 151 файл
  (~1070 строк); `$schema`/`$id` — 202 файла; исторические issue/PR-ссылки — 102 файла; шаблон
  `github.com/DaniK-51/a-pi/(install|logo|docs/latest|session|api|schemas)` — ~225 строк; `--pi`/`--a-pi` — ~115
  вхождений; Swift-код mac-приложения — ~2056 строк `\bPi\b`, C# Windows — ~1004.
- **Приоритеты (из отчётов):** P0 — 1.1, 1.11, 1.6 и выбор источника истины по именам (`APP_NAME`/`CONFIG_DIR_NAME`,
  флаги `--pi`/`--a-pi`, пути `Pi`/`pi`, имена приложений); P1 — бренд UI/доки/метаданные (1.2, 1.7-1.10, 1.12-1.15).
  Для пар «код vs доки» зафиксировать направление фикса (включая миграцию `~/.pi` -> `~/.a-pi` для пользователей)
  одним решением, не точечно.
- **Не делать сплошную замену `pi` -> `a-pi`:** wire/кодовые идентификаторы из Группы 2 должны остаться; правки
  сводят бренд и доки к ним, а не наоборот. После правки английских `messages.ts` — перегенерировать схемы и
  обновить переводы (`check:translations`).
- **CI-гейты от отчётов (рекомендация):** markdown-link checker по tracked `.md`; grep-гейт на
  `github.com/DaniK-51/a-pi/(install|logo|docs/latest|roam|session|schemas|models)` и
  `@mariozechner/a-pi|@DaniK-51`; проверка `$schema`/`$id` против реальных путей; тест соответствия bin-ключа
  shim'ам/архивам/`--version`-парсеру.
