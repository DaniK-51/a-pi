# План: гладкий релиз/CI для a-pi (форк earendil-works/pi)

Анализ на 2026-12-26, ветка `main` (5d2c9a15), тег `v1.11.1`. Источники: прогоны GitHub
(`gh run list` / `--log-failed` / аннотации job'ов), workflows в `.github/workflows/`,
скрипты `scripts/`, `apps/roam`, заметки `FIX-CI.md`, `FIX-RELEASE.md`, бэклог
`/home/daniyar/agent-harness/BACKLOG-A-PI.md`. Только чтение — ничего не менялось.

Уточнение к исходной постановке: npm-пакет `a-pi-roam` застрял на 1.11.0 **не из-за
macOS-приложения**. Блокирует job `a-pi-roam-release` (npm-тарболл Roam) внутри
`build-binaries.yml`: после удаления darwin-демонов из сборки (коммит `189114a3`)
осталась неприведённой проверка `DAEMON_SYSTEMS` в `apps/roam/scripts/release-local.ts`,
которая требует `a-pi-env-darwin-*` и падает. macOS-приложение (`a-pi-roam-mac-release.yml`)
— отдельная, тоже сломанная, но не блокирующая npm цепочка.

---

## Текущие ошибки/хвосты (что красное/скрипит)

### 1. CI (`.github/workflows/ci.yml`) — красный на каждом push в main/тег/PR
Прогон 51950565735 (main, 2026-12-26), тот же набор на теге v1.11.1 (51950571516):

| Job | Причина | Характер |
|---|---|---|
| `test (coding-agent, macos)`, `test (chord, macos)`, `test (durable, macos)`, `test (other, macos)` | «The job was not acquired by Runner of type hosted even after multiple attempts» — macOS-раннеры GitHub не берут job'ы (очередь/ёмкость), job висит ~15 мин и падает | постоянный, не наш код |
| `a-pi-roam-checks` | `test/plugin-scaffold.test.ts`: `examples/hello` закреплён на `@danik-51/a-pi-roam@1.11.0`, скелет генерирует 1.11.1 (версию подняли в `sync-versions`, пример не перегенерировали) | постоянный fallout версионного бампа |
| `a-pi-roam-tests` — 7 шардов из 32: (1/32) `test/plugin-scaffold.test.ts` (то же, что выше); (2/32) `test/qr-code.test.ts`; (15/32) `test/host-packages.test.ts`; (19/32) `plugins/docs/test/worker.test.ts`; (23/32) `test/service-worker.test.ts`; (24/32) `plugins/docs/test/server.test.ts`; (27/32) `test/release-local.test.ts` | fallout ребрендинга pi→a-pi (детали ниже) | постоянный |

Разбор падений шардов (все — остатки переименования, не функциональные баги):
- `plugins/docs/test/server.test.ts:214`, `plugins/docs/test/worker.test.ts:172`:
  ожидают title `"Pi Roam"`, а док `apps/roam/docs/a-pi-roam.md` переименован в `"A-Pi Roam"`.
- `test/qr-code.test.ts:63`: золотая матрица QR-кода зашита под старый URL; текст теста
  уже на `https://github.com/DaniK-51/a-pi/`, матрица не перегенерирована.
- `test/host-packages.test.ts:33-46`: массив `IMPORTED` отсортирован под старые имена
  (`@earendil-works/...` шёл раньше), с `@danik-51/...` порядок `sort()` другой.
- `test/service-worker.test.ts:381` и `test/release-local.test.ts:88-`: захардкоженные
  отсортированные списки имён (`another-app`, `p4`, `a-pi-roam`, `pi-roam-app-*`) —
  после переименования порядок сортировки изменился.

### 2. Build Binaries (`.github/workflows/build-binaries.yml`, тег v1.11.1) — прогон 51950571527
| Job | Причина | Характер |
|---|---|---|
| `a-pi-roam-release` | `release-local.ts:162`: `missing: a-pi-env-darwin-arm64/a-pi-env, a-pi-env-darwin-x64/a-pi-env`. `env-daemons.yml` больше не собирает darwin-демоны (`189114a3`), а `DAEMON_SYSTEMS` в `release-local.ts:71` и `install-pieces.ts:141` их по-прежнему требуют | блокирует `publish-a-pi-roam` → `@danik-51/a-pi-roam` в npm остался 1.11.0 (проверено: `npm view` — только 0.0.0-stage и 1.11.0) |
| `announce-pi-dev-release` | `scripts/publish-release-announcement.mjs` → `aws s3api put-object` в R2-бакет `pi-artifacts` earendil: `NoCredentials` (секретов `PI_ARTIFACTS_R2_*` у форка нет). Уже `continue-on-error`, но job остаётся красным с предупреждением в каждом релизе | сервис earendil, форку не нужен |

Остальное в прогоне зелёное: `build`, `env-daemons` (6 систем), `smoke-test-binaries`
(ubuntu/windows), `stage-github-release`, `publish-npm` (все 11 пакетов `@danik-51/*@1.11.1`
в npm), `publish-github-release` (GitHub Release v1.11.1 со всеми бинарями опубликован).

### 3. Nix (`.github/workflows/nix.yml`) — красный на тегах и по расписанию
- `build (macos-latest, aarch64-darwin)`: та же проблема macOS-раннеров («job was not
  acquired»). Прогоны 51950571496 (тег), 51944093811 (schedule). `update-stable` из-за
  этого не выполняется (на тегах — перенос ветки `stable`).

### 4. Preview packages (`.github/workflows/preview-packages.yml`) — красный после каждого CI
- Прогон 51952373864: `PUT https://pkg.earendil.com/...` → `403 {"error":"Repository owner not allowed"}`.
  pkg.earendil.com — сервис earendil, владельца `DaniK-51` не пускает. Падает стабильно
  на каждом завершении CI (push/PR/тег).

### 5. Environments (`.github/workflows/env.yml`) — красный (прогон 51912482857)
- `check`: inline-проверка состава npm-пакета `@danik-51/a-pi-env` ждёт
  `bin/a-pi-env-darwin-arm64/…`, `bin/a-pi-env-darwin-x64/…` — их больше нет (те же 6 систем,
  что проверяет `publish-npm`). Постоянно красный после `189114a3`.
- `release-daemons (macos-latest, darwin-arm64)`: macOS-раннеры («job was not acquired»).
- `release-daemons (macos-latest, darwin-x64)`: `Unable to download artifact(s): Artifact
  not found for name: a-pi-env-darwin-x64` — артефакт больше не существует. Мёртвая задача.
- `tests (macos-latest)`: macOS-раннеры.

### 6. PR Gate (`.github/workflows/pr-gate.yml`) — startup_failure
- Единственный прогон (51806995911, PR #1): «This run likely failed because of a workflow
  file issue», 0 job'ов. Аналогичная судьба у 5 workflow-файлов (ниже) — GitHub вообще не
  зарегистрировал их как workflows (GET по имени файла → 404, в списке workflows репо их нет):
  `npm-audit.yml`, `issue-gate.yml`, `approve-contributor.yml`, `issue-triage-labels.yml`,
  `remove-labels-on-close.yml`. В upstream (earendil-works/pi) те же файлы registered/active.
  Следствие: **ежедневный `npm audit` молча не работает**, issue-гейты не работают.
  (Файлы синтаксически валидны — похоже на то, что GitHub регистрирует workflow'ы форка
  лениво, при изменении файла или первом событии; для `schedule`/`issues` событий может
  не наступить никогда.)

### 7. Постоянный «шум» в списке прогонов
- Каждое завершение CI порождает `workflow_run`-прогоны Nix / Preview packages /
  Publish Model Catalog — почти все `skipped` (десятки серых прогонов).
- `announce-pi-dev-release` (continue-on-error) даёт жёлтую пометку в каждом релизе.

### 8. Прочие известные хвосты (мелкие, из FIX-CI.md / BACKLOG-A-PI.md)
- `README.md:3` — `<img src="https://github.com/DaniK-51/a-pi/logo-auto.svg">`: файла нет,
  картинка битая.
- `README.md:161` — `tar -xzf "a-pi-${VERSION}-source.tar.gz"`, а реальный ассет релиза
  называется `pi-1.11.1-source.tar.gz` (несоответствие имён, см. раздел плана «имена»).
- `$schema`-URL в `plugin.json`/`keys-json.tsx`/`theme/*.json` указывают на
  `https://github.com/DaniK-51/a-pi/schemas/…` — не резолвятся (в оригинале — pi.dev).
- Roam README называет bundle id `com.earendil.a-pi-roam*`, в коде — `com.earendil.pi-roam*`.
- `scripts/local-release.mjs`: `createPiShim` делает shim `pi` поверх `node_modules/.bin/pi`,
  а bin-ключ пакета — `a-pi`; имена архивов в сообщениях `pi-*` (dev-инструмент, вне CI).
- Комментарий в `build-binaries.yml` (smoke-test-binaries) ссылается на «см. BACKLOG» —
  файла BACKLOG в репо нет (он в /home/daniyar/agent-harness/BACKLOG-A-PI.md).
- Flaky (редко): `packages/env/test/http.test.ts` (GC/WeakRef, таймаут 10 c),
  `packages/env/test/remote-abort.test.ts` (стена под нагрузкой) — лечится перезапуском.
- Cost-guard-тесты chord/durable падают на Node 24 (CI стоит на Node 22 — там скипаются).

---

## Бесполезные для форка части

Всё, что работает на инфраструктуре earendil и форку не нужно / не может работать:

1. **Анонс релиза на pi.dev (S3/R2)** — целиком:
   - job `announce-pi-dev-release` в `build-binaries.yml` (+ его упоминания в `needs`/`if`
     у `publish-github-release` и `cleanup-draft-github-release`);
   - `scripts/publish-release-announcement.mjs` и `scripts/publish-release-announcement.test.mjs`;
   - окружение `pi-model-upload`, секреты `PI_ARTIFACTS_R2_ACCESS_KEY_ID/SECRET`,
     `R2_ENDPOINT` (Cloudflare R2 earendil, бакет `pi-artifacts`).
2. **Публикация модель-каталога в R2** — job `publish` в `publish-model-catalog.yml`
   (тот же бакет `pi-artifacts`, окружение `pi-model-upload`, «окно публикации» по
   Europe/Vienna — ритм жизни earendil). Форк каталог не публикует и не должен: клиенты
   форка читают каталог с `https://pi.dev` (`DEFAULT_CATALOG_BASE_URL` в
   `packages/coding-agent/src/core/remote-catalog-provider.ts`). Генерация/валидация
   каталога (job `generate`) — своя, её стоит оставить как проверку.
3. **Preview-пакеты на pkg.earendil.com** — целиком:
   - `.github/workflows/preview-packages.yml` (publish + cleanup на delete-веток);
   - `scripts/preview-packages.mjs` и `scripts/preview-packages.test.mjs`;
   - шаги «Pack preview packages» / «Upload preview packages» в `ci.yml` (job `build-check`)
     и комментарии про pkg.earendil.com (`ci.yml:7`).
   Сервис отвечает `403 Repository owner not allowed` — работает только под earendil.
4. **Issue/PR-гейты сообщества upstream** (форк соло, им не нужен; к тому же 5 из 6
   мертвы — см. п.6 «хвостов»):
   - `issue-analysis.yml` (688 строк, бот-триаж с OAuth-кредом `openai-codex` — креда у форка нет);
   - `issue-gate.yml`, `approve-contributor.yml` (гейт `lgtm`/`lgtmi`),
   - `issue-triage-labels.yml` (**назначает на issues людей earendil: `mitsuhiko`, `badlogic`**),
   - `remove-labels-on-close.yml`, `pr-gate.yml` (auto-close PR от не-одобренных);
   - `.github/APPROVED_CONTRIBUTORS`, при желании `.github/ISSUE_TEMPLATE/`;
   - соответствующие секции `CONTRIBUTING.md` («contributor gate»).
5. **Релизы Roam-приложений под инфраструктурой earendil** (см. раздел «осознанное» —
   это отдельный продукт, но в текущем виде для форка они нерабочие):
   - `a-pi-roam-mac-release.yml`: Developer ID-сертификат (`MACOS_CERTIFICATE_P12`),
     нотаризация (`APPLE_NOTARY_*`), Sparkle-ключ, публикация в каналы `dl.earendil.com`
     (конфиг dl — в репо earendil-pkg, он не назовёт этот форк), окружения
     `a-pi-roam-mac-signing` / `a-pi-roam-mac-dev-release` / `a-pi-roam-mac-release` у форка не заведены;
   - `a-pi-roam-windows-release.yml`: Azure Trusted Signing `earendilcodesigning` /
     профиль `earendil-public`, та же публикация в `dl.earendil.com`, окружения
     `pi-roam-windows-dev-release` / `pi-roam-windows-release` (заодно не переименованы при ребрендинге).
6. **Мёртвый/легаси-код в окружении релиза**:
   - `env-daemons.yml`: условие `!(matrix.target == 'x86_64-apple-darwin')` в шаге
     «Run the native build» — darwin больше нет в матрице, условие мёртвое;
   - дублированные списки ассетов `pi-*` в трёх блоках `build-binaries.yml`
     (`build`, `stage-github-release` ×2) — один и тот же массив скопирован трижды;
   - имена `pi-*` у ассетов релиза / `createPiShim` / `pi-test.sh|.ps1|.bat` — остатки
     старого имени (см. план, шаг про имена);
   - `check-model-catalog-compat.mjs` имеет спец-ветку «форк без релизов» — после выхода
   тегов условие устаревает, проверка уже активна (не ломает, но комментарий вводит в заблуждение).

---

## План очистки (по шагам)

Шаги независимы, кроме 8 (сборка всего в релиз). Каждый шаг = один PR; после правок —
`npm run check`, затронутые тесты (`./test.sh` или конкретные файлы), «CI» на PR.

### Шаг 1. Погасить красные тесты Roam (ребрендинговые остатки)
- `apps/roam/examples/hello` — перегенерировать: `npm run examples:write` (в `apps/roam`)
  и закоммитить (версия пинов станет 1.11.x текущей ветки; тесты example идут из исходников
  чекаута, npm-пакет не нужен). Закрывает падения `a-pi-roam-checks` и шарда (1/32).
- `apps/roam/plugins/docs/test/server.test.ts:214`, `worker.test.ts:172` — ожидание
  `"Pi Roam"` → `"A-Pi Roam"` (как title в `apps/roam/docs/a-pi-roam.md`).
- `apps/roam/test/qr-code.test.ts:63` — перегенерировать золотую матрицу QR для
  `https://github.com/DaniK-51/a-pi/`.
- `apps/roam/test/host-packages.test.ts` (массив `IMPORTED`), `test/service-worker.test.ts:381`,
  `test/release-local.test.ts` (кейс «keeps with --force…») — привести ожидаемые списки к
  сортировке под новые имена (или сравнивать оба списка через `sort()` на месте).
- Проверка: `cd apps/roam && node … --test` по файлам выше, затем `a-pi-roam-checks` и
  `a-pi-roam-tests` зелёные в CI.

### Шаг 2. Закрыть хвост `a-pi-roam@1.11.x` в npm (darwin-демоны)
Решение (выбрать одно; A — минимум и соответствует уже принятому решению `189114a3`):
- **A. Привести проверки к фактически поставляемым 6 системам** (linux/android/windows):
  - `apps/roam/scripts/release-local.ts:71` `DAEMON_SYSTEMS` — убрать `darwin-arm64`, `darwin-x64`;
  - `apps/roam/scripts/install-pieces.ts:141` `DAEMON_SYSTEMS` — то же (манифест dl-кусочков;
    если шаг 4 выносит Roam-приложения — согласовать, что mac-remote больше не поддержаны);
  - тесты: `apps/roam/test/install-pieces.test.ts:116` (список путей), фикстуры
    `test/release-local.test.ts`, `test/mutations.ts:1027`;
  - `.github/workflows/env.yml`, job `check` — inline-список ожидаемых файлов: убрать darwin
    (как уже сделано в `publish-npm` `build-binaries.yml`).
  Продуктовый зазор (macOS как remote-машина) зафиксировать в `BACKLOG-A-PI.md`.
- **B (альтернатива, больше работы):** вернуть darwin-демоны кросс-компиляцией на ubuntu
  (osxcross/apple-sdk; усложняет `aws-lc-rs`) или self-hosted macOS-раннером (уже в BACKLOG).
Проверка: `node … test/release-local.test.ts test/install-pieces.test.ts` зелёные;
`Environments` → `check` зелёный.

### Шаг 3. Убрать macOS-раннеры из постоянного CI (источник «постоянно красного»)
Никаких `continue-on-error` — просто не запускать (иначе постоянные жёлтые):
- `ci.yml`, job `test`: матрица `os: [ubuntu-latest, macos-latest]` → только ubuntu
  (4 job'а меньше); в комментарии сослаться на будущий self-hosted macOS (BACKLOG).
- `env.yml`: `tests` — убрать `macos-latest`; `release-daemons` — убрать обе строки darwin
  (они и так мертвы, артефактов нет).
- `nix.yml`: матрица `build` — убрать `macos-latest/aarch64-darwin`; в `update-stable`
  поправить формулировку «Once all systems build».
- Проверка: CI/Environments/Nix зелёные на main и на теге; `update-stable` отрабатывает.
- Потерю macOS-покрытия (FSEvents, socket-пути, тайминги — ради чего macOS вообще добавляли)
  записать в `BACKLOG-A-PI.md` рядом с self-hosted-раннером.

### Шаг 4. Вырезать сервисы earendil из релизного пайплайна
- `build-binaries.yml`: удалить job `announce-pi-dev-release`; `publish-github-release` →
  `needs: [stage-github-release, publish-npm]`; в `cleanup-draft-github-release` убрать
  `announce-pi-dev-release` из `needs` и из условия `if`.
- Удалить `scripts/publish-release-announcement.mjs` + `scripts/publish-release-announcement.test.mjs`.
- `publish-model-catalog.yml`: удалить job `publish` (R2/`pi-artifacts`/окно публикации),
  триггеры `schedule` и `workflow_run` (они кормили publish) — оставить `generate` как
  PR-проверку каталога + `workflow_dispatch`. Либо удалить файл целиком, оставив
  `npm run check:model-catalog` для локального запуска (скрипт `publish-model-catalog.mjs`
  с `--dry-run` используется в `package.json` — сам скрипт не удалять).
- Удалить `.github/workflows/preview-packages.yml`, `scripts/preview-packages.mjs`,
  `scripts/preview-packages.test.mjs`; в `ci.yml` — шаги «Pack preview packages» и
  «Upload preview packages» (job `build-check`) и комментарий `ci.yml:7`.
- В настройках репо (руками): удалить окружение `pi-model-upload`, секреты
  `PI_ARTIFACTS_R2_*` (их нет — но и следов не оставлять).
- Проверка: после следующего push в main список прогонов чистый (нет Preview packages,
  нет Publish Model Catalog workflow_run-шума); релизный прогон без жёлтых job'ов.

### Шаг 5. Разобраться с issue/PR-гейтами и мертвыми workflow'ами
- Удалить (рекомендуется для соло-форка): `issue-analysis.yml`, `issue-gate.yml`,
  `approve-contributor.yml`, `issue-triage-labels.yml`, `remove-labels-on-close.yml`,
  `pr-gate.yml`, `.github/APPROVED_CONTRIBUTORS`; подчистить `CONTRIBUTING.md` (секции
  про gate/`lgtm`). Если гейты решено оставить — их нужно «шевельнуть» (любое изменение
  файла), чтобы GitHub их зарегистрировал, и проверить, что прогон стартует
  (сейчас `pr-gate.yml` даёт startup_failure, 5 остальных не зарегистрированы вовсе).
- `npm-audit.yml` — **оставить** (полезный и нейтральный), но он мёртв: GitHub его не
  зарегистрировал, `npm audit` не запускался ни разу. Лечение: изменить файл (косметика)
  и убедиться, что workflow появился в списке Actions и `workflow_dispatch` стартует;
  дождаться первого cron-прогона.
- Проверка: в `gh api repos/DaniK-51/a-pi/actions/workflows` числятся только оставленные
  файлы; у `npm-audit` есть прогоны.

### Шаг 6. Имена релизных ассетов и dev-скриптов (решение + однообразие)
- Минимум: `README.md:161` привести к реальным именам (`pi-${VERSION}-source.tar.gz`,
  `pi-<platform>.tar.gz|.zip`) — сейчас README врёт. Либо, если продукт должен называться
  `a-pi-*`, переименовать ассеты везде одним махом: `build-binaries.yml` (три блока со
  списками — заодно сократить дубли до одного массива/скрипта), `scripts/build-binaries.sh`,
  `scripts/create-source-archive.sh` (`archive_root="pi-${version}"`), шаги smoke-теста
  (`root=extracted/pi`, `binary=pi`/`pi.exe` — это имя бинаря внутри архива; переименование
  бинаря уже breaking, его не трогаем без отдельного решения).
- `scripts/local-release.mjs`: `createPiShim`/`pi-${platform}.*` — привести к bin-ключу
  `a-pi` (известный хвост из `FIX-RELEASE.md`) или явно оставить как историческое имя.
- `pi-test.sh|.ps1|.bat` — dev-обёртки; переименование опционально (косметика).
- В `env-daemons.yml` удалить мёртвое условие `matrix.target == 'x86_64-apple-darwin'`.

### Шаг 7. Мелкие хвосты
- `README.md:3`: убрать/заменить битую картинку `logo-auto.svg`.
- `$schema`-URL в `apps/roam` (`plugin.json`, `keys-json.tsx`, `theme/*.json` + фикстуры
  `test/plugin-manifest.test.ts`, `test/schemas.test.ts`) → официальные
  `https://pi.dev/schemas/pi-roam-*.schema.json` (решение из BACKLOG-A-PI.md: формат
  схем идентичен оригиналу, своё хостинг не нужно).
- `apps/roam-mac/README.md`: bundle id привести к коду (`com.earendil.pi-roam*`).
- Комментарий `build-binaries.yml` («см. BACKLOG»): указать реальный файл/перенести
  запись в репозиторий.
- (Опционально, косметика) user-agent `pi a-pi-ai`, ссылки на issues в CHANGELOG —
  принять как есть (исторические), только не трогать.

### Шаг 8. Свести всё в один гладкий релиз (закрыть хвост 1.11.1)
- Перезапуск тега `v1.11.1` не поможет: `stage-github-release` отказывается трогать
  опубликованный релиз, `publish.mjs` пропустит уже опубликованные пакеты —
  `a-pi-roam` так не выйдет. Правильный путь — **новый lockstep-релиз**:
  1. шаги 1–2 (и по желанию 3–7) в `main`;
  2. `npm run version:patch` (→ 1.11.2) + перегенерация `examples/hello`
     (`npm run examples:write`) в том же изменении — чтобы скоффолд-тест сразу зелёный
     и пины примера совпали с публикуемой версией;
  3. тег `v1.11.2` → один прогон `Build Binaries`: 11 пакетов + `@danik-51/a-pi-roam@1.11.2`
     в npm, GitHub Release (бинари всех ОС кросс-собраны на ubuntu — mac-раннеры не нужны);
  4. проверить: `npm view` по 12 пакетам, ассеты релиза, все workflows зелёные на теге и main.
- Защита от повторения версионного хвоста: добавить `npm run examples:write` в скрипт
  бампа версии (`scripts/sync-versions.js` / `npm run version:*`) или в чек-лист релиза —
  сейчас это только тест-напоминание.

---

## Что оставить как осознанное

1. **Гибридный ребрендинг** — функциональные имена/URL оригинала остаются: wire-имя
   демона `pi-env` (client_id у реального Radius), `radius.pi.dev`, `pi.dev` (каталог
   моделей, схемы), `dl.earendil.com` в install-доках. Принято в BACKLOG-A-PI.md («Принимаем
   осознанно»).
2. **Roam macOS-приложение** (`apps/roam-mac` + `a-pi-roam-mac-release.yml`) — отдельный
   продукт. Для форка в текущем виде неработоспособно (своего Developer ID/нотаризации нет,
   `dl.earendil.com` форк не примет). Оставить как dispatch-only (как сейчас) **или**
   вынести в отдельный репозиторий/отложить до: self-hosted macOS-раннера + собственных
   сертификатов + собственного CDN. Не вешать на релизный путь.
3. **Roam Windows-приложение** (`a-pi-roam-windows-release.yml`) — то же: keyless-проверки
   на PR/dispatch полезны (зелёные), подпись/публикация — когда появятся свой Azure-аккаунт
   и свой канал обновлений. Секцию публикации можно отложить, не удаляя проверки.
4. **Зазор darwin-демонов** — `@danik-51/a-pi-env` (и npm-релиз Roam) временно без
   macOS-remote; вернуть через self-hosted раннер или кросс-компиляцию (BACKLOG).
5. **Потеря macOS-покрытия тестов CI** до self-hosted раннера (FSEvents/тайминги) —
   осознанный обмен на «никогда не красный CI».
6. **Оставить в CI**: Nix (flake + ветка `stable` + pin модель-каталога — форк-нейтрально),
   `npm-audit` (после оживления), `mcp-conformance`, `a-pi-roam-tests` (32 шарда),
   `Environments` без macOS, `publish-npm` (trusted publishing `@danik-51` работает).
7. **Принять как есть**: исторические ссылки на issues/PR в CHANGELOG, flaky-тесты из
   BACKLOG (лечатся перезапуском), cost-guard на Node 24 (вернётся при апгрейде CI — пункт
   в BACKLOG уже есть).

---

## Ожидаемый результат (гладкий релиз)

- **Список прогонов**: на каждом push в main/PR/тег — только нужные зелёные проверки
  (CI без macOS, Environments без macOS, Nix без macOS, a-pi-roam-tests, model-catalog
  check по путям). Никаких стабильно красных/жёлтых job'ов, никаких очередей из
  skipped-прогонов, никаких «rerun --failed» ритуалов.
- **Релиз**: один тег → один прогон `Build Binaries` без хвостов: бинари всех ОС
  (кросс-сборка), GitHub Release, 11 npm-пакетов + `@danik-51/a-pi-roam`, без анонса на
  pi.dev, без macOS-зависимостей. Повторный запуск при сбое — безопасный (draft-релиз
  чистится, npm-публикация идемпотентна).
- **Репозиторий**: только рабочие workflows (все зарегистрированы и запускаются),
  `npm audit` работает по расписанию, в файлах нет ссылок на сервисы earendil, которые
  форк не может использовать, мёртвые условия/дубли удалены, имена ассетов согласованы
  с README.
- **Зафиксировано в BACKLOG**: darwin-демоны и macOS-покрытие (self-hosted раннер),
  Roam-приложения (отдельный продукт), мелкая косметика.

---

## ГОТОВО (сообщение оркестратору)

Разобрал все текущие прогоны GitHub (CI, Build Binaries v1.11.1, Nix, Environments,
Preview packages, PR Gate) с логами и аннотациями. Ключевые находки:
(1) `a-pi-roam@1.11.1` не вышел в npm из-за проверки `DAEMON_SYSTEMS` в
`apps/roam/scripts/release-local.ts`, оставшейся после удаления darwin-демонов
(`189114a3`), — не из-за macOS-приложения; (2) постоянно красные: 4 macOS-test-job'а CI
(ёмкость раннеров), `a-pi-roam-checks` + 7 шардов `a-pi-roam-tests` (остатки ребрендинга:
title «Pi Roam», QR-фикстура, сортировки массивов, пины `examples/hello`), `check` и
`release-daemons` в Environments (darwin-списки), Nix на macOS-сборке, Preview packages
(403 с pkg.earendil.com), `announce-pi-dev-release` (NoCredentials); (3) 5 workflow-файлов
(в т.ч. `npm-audit.yml`) вообще не зарегистрированы GitHub'ом — молча мертвы; (4) PR Gate
падает startup_failure. В плане (`PLAN-SMOOTH-RELEASE.md`): 8 шагов — починка красных
тестов, выравнивание darwin-проверок, убирание macOS из CI, вырезание сервисов earendil
(pi.dev-анонс, R2-каталог, preview на pkg.earendil.com, окружение `pi-model-upload`),
удаление issue/PR-гейтов upstream (в т.ч. назначающих людей earendil), имена ассетов,
мелкие хвосты, и финальный релиз v1.11.2 (перезапуск v1.11.1 невозможен). Осознанно
оставляем: гибридный ребрендинг, Roam mac/windows-приложения как отдельный продукт
(отложены/выносятся), зазор darwin-демонов и macOS-покрытия до self-hosted раннера.
