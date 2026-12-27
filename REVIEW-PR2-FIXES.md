# Ревью: фиксы по ревью и CI (PR #2, `git diff c65c11cc..368684ed`, 8 коммитов)

## Вердикт

VERDICT: REQUEST_CHANGES

Единственный блокирующий пункт — неполный фикс регрессии имени процесса (MAJOR-1): дифф
исправляет `Get-Process Pi` в одной точке `tools/vm` и в `UpdateTests.cs`, но оставляет пять
идентичных сломанных точек — четыре в том же `tools/vm` и одну в `tools/input.ps1`. Все восемь
заявленных пунктов по существу закрыты; новых дефектов в самих изменённых строках нет.

## Проверки (что запустил САМ)

- `npm run check` (корень) → зелёный (biome, tsc, repo-checks; полный вывод без ошибок).
- `cd apps/roam-windows && PATH="$PATH:$HOME/bin" bash ci/test.sh` → 34 passed, 0 failed
  (publish 7/7, variant 4/4, version, release-setup — все зелёные).
- `cd apps/roam && npm test -- test/schemas.test.ts` → 4/4.
- `cd apps/roam && npm test -- plugins/prompt/test/skills-found.test.ts plugins/prompt/test/templates-found.test.ts`
  → 24/24.
- CI по данным API (`gh api .../runs/52114509596/jobs`): падали именно `test` → шаг «Pi.Core's
  tests», `scripts` → шаг «The publishing scripts' tests», `sign-test` → шаг «Sign and pack»;
  шаг «Check the commit's packaging» (guard) прошёл во всех джобах. Лог `sign-test` содержит
  `MakeAppx : error: Error info: error C00CE169: ... 'A-Pi' violates pattern constraint of
  '([A-Za-z][A-Za-z0-9]*)(\.[A-Za-z][A-Za-z0-9]*)*'` — точное подтверждение пункта 6.
- CI на фикс-хеде 368684ed (run 52126247113, `a-pi-roam-windows-release`): success; джобы
  `test`, `scripts`, `sign-test`, `verify (windows-2025, x64)`, `verify (windows-11-arm, arm64)`
  — все success. То есть Id="Pi" пакуется, verify.ps1 и пакетные тесты на обеих архитектурах
  проходят.
- Сверки по окружению (чтением): AppxManifest ↔ UI-тесты/verify.ps1/pack.ps1; variants.conf ↔
  AppVariantTests/AppVariant.cs/PiChoice.cs/PackageTests.cs/README/variant.sh; ci/publish.sh ↔
  ci/test/* ↔ workflow-ный publish job; protocol.md ↔ kept/place.rs:26, kept/windows.rs:420-426,
  paths.md:122; generate-schemas.ts ↔ test/schemas.test.ts (байт-в-байт равенство файлов
  зашито в сам тест — зелёный).
- `shellcheck ci/*.sh ci/test/*.sh Package/*.sh` (локально, 0.10.0): 3× SC2015 (info) на
  *незатронутых* диффом строках (ci/publish.sh:46,96; ci/test/release-setup.sh:221); в CI
  пин 0.12.0 и lint-шаг проходил — шум версии, не находка.
- Прямой запрос `https://dl.earendil.com/pi-roam-windows-dev/nightly` отвечает приложением
  `pi-roam-windows-dev`; `a-pi-roam-windows-dev` — 404 (см. MINOR-2).

## Проверка находок (пункты 1-8)

1. **protocol.md — runtime-папка и pipe → `pi-env-<user>`** — закрыто. Сверено с кодом:
   `kept/place.rs:26` `format!("pi-env-{}", user_tag())`, `kept/windows.rs:426`
   `\\.\pipe\pi-env-{}-{scope}-{id}`, и с `paths.md:122` (`pi-env-<user>`) — теперь всё
   консистентно. Остальные `pi-env-*` в daemon (list/search/staged/…) — тоже wire-имена, их
   доки не трогали правильно.
2. **skills-found.test.ts — линк loop** — закрыто. `loop` теперь указывает на `repo/app/.a-pi`
   (живой предок `repo/app/.a-pi/skills/loop`), т.е. фикстура действительно моделирует цикл;
   раньше цель `repo/app/.pi` была битой ссылкой и тест проходил «не за ту причину». Тест
   зелёный, ассерции не ослаблены.
3. **templates-found.test.ts — home/.a-pi/agent/prompts** — закрыто. Сверено с
   `packages/coding-agent/src/config.ts`: конфиг-каталог `CONFIG_DIR_NAME = ".a-pi"`,
   `getPromptsDir() = ~/.a-pi/agent/prompts` — фикстура снова называет реальную «pi's own
   prompts folder». Искомые папки (`<work>/.a-pi/prompts`, `<home>/.config/a-pi/prompts`) фикстура
   не задевает, смысл негативного кейса восстановлен.
4. **Два Swift-комментария `a a-pi-roam` → `an a-pi-roam`** — закрыто. Остальные «a a-pi-*» в
   репо — только в *выпущенных* секциях changelog (agent 1.4.0, env 1.11.0/1.2.0, durable
   1.8.0/1.4.0), которые по AGENTS.md неизменяемы; их не трогать — правильно.
5. **generate-schemas.ts / oauth.ts** — закрыто. `publishedName` имел единственный call site —
   инлайн по правилу AGENTS.md; порядок ключей и семантика замены (`/^a-pi-roam/ → pi-roam`)
   сохранены, вывод JSON байт-в-байт тот же (тест «are the files the script renders» сравнивает
   файлы со строкой рендера посимвольно и зелёный). В `oauth.ts` удалён именно задублированный
   doc-comment, оставлен более полный. `publishedName` нигде больше не импортируется (rg).
6. **AppxManifest `Id="Pi"`** — закрыто. Схема (из лога MakeAppx) допускает только
   `([A-Za-z][A-Za-z0-9]*)(\.[A-Za-z][A-Za-z0-9]*)*` — дефис запрещён; `Pi` валиден. Сверено:
   до переименования было `Id="Pi"` (git: `be47563e~1`), UI-тесты всегда ждали `!Pi`
   (PackageTests.cs:173, UpdateTests.cs:249 — не менялись диффом и не должны), verify.ps1 Id не
   проверяет (только DisplayName/alias/A-Pi.exe), бренд остаётся в DisplayName/alias/exe.
   Комментарий в манифесте объясняет «почему» — по стилю AGENTS.md. Sign-test + verify зелёные
   на 368684ed.
7. **AppVariantTests / алиасы / процесс** — закрыто по существу, кроме хвоста (MAJOR-1).
   Сверено: `variants.conf` даёт `a-pi-roam-dev-app`/`a-pi-roam-app`, `A-Pi-Roam-Dev`/`A-Pi-Roam`;
   AppVariantTests теперь ждут ровно это (порядок record `Name, DisplayName, Alias, Icon` совпадает
   с `AppVariant.Read`); README:19-20,360; PiChoice.cs:15; PackageTests.cs:13-14 — консистентны.
   `GetProcessesByName("A-Pi")` (UpdateTests.cs:260) верен: процесс A-Pi.exe называется «A-Pi».
   Трактовка guard подтверждена и механикой, и API рана 52114509596 (см. «Спорные решения»).
8. **ci/publish.sh / ci/test** — закрыто. Регэксп feed теперь ждёт `A-Pi.appinstaller` — сверено
   с pack/sign-pack.ps1 (`A-Pi.appinstaller`), UpdateFeed.cs, шаблоном `Package/A-Pi.appinstaller`
   и вызовом publish job: `ci/publish.sh ... "${CHANNEL_URL}A-Pi.appinstaller" ...`. Фикстуры
   `A-Pi-Roam_*`/`A-Pi-Roam-Dev_*` совпадают с `PI_FILE_*`; негативно покрыты и текущий чужой
   вариант (`A-Pi-Roam_` под dev и `A-Pi-Roam-Dev_` под public), и earlier names (`Pi-Roam_`,
   `Pi_`). Перестановка строки `PI_VARIANT=public ...` корректна: её кейс гоняет дефолтный dev-бандл
   под public-вариантом и ловится regex'ом имени; `publish()` сам создаёт свои файлы, порядок
   строк на механику не влияет. Всё зелёное (34/34 локально, CI scripts — success).

## Новые находки

### MAJOR

1. **[apps/roam-windows/tools/vm:226, 314, 339, 379; apps/roam-windows/tools/input.ps1:31]**
   регрессия переименования exe (`Pi.exe` → `A-Pi.exe`, бежит от `be47563e`) исправлена не
   до конца: в диффе `Get-Process Pi` заменён на `Get-Process A-Pi` в одной точке `tools/vm`
   (строка 448, `publish_synced`) и в `UpdateTests.cs`, но пять таких же точек остались. Все они
   фильтруют по пути `A-Pi.exe` (`$EXE`, `$env:PI_APP`), а `Get-Process Pi` матчит имя процесса
   «Pi», которого у A-Pi.exe нет — `Where-Object` не матчит никогда. Следствия в dev-цикле VM:
   `stop` не убивает Debug-сборку (утечка процессов перед `run`/`build`), `status` всегда
   «not running», `run` печатает пустую таблицу, `trace` всегда падает «the Debug build is not
   running», `input.ps1` кидает «no window»; мера/скриншоты через input.ps1 сломаны. Требуется
   довести замену до всех точек (или перейти на фильтр по пути без имени, как соседний
   `tools/measure.ps1:32`), включая `tools/input.ps1:31`. Это тот же класс, который дифф заявляет
   закрытым, — хвост в том же файле, который дифф правит.

### MINOR

2. **[apps/roam-windows/README.md:362]** строка таблицы «dl.earendil.com app and channels» называет
   приложения `a-pi-roam-windows-dev` / `a-pi-roam-windows`, тогда как `variants.conf`
   (`PI_DL_APP_*`, его читают publish.sh и workflow), комментарии workflow, `TEST_CHANNEL_URL`,
   UpdateFeed.cs и живой dl.earendil.com дают `pi-roam-windows-dev` / `pi-roam-windows`
   (проверил запросом: `a-pi-roam-windows-dev` — 404). Это след переименования из `add1be2c`
   (строку переписали, а PI_DL_APP осознанно не меняли: dl-имена внешние и постоянные). Вне
   диффа и в списке находок не было, но цель PR — добить остатки переименования, а пункты 7-8
   эту строку сверяют; стоит поправить в этом PR (одна строка: убрать `a-`).

### NIT

3. [apps/roam-windows/Package/AppxManifest.xml:28-29] фраза «the visible names below carry that»
   — DisplayName подставлен pack.ps1 «снизу», ок; просто пометить, что «ниже» = VisualElements
   и alias. Не мешает.

## Спорные решения

- **`Id="Pi"` (варианты A.Pi / APi / Pi)** — согласен с выбором. Оба альтернативных валидны по
  схеме, но меняют AUMID (`<family>!A.Pi`), а AUMID — внешний идентификатор: закреплённые
  ярлыки Start/панели задач существующих установок ссылаются на `<family>!Pi` (он же был до
  переименования — проверено по git), и оба варианта потребовали бы правок UI-тестов
  (PackageTests.cs:173, UpdateTests.cs:249). `Pi` сохраняет непрерывность AUMID, не требует
  правок тестов и валиден по схеме; бренд остаётся во всех видимых именах. Комментарий в
  манифесте фиксирует причину. Аргумент «это внутренний идентификатор, его имя до
  переименования» — верный и достаточный.
- **Guard «Check the commit's packaging» / нужно ли трогать workflow-файл в коммите** — трактовка
  верна, и это подтверждено не только механикой, но и данными рана: в 52114509596 guard-шаги
  прошли во всех джобах (API рана показывает падения только в «Pi.Core's tests», «The publishing
  scripts' tests», «Sign and pack»). Механика: для `pull_request` `needs.plan.outputs.sha` =
  `GITHUB_SHA` = merge-коммит = `github.workflow_sha` (workflow-файл запускается из того же
  merge-коммита), поэтому `[ "$SHA" = "$GITHUB_WORKFLOW_SHA" ] && exit 0` срабатывает по
  построению; guard сравнивает только `Package`, `ci`, `global.json` и смыслен лишь для dispatch
  на старый коммит (и там plan падает первым, до ревьюера). Менять guard или workflow-файл не
  нужно: предложение «затронуть workflow-файл в коммите» ничего не даёт — на PR-ранах guard
  выключен в любом случае, а триггер по `paths` и так включает workflow-файл. Логи
  `gh run view --log-failed` действительно перемешаны между джобами — читать шаги надо через
  jobs API, как сделано выше.
- **Правки UpdateTests/tools/vm «сверх списка находок»** — включать было правильно: это
  регрессии самого переименования (exe → A-Pi.exe), цель PR — добить такие остатки, а
  `UpdateTests.GetProcessesByName` относится к «the Windows tests» из формулировки пункта 7.
  Но тогда класс надо закрыть целиком — см. MAJOR-1: включение одной точки из шести делает
  инструмент внутренне противоречивым (строка 448 в том же файле исправлена, соседние четыре — нет).
