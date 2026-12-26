# Отчёт: доведение релиза 1.11.1 до публикации

Ветка `fix/release-ci` от `main` (тег `v1.11.1` на `c95c19d4`). Задача: починить падение job `publish-npm` на шаге `Test` (`npm test` → `scripts/test-all.mjs`), из-за которого 1.11.1 не дошёл до npm (1.11.0 опубликован вручную, 1.11.1 — нет).

## Что падало

Job `publish-npm` (`build-binaries.yml`, запуск по тегу `v1.11.1`), шаг `Test` = `npm test` = `scripts/test-all.mjs`. Логи GitHub Actions обрезались, реальная ошибка была не видна.

Локальное воспроизведение (детерминированное, на любой версии Node): в сьюте `scripts (node:test)` падал

```
scripts/coding-agent-smoke.test.mjs > accepts a valid coding-agent package
TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument must be of type string. Received undefined
    at join (node:path)
    at smokeTestCodingAgent (scripts/coding-agent-smoke.mjs:36)
```

`join(packageDir, cli)` получал `cli = manifest.bin["a-pi"]` равным `undefined` и бросал до каких-либо проверок пакета.

## Корневая причина

Fallout ребрендинга pi→a-pi, точечно в тестовой фикстуре. Коммит `c95c19d4` ("smoke-test uses the renamed bin key") перевёл `scripts/coding-agent-smoke.mjs` с чтения `manifest.bin.pi` на `manifest.bin["a-pi"]` — это верно: реальный манифест `@danik-51/a-pi-coding-agent` имеет `"bin": { "a-pi": "dist/bundle/cli.js" }`. Но фикстура теста `scripts/coding-agent-smoke.test.mjs` осталась с прежним ключом `bin: { pi: "dist/bundle/cli.js" }` (так было и до ребрендинга: `git show f925ebc1:scripts/coding-agent-smoke.test.mjs`). Тест собирал фиктивный пакет со старым ключом, smoke-скрипт искал новый — не находил, падал. Красный был и в CI, и локально.

## Что исправил

- `scripts/coding-agent-smoke.test.mjs`: фикстура пишет `bin: { "a-pi": "dist/bundle/cli.js" }` — как в реальном манифесте и как читает smoke-скрипт. Других расхождений ребрендинга в тестовом пути не найдено (`local-package-install.mjs` линкует bin-ключи generic-ом, `check-package-install.mjs` имен bin не ждёт).

## Проверки

Все — локально, в `/home/daniyar/a-pi`, на ветке `fix/release-ci`.

- `npm test` (Node 22.24.0 — версия CI; `PATH` с `~/.cargo/bin` для `build-daemon`, `npm run build:offline` перед прогоном — Durable/ai импортируют `dist/`): полный зелёный:
  - vitest: `Test Files 1169 passed | 54 skipped`, `Tests 26554 passed | 9 expected fail | 1099 skipped`;
  - `scripts (node:test): passed`, `a-pi-tui (node:test): passed`.
- `node --test scripts/coding-agent-smoke.test.mjs` до фикса — 1 из 2 падал с описанной выше ошибкой; после фикса — 2 из 2.
- `node scripts/publish.mjs --dry-run` (exit 0): все 11 пакетов `@danik-51/*@1.11.1` — `is ready to publish` (проверка `npm view` подтвердила, что 1.11.1 в npm нет), тарболлы собраны, каждый прошёл `npm publish --dry-run --provenance`.
- `npm run check` — зелёный (biome, tsc, проверки репозитория).

Локальные особенности окружения, которые выглядят как падения, но блокером релиза не являются:

- **`npm test` на Node 24.22.3 (версия по умолчанию на этой машине): 7 cost-guard тестов chord/durable падают** (имена содержат "skipped where node:sqlite has no setAuthorizer"). Причина найдена пробами: в node:sqlite Node 24.x любой параметр под `EXISTS`-подзапросом (`EXISTS (SELECT 1 FROM b WHERE … ?)`) вызывает авто-re-prepare внешнего statement на каждый bind; `IN`- и скалярные подзапросы — нет; Node 25.7.0 не пересобирает ничего. Планы чтения Chord содержат `exists`-use, поэтому их statement'ы на 24.x действительно пересобираются — счётчик честно это видит. На CI (Node 22) эти тесты скипаются: `setAuthorizer` в Node 22 отсутствует (проверено на v22.24.0). Уже известный пункт в FIX-CI.md ("Тесты `node:sqlite setAuthorizer` … не связано с ребрендингом"), здесь только уточнён механизм.
- **Flaky под нагрузкой**: `packages/env/test/remote-abort.test.ts` > "ends when aborted: daemon that stopped answering" (стена < 2500 мс) один раз дала 3781 мс при полном параллельном прогоне сьюта; в изоляции и в повторном полном прогоне — зелёная. Тайминговая проверка под нагрузкой, не детерминированный блокер.
- **`npm run build` локально падает на `generate-models`** (NVIDIA NIM API отвечает HTTP 451 — гео-блок из этой сети; CI-раннеры fetch проходят). Использован `npm run build:offline`: та же `dist/`-структура без регенерации каталога моделей.

## Что осталось

- По договорённости: после ревью — мерж `fix/release-ci` в `main` и перенос тега `v1.11.1` на новый коммит; публикацию запускает `build-binaries.yml` по тегу (trusted publishing/OIDC), вручную `npm publish` не запускать. После публикации проверить `npm view` по всем 11 пакетам.
- **`scripts/local-release.mjs` — fallout того же ребрендинга, вне тестов и вне publish-пути**: `createPiShim` делает shim `pi` поверх `node_modules/.bin/pi`, но bin-ключ пакета теперь `a-pi` (линкуется `.bin/a-pi`); имена архивов/бинарей в сообщениях тоже остались `pi-*`. Инструмент локального релизного тестирования, на CI не влияет; нужно решение — переименовать shim и имена вместе с ребрендингом или оставить как историческое имя.
- **Cost-guard тесты chord/durable на Node 24.x** (см. выше): при переходе CI или разработки на Node 24+ их надо либо переписать запросы без параметров под `EXISTS`, либо скипать по capability-пробе (как `COUNTS_COMPILES` сегодня скипает по отсутствию `setAuthorizer`). Сейчас на Node 22 — скипаются, на Node 25.7 — проходят.
- **Flaky `remote-abort`** под нагрузкой: можно рассмотреть запас стены или изоляцию этого файла от параллельного сьюта.
