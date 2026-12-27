# Отчёт: повторный аудит остатков переименования `pi` -> `a-pi` (ветка `audit/rename-remnants-3`)

Ветка: `audit/rename-remnants-3` от `main` (`5d2c9a15`). Только аудит и отчёт; код не изменялся.
Границы: tracked-файлы `/home/daniyar/a-pi` (без `.git`, `node_modules`, `package-lock.json`).
Неотслеживаемый `PLAN-SMOOTH-RELEASE.md` в рабочем дереве не трогался и в отчёт не включён.

Акцент: метаданные, ссылки/URL, конфиги/пути, скрипты и workflow'и. Различал осознанные внешние имена
(`@earendil-works/*`, `pi.dev`/`radius.pi.dev`/`dl.earendil.com`/`pkg.earendil.com`, `pi.*`, `piConfig`,
`PI_*` env, `com.earendil.pi*`, `pi-env` wire/демон, исторические ссылки на апстрим) и реальные хвосты.

## Что проверял

- Метаданные: все `package.json` (`name`, `description`, `bin`, `repository`, `piConfig`, `configDir`, `author`),
  `packages/coding-agent/install-lock/package.json`, `LICENSE`, `README.md`, `packages/coding-agent/README.md`,
  `CONTRIBUTING.md`, `SECURITY.md`, `AGENTS.md`, `.github/ISSUE_TEMPLATE/*.yml`.
- Ссылки/URL: `README.md`, `packages/coding-agent/README.md`, `packages/coding-agent/docs/*.md`,
  `apps/roam/docs/*.md`, `packages/ai/README.md`, `packages/durable/README.md`, `.github/workflows/*.yml`,
  `scripts/*.mjs`, `scripts/*.ts`, `.pi/**`, `$schema`/`$id` в схемах и `plugin.json`.
  Дополнительно прогнал проверку относительных markdown-ссылок по всем `git ls-files '*.md'`.
- Конфиги/пути: `.pi` vs `.a-pi`, `~/.pi` vs `~/.a-pi`, `.config/pi` vs `.config/a-pi`, `/etc/pi` vs `/etc/a-pi`,
  `--pi` vs `--a-pi`, `pi-test.*` vs `a-pi-test.*`, пути данных `Pi`/`pi` vs `A-Pi`/`a-pi`, bundle id и product name.
- Скрипты и workflow'и: `scripts/*`, `pi-test.*`, `test.sh`, `flake.nix`, `nix/package.nix`,
  `.github/workflows/{build-binaries,ci,env,env-daemons,nix,publish-model-catalog,issue-analysis,a-pi-roam-*}.yml`,
  `apps/roam-mac/scripts/*`, `apps/roam-windows/{Package,ci,tools}/*`.
- Проверки на отсутствие/наличие: `git ls-files` для `install.sh`, `install.ps1`, `logo-auto.svg`,
  `roam/install.sh`, `a-pi-test.*`; поиск `@mariozechner/*`, `@DaniK-51/*`, `radius.github.com`,
  `github.com/DaniK-51/a-pi` с путями `/install`, `/logo`, `/docs/latest`, `/session`, `/schemas`, `/roam`, `/models`,
  `/issues/N`, `/pull/N`; сверка ключевых строк с состоянием до ребрендинга (`git show f925ebc1:<path>`).
- Количественные срезы (ripgrep): `github.com/DaniK-51/a-pi/schemas/` — 202 файла;
  `.../schemas/a-pi-roam-plugin.schema.json` — 175 файлов; `github.com/DaniK-51/a-pi/(issues|pull)/` — 102 файла;
  `github.com/DaniK-51/a-pi` в роли сервиса (`...'s`, `serves`, `answers`, `keeps`, `installer`, `model catalog`) —
  35 файлов; `Pi Roam` — 734 файла (в основном UI/переводы/тесты; здесь отмечены только метаданные/конфиги/доки).

## Находки

### 1. Метаданные пакетов и продукта

1. **`packages/coding-agent/package.json:6-8`** — `piConfig` без `name`, `configDir: ".pi"`; вместе с
   `packages/coding-agent/src/config.ts:604-606` (`APP_NAME = piConfigName || "pi"`, `CONFIG_DIR_NAME = ".pi"`) и
   `packages/coding-agent/src/cli/startup-ui.ts:39-40` (`OFFICIAL_APP_NAME = "pi"`, `OFFICIAL_CONFIG_DIR_NAME = ".pi"`)
   продукт в help/сообщениях и путях остаётся `pi`/`.pi`, хотя bin пакета — `"a-pi"` (`packages/coding-agent/package.json:9-11`),
   README и доки обещают `a-pi` и `.a-pi`. Это же даёт `ENV_AGENT_DIR = PI_CODING_AGENT_DIR`
   (`src/config.ts:610-611`) и `dist/pi` в `build:binary` (`package.json:35`).
2. **Описания пакетов всё ещё про `Pi`/`pi`:**
   - `apps/roam/package.json:4` — «Pi Roam: one Pi per person…»;
   - `apps/roam/plugins/package.json:4` — «Pi Roam's built-in plugins…»;
   - `packages/durable/package.json:4` — «…runtime for Pi»;
   - `packages/env/package.json:4` — «…for Pi Durable…»;
   - `packages/mcp/package.json:4` — «…client for pi and other applications»;
   - `packages/telemetry/package.json:4` — «…for pi»;
   - `packages/coding-agent/install-lock/package.json:5` — «Lockfile root used by the Pi installer and updater.»
     (эмитится генератором `scripts/generate-coding-agent-install-lock.mjs:250`).
3. **`README.md:207`** — «`github.com/DaniK-51/a-pi` domain graciously donated by»: после замены `pi.dev` на URL
   репозитория строка стала бессмысленной (репозиторий не домен); в оригинале (`f925ebc1`) это был домен `pi.dev`.
4. **`LICENSE`** — ок (`Copyright (c) 2026 Earendil Inc.`), рассинхрона бренда нет.

### 2. Ссылки и URL, сломанные после переименования

5. **Установщики в README/доках ведут на несуществующие файлы GitHub:**
   - `README.md:28,34`, `packages/coding-agent/README.md:28,34`, `packages/coding-agent/docs/quickstart.md:12,16,131` —
     `https://github.com/DaniK-51/a-pi/install.sh` и `.../install.ps1`; в репозитории таких файлов нет, а рабочие
     адреса в коде — `https://pi.dev/install.sh` / `https://pi.dev/install.ps1`
     (`packages/coding-agent/src/package-manager-cli.ts:1329-1330`).
   - `apps/roam/docs/install.md:15-16,297-300` — `https://github.com/DaniK-51/a-pi/roam/install.sh` (файла нет,
     в тексте `:31` прямо противоречит себе: «served by github.com/DaniK-51/a-pi (`public/roam/install.sh` in the
     github.com/DaniK-51/a-pi repository)»); PowerShell-команда на `:299` — снова неверный домен.
6. **Логотип:** `README.md:3`, `packages/coding-agent/README.md:3` — `https://github.com/DaniK-51/a-pi/logo-auto.svg`;
   `logo-auto.svg` в репозитории нет (в оригинале был `https://pi.dev/logo-auto.svg`).
7. **Документация:** `README.md:54` — ссылка «documentation» ведёт на `https://github.com/DaniK-51/a-pi/docs/latest`
   (не страница docs; в оригинале `https://pi.dev/docs/latest`).
8. **Модельный каталог/сервисы подменены на GitHub-репозиторий:**
   - `packages/coding-agent/docs/models.md:15` — `https://github.com/DaniK-51/a-pi/models` (ссылка 404) и «overlay newer
     catalog data from github.com/DaniK-51/a-pi» (сервис — `pi.dev`; код `src/core/remote-catalog-provider.ts:14`);
   - `packages/coding-agent/docs/cli.md:297` — «`a-pi update` runs it only when github.com/DaniK-51/a-pi has a newer
     release» (проверка версии идёт в `https://pi.dev/api/latest-version`, `src/utils/version-check.ts:5`);
   - `packages/ai/README.md:452,458` — «first-party requests … to github.com/DaniK-51/a-pi and its subdomains»,
     «`PI_ATTRIBUTION` is … `{ name: "a-pi", url: "https://github.com/DaniK-51/a-pi" }`», тогда как в коде
     `packages/ai/src/utils/identity.ts:27-32` — `name: "pi"`, `url: "https://pi.dev"`, а `:100-106` формирует
     `User-Agent: pi/...`; расходится и с `README.md`/кодом;
   - `README.md:66,176` — «github.com/DaniK-51/a-pi model catalog / installer» вместо `pi.dev`;
   - `SECURITY.md:46` — «earendil operated infrastructure on `github.com/DaniK-51/a-pi`» (в оригинале — `pi.dev`);
   - `packages/env/docs/paths.md:14` — «command-line install (github.com/DaniK-51/a-pi's installer…)»;
   - `apps/roam/plugins/providers/README.md:96,155`;
   - комментарии/сообщения в `scripts/publish-model-catalog.mjs:27,230`, `scripts/model-catalog-minimum-version.mjs:2`,
     `scripts/check-model-catalog-compat.mjs:5,132`, `scripts/update-model-catalog-pin.mjs:30`,
     `scripts/model-catalog-protocol.ts:2,8,11` (в `:8` получилось `DaniK-51/github.com/DaniK-51/a-pi` — склейка от
     слепой замены), `scripts/release.mjs:20,352`, `.github/workflows/publish-model-catalog.yml:70`,
     `.github/workflows/nix.yml:5,83`, `.github/workflows/build-binaries.yml:499` (шаг назван «Announce verified
     release on github.com/DaniK-51/a-pi», хотя публикует в S3/pi.dev-инфраструктуру), а также ~35 файлов `src`/`plugins`
     с оборотами `github.com/DaniK-51/a-pi's/serves/answers/keeps` (например
     `apps/roam/plugins/providers/provider-catalog.ts:3,14,16,61,130`,
     `apps/roam/plugins/providers/pi-dev-catalog.ts:1,3,41`, `packages/ai/src/models.ts:207`).
9. **`$schema` и JSON Schema `$id` не резолвятся (202 файла):**
   `apps/roam/schemas/a-pi-roam{,-plugin,-admin,-keys}.schema.json:3`,
   `apps/roam/scripts/generate-schemas.ts:18`, `packages/coding-agent/schemas/{models,settings,theme,keybindings,mcp}.schema.json:3`,
   `packages/coding-agent/scripts/generate-schemas.ts:22`, `packages/coding-agent/scripts/generate-references.ts:61`,
   `packages/coding-agent/src/core/mcp-config-schema.ts:2`, `packages/coding-agent/src/modes/interactive/theme/{light,dark}.json:2`,
   `apps/roam/plugins/commands/keys-json.tsx:30`, `apps/roam/src/plugin-kit/templates.ts:129`,
   `apps/roam/examples/hello/plugin.json:2`, 175 `plugin.json` (`apps/roam/plugins/*`, тестовые плагины, recipes) и
   `packages/coding-agent/docs/{settings,mcp,models,models-configuration,keybindings,themes}.md`.
   URL `https://github.com/DaniK-51/a-pi/schemas/...` не отдаётся GitHub как raw-схема и не совпадает с путями в репозитории
   (`packages/coding-agent/schemas`, `apps/roam/schemas`). Тот же дефект в описании MCP в
   `packages/coding-agent/schemas/mcp.schema.json:295` («CIMD on github.com/DaniK-51/a-pi»).
10. **Share-ссылки `/session/#…`:** `.pi/extensions/import-repro.ts:13,86,300`,
    `.github/workflows/issue-analysis.yml:46,569` — `https://github.com/DaniK-51/a-pi/session/#<id>` вместо
    `https://pi.dev/session/#<id>` (`packages/coding-agent/src/config.ts:617`).
11. **Шаблоны issue:**
    - `.github/ISSUE_TEMPLATE/package-report.yml:2,8,18,27` — «Pi package listed on github.com/DaniK-51/a-pi» /
      «npm package name from github.com/DaniK-51/a-pi»: в оригинале это был каталог пакетов на `pi.dev`, теперь форма
      отсылает к странице репозитория, где пакетов нет;
    - `.github/ISSUE_TEMPLATE/bug.yml:14` — «validate first with `pi -ne`», bin теперь `a-pi` (`a-pi -ne`).
12. **Исторические ссылки на issue/PR апстрима стали ссылками форка (102 файла):**
    `packages/coding-agent/CHANGELOG.md` (например `:11,27-29,32`), `packages/tui/CHANGELOG.md`, тесты и комментарии
    (`packages/tui/src/components/markdown.ts:135,199,219`, `packages/codemode/test/*.test.ts`,
    `packages/coding-agent/test/*.test.ts` и др.) — `github.com/DaniK-51/a-pi/issues/<N>` и `/pull/<N>` указывают на
    несуществующие/чужие номера форка; это исторические номера `badlogic/pi-mono`/`earendil-works/pi-mono`
    (ср. восстановленный `LEGACY_REPO_RE` в `packages/coding-agent/src/utils/changelog.ts:13`).
13. **Битые относительные ссылки в markdown:**
    - `AGENTS.md:136,157` — `.a-pi/skills/interactive-testing.md`, `.a-pi/skills/release.md` (реально `.pi/skills/...`);
    - `.pi/skills/github-work.md:8,12-14` — `.a-pi/prompts/{cl,is,pr,wr}.md` (реально `.pi/prompts/...`);
    - также исторические битые ссылки в `packages/coding-agent/CHANGELOG.md` (`:1717,1736,2015,3243` и др.).
14. **`README.md:110`, `packages/coding-agent/README.md:79,82`, `.pi/skills/interactive-testing.md:12,19`,
    `packages/evals/lab/README.md:27`** ссылаются на несуществующий `a-pi-test.sh`; фактический файл — `pi-test.sh`
    (`+ pi-test.ps1`, `pi-test.bat`). При этом `packages/evals/lab/lab.ts:25,143` принимает `--pi-root` и запускает
    `pi-test.sh`, т.е. README лаборатории и её код расходятся.
15. **`README.md:161-162`** велит распаковывать `a-pi-${VERSION}-source.tar.gz` и `cd a-pi-${VERSION}`, а
    `scripts/create-source-archive.sh:111` и `.github/workflows/build-binaries.yml:64,73-74,109,237,267` создают/ищут
    `pi-${VERSION}-source.tar.gz` и корень `pi-${VERSION}` (и ассеты `pi-darwin-*.tar.gz`, `pi-windows-*.zip`).

### 3. Конфиги, пути, флаги и имена файлов

16. **Каталог конфигурации coding-agent: код `.pi`, документация `.a-pi`.**
    Код/метаданные: `packages/coding-agent/src/config.ts:606` (`".pi"`), `:626-651` (`~/.pi/agent`),
    `packages/coding-agent/package.json:7`, `src/cli/startup-ui.ts:40`.
    Доки и `SECURITY.md`/`AGENTS.md` описывают `~/.a-pi/agent` и `.a-pi/*`: `packages/coding-agent/docs/configuration.md:3,30-37`,
    `docs/cli.md:101,164,309,353-358`, `docs/mcp.md:32,101,142`, `docs/extensions.md:9,70,127-134,263,270,280`,
    `docs/security.md:39-42,50,70`, `docs/sessions.md:66`, `docs/themes.md:63,134`, `docs/environment-variables.md:81`,
    `docs/containerization.md:23,64,70,166-178`, `docs/session-format.md:11,18`, `docs/packages.md:21,31`,
    `SECURITY.md:60-61`, `AGENTS.md:63`.
    Скрипты статистики/смоука и миграции тоже на `.pi`: `scripts/read-tool-stats.mjs:9,59`,
    `scripts/edit-tool-stats.mjs:9-10,68`, `scripts/session-context-stats.mjs:9-11,40`, `scripts/stats.ts:118,134`,
    `scripts/tool-stats.ts:21`, `scripts/cost.ts:38`, `scripts/session-transcripts.ts:165,251`,
    `scripts/coding-agent-smoke.mjs:21`, `packages/coding-agent/scripts/migrate-sessions.sh:3,5,12`.
17. **Пути данных A-Pi Roam/a-pi-env: код `Pi`/`pi`, доки `A-Pi`/`a-pi`.**
    Код/фикстуры: `packages/env/src/paths.ts:33-58` (`~/.config/pi`, `Application Support/Pi`, `%LOCALAPPDATA%\Pi`,
    `.../pi`), `packages/env/daemon/src/paths.rs:47-60`, `packages/env/docs/platform-paths.json:2,19-20` и далее,
    `apps/roam/src/config/places.ts:94,105` (`/Library/Application Support/Pi`, `/etc/pi`),
    `apps/roam/src/bin.ts:96-100` (usage `~/.config/pi`), `apps/roam/src/files.ts:45`.
    Доки: `packages/env/docs/paths.md:3,27-39,64-86`, `apps/roam/README.md:54,62,65,106,123-127,228`,
    `apps/roam/docs/developing.md:26,37-38,53`, `apps/roam/docs/a-pi-roam.md:48-49,65`,
    `apps/roam/plugins/mcp/README.md:15,92-93,146-147,155,169` (код `apps/roam/plugins/mcp/files-kind.ts:30-32`,
    `files-settings.tsx:46`, `file-servers.ts:678` — `~/.config/pi/mcp.json`, `.pi/mcp.json`),
    `apps/roam/plugins/prompt/README.md:13,46-52` (код `project-context.ts:131`, `skills-found.ts:103` — `.config/pi`,
    `.pi`), `apps/roam/plugins/providers/README.md:114-116,149`, `apps/roam/plugins/tools/README.md:80-81`,
    `apps/roam/plugins/commands/README.md:61-62`.
    Workflow `a-pi-roam-release.yml:20,144,156,159` использует `/etc/pi` (совпадает с кодом, но не с доками `/etc/a-pi`).
18. **Флаги `--pi` в коде против `--a-pi` в доках.**
    Код принимает только `--pi`: `apps/roam/src/bin.ts:92,95,165,928,1229`, `apps/roam/src/files.ts:26`,
    `apps/roam-mac/Makefile:5,19`, `apps/roam-mac/PiKit/Sources/Pi/Pi.swift:137,145`,
    `apps/roam-mac/AppTests/Support/PackagedApp.swift:281`, `apps/roam-windows/Pi.Core/PiChoice.cs:9,15,29,42,50,110`,
    тесты (`apps/roam/test/support.ts:288,297`, `apps/roam-windows/Pi.Core.Tests/PiChoiceTests.cs:20-54`,
    `apps/roam-mac/PiKit/Tests/Pi/LocalPiTests.swift:261`).
    Доки/README требуют `--a-pi`: `apps/roam/README.md:48,50,125,274`, `apps/roam/docs/developing.md:25,31-37,67-69,134-174,204`,
    `apps/roam/docs/migrate.md:42-43,52,60-68,83-84`, `apps/roam/docs/target-api.md:10872`,
    `apps/roam-mac/README.md:260,266,314,693,829,835,878,898`, `apps/roam-windows/README.md:16,19-20,247,338,370`,
    `apps/roam/plugins/sign-in/README.md:85`.
19. **Имена dev-скриптов:** в корне `pi-test.sh`, `pi-test.ps1`, `pi-test.bat`; `pi-test.bat:9,13` ссылается на
    `pi-test.ps1`; документация ожидает `a-pi-test.sh`. `test.sh:14,20,28-29` использует temp-имена `pi-test.*` —
    косметика, но в паре с п.14 усиливает рассинхрон.
20. **`scripts/auto-pi.sh`** — старый dev-wrapper: имя файла `auto-pi.sh`, symlink-инструкция `~/.local/bin/pi`
    (`:11`), поиск исполняемого файла `pi` в PATH (`:36`), тексты «stable pi»/`pi` (`:4-6,62,70`); bin пакета — `a-pi`.
21. **`packages/env` (a-pi-env): wire/CLI-имена в Rust остались `pi-env`, а клиент/доки/артефакты уже `a-pi-env`.**
    Это не просто комментарии, а несовпадение контрактов:
    - `apps/roam/plugins/radius/channel.ts:47` отправляет head `{"type":"a-pi-env","token":…}`, а демон
      `packages/env/daemon/src/agent/channel.rs:49,52,85-89` принимает только `type == "pi-env"` → handshake отклоняется;
    - `apps/roam/plugins/radius/agent-cli.ts:95` парсит `^a-pi-env (\S+)$`, а демон
      `packages/env/daemon/src/main.rs:689` печатает `pi-env {VERSION}` → `version()` всегда бросает ошибку;
    - `packages/env/daemon/src/agent/oauth.rs:10` — `client_id = "pi-env"`, доки `packages/env/docs/agent.md:66,89,91` —
      `client_id=a-pi-env`;
    - `packages/env/daemon/src/agent/relay.rs:33-34` — `pi-server.host.v5`/`pi-server.channel.v1`, доки
      `packages/env/docs/agent.md:149,181`, `apps/roam/docs/radius-sharing.md:7,332`,
      `apps/roam/docs/target-api.md:2727,6266` — `a-pi-server.*`;
    - `packages/env/daemon/src/agent/state.rs:104-108` ставит бинарь в `bin/pi-env` (`pi-env.exe` на Windows), доки
      `packages/env/docs/agent.md:27,123,192,245` и `packages/env/README.md:6,120` — `bin/a-pi-env`/`a-pi-env`;
    - `packages/env/daemon/src/main.rs:675-700` печатает usage/`pi-env: …`; `service.rs:34,399,516,597` использует
      сервис/`DEFAULT_NAME = "pi-env"`; `apps/roam-mac/App/Info.plist:46`, `PiKit/Sources/PiEnvAgent.swift:14` и
      `packages/env/daemon/src/agent/service.rs:227` ждут `--pi-env-agent`, а доки `packages/env/docs/agent.md:252`,
      `apps/roam-mac/README.md:934` — `--a-pi-env-agent`;
    - при этом артефакты CI уже `a-pi-env-<system>/a-pi-env` (`env-daemons.yml:100-101`, `env.yml:66-67`,
      `apps/roam-mac/scripts/sign-app.sh:129-130`, `packages/env/src/ssh.ts:479-494`), а
      `apps/roam-mac/scripts/pins/payload-code.txt:8-9` всё ещё ждёт `bin/pi-env-{darwin-arm64,darwin-x64}/pi-env` —
      подпись/сборка payload на macOS не найдёт ожидаемый Mach-O.
22. **Legacy-алиасы `@mariozechner/*` сломаны слепой заменой:** там, где до ребрендинга поддерживались старые импорты
    `@mariozechner/pi-*`, сейчас прописаны `@mariozechner/a-pi-*` (таких пакетов нет):
    `packages/coding-agent/src/core/extensions/virtual-modules.ts:34-41`,
    `packages/coding-agent/src/core/extensions/loader.ts:120-127`,
    `packages/coding-agent/src/core/resource-loader.ts:66-69`,
    `packages/coding-agent/vitest.config.ts:37-40`. Старый extension, импортирующий `@mariozechner/pi-ai`, больше не
    резолвится, а новые алиасы указывают на несуществующие имена. (См. `git show f925ebc1:<path>` — там было
    `@mariozechner/pi-*`.)

### 4. Скрипты, релиз и workflow'и

23. **Сборка бинарей/архивов осталась на `pi`:**
    `scripts/build-binaries.sh:3,18-23,135-137,170-175,184-186,198-200` (бинарь `pi`/`pi.exe`, архивы `pi-*.tar.gz`/`pi-*.zip`,
    wrapper-каталог `pi`), `.github/workflows/build-binaries.yml:64,73-74,94-99,109,171-185,237-277` (те же имена
    ассетов), `scripts/create-source-archive.sh:111` (`archive_root="pi-${version}"`),
    `packages/coding-agent/package.json:35` (`dist/pi`). При этом npm bin — `a-pi`, а `README.md:161-162`
    обещает `a-pi-*` архивы.
24. **`scripts/local-release.mjs`** — `createPiShim` (`:55-68`) создаёт `pi`/`pi.cmd`/`pi.ps1` и симлинк на
    `node_modules/.bin/pi`, которого больше нет (актуальный bin — `a-pi`); вывод и архивы (`:50,147-160`) обещают
    `pi`/`pi.cmd`/`pi-<platform>`. Это ломает локальный smoke-тест релиза, хотя `.pi/skills/release.md:20-31` требует
    запускать именно `/tmp/a-pi-local-release/node/a-pi` и `.../bun/a-pi`.
25. **`.pi/skills/release.md:48`** ссылается на job `announce-a-pi-dev-release`, в
    `.github/workflows/build-binaries.yml:464,472,513,544,546` job называется `announce-pi-dev-release`.
26. **Nix/`flake.nix`:** `flake.nix:2,8,38,44-47,51` и `nix/package.nix:20,26,33,95,120-170` —
    `pname = "pi"`, `mainProgram = "pi"`, wrapper создаёт только `$out/bin/pi`, `$out/lib/pi`, flake attr `pi`,
    тест `./result/bin/pi` (`.github/workflows/nix.yml:130-133`), описания «Pi coding agent»; при этом bin npm-пакета —
    `a-pi`, README/quickstart рекомендуют `nix profile upgrade a-pi`.
27. **`scripts/session-transcripts.ts:80`** запускает `spawn("pi", …)`, хотя CLI теперь `a-pi` (и `--analyze` в
    `:7,137,246` всё ещё называет `pi`); в `scripts/coding-agent-smoke.mjs:35` уже корректно ищет `manifest.bin["a-pi"]`.
28. **`scripts/release.mjs:3`** — «Release script for pi-mono»; `scripts/publish.mjs:41` печатает «Publishing pi packages»;
    `scripts/preview-packages.mjs:2` — «Preview builds of pi's packages» (остатки бренда в пользовательских/лог-сообщениях).
29. **Workflow `issue-analysis.yml`** — пользовательские команды и бренд:
    `:46,632` предлагают `pi "/ir …"`/`pi "/is …"`, `:415` ошибка «`pi /is` failed», `:624,659` «Pi issue analysis …»,
    `:569` битый `share_url` на `github.com/DaniK-51/a-pi/session/` (см. п.10). (Имена `pi-analyze`/`PI_AUTH_JSON`
    могут быть сервисными/совместимыми, но команда `pi` уже не бинарь.)
30. **macOS-приложение:** `apps/roam-mac/Config/App.xcconfig:9-13` — `Pi Roam Dev`/`Pi Roam` и
    `com.earendil.pi-roam.dev`/`com.earendil.pi-roam`; `PiKit/Sources/Logger+Pi.swift:25` — subsystem
    `com.earendil.pi-roam`; при этом `apps/roam-mac/README.md:3,304-305,314,716,1111-1112` описывает `A-Pi Roam.app`,
    `com.earendil.a-pi-roam*`, а `scripts/test/lib.sh:54` и `scripts/test/sign-app.sh:166` уже проверяют
    `com.earendil.a-pi-roam(.dev)`; `scripts/variant.sh:9` в комментарии тоже `com.earendil.a-pi-roam.dev`. Итог:
    конфиг приложения и его же тесты/скрипты требуют разные bundle id и product name.
31. **Windows-приложение:** `apps/roam-windows/Package/variants.conf:20-35` — `Earendil.PiRoamDev`/`Earendil.PiRoam`,
    `Pi Roam Dev`/`Pi Roam`, alias `pi-roam-dev-app`/`pi-roam-app`, `Pi-Roam-Dev`/`Pi-Roam`, dl-каналы
    `pi-roam-windows*`; `Package/AppxManifest.xml:28-33` — `Application Id="Pi"`, `Executable="Pi.exe"`; каталоги и
    проекты `Pi/`, `Pi.Core/`, `Pi.UITests/`; workflow'ы и скрипты используют `Pi-publish.zip`, `Pi.appinstaller`,
    `Pi-symbols-*`, `pi-roam-windows-*-release`, `TEST_CHANNEL_URL=.../pi-roam-windows-dev/...`
    (`.github/workflows/a-pi-roam-windows-release.yml:143-144,160,453-461,553,760,859-893`;
    `apps/roam-windows/ci/sign-pack.ps1:62,71,81`, `Package/verify.ps1:43,165-175`). При этом
    `apps/roam-windows/README.md:3,14-18,29,100,242,249,365` описывает `A-Pi Roam`, `A-Pi.exe`, `A-Pi.Core/...`,
    alias `a-pi-roam-dev-app`/`a-pi-roam-app` и ссылается на несуществующие пути `A-Pi.Core/*` (реально `Pi.Core/*`).
32. **Windows/macOS release workflow'ы vs код:** `apps/roam-mac` README и workflow'ы уже используют
    `a-pi-roam-mac*`/`a-pi-roam-*` каналы и `com.earendil.a-pi-roam*` в тестах, тогда как `Config/App.xcconfig`
    отдаёт `com.earendil.pi-roam*` и product name `Pi Roam*` — релизная идентичность (обновления Sparkle, подпись,
    bundle id) расходится между конфигом, кодом и доками.
33. **Комментарии в workflow'ах:** `.github/workflows/publish-model-catalog.yml:70`, `nix.yml:5,83`,
    `build-binaries.yml:499`, `issue-analysis.yml` содержат подменённые `github.com/DaniK-51/a-pi`/«Pi» как имя сервиса;
    `.github/workflows/build-binaries.yml:465` и часть строк имеют добавленные русскоязычные/пояснительные комментарии,
    не относящиеся к переименованию (на функциональность не влияет, но смешивает стиль).
34. **`scripts/model-catalog-protocol.ts:8`** — испорченный заголовок таблицы соответствия:
    `DaniK-51/github.com/DaniK-51/a-pi` (склейка двух URL); `:2,11` также указывают на GitHub-репозиторий как на
    сервис каталога (верно для `pi.dev`, не для репозитория форка).

## Уже починено

- Имена/скоупы workspace-пакетов и bin-ключи: `package.json:2` — `a-pi-monorepo`;
  `packages/*/package.json` — `@danik-51/a-pi-*` (Chord — `@danik-51/chord`, Roam — `@danik-51/a-pi-roam`);
  `packages/coding-agent/package.json:9-11` — `bin: { "a-pi": "dist/bundle/cli.js" }`,
  `packages/ai/package.json` — `bin: { "a-pi-ai": ... }`, `apps/roam/package.json` — `bin: { "a-pi-roam": ... }`.
- Lockfile'ы и install-lock переведены на новые имена: `packages/coding-agent/install-lock/package-lock.json:2,11,488`
  (`@danik-51/a-pi-coding-agent-install`, bin `a-pi`), `packages/coding-agent/install-lock/package.json:2`.
- Функциональные сервисные URL восстановлены как `pi.dev`/`radius.pi.dev`:
  `packages/coding-agent/src/utils/version-check.ts:5`, `packages/coding-agent/src/package-manager-cli.ts:56,1329-1330`,
  `packages/coding-agent/src/config.ts:617`, `packages/coding-agent/src/core/remote-catalog-provider.ts:14`,
  `packages/coding-agent/src/extensions/mcp/oauth.ts:159-161`, `packages/ai/src/utils/identity.ts:115`,
  `apps/roam/src/api/v1/shared/providers.ts:36`, `apps/roam/plugins/mcp/credential.ts:23`,
  `apps/roam/plugins/radius/gateway.ts:5`; `radius.earendil.com`/`dl.earendil.com`/`pkg.earendil.com` оставлены как сервисы
  earendil (не являются хвостами переименования).
- Исторические ссылки на апстрим в CHANGELOG'ах восстановлены (`badlogic/pi-mono`, `earendil-works/pi-mono`, `#NNNN`);
  `LEGACY_REPO_RE` снова матчит `(badlogic|earendil-works)/pi-mono` (`packages/coding-agent/src/utils/changelog.ts:13`).
- Smoke-фикстура согласована с новым bin-ключом (`scripts/coding-agent-smoke.test.mjs:36` — `bin: { "a-pi": ... }`),
  анонс релиза в `.github/workflows/build-binaries.yml` сделан non-blocking (`5d2c9a15`), пример
  `apps/roam/examples/hello/package.json` перегенерирован с `@danik-51/a-pi-roam` (кроме `$schema` в его `plugin.json`).
- Нет найденных `@DaniK-51/*`/`radius.github.com` в tracked-коде; `@earendil-works/pi-images` и прочие внешние
  `@earendil-works/*` — осознанные внешние имена.

## Рекомендации

1. **Сначала починить ломающие контракты, а не косметику:**
   - привести `a-pi-env` в согласованное состояние: либо демон (`channel.rs:85-89`, `main.rs:675-700`,
     `oauth.rs:10`, `relay.rs:33-34`, `state.rs:104-108`, `service.rs:34,399,516,597`) печатает/принимает
     `a-pi-env`/`a-pi-server.*`/`bin/a-pi-env`, либо клиент и доки возвращаются к `pi-env`/`pi-server.*`; сейчас
     `apps/roam/plugins/radius/{channel.ts:47,agent-cli.ts:95}` и `packages/env/daemon/src/{channel.rs:89,main.rs:689}`
     взаимно несовместимы;
   - исправить `apps/roam-mac/scripts/pins/payload-code.txt:8-9` под фактическую раскладку
     `a-pi-env-<system>/a-pi-env` из `env-daemons.yml:100-101`/`sign-app.sh:129-130`;
   - синхронизировать bundle id/product name macOS-приложения (`Config/App.xcconfig:9-13` vs
     `scripts/test/{lib.sh:54,sign-app.sh:166}` vs `README.md:304-305`) и Windows-имён
     (`Package/variants.conf:20-35`, `AppxManifest.xml:28` vs README/alias'ы);
   - вернуть legacy-алиасы `@mariozechner/pi-*` в `virtual-modules.ts:34-41`, `loader.ts:120-127`,
     `resource-loader.ts:66-69`, `vitest.config.ts:37-40` (или явно удалить их, не оставляя несуществующие `a-pi-*`);
   - решить судьбу `APP_NAME`/`CONFIG_DIR_NAME` (`config.ts:604-606`, `package.json:6-8`): либо переименовать
     `.pi`/`~/.pi` и `pi` в CLI/help/путях, либо откатить доки `~/.a-pi`/`.a-pi` — сейчас код и 20+ доков
     противоречат друг другу; то же для `--pi`/`--a-pi` и путей `Pi`/`pi` vs `A-Pi`/`a-pi`.
2. **Привести ссылки к рабочему виду:** заменить `github.com/DaniK-51/a-pi/{install.sh,install.ps1,logo-auto.svg,docs/latest,roam/install.sh,models,schemas/*,session}` на реальные
   адреса (`pi.dev`/raw URLs форка) или импортировать недостающие файлы в репозиторий; отдельно исправить
   `$schema`/`$id` (202 файла) и генераторы (`apps/roam/scripts/generate-schemas.ts:18`,
   `packages/coding-agent/scripts/{generate-schemas.ts:22,generate-references.ts:61}`), иначе редакторы и схемы
   остаются с нерабочими URL.
3. **Развести понятия «сервис pi.dev» и «репозиторий DaniK-51/a-pi»:** в комментариях/доках/скриптах
   (`models.md:15`, `cli.md:297`, `SECURITY.md:46`, `README.md:66,176`, `scripts/*catalog*`, workflow'ы) вернуть
   `pi.dev` там, где речь о каталоге/установщике/аннонсе, и оставить GitHub-URL только для ссылок на код/issues.
4. **Выровнять релизные имена:** либо переименовать бинарь/архивы/Nix/paths (`build-binaries.sh`,
   `create-source-archive.sh:111`, `build-binaries.yml`, `nix/package.nix`, `local-release.mjs`, `auto-pi.sh`,
   `.pi/skills/release.md:20-31`) в `a-pi`, либо явно описать в README, что бинарь и архивы остаются `pi`/`pi-*`
   (сейчас README и workflow'ы противоречат друг другу); заодно починить `local-release.mjs` `createPiShim` под
   `node_modules/.bin/a-pi` и согласовать имя job'а `announce-pi-dev-release` с `.pi/skills/release.md:48`.
5. **Убрать двойные имена dev-обёрток:** переименовать `pi-test.{sh,ps1,bat}` в `a-pi-test.*` (или наоборот —
   обновить README/доки/лабораторию) и синхронизировать `packages/evals/lab/lab.ts:25,143` (`--pi-root`,
   `pi-test.sh`) с `README.md` (`a-pi-test.sh`, `--a-pi-root`).
6. **Добавить автоматические проверки в CI**, чтобы такие хвосты не копились: markdown-link checker по tracked `.md`
   (ловит `AGENTS.md:136,157`, `.pi/skills/github-work.md`, `README.md:110`, `CHANGELOG`), grep-гейт на
   `github.com/DaniK-51/a-pi/(install|logo|docs/latest|roam|session|schemas|models)` и на `@DaniK-51`/`@mariozechner/a-pi`,
   проверку соответствия `$schema`/`$id` реальным путям, а также тест, который сверяет `bin` ключ пакета с
   `createPiShim`/архивами/`--version`-парсером.
7. **Косметика бренда в метаданных/доках** (описания `package.json`, `Pi Roam` в `apps/roam/package.json`,
   `packages/{durable,env,mcp,telemetry}` и `install-lock`) — отдельным проходом, чтобы не смешивать с ломающими
   изменениями из пп. 1-5.
