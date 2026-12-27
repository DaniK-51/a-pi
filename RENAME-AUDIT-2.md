# Отчёт: повторный аудит остатков переименования `pi` -> `a-pi`

Ветка: `audit/rename-remnants-2` от `main` (`5d2c9a15`). Только аудит и отчёт; код не изменялся.
Границы: `/home/daniyar/a-pi`, tracked-файлы (без `node_modules`, `.git`, `package-lock.json`).
Неотслеживаемый `PLAN-SMOOTH-RELEASE.md` в рабочем дереве не трогался и в отчёт не включён.

## Что проверял

Свежий проход, с акцентом на видимую часть (UI/CLI/ошибки/подсказки/документация пользователя), тесты,
генерируемые артефакты и пользовательские пути/флаги/имена команд.

- `git log` и уже внесённые исправления (`925ca967`, `e7e4f81f`, `2d9294ba`, `3c782ac8`, `1d6f3a61`, `854a7bea`).
- `rg`/`git grep` по:
  - `\bPi Roam\b`, `\bPi\b`, `\bpi\b`, `Pi Coding Agent`, `π`;
  - `--pi`, `--a-pi`, `--pi-env-agent`, `--a-pi-env-agent`, `--a-pi-root`;
  - `~/.pi`, `~/.a-pi`, `~/.config/pi`, `~/.config/a-pi`, `/etc/pi`, `/etc/a-pi`,
    `Application Support/Pi`, `Application Support/A-Pi`, `bin/pi`, `bin/a-pi`, `dist/pi`;
  - `pi-test`, `a-pi-test`, `a-pi-test.sh`, `dist/pi`, `pi.cmd`, `pi.exe`;
  - `AI_AGENT`, `APP_NAME`, `CONFIG_DIR_NAME`, `piConfig`;
  - `a-pi-messages`, `a-pi-image`, `a-pi-decision`, `a-pi:<topic>`, `pi:<topic>`;
  - `a-pi:`, `k.a-pi`, `n.a-pi`, `things.a-pi`, `pi.things.a-pi`.
- Разделы: `README.md`, `AGENTS.md`, `SECURITY.md`, `CONTRIBUTING.md`; `packages/{coding-agent,ai,env,durable,agent,tui,evals}`;
  `apps/{roam,roam-mac,roam-windows}`; `scripts`, `.github/workflows`, `nix`, `flake.nix`,
  `packages/coding-agent/schemas`, `apps/roam/schemas`, `apps/roam/plugins/translations/catalogs`.
- Масштаб: `Pi Roam` — 2133 строки в 727 tracked-файлах; в переводах `apps/roam/plugins/translations/catalogs` —
  1070 строк в 151 файле; `--pi` в коде/доках/тестах Roam и desktop-приложений — ~115 вхождений.

Осознанные/внешние остатки (не считаю хвостами): `@earendil-works/*` (включая `@earendil-works/pi-images`),
`https://pi.dev`, `radius.pi.dev`, `dl.earendil.com`, `pkg.earendil.com`, `rfc.earendil.com`, `security@earendil.com`,
кодовое пространство имён `pi.*` (включая `pi.things.*`, `pi.things.pi`, `pi.shared`, `pi.markdown-documents.*`),
`PI_*` переменные, `piConfig`, wire-протокол каталога моделей (`pi/<version>`) и `pi-env` (client_id, head, сервисные
идентификаторы), bundle-id `com.earendil.pi-roam*`, легаси-маршруты `/_pi-roam/` и `/_p4/`, исторические ссылки на
`badlogic/pi-*`/`earendil-works/pi-*`.

## Находки

### 1. `coding-agent`: видимые строки и CLI всё ещё печатают `pi`, а не `a-pi`

- `packages/coding-agent/src/config.ts:604-606`: `APP_NAME = piConfigName || "pi"`,
  `CONFIG_DIR_NAME = pkg.piConfig?.configDir || ".pi"`.
  `packages/coding-agent/package.json:6-8`: `piConfig` без `name` и с `"configDir": ".pi"`.
  Итог: `--help`, ошибки, TUI и `process.title` показывают `pi`, а `~/.pi/agent` / `.pi`.
- `packages/coding-agent/src/cli/args.ts:343,519`: в help зашито `update [source|self|pi]`, `Update pi`,
  `Command pi update runs to update pi itself`, хотя строка `:334+` использует `${APP_NAME}`.
- `packages/coding-agent/src/cli/auth-command.ts:41-48`: весь usage зашит как `pi auth ...`, а путь —
  `~/.pi/agent/auth.json`; при этом `:19-21,85` уже используют `${APP_NAME}`.
- `packages/coding-agent/src/package-manager-cli.ts:149,153,232,325,393-410`: `Managed Pi`,
  `Another managed Pi update`, usage/тексты `Update pi`, `updating pi`, цель `pi`.
- `packages/coding-agent/src/modes/interactive/interactive-mode.ts:438` (`Radius ... for Pi by the builders of Pi`),
  `:1236` (`Pi can explain ... extend Pi`), `:1487` (`Pi works best with csi-u`), `:2410` (`start pi and`),
  `:4570` (`restart pi`), `:6815` (`within Pi`).
- `packages/coding-agent/src/core/system-prompt.ts:175,181,185`: системный промпт говорит `inside pi`,
  `Pi documentation`, `When reading pi docs`, хотя пользовательские доки переименованы в A-Pi.
- `packages/coding-agent/src/modes/interactive/components/pi-logo.ts:36`: текстовый fallback логотипа — `"Pi"`.
- `packages/coding-agent/src/core/slash-commands.ts:28`: `/bug` — `Report a bug to the Pi developers`.
- `packages/coding-agent/src/core/settings-schema.ts:239,315,427`: описания настроек для UI/JSON schema —
  `The Pi to Radius ...`, ``Command `pi update` ... Pi itself``, `Pi-managed HTTP clients`.
- `packages/coding-agent/src/extensions/mcp/runtime.ts:398`: MCP client name `"pi"` (видимо в запросах к серверам);
  `packages/coding-agent/test/mcp-extension.test.ts:665` это закрепляет.
- `packages/coding-agent/src/extensions/mcp/index.ts:886,1100` и `cli.ts:567`: текст ошибки подсказывает `.pi/mcp.json`,
  хотя доки описывают `.a-pi/mcp.json`.
- `packages/coding-agent/src/cli/startup-ui.ts:39-40`: `OFFICIAL_APP_NAME = "pi"`, `OFFICIAL_CONFIG_DIR_NAME = ".pi"`.
  `:146` — комментарий «official Pi distribution».
- `packages/coding-agent/src/cli/setup.ts:7` и `packages/coding-agent/src/rpc-entry.ts:8`: процессный маркер
  `process.env.AI_AGENT = "pi"`, а `packages/coding-agent/docs/environment-variables.md:15` и CHANGELOG обещают
  `AI_AGENT=a-pi`.
- `packages/coding-agent/docs/usage.md:92`: обещает `a-pi-debug.log`, код (`config.ts:696`) даёт
  `${APP_NAME}-debug.log` = `pi-debug.log`.

### 2. A-Pi Roam: видимый бренд `Pi Roam` / `Pi` в UI, сообщениях и переводах

- Веб-страница и PWA: `apps/roam/src/server.ts:1302` — `<title>Pi Roam</title>`;
  `apps/roam/src/installable.ts:71` — `apple-mobile-web-app-title` = `Pi Roam`;
  `apps/roam/src/web/messages.ts:13-14` — «This browser is too old for Pi Roam» / «Open Pi Roam ...».
- Сообщения плагинов (английские исходники, 22 файла `messages.ts` с явным `Pi`/`Pi Roam`):
  - `apps/roam/plugins/onboarding/messages.ts:11,27-29,38,41,43,55,63,65,67,73-91`
    (`Build your Pi`, `~/.config/pi/AGENTS.md`, `.pi/skills`, `With Pi Roam ...`, `Your Pi's address`);
  - `apps/roam/plugins/home/messages.ts:19,22,37,58,60,77` (`Pi Roam:`, `Your Pi`, `this Pi`);
  - `apps/roam/plugins/transcript/messages.ts:177-204,234-235` (`Message Pi…`, `@Pi asks Pi`, `Send to Pi`);
  - `apps/roam/plugins/sign-in/messages.ts:19-48` (`Continue to Pi`, `this Pi's ...`);
  - `apps/roam/plugins/backup/messages.ts:17,62-125`, `apps/roam/plugins/ssh/messages.ts:19-111`,
    `apps/roam/plugins/mcp/messages.ts:24-74`, `apps/roam/plugins/chrome/messages.ts:49,166,173,197,221,252,258,287,328`,
    `apps/roam/plugins/commands/messages.ts:22-62`, `apps/roam/plugins/secrets/messages.ts:14-46`,
    `apps/roam/plugins/radius/messages.ts:19-178`, `apps/roam/plugins/public-address/messages.ts:11-36`,
    `apps/roam/plugins/files/messages.ts:126,128`, `apps/roam/plugins/ports/messages.ts:29,52`,
    `apps/roam/plugins/terminals/messages.ts:67`, `apps/roam/plugins/vcs/messages.ts:20`,
    `apps/roam/plugins/things/page-messages.ts:113-457`, `apps/roam/plugins/control/messages.ts:121,138`,
    `apps/roam/plugins/prompt/messages.ts:22,32`.
  - Тексты инструментов для агентов: `apps/roam/plugins/control/worker.ts:135,159,204,254,285,317,407,433,492,503,508`;
    `apps/roam/plugins/docs/docs-tools.ts:11,19,32`.
- Переводы (151 файл, 1070 строк с `Pi`/`Pi Roam`), при том что глоссарии уже требуют `A-Pi`/`A-Pi Roam`:
  `apps/roam/plugins/translations/catalogs/{de,fr,es,ja,ko,zh-Hans,zh-Hant}/...`
  (примеры: `de/chrome.ts:161,239,246`, `fr/chrome.ts:172,251,258`, `es/onboarding.ts:76-81`,
  `ja/home.ts:18`, `ko/home.ts:15`, `zh-Hans/onboarding.ts:71-76`, `zh-Hant/ssh.ts:106`;
  глоссарии: `catalogs/de/GLOSSARY.md:26,40`, `catalogs/fr/GLOSSARY.md:17,45` и др.).
- CLI Roam: `apps/roam/src/bin.ts:92,95-101,152-196,279,564,751,1559` — usage/вывод `Pi Roam`, `The Pi`,
  `Print Pi Roam's version`, `Pi Roam on ...`; `:928,1229` — флаг `--pi`.
- Документы, которые отдаёт docs-плагин, всё ещё имеют старый бренд в заголовке и тестах:
  `apps/roam/plugins/docs/test/server.test.ts:214-215,479` (`title: "Pi Roam"`), `worker.test.ts:172`,
  `apps/roam/test/installable.test.ts:57,83`, `apps/roam/plugins/onboarding/test/session-steps.test.tsx:315`.
- Сообщения тестового раннера (видны в CI/консоли): `apps/roam/scripts/test.ts:112,147,153,203,226,236,312,327,371,447,563,571,602,648`,
  `apps/roam/scripts/test-temp.ts:183-195`; тесты закрепляют: `apps/roam/test/test-plan.test.ts:471,476`,
  `test-temp.test.ts:247,251`.

### 3. Desktop-приложения: установочные имена всё ещё `Pi Roam`, хотя README — `A-Pi Roam`

- macOS: `apps/roam-mac/Config/App.xcconfig:9,12` — `PI_PRODUCT_NAME_dev = Pi Roam Dev`,
  `PI_PRODUCT_NAME_public = Pi Roam`; `apps/roam-mac/Makefile:17` — `Pi Roam Dev.app`;
  `apps/roam-mac/PiKit/Sources/AppName.swift:11-16` — fallback `"Pi Roam"`;
  `apps/roam-mac/PiKit/Sources/Window/WindowCover.swift:118,135` — `Start a Pi with pi-roam to see it here.`;
  `apps/roam-mac/PiKit/Sources/Resources/Localizable.xcstrings:128-129` — ключ/комментарий с `Pi Roam`/`pi-roam`.
  При этом `apps/roam-mac/README.md:1-3,304-305` обещает `A-Pi Roam.app` и bundle id `com.earendil.a-pi-roam*`,
  а код/конфиг оставляют `com.earendil.pi-roam*`.
- Windows: `apps/roam-windows/Package/variants.conf:21-22,30-31` — `Pi Roam Dev` / `Pi Roam`,
  алиасы `pi-roam-dev-app` / `pi-roam-app`; `apps/roam-windows/Pi.Core/AppVariant.cs:16,19` — комментарии
  `Pi Roam Dev`/`Pi Roam`; `apps/roam-windows/Package/AppxManifest.xml:32-33` — упоминает `pi.exe` и `pi-roam`.
  `apps/roam-windows/README.md:3,16-20,247,357-360` уже описывает `A-Pi Roam` и `--a-pi`.
- Windows: тесты прямо закрепляют старые имена: `apps/roam-windows/Pi.Core.Tests/AppVariantTests.cs:16,22,33`;
  `apps/roam-windows/Pi.Core.Tests/PiChoiceTests.cs:20-54` (`--pi`), `PiChoice.cs:42,50,110`.
- macOS: тесты закрепляют старые имена и флаги: `apps/roam-mac/UITests/PiUITests.swift:108,145,408,462,515,603`
  (`webViews["Pi Roam"]`, `pi-roam --pi`, `Quit Pi Roam Dev`);
  `apps/roam-mac/PiKit/Tests/Pi/LocalPiTests.swift:261`, `LocalPisTests.swift:51,97,148`,
  `Pi/PiTests.swift:73-74`, `Window/PiMenuRowTests.swift:74-75`, `Window/WindowCoverTests.swift:38,91,96,115-116`;
  `AppTests/LaunchTests.swift:111`, `AppTests/Support/PackagedApp.swift:62,281,338` (ожидают `Pi Roam.app`, `--pi`).
- Функциональный разрыв на Windows: сервер Roam создаёт pipe с префиксом `a-pi-roam-`
  (`apps/roam/src/local-pipe.ts:19-23,99`), а Windows-приложение ищет/проверяет `pi-roam-`
  (`apps/roam-windows/Pi.Core/LocalPiChannel.cs:61-74`); тест закрепляет старый префикс
  (`apps/roam-windows/Pi.Core.Tests/LocalPiChannelTests.cs:37-40`). Это не косметика — канал sign-in на Windows
  перестанет совпадать с сервером.

### 4. Пользовательские флаги и пути: доки `--a-pi`/`.a-pi`/`/etc/a-pi`, код и тесты `--pi`/`.pi`/`/etc/pi`

- Флаг имени инстанса:
  - Док-и: `apps/roam/README.md:48,50,125,274`; `apps/roam/docs/developing.md:25,31-37,69,134-174,204`;
    `apps/roam/docs/migrate.md:42-43,52,60-68,83-84`;
    `apps/roam-mac/README.md:260,266,314,693,829,835,878,898`;
    `apps/roam-windows/README.md:16,19-20,247,338,370`; `apps/roam/plugins/sign-in/README.md:85`.
  - Код: `apps/roam/src/bin.ts:92,95,165,928,1229` (`--pi`), `apps/roam/src/files.ts:26`;
    `apps/roam-windows/Pi.Core/PiChoice.cs:9,15,42,50,110`;
    `apps/roam-mac/Makefile:5,19`, `apps/roam-mac/PiKit/Sources/Pi/LocalPi.swift:273-275`,
    `apps/roam-mac/PiKit/Sources/Pi/Pi.swift:137,145`.
  - Тесты закрепляют `--pi`: `apps/roam/test/support.ts:288,297`, `apps/roam/test/command.test.ts:134,519,555,567,570,736-737,942,948,1106,1110,1243,1256,1259,1307,1313,1324-1364`,
    `apps/roam/test/login-command.test.ts:59,144,170,290`, `apps/roam-windows/Pi.Core.Tests/PiChoiceTests.cs`,
    `apps/roam-mac/PiKit/Tests/Window/PiMenuRowTests.swift:74-75`,
    `apps/roam-mac/PiKit/Tests/Pi/LocalPiTests.swift:261`,
    `apps/roam-mac/AppTests/Support/PackagedApp.swift:281`.
- Пути конфига Roam: доки `~/.config/a-pi`, `/etc/a-pi`, `.a-pi/...`, `/Library/Application Support/A-Pi`,
  реестр `...\Policies\A-Pi` (`apps/roam/README.md:106-107,123-127,228`,
  `apps/roam/plugins/mcp/README.md:15,147,155,169`, `apps/roam/plugins/prompt/README.md:50-52,90`,
  `apps/roam/docs/a-pi-roam.md:49`, `apps/roam/docs/target-api.md:10699,10723` и др.);
  код и тесты — старые: `apps/roam/src/config/places.ts:33,84,94,105` (`/etc/pi`, `.../Pi`,
  `HKLM\SOFTWARE\Policies\Pi`), `apps/roam/src/files.ts:45,437` (`~/.config/pi`),
  `apps/roam/plugins/mcp/file-servers.ts:678`, `files-settings.tsx:46` (`~/.config/pi/mcp.json`, `.pi/mcp.json`),
  тесты `apps/roam/test/config/places.test.ts:9-27`, `apps/roam/test/command.test.ts:405`,
  `apps/roam/test/required-plugins.test.ts:38,42,217-323`, `apps/roam/test/release/release.test.ts:89,92,99`,
  `apps/roam/plugins/prompt/test/*` (`.pi/skills`, `.config/pi/...`), `apps/roam/plugins/mcp/test/*`.
- Пути `packages/env`: док `packages/env/docs/paths.md:3,19-39,64-86,129-135` описывает `A-Pi`/`a-pi`,
  а `packages/env/src/paths.ts:1-12,33-58,73-90`, `packages/env/daemon/src/paths.rs:47-60,206` считают
  `Pi`/`pi` (`/Library/Application Support/Pi`, `~/.config/pi`, `%LOCALAPPDATA%\Pi`).
  Общий фикстур `packages/env/docs/platform-paths.json:2,16-181,191-205` и тесты
  `packages/env/test/paths.test.ts:49-77`, `packages/env/test/ssh.test.ts:87-88`, Rust-тест
  `daemon/src/paths.rs:206` закрепляют старые пути.
- Временные имена/розетки: доки `packages/env/docs/semantics.md:84` (`a-pi-output-...`),
  `packages/env/docs/paths.md:120-122` (`a-pi-ssh-*`, `a-pi-radius-*`, `a-pi-env-<user>`),
  код `daemon/src/exec.rs:213,221` (`pi-output-...`), `apps/roam/plugins/ssh/runtime.ts:67` (`pi-ssh-*`),
  `apps/roam/plugins/ssh/agent.ts:23` (`pi-ssh-agent-*`), `apps/roam/plugins/radius/relay.ts:56` (`pi-radius-*`),
  `daemon/src/kept/place.rs:26`, `kept/windows.rs:420-426` (`pi-env-<user>`).

### 5. `a-pi-env`: CLI, устанавливаемый бинарь и сервисы остались `pi-env`, доки — `a-pi-env`

- `packages/env/daemon/Cargo.toml:2` — пакет/бинарь `a-pi-env`, но:
  `packages/env/daemon/src/main.rs:1-3,675-700` печатает `usage: pi-env ...`, `pi-env {mode}`,
  `--version` -> `pi-env {VERSION}`;
  `packages/env/daemon/src/agent/mod.rs:53-66,315,650,674` — usage/ошибки `pi-env ...`.
- Установка кладёт бинарь как `bin/pi-env`: `packages/env/daemon/src/agent/state.rs:24,103-108`,
  `packages/env/daemon/src/agent/mod.rs:431,507`; доки обещают `<data>/bin/a-pi-env`
  (`packages/env/docs/agent.md:27,120,123,192,245`). Тесты закрепляют `bin/pi-env`:
  `packages/env/test/agent.test.ts:187,972,988`, `packages/env/test/agent-launchd.test.ts:112`.
- Сервис macOS находит `Pi Roam.app`/`Pi Roam Dev.app` и передаёт `--pi-env-agent`:
  `packages/env/daemon/src/agent/service.rs:207,217,227`; доки — `A-Pi Roam.app` и `--a-pi-env-agent`
  (`packages/env/docs/agent.md:251-254`), тест закрепляет старое `packages/env/test/agent-launchd.test.ts:48-59,94,111`.
- `packages/env/test/agent.test.ts:454,457,467,1075` и фикстуры `test/fixtures/agent-bridge.ts:11`,
  `agent-relay.ts:240,259,269` закрепляют wire `{ type: "pi-env" }`, `client_id: "pi-env"`,
  ответ `This machine runs pi-env without Pi.` — это согласовано с кодом (`channel.rs:2,49,85-89`,
  `relay.rs:55`, `agent/oauth.rs:10`), но противоречит докам, которые называют wire `a-pi-env`
  (`packages/env/docs/agent.md:66,89,91,172,183`, `protocol.md:7,284`, `http.md:40`).
- Аналогично доки протокола: `packages/env/docs/agent.md:149,181` и `apps/roam/docs/radius-sharing.md:7`
  называют `a-pi-server.host.v5` / `a-pi-server.channel.v1`, код — `pi-server.host.v5` /
  `pi-server.channel.v1` (`daemon/src/agent/relay.rs:33-34`, тесты `env/test/agent.test.ts:318`,
  `fixtures/agent-relay.ts:331,355,368,415`).

### 6. Документация и примеры, повреждённые слепой заменой `pi` -> `a-pi`

В коде и примерах этот `a-pi` — не бренд, а сломанный идентификатор/ключ/имя API:

- `packages/coding-agent/docs/extensions.md:76,193,222,1189,2176,2539,2704,3181`:
  `export default function (a-pi: ExtensionAPI)` — невалидный JS/TS-идентификатор, внутри примеров
  используется `pi.on(...)`/`pi.registerTool(...)`; также `:1381,1407,1444,1478` — «captured old `a-pi`»
  вместо `pi` (реальная ошибка `src/core/extensions/runner.ts:736` говорит `captured pi`).
  Такое же `(a-pi: ExtensionAPI)` в `packages/coding-agent/docs/custom-provider.md:39,58`,
  `packages/coding-agent/docs/virtual-models.md:36`, `packages/coding-agent/docs/tui.md:78`.
- `packages/coding-agent/docs/packages.md:5,59,67,92`: манифест пакета описан ключом `"a-pi"`,
  `packages/coding-agent/docs/extensions.md:297` — тоже `"a-pi": { "extensions": ... }`.
  Код читает только `pkg.pi` (`packages/coding-agent/src/core/pi-manifest.ts:21-33`), тесты —
  `pi: { ... }` (`packages/coding-agent/test/package-manager.test.ts:315,644,685,...`).
- `packages/ai/README.md:353,894,900,911,919,932,950,1014,1020,1031,1039`:
  несуществующие API/типы/пути `a-pi-messages`, `a-pi-image`, `a-pi-decision`,
  `@danik-51/a-pi-ai/api/a-pi-image.lazy`, `Model<'a-pi-messages'>`.
  Фактический код: `api: "pi-messages"`, `"pi-image"`, `"pi-decision"`
  (`packages/ai/src/providers/radius-config.ts:13,22,31`, `src/api/pi-image.ts:81`),
  файлы `src/api/pi-image.lazy.ts`, `pi-decision.lazy.ts`, `pi-messages.lazy.ts`.
  То же в `packages/coding-agent/docs/models.md:229` (`a-pi-decision`, `a-pi-image`).
- `packages/ai/README.md:450-458`: обещает `User-Agent` вида `a-pi/<version>` и
  `PI_ATTRIBUTION = { name: "a-pi", url: "https://github.com/DaniK-51/a-pi" }`.
  Фактический код и тесты: `pi/<version>`, `name: "pi"`, `url: "https://pi.dev"`
  (`packages/ai/src/utils/identity.ts:27-31,100-101`, `packages/ai/test/identity.test.ts:64-90,129-152`,
  `packages/agent/test/agent.test.ts:1203-1226`). Если это wire-контракт pi.dev — чинить надо README
  и тесты-описания, а не код; сейчас документация и код расходятся.
- `packages/durable/README.md:164,302,306,322`: подпуть `/images/a-pi-images` не существует;
  реальные экспорты — `./images/pi-images`, `./images/pi-images/node`, `./images/pi-images/cloudflare`
  (`packages/durable/package.json:69-85`), тесты используют `images/pi-images`
  (`packages/durable/test/image-processors.ts:3`, `images-pi-images.test.ts:10-11`).
- `apps/roam/docs/recipes.md:195-208,565-573,846-847,1630,1650,2042,3013,4245-4246`:
  `k.a-pi`, `n.a-pi` (`docs/testing.md:445-446`), `things.a-pi(...)`, `const a-pi = ...` — невалидные примеры;
  в коде/примерах используется `pi`.
- `apps/roam/docs/target-api.md:3350,3381,3725,7502,10663` и `apps/roam/docs/names.md:18`:
  kind `pi.things.a-pi` / `pi.things.a-pi-relays`, `lookUp(a-pi, ...)`, `a-pi: LayerRead<T>` (`:10723`).
  Фактический root kind — `pi.things.pi` (`apps/roam/src/things/workspace.ts:17`, `migrate/reset.ts:3389`,
  `migrate/prereset.ts:3488`), релеи — `pi.things.pi-relays` (`src/things/pi-relays.ts`).
- `apps/roam/docs/target-api.md:6211`, `apps/roam/docs/radius-sharing.md:155,275`,
  `apps/roam/docs/install.md:332`: `a-pi-relay.ts`, `a-pi-relays.ts`, `a-pi-relays.test.ts`;
  реальные файлы — `plugins/radius/pi-relay.ts`, `src/things/pi-relays.ts`, `test/things/pi-relays.test.ts`.
  `apps/roam/docs/base.md:31` — `a-pi-config.ts` (реально `src/config/pi-config.ts`);
  `apps/roam/docs/plugins.md:920` — `a-pi-keys-server.ts` (реально `plugins/commands/pi-keys-server.ts`).
  `apps/roam/docs/target-api.md:6204-6209`, `radius-sharing.md:155`: `GET /v1/a-pi/servers`;
  код ходит в `/v1/pi/servers` (`apps/roam/plugins/radius/radius-api.ts:61,78,106,116,126,163,167,199,213,261`).
- `apps/roam/docs/a-pi-roam.md:69-79`, `apps/roam/docs/README.md:201-205`,
  `apps/roam/docs/harness.md:575-590`, `apps/roam/plugins/docs/README.md:10,35-49,74`:
  идентификаторы доков описаны как `a-pi:<topic>` (и примеры `doc: "a-pi:recipes"`). Фактический код —
  `pi:<topic>`: `apps/roam/plugins/docs/docs-found.ts:86-87` (`BASE_PREFIX = "pi:"`),
  `docs-tools.ts:19,60`, `own.ts:24,91`, `identity-section.ts:22`; тесты ожидают `pi:a-pi-roam`,
  `pi:recipes` (`docs/test/worker.test.ts:161-199`, `server.test.ts:210,459-521`).
- `README.md:110` и `packages/coding-agent/README.md:79,82`: `./a-pi-test.sh`, но файл в корне — `pi-test.sh`
  (`pi-test.ps1`, `pi-test.bat`); `pi-test.bat:9,13` ссылается на `pi-test.ps1`.
  `packages/evals/lab/README.md:27,29,35` описывает `a-pi-test.sh`, `--a-pi-root`, `~/.a-pi/agent`,
  а `packages/evals/lab/lab.ts:25,143` использует `--pi-root` и `pi-test.sh`; `AGENTS.md:136,157` ссылается на
  `.a-pi/skills/*`, реально каталог `.pi/skills/*` (`.a-pi/` в репозитории нет).
- Рассыпанная грамматика/тексты после замены: `A A-Pi`/`a A-Pi`/`A A-Pi's` —
  `apps/roam/README.md:123`, `apps/roam/docs/base.md:84`, `apps/roam/docs/README.md:201`,
  `packages/env/docs/paths.md:19,29,31-33,58,60,65-67,77-79,103,118,129-135`,
  `packages/env/docs/agent.md:136,257`, `SECURITY.md:55`, `packages/coding-agent/docs/containerization.md:163`.
- Ссылки на установщик/логотип в README ведут на несуществующие файлы форка:
  `README.md:3,28,34,54`, `packages/coding-agent/README.md:3,28,34`,
  `packages/coding-agent/docs/quickstart.md:12,16,131`, `apps/roam/docs/install.md:15-16,28-32,298-300`
  (`github.com/DaniK-51/a-pi/install.sh`, `.../logo-auto.svg`, `.../docs/latest`).

### 7. Тесты, закрепляющие старые имена/строки (сломаются или уже не соответствуют докам)

- `coding-agent`:
  - `packages/coding-agent/test/program-status-reporter.test.ts:54` — `app: "pi"`;
    `startup-ui-program-status.test.ts:97,115,140,157,168,178` — `app: "pi"`.
  - `packages/coding-agent/test/config-schemas.test.ts:57-58` — ожидает `title: "Pi Coding Agent Theme"`,
    `description: "Theme schema for Pi coding agent"`.
  - `packages/coding-agent/test/session-file-invalid.test.ts:62` — `not a valid pi session`;
    `resource-loader.test.ts:106,149` — `Run "pi remove ..."`;
    `interactive-mode-bug-report-hint.test.ts:22` — ``pi config``, ``pi -ne``.
  - `packages/coding-agent/test/subagent-extension.test.ts:461-468` — `pi.exe`, `join(binDir, "pi")`;
    `mcp-extension.test.ts:665` — `clientInfo.name = "pi"`.
  - `packages/coding-agent/test/package-command-paths.test.ts:75,505,552,691,706,727,787,871,888,903,932,947,964,973,1030,1136,1182,1243,1328`
    — `pi.cmd`, `pi install`, `pi auth`, `Updated pi`, `pi --version`, `bin: { pi: ... }`, пути `.pi/agent`;
    `package-manager.test.ts` — множество `.pi/agent`, `.pi/extensions`, `pi` manifest;
    `settings-manager.test.ts:20,393,411` — `.pi`.
  - `packages/coding-agent/test/first-time-setup.test.ts:111` — «colored pi logo» (сам логотип/wordmark `Pi`).
  - `packages/coding-agent/test/pi-user-agent.test.ts:9` — `pi/1.2.3 ... a-pi-coding-agent` (wire-контракт,
    но тест и README `packages/ai/README.md:450` противоречат друг другу).
- `apps/roam`:
  - `apps/roam/test/installable.test.ts:57,83` — `Pi Roam`; `test/command.test.ts:510,759,1551` и
    `test/release/release.test.ts:155,173,244` — `Pi Roam on ...`, `Pi Roam ...`;
  - `apps/roam/plugins/docs/test/server.test.ts:214-215,479`, `worker.test.ts:172`, `web.test.tsx:43`,
    `search.test.ts:76` — старый заголовок/текст `Pi Roam` и `pi:` ID;
  - `apps/roam/plugins/onboarding/test/session-steps.test.tsx:315` — `Any session in Pi Roam ...`;
    `plugins/host-bridge/test/route.test.ts:56`, `transport.test.ts:53`, `plugins/host-bridge/test/server.test.ts:84`;
  - `apps/roam/test/config/places.test.ts:9-27`, `command.test.ts:405`, `required-plugins.test.ts:38,42,217-323`,
    `release/release.test.ts:89,92,99`, `plugin-policy.test.ts:218`, `config/config-reader.test.ts:517` — `/etc/pi`,
    `.../Pi`, `Policies\Pi`;
  - `apps/roam/plugins/ssh/test/runtime.test.ts:119-122` — `Pi Roam on Windows is in progress`;
    `plugins/prompt/test/*` и `plugins/mcp/test/*` — `.config/pi`, `.pi/...`;
  - `apps/roam/test/test-plan.test.ts:130,471,476`, `test-temp.test.ts:247,251` — сообщения `Pi Roam tests`.
- `packages/env`: `test/paths.test.ts:49-77`; `test/ssh.test.ts:87-88,145`; `test/agent.test.ts:187,454,457,467,972,988,1075`;
  `test/agent-launchd.test.ts:48-59,94,111-112`; `test/agent-paths.test.ts:103-104` (`pi-env: warning`).
- Desktop: `apps/roam-windows/Pi.Core.Tests/AppVariantTests.cs:16,22,33`;
  `Pi.Core.Tests/PiChoiceTests.cs:20-54`; `Pi.Core.Tests/LocalPiChannelTests.cs:37-40`;
  `apps/roam-mac/PiKit/Tests/AppNameTests.swift:22-24`, `Installation/AppMoveTests.swift:176-177`,
  `Installation/AppLocationTests.swift:248`, `Window/WindowCoverTests.swift:38,91,96,115-116`,
  `Pi/LocalPiTests.swift:261`, `Pi/LocalPisTests.swift:51,97,148`, `Window/PiMenuRowTests.swift:74-75`,
  `AppTests/LaunchTests.swift:111`, `AppTests/Support/PackagedApp.swift:62,281,338`,
  `UITests/PiUITests.swift:108,145,408,462,515,603`.

### 8. Генерируемые артефакты и фикстуры с брендом

- `packages/coding-agent/schemas/settings.schema.json:16,275,680` — `Pi to Radius`, ``pi update`` / `Pi itself`,
  `Pi-managed`; источник — `src/core/settings-schema.ts:239,315,427`.
- `packages/coding-agent/schemas/theme.schema.json:346-347` и `src/modes/interactive/theme/theme-schema.ts:86-87` —
  `Pi Coding Agent Theme` / `Theme schema for Pi coding agent`; тест `test/config-schemas.test.ts:57-58`
  закрепляет это в сгенерированном артефакте.
- `packages/coding-agent/schemas/mcp.schema.json:134,221-222,278,295` — `pi provider`, `Pi MCP Servers`,
  `pi coding agent`, `Default: pi`, `How pi identifies itself` (источник — `src/core/mcp-config-schema.ts`).
- `apps/roam/schemas/a-pi-roam-plugin.schema.json:21,136` — `Pi Roam's shipped plugins`, `Pi Roam's icon set`
  (источник — `apps/roam/src/plugin-manifest.ts:427,432`).
- `apps/roam/plugins/translations/catalogs/**` — 151 файл, 1070 строк со старым брендом; это переводимый
  контракт UI, его проверяют `translations/test/catalogs.test.ts` и `check:translations`.
- `packages/env/docs/platform-paths.json` — общий фикстур путей с `Pi`/`pi`, на него смотрят тесты env, daemon
  и Roam (`packages/env/test/paths.test.ts:5-41`, `apps/roam/test/files.test.ts`).
- `packages/coding-agent/test/fixtures/*.jsonl` содержат старые `@mariozechner/pi-*`/`pi` в историческом
  содержимом транскриптов — это похоже на намеренные фикстуры прошлых сессий, не трогал бы.

## Уже починено (в `main` до этой ветки)

- Скоупы пакетов переведены на `@danik-51/*`; `package.json` coding-agent имеет bin `"a-pi"`,
  `install-lock/package-lock.json:488` также содержит `"a-pi": "dist/bundle/cli.js"`.
- Сервисные URL `pi.dev` / `radius.pi.dev` восстановлены (`e7e4f81f`): `src/config.ts:617`,
  `src/utils/version-check.ts:5`, `src/package-manager-cli.ts:1329-1330`,
  `packages/ai/src/providers/radius-config.ts:5`, `apps/roam/plugins/radius/gateway.ts:5` и др.
- Smoke-фикстура релиза использует переименованный bin `a-pi`, а не `pi` (`854a7bea`,
  `scripts/coding-agent-smoke.test.mjs:36`, `1274621b`, `c95c19d4`).
- Тесты env согласованы с wire-идентификаторами `pi-env` (`1d6f3a61`), а сгенерированная модель-схема
  получила `A-Pi` в описаниях (`3c782ac8`, `packages/ai/src/providers/compat-schema.ts:221`,
  `packages/ai/src/providers/model-schema.ts:49`, `packages/coding-agent/schemas/models.schema.json:136,487,975,1062,1111,1160`).
- `scripts/coding-agent-smoke.mjs:15,34-35` уже проверяет `manifest.bin["a-pi"]` и `dist/cli.js`;
  в релизном фикстуре `bin` — `a-pi`.

## Рекомендации

1. Зафиксировать один источник истины для бренда и имён:
   - `APP_NAME`/`CONFIG_DIR_NAME` (`coding-agent`), имя бинаря/установщика, путь конфига Roam, установочные имена
     desktop-приложений, `bin/` Nix и артефактов `build-binaries.sh`. Сейчас часть уже `a-pi`, часть — `pi`,
     и документация описывает третье состояние.
   - Если `~/.pi`, `.pi`, `--pi`, `pi-env`, `pi:` — намеренно сохранённые совместимые идентификаторы, это нужно
     явно закрепить в доках (и поправить доки с `--a-pi`, `.a-pi`, `/etc/a-pi`, `a-pi:` и т.п.); если нет —
     довести код/фикстуры/тесты до `a-pi`.
2. В первую очередь закрыть функциональные разрывы, а не только тексты:
   - Windows pipe `a-pi-roam-` (Roam) vs `pi-roam-` (C# app) — согласовать префикс и векторы тестов;
   - `a-pi-env` CLI/установленный бинарь `bin/pi-env` vs доки `bin/a-pi-env`, а также `Pi Roam.app` /
     `--pi-env-agent` vs `A-Pi Roam.app` / `--a-pi-env-agent`;
   - Nix (`flake.nix:44`, `nix/package.nix:120-155`) устанавливает `bin/pi`, `build-binaries.sh` и `local-release.mjs`
     собирают `pi`/`pi.exe`/`pi.cmd`/`pi.ps1`, а README и npm-bin обещают `a-pi`;
   - `AI_AGENT`: код ставит `"pi"`, доки/CHANGELOG — `"a-pi"`;
   - `--a-pi` в доках Roam/mac/windows vs фактический `--pi` в CLI и desktop-приложениях.
3. Почистить документацию и примеры от слепой замены идентификаторов:
   - `(a-pi: ExtensionAPI)` -> `(pi: ExtensionAPI)`, ключ манифеста `"a-pi"` -> `"pi"`,
     `a-pi-messages`/`a-pi-image`/`a-pi-decision` -> `pi-*`, `/images/a-pi-images` -> `/images/pi-images`,
     `a-pi:<topic>` -> `pi:<topic>` (или наоборот, если docs-плагин тоже переименовывается),
     `pi.things.a-pi` -> `pi.things.pi`, `/v1/a-pi/servers` -> `/v1/pi/servers`,
     `a-pi-*.ts` -> реальные `pi-*.ts`, `k.a-pi`/`n.a-pi`/`things.a-pi` -> `k.pi`/`n.pi`/`things.pi`.
   - Заодно исправить грамматику «A A-Pi» и битые ссылки на `a-pi-test.sh`, установщик, логотип и `.a-pi/skills`.
4. Обновить тесты вместе с выбранными именами; запретить в CI новые `Pi Roam`/`Pi` в пользовательских
   `messages.ts` и сгенерированных схемах (кроме whitelist внешних/wire-строк). Перегенерировать схемы
   (`npm run generate:schemas` в coding-agent и Roam) и переводы (`check:translations` после обновления
   английских `messages.ts` и глоссариев).
5. Не делать сплошную замену `pi` -> `a-pi`: оставить wire/кодовые идентификаторы (`pi.*`, `PI_*`, `pi/<version>`,
   `pi-env`, `pi-server.*`, `com.earendil.pi-roam`, `/_pi-roam`, `pi:`) и привести к ним документацию/тесты,
   чтобы различать бренд и протокол.
