# Ревью (re-review): фиксы по ревью фиксов (PR #2, `git diff 368684ed..d8a00f7c`, 3 коммита)

## Вердикт

VERDICT: REQUEST_CHANGES

Все три заявленные правки сделаны точно, новый дифф сам по себе безупречен, `git grep 'Get-Process Pi'` чист.
Но находка MINOR-2 закрыта буквально, а не по существу: тот же дефект (имена dl-приложений и GitHub-окружений,
искажённые слепым переименованием `add1be2c`) остаётся в пяти местах того же README — включая таблицу CI, которая
теперь противоречит только что исправленной строке 362. Это остатки того же переименования — цель PR #2, поэтому
мержить пока нельзя. Плюс одна мелочь того же класса в `tools/vm:475` (ссылка на несуществующее имя файла).

Оговорка честности: прошлый отчёт сам занизил охват MINOR-2 («одна строка: убрать `a-`») — исполнитель сделал
ровно то, что было написано. Блокировка — по критерию приёмки («добить остатки переименования»), а не по вине
исполнителя.

## Проверки (что запустил САМ)

- `git grep -n 'Get-Process Pi'` → пусто по всему репо (не только apps/roam-windows). Все 6 точек теперь
  `Get-Process A-Pi` (tools/vm:226, 314, 339, 379, 448; tools/input.ps1:31).
- `npm run check` (корень, полный вывод) → зелёный: biome (2850 + 4844 файла, без ошибок), tsc (все проекты),
  repo-checks (install lock, entry graphs, pinned deps, runtime deps, mutation/machine paths, model type
  comparisons, ts imports, browser smoke) — всё прошло.
- Чтением по окружению: `tools/vm` (все точек + контексты `status`/`stop`/`run`/`trace`) и `tools/input.ps1`
  целиком; `README.md:355-365, 380-430, 480-525` ↔ `Package/variants.conf` ↔ `.github/workflows/a-pi-roam-windows-release.yml`
  ↔ `ci/release-setup.sh`; `AppxManifest.xml` целиком.
- Живые запросы: `https://dl.earendil.com/pi-roam-windows-dev/nightly` → 200;
  `.../a-pi-roam-windows-dev/nightly` → 404. `gh api .../environments`: окружений `a-pi-roam-*` не существует.
- `git blame` по спорным строкам README и `git show add1be2c~1:.../README.md`: все пять остатков записаны именно
  слепым переименованием `add1be2c`, до него там стояли правильные `pi-roam-*`-имена.

## Закрытые находки

1. **MAJOR-1 (5 точек `Get-Process Pi`)** — закрыто. `daa9e8a4` заменил все пять оставшихся точек
   (tools/vm:226/314/339/379, tools/input.ps1:31). Сверено по существу: фильтры по пути сохранены
   (`$_.Path -eq $exe`, `$_.Path -eq $env:PI_APP`), `Get-Process A-Pi` матчит ProcessName `A-Pi.exe`; экранирование
   `\$` внутри bash-строк не тронуто, новых `$`/кавычек не появилось, синтаксис PowerShell корректен.
   `run()`:339 без `-ErrorAction` — как до переименования, не регрессия. Семантика всех пяти точек верна.
2. **MINOR-2 (README:362, dl-имена)** — закрыто буквально: строка таблицы теперь
   `pi-roam-windows-dev` / `pi-roam-windows` = `variants.conf` `PI_DL_APP_dev/public` = живой dl. Но класс не
   закрыт — см. «Новые находки» 1.
3. **NIT-3 (комментарий AppxManifest)** — закрыто. «the display names and the alias carry that» точно называет,
   что несёт бренд: DisplayName («A-Pi Roam [Dev]», подставляет pack.ps1) и execution alias (`a-pi-roam-*-app`);
   `Id="Pi"` — AUMID-половина, без дефаса по схеме. Формулировка корректна.

Точечно по запросу (3): `git grep -n 'Get-Process Pi'` — пусто. ✔

## Новые находки

### MAJOR

1. **[apps/roam-windows/README.md:394-395, 426, 495, 520]** тот же дефект, что MINOR-2, не закрыт по существу:
   README всё ещё называет dl-приложения и GitHub-окружения искажёнными `a-`-именами —
   - `README.md:394-395` (таблица CI): dl-URL `https://dl.earendil.com/a-pi-roam-windows-dev/<channel>/` и
     `.../a-pi-roam-windows/stable/` — реальные приложения `pi-roam-windows-dev` / `pi-roam-windows`
     (variants.conf, живой dl: 200 vs 404; теперь ещё и противоречие с исправленной строкой 362); имена окружений
     `a-pi-roam-windows-dev-release` / `a-pi-roam-windows-release` — реальные `pi-roam-windows-dev-release` /
     `pi-roam-windows-release` (workflow:143-144 `DEV_ENVIRONMENT`/`PUBLIC_ENVIRONMENT`, release-setup.sh:8).
   - `README.md:426`: канал keyless-рана `https://feed.invalid/a-pi-roam-windows-dev/unsigned/` vs
     workflow:160 `TEST_CHANNEL_URL: https://feed.invalid/pi-roam-windows-dev/unsigned/`.
   - `README.md:495`: «Environments › `a-pi-roam-windows-release`» → `pi-roam-windows-release`.
   - `README.md:520`: «AZURE_SUBSCRIPTION_ID for a-pi-roam-windows-dev-release and for
     a-pi-roam-windows-release» → `pi-roam-windows-dev-release` / `pi-roam-windows-release`.
   Все пять строк записаны слепым переименованием `add1be2c` (до него там стояли `pi-roam-*`, см.
   `git show add1be2c~1`), т.е. это буквально «остатки переименования» — цель PR #2, в файле, который PR правит.
   Коммит `eaaf8ab7` («the README names the dl apps by their real, permanent names») утверждает закрытие класса —
   оно ложно. Требуется довести замену до всех пяти строк. Легитимные `a-pi-roam-windows` (Azure display name
   `DaniK-51/a-pi a-pi-roam-windows`, release-setup.sh `APP_NAME`, README:491/513) и старые имена при выходе
   (`a-pi-windows-release`, README:~510-525) — не трогать, они верны.

### MINOR

2. **[apps/roam-windows/tools/vm:475]** комментарий ссылается на `pi-roam-windows-release.yml`, а файл
   переименован в `.github/workflows/a-pi-roam-windows-release.yml` (коммит `0c40d236` самого PR):
   «`pi-roam-windows-release.yml`'s TEST_PUBLISHER is the same» указывает на несуществующий файл
   (`TEST_PUBLISHER` — в `a-pi-roam-windows-release.yml:159`). Одно слово: убрать лишний пробел-`pi` не выйдет,
   заменить на `a-pi-roam-windows-release.yml`. Тот же класс остатков; файл — из диффа `daa9e8a4`.
