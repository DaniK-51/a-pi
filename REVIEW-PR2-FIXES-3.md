# Ревью (re-review 2): фиксы по re-review фиксов (PR #2, `git diff d8a00f7c..ae8d63a8`, 2 коммита)

## Вердикт (LGTM | REQUEST_CHANGES)

**LGTM**

Обе находки `REVIEW-PR2-FIXES-2.md` закрыты по существу: каждая из пяти строк README сверена с первоисточниками
(`Package/variants.conf`, workflow `a-pi-roam-windows-release.yml`, `ci/release-setup.sh`) и совпадает с ними;
`tools/vm:475` ссылается на существующее имя файла. Легитимные имена (Azure display name, имя файла workflow,
старые имена при выходе) не задеты. Новых дефектов в диффе нет. Остатков того же класса в README.md и tools/vm не
найдено. `npm run check` — зелёный.

## Закрытые находки

1. **MAJOR-1 (README:394-395, 426, 495, 520 — искажённые имена dl-приложений/окружений)** — закрыто по существу.
   Сверено с первоисточниками:
   - `README.md:394-395` (таблица CI): `https://dl.earendil.com/pi-roam-windows-dev/<channel>/` и
     `.../pi-roam-windows/stable/` = `variants.conf` `PI_DL_APP_dev = pi-roam-windows-dev` /
     `PI_DL_APP_public = pi-roam-windows`; окружения `pi-roam-windows-dev-release` / `pi-roam-windows-release` =
     workflow:143-144 `DEV_ENVIRONMENT`/`PUBLIC_ENVIRONMENT` = `release-setup.sh:8`. ✔
   - `README.md:426`: `https://feed.invalid/pi-roam-windows-dev/unsigned/` = workflow:160
     `TEST_CHANNEL_URL: https://feed.invalid/pi-roam-windows-dev/unsigned/`. ✔
   - `README.md:495`: `Environments › pi-roam-windows-release` = `PUBLIC_ENVIRONMENT`. ✔
   - `README.md:520`: `pi-roam-windows-dev-release` и `pi-roam-windows-release` = workflow:143-144. ✔
2. **MINOR-2 (tools/vm:475)** — закрыто. Ссылка теперь `a-pi-roam-windows-release.yml` = реальный файл
   `.github/workflows/a-pi-roam-windows-release.yml` (`TEST_PUBLISHER` — в нём, :159). ✔
3. **Находка исполнителя (README:480, класс 4 прошлого ревью)** — закрыто. `a \`A-Pi.exe\`` → `an \`A-Pi.exe\``
   (артикль перед гласным звуком «эй»), фраза «the signed bundle of an \`A-Pi.exe\` a channel ships» грамматична. ✔

Легитимные имена целы (проверено построчно):
- Azure display name `DaniK-51/a-pi a-pi-roam-windows`: README:491, 513 — нетронуты; согласованы с
  `release-setup.sh` `APP_NAME` (:54) и `--display-name` (:13). ✔
- Имя файла workflow `a-pi-roam-windows-release.yml`: README:387, 400 и `gh workflow run` :463-467 — нетронуты
  (имя файла в `gh workflow run` корректно осталось `a-pi-roam-...`). ✔
- Старые имена при выходе: `a-pi-windows-release` (федеральный credential, README:508, 521, 525), старые окружения
  `a-pi-windows-release` / `a-pi-windows-nightly-publish` (:526-527), замороженное dl-приложение `a-pi-windows-dev`
  (:379, 530) — нетронуты, каждый в контексте «то, что было до вариантов и выводится». ✔

## Новые находки

Нет.

Проверки остатков того же класса (задача, п. 3):
- grep по README.md и tools/vm на dl/окружение-образные `a-pi-roam-windows-dev` / `a-pi-roam-windows-release` /
  `a-pi-roam-windows-…`: остаются только имя файла workflow и Azure display name — оба легитимны.
- grep на неверное имя файла `pi-roam-windows*.yml`: пусто.
- grep на артикльный класс (`a \`A-…\`, `an \`<согласная>`): пусто в README.md, tools/vm и ci-скриптах.
- `tools/vm:600` `TEST_FEED='https://feed.invalid/pi-roam-windows-dev/test/'` — имя dl-приложения верное
  (`pi-roam-windows-dev`), канал `test` существует (`PI_CHANNELS_dev = nightly test`), URL по замыслу никогда не
  резолвится (тестовый фид, ERNDL-1388); с `TEST_CHANNEL_URL` (`unsigned`) не совпадает намеренно — разные
  назначения. Не дефект.
- Дополнительно сверены ci/ и Package/ (не в диффе): `pi-roam-windows-dev`/`pi-roam-windows`,
  `pi-roam-windows*-release`, `a-pi-roam-windows-release.yml` — консистентно с исправленным README.

## Проверки (что запустил САМ)

- `npm run check` (корень, полный вывод, exit=0): biome (2850 + 4844 файла, без ошибок), tsc (все проекты),
  repo-checks (install lock, entry graphs, pinned deps, runtime deps, mutation/machine paths, model type
  comparisons, ts imports, browser smoke) — всё зелёное.
- Сверка чтением: `git diff d8a00f7c..ae8d63a8` целиком ↔ `Package/variants.conf` ↔
  `.github/workflows/a-pi-roam-windows-release.yml` (:143-144, :159-160) ↔ `ci/release-setup.sh` (:8, :13, :54);
  `apps/roam-windows/README.md:355-535` и `tools/vm:460-610` контекстно.
- Grep-и на класс остатков (имена, имена файлов, артикли) — см. выше.

Замечаний MINOR/NIT нет.
