# План тестирования

Соответствие требований существующим автотестам в `src/test/` на версии v1.18. Запуск: `npm test` (`vitest run`). На 23.12.2026: 10 файлов, 112 тестов, все проходят.

## Сводка

- Действующих требований: **164**
- Покрыто автотестом: **53**
- Покрыто частично: **28**
- Без автотеста: **83**
- Отменено: **6** (TG-JOIN-007; TG-EVT-019…022 и TG-DATA-010 — раздел «Итоги 2026» больше не развивается) — см. раздел «Отменённые требования»

Тесты проверяют движок (`game.ts`, `event.ts`), запись стратегий и отдельные компоненты (кнопки хода, итог хода, лента репутации). Маршруты API, сетевой клиент, экран ведущего, пульт и вёрстка автотестами не покрыты: их проверяли вручную сценариями в браузере, которые в репозиторий не входят.

## Файлы тестов

| Файл | Тестов | Что проверяет |
|---|---|---|
| `game.test.ts` | 22 | выплаты, боты, пары внутри блока, прогон на 600, отказы, призы, гистограммы, темп ботов, расписания |
| `qa.test.ts` | 21 | QA-правки v1.8: победители, ТОП-3, «Самый хитрый», места блоков, пропуски, вход после старта, согласие, фразы, склонение, данные о стратегиях |
| `join.test.ts` | 14 | идентификация игроков (7 сценариев × 2 темы), включая TG-JOIN-017 |
| `event.test.ts` | 6 | команды «Итогов 2026»: шаги, сброс, кнопка пульта, QR, заполнение ботами |
| `pilot.test.tsx` | 26 | склонение «балл», расписание и тексты архитекторов, репутация, итог хода, анимация ленты |
| `buttons.test.tsx` | 2 | надписи кнопок хода |
| `rank.test.ts` | 3 | блок «Ваше место в рейтинге» |
| `app-routing.test.tsx` | 1 | главная страница находится маршрутизатором |
| `v117.test.ts` | 3 | правки v1.17: «Самый хитрый» в правилах, число блоков у ведущего, Cache-Control |
| `v118.test.tsx` | 14 | правки v1.18: склонение счёта на итоговом экране игрока (обе темы) |

## Требование → тесты

### Вход и идентификация игроков

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-JOIN-001 | Игрок — это id и token | да | `join.test.ts` › player identity (…) › gives two different names two different players and tokens |
| TG-JOIN-002 | Нормализация имени | частично | `join.test.ts` › player identity (online | architects / Итоги 2026) › refuses a taken name in the lobby, ignoring case and outer spaces |
| TG-JOIN-003 | Занятое имя в лобби отклоняется | да | `join.test.ts` › player identity (online | architects / Итоги 2026) › refuses a taken name in the lobby, ignoring case and outer spaces |
| TG-JOIN-004 | Token восстанавливает сессию при любом имени | да | `join.test.ts` › player identity (…) › a reload with the saved token returns the same player, whatever name is typed |
| TG-JOIN-005 | Клиент хранит и отправляет token | нет | — |
| TG-JOIN-006 | F5 возвращает в игру без ввода имени | нет | — |
| TG-JOIN-007 | После старта имя возвращает зарегистрированного игрока | отменено в v1.17 | — (заменено TG-JOIN-017) |
| TG-JOIN-008 | Новых игроков после старта не пускают | да | `join.test.ts` › player identity (…) › TG-JOIN-017: after the start a second device with the same name cannot control a registered player |
| TG-JOIN-009 | Боты не участвуют в проверке имён | да | `join.test.ts` › player identity (…) › keeps bots out of name checks and never hands out a bot |
| TG-JOIN-010 | Комната вмещает до 600 участников | нет | — |
| TG-JOIN-011 | Неизвестный token сбрасывается | нет | — |
| TG-JOIN-012 | Комната не найдена | нет | — |
| TG-JOIN-013 | Вход без кода комнаты | нет | — |
| TG-JOIN-014 | Код комнаты без учёта регистра | нет | — |
| TG-JOIN-015 | Отметка «(вы)» по id | частично | `join.test.ts` › player identity (…) › tells the player screen who they are by id |
| TG-JOIN-016 | Пустое имя не принимается | нет | — |
| TG-JOIN-017 | После старта вход только по сохранённому token | да | `join.test.ts` › player identity (…) › TG-JOIN-017: after the start a second device with the same name cannot control a registered player<br>`join.test.ts` › player identity (…) › TG-JOIN-017: the refusal holds in every phase after the lobby |

### Матчи и очки

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-MATCH-001 | Выплаты за ход | да | `game.test.ts` › rules › payoffs |
| TG-MATCH-002 | Матч из 10 ходов | частично | `game.test.ts` › rules › pairs only within a block, 600-player full run finishes |
| TG-MATCH-003 | Одновременный и окончательный выбор | нет | — |
| TG-MATCH-004 | Показ исхода хода около секунды | частично | `game.test.ts` › single-player launch and paced simulation › delays every bot turn by 1000–2000 ms after the reveal<br>`pilot.test.tsx` › replaces choices with factual quotes and restores choices after the reveal |
| TG-MATCH-005 | Длительность игры и дедлайн | частично | `game.test.ts` › single-player launch and paced simulation › does not instantaneously finish unplayed bot turns at the deadline<br>`game.test.ts` › rules › pairs only within a block, 600-player full run finishes |
| TG-MATCH-006 | Недоигранные ходы дают 0 обоим | да | `qa.test.ts` › 5. skipped turns in reputation › no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0<br>`game.test.ts` › single-player launch and paced simulation › does not instantaneously finish unplayed bot turns at the deadline |
| TG-MATCH-007 | Без пары за всю игру — 10 пропусков | да | `qa.test.ts` › 5. skipped turns in reputation › no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0 |
| TG-MATCH-008 | Фиксированные пары в играх 1–3 | да | `game.test.ts` › single-player launch and paced simulation › starts with one player paired with Copycat<br>`game.test.ts` › rules › pairs only within a block, 600-player full run finishes<br>`game.test.ts` › single-player launch and paced simulation › TG-MATCH-008: the house bot keeps one masked name for the whole match, in both online modes |
| TG-MATCH-009 | Накопление счёта | частично | `game.test.ts` › rules › red cross only for cheating a cooperator |
| TG-MATCH-010 | Досрочное завершение всей игры ведущим | частично | `qa.test.ts` › 10. strategy data › records real players only, with bot partner actions and no names |
| TG-MATCH-011 | Фазы комнаты | частично | `game.test.ts` › rules › pairs only within a block, 600-player full run finishes<br>`event.test.ts` › Итоги 2026 remote › hides the next-game button while a game runs and after the last game |
| TG-MATCH-012 | Детерминированная случайность | нет | — |
| TG-MATCH-013 | Старт от одного игрока | да | `game.test.ts` › single-player launch and paced simulation › keeps an empty room in the lobby<br>`game.test.ts` › single-player launch and paced simulation › starts with one player paired with Copycat |
| TG-MATCH-014 | Расписание этапов и игр | да | `game.test.ts` › architects stage four schedule › has only games six and seven in stage four<br>`game.test.ts` › architects stage four schedule › gives games six and seven two minutes, like games four and five<br>`game.test.ts` › architects stage four schedule › preserves nine games and one-minute stage four for online and training<br>`pilot.test.tsx` › Pilot rules › gives only architects two minutes for game one |
| TG-MATCH-015 | Таймер по серверным часам | нет | — |

### Репутация

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-REP-001 | Ячейка репутации — баллы за ход | частично | `game.test.ts` › rules › red cross only for cheating a cooperator<br>`qa.test.ts` › 5. skipped turns in reputation › no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0 |
| TG-REP-002 | Пропущенный ход — зелёный 0 | да | `qa.test.ts` › 5. skipped turns in reputation › no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0 |
| TG-REP-003 | Лента из 15 последних ходов | частично | `pilot.test.tsx` › Pilot rules › keeps the same latest fifteen partner marks before and after acceptance |
| TG-REP-004 | В игре 1 репутации нет | нет | — |
| TG-REP-005 | Глубина видимой репутации партнёра | да | `pilot.test.tsx` › Pilot rules › keeps fifteen visible architect marks while normal game two keeps its ten |
| TG-REP-006 | Репутация обновляется вживую | да | `pilot.test.tsx` › Pilot rules › shows the colleague's updated reputation after a resolved move |
| TG-REP-007 | Одна и та же репутация до и после согласия | да | `pilot.test.tsx` › Pilot rules › keeps the same latest fifteen partner marks before and after acceptance |
| TG-REP-008 | Анимация только на новых ходах | да | `pilot.test.tsx` › animates reputation for a new mark but not for a game transition |
| TG-REP-009 | Легенда репутации в правилах | нет | — |
| TG-REP-010 | 15 ячеек помещаются на 320 px | нет | — |

### Подбор пар и выбор партнёра

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-PAIR-001 | Предложения внутри блока | частично | `game.test.ts` › partner refusals › excludes rejected partners from availability and never pairs them again in the same game<br>`game.test.ts` › rules › pairs only within a block, 600-player full run finishes |
| TG-PAIR-002 | Партнёр анонимен до согласия | нет | — |
| TG-PAIR-003 | Обоюдное согласие создаёт матч, отказ возвращает в поиск | частично | `game.test.ts` › partner refusals › excludes rejected partners from availability and never pairs them again in the same game<br>`qa.test.ts` › 10. strategy data › logs proposal decisions |
| TG-PAIR-004 | Отказавшиеся не встречаются снова в этой игре | частично | `game.test.ts` › partner refusals › excludes rejected partners from availability and never pairs them again in the same game |
| TG-PAIR-005 | Счётчик свободных партнёров | да | `game.test.ts` › partner refusals › excludes rejected partners from availability and never pairs them again in the same game |
| TG-PAIR-006 | Согласие неотменяемо | да | `qa.test.ts` › 7. irrevocable partner consent › first answer is final<br>`qa.test.ts` › 7. irrevocable partner consent › ignores answers for another proposal and expired proposals |
| TG-PAIR-007 | Срок предложения 20 секунд | частично | `qa.test.ts` › 7. irrevocable partner consent › ignores answers for another proposal and expired proposals |
| TG-PAIR-008 | Боты решают 5–10 секунд и соглашаются в 70% | да | `game.test.ts` › bot partner choice › bots decide in 5–10 s and accept about 70% of proposals<br>`game.test.ts` › partner refusals › does not bypass bot refusals when finishing games |
| TG-PAIR-009 | В играх с выбором нет домашнего бота | частично | `qa.test.ts` › 5. skipped turns in reputation › no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0 |
| TG-PAIR-010 | Тексты кнопок выбора партнёра | нет | — |
| TG-PAIR-011 | Ожидание ответа партнёра | нет | — |

### Блоки, итоги и призы

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-BLOCK-001 | Распределение по блокам при старте | частично | `game.test.ts` › host block count › splits players into the host-chosen number of blocks<br>`game.test.ts` › rules › pairs only within a block, 600-player full run finishes |
| TG-BLOCK-002 | В маленькой комнате блоков меньше | частично | `qa.test.ts` › 9. block count wording › player view reports formed block count |
| TG-BLOCK-003 | Число блоков задаёт ведущий (только онлайн) | частично | `game.test.ts` › host block count › splits players into the host-chosen number of blocks |
| TG-BLOCK-004 | Пары только внутри блока | да | `game.test.ts` › rules › pairs only within a block, 600-player full run finishes |
| TG-BLOCK-005 | Блок скрыт до этапа 4 | нет | — |
| TG-BLOCK-006 | Сумма блока | частично | `qa.test.ts` › 1. several winning blocks › all blocks with the max total win, including all-zero |
| TG-BLOCK-007 | Блоки-победители | да | `qa.test.ts` › 1. several winning blocks › all blocks with the max total win, including all-zero |
| TG-BLOCK-008 | ТОП-3 с учётом равенства | да | `qa.test.ts` › 2. top-3 with ties › awards everyone at or above the third score<br>`qa.test.ts` › 2. top-3 with ties › computes top-3 per winning block and badges every prize winner |
| TG-BLOCK-009 | Приз «Самый хитрый» | да | `game.test.ts` › final prizes and distributions › awards Самый хитрый to the overall score leader from a losing block<br>`game.test.ts` › final prizes and distributions › does not duplicate the winning block's first place<br>`qa.test.ts` › 3. several craftiest players › awards all absolute leaders outside every winning block<br>`qa.test.ts` › 3. several craftiest players › no prize when the leaders are all in winning blocks |
| TG-BLOCK-010 | Плотный рейтинг блоков | да | `qa.test.ts` › 4. dense block ranking › (таблица примеров, it.each)<br>`qa.test.ts` › 4. dense block ranking › ignores empty blocks and matches own block by id |
| TG-BLOCK-011 | Гистограммы с общим диапазоном | да | `game.test.ts` › final prizes and distributions › uses ten identical global bins in every block and includes global extrema |
| TG-BLOCK-012 | Лидерборд ТОП-20 | частично | `rank.test.ts` › rankWindow › hidden inside top-20 |
| TG-BLOCK-013 | Блок «Ваше место в рейтинге» | да | `rank.test.ts` › rankWindow › hidden inside top-20<br>`rank.test.ts` › rankWindow › neighbours around 25th<br>`rank.test.ts` › rankWindow › last place shows three last |
| TG-BLOCK-014 | Число блоков в правилах этапа 4 | да | `qa.test.ts` › 9. block count wording › declines блок<br>`qa.test.ts` › 9. block count wording › player view reports formed block count |
| TG-BLOCK-015 | Палитра шести блоков | нет | — |
| TG-BLOCK-016 | Личные места | нет | — |

### Экраны игрока

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-PLAY-001 | Мобильная раскладка | нет | — |
| TG-PLAY-002 | Экран лобби игрока | нет | — |
| TG-PLAY-003 | Экран паузы с правилами | нет | — |
| TG-PLAY-004 | Показ блока на этапе 4 | нет | — |
| TG-PLAY-005 | Верхняя строка экрана хода | нет | — |
| TG-PLAY-006 | Счёт по центру без наложений | нет | — |
| TG-PLAY-007 | Склонение слова «балл» | да | `pilot.test.tsx` › Pilot rules › pointsWord (it.each: 1, 21, 101, 2–4, 22–24, 0, 5–20, 25–30, 11–14, отрицательные)<br>`v118.test.tsx` › v1.18 fixes › TG-PLAY-007: the final screen declines the total (it.each: 1, 2, 4, 5, 11–14, 21, 0, −1, −2, −5, −11) |
| TG-PLAY-008 | Карточка соперника | нет | — |
| TG-PLAY-009 | Шапка игрового блока | нет | — |
| TG-PLAY-010 | Ряд из 10 ячеек ходов | нет | — |
| TG-PLAY-011 | Кнопки хода | да | `buttons.test.tsx` › Move buttons › shows only the plain labels in the normal mode<br>`buttons.test.tsx` › Move buttons › also shows only the plain labels for architects |
| TG-PLAY-012 | Итог хода на месте кнопок | да | `pilot.test.tsx` › replaces choices with factual quotes and restores choices after the reveal |
| TG-PLAY-013 | Цитаты под монетой | да | `pilot.test.tsx` › replaces choices with factual quotes and restores choices after the reveal<br>`qa.test.ts` › 8. architect phrases › contains only phrases verified at 320px |
| TG-PLAY-014 | Пульсация таймера | нет | — |
| TG-PLAY-015 | Экран завершённой игры | нет | — |
| TG-PLAY-016 | Окно «Как играть» | нет | — |
| TG-PLAY-017 | Состав итогового экрана игрока | частично | `qa.test.ts` › 2. top-3 with ties › computes top-3 per winning block and badges every prize winner |
| TG-PLAY-018 | История ходов числовыми ячейками | нет | — |
| TG-PLAY-019 | Навигация в итогах | нет | — |
| TG-PLAY-020 | Без звука и вибрации | нет | — |
| TG-PLAY-021 | Сообщение о потере связи | нет | — |
| TG-PLAY-022 | Частота опроса игрока | нет | — |
| TG-PLAY-023 | Темы оформления | нет | — |
| TG-PLAY-024 | Тренировка: шапка | нет | — |
| TG-PLAY-025 | Страницы ошибок на русском | нет | — |
| TG-PLAY-026 | Тексты правил по режимам | да | `pilot.test.tsx` › Pilot rules › gives only architects two minutes for game one<br>`pilot.test.tsx` › Pilot rules › removes tie explanations only from architect rules |
| TG-PLAY-027 | «Как играть»: легенда исходов цветными ячейками | нет | — (ручная проверка) |
| TG-PLAY-028 | Правила этапа 4 упоминают приз «Самый хитрый» во всех режимах | да | `v117.test.ts` › v1.17 fixes › TG-PLAY-028: stage 4 rules mention «Самый хитрый» in every mode |

### Ведущий

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-HOST-001 | Создание и восстановление комнаты | нет | — |
| TG-HOST-002 | Недействительная комната | нет | — |
| TG-HOST-003 | Лобби ведущего | нет | — |
| TG-HOST-004 | Кнопка старта неактивна при нуле игроков | частично | `game.test.ts` › single-player launch and paced simulation › keeps an empty room in the lobby |
| TG-HOST-005 | Пауза: запуск следующей игры | нет | — |
| TG-HOST-006 | Во время игры — только «Завершить игру» | нет | — |
| TG-HOST-007 | Статус игры | нет | — |
| TG-HOST-008 | Анонимный график динамики баллов | нет | — |
| TG-HOST-009 | График блоков только на этапе 4 | нет | — |
| TG-HOST-010 | Доля сотрудничества | да | `game.test.ts` › single-player launch and paced simulation › uses actual decisions for cooperation and excludes timeout placeholders |
| TG-HOST-011 | Разворот графика на весь экран | нет | — |
| TG-HOST-012 | Без рейтинга во время игры | нет | — |
| TG-HOST-013 | Итоги у ведущего | частично | `qa.test.ts` › 1. several winning blocks › all blocks with the max total win, including all-zero<br>`qa.test.ts` › 2. top-3 with ties › computes top-3 per winning block and badges every prize winner |
| TG-HOST-014 | Нет скачивания данных в интерфейсе | нет | — |
| TG-HOST-015 | Опрос ведущего | нет | — |
| TG-HOST-016 | Главная страница | частично | `app-routing.test.tsx` › App routing › matches a page for / instead of falling back to not found |
| TG-HOST-017 | «Новая игра» | нет | — |
| TG-HOST-018 | Фактическое число блоков у ведущего | да | `v117.test.ts` › v1.17 fixes › TG-HOST-018: the host view reports the number of blocks actually formed |
| TG-HOST-019 | Текст карточки тренировки | нет | — (ручная проверка) |

### Аппаратная и пульт («Итоги 2026»)

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-EVT-001 | Постоянная комната | нет | — |
| TG-EVT-002 | Комната не удаляется по времени | нет | — |
| TG-EVT-003 | Ссылки и ключ | нет | — |
| TG-EVT-004 | Экран аппаратной | нет | — |
| TG-EVT-005 | Синхронизация пульта и экрана | нет | — |
| TG-EVT-006 | Пульт: сбор участников | нет | — |
| TG-EVT-007 | «Начать мероприятие» запускает игру 1 | да | `event.test.ts` › Итоги 2026 remote › a repeated or simultaneous start moves the game exactly one step |
| TG-EVT-008 | Сброс комнаты | да | `event.test.ts` › Итоги 2026 remote › the remote can reset only in the lobby, keeping code and host token |
| TG-EVT-009 | Пульт: строка состояния | нет | — |
| TG-EVT-010 | «Начать следующую игру» только в паузе | да | `event.test.ts` › Итоги 2026 remote › hides the next-game button while a game runs and after the last game |
| TG-EVT-011 | Защита от случайного тапа | нет | — |
| TG-EVT-012 | Защита от двойного нажатия по шагу | да | `event.test.ts` › Итоги 2026 remote › a repeated or simultaneous start moves the game exactly one step<br>`event.test.ts` › Итоги 2026 remote › a double next from the same step starts only one game |
| TG-EVT-013 | Пульт подхватывает состояние | нет | — |
| TG-EVT-014 | Заполнение ботами с пульта | да | `event.test.ts` › Итоги 2026 remote › fills a rehearsal lobby to 600 once, preserving real players |
| TG-EVT-015 | Раскладка пульта | нет | — |
| TG-EVT-016 | Страница раздела | нет | — |
| TG-EVT-017 | Недействительная ссылка | нет | — |
| TG-EVT-018 | Формат игры — как у архитекторов | частично | `event.test.ts` › Итоги 2026 remote › hides the next-game button while a game runs and after the last game |

### QR-коды и возврат игроков

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-QR-001 | QR на белой подложке | нет | — |
| TG-QR-002 | Панель «Вернуть игроков в игру» | нет | — |
| TG-QR-003 | QR возврата в «Итогах 2026» | да | `event.test.ts` › Итоги 2026 remote › stores QR visibility on the room and ignores repeats |
| TG-QR-004 | Возврат по QR | частично | `join.test.ts` › player identity (…) › a reload with the saved token returns the same player, whatever name is typed<br>`join.test.ts` › player identity (…) › TG-JOIN-017: after the start a second device with the same name cannot control a registered player |
| TG-QR-005 | QR «Итогов 2026» ведёт в постоянную комнату | нет | — |

### Телеметрия: данные о стратегиях

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-DATA-001 | Журнал ходов реальных игроков | да | `qa.test.ts` › 10. strategy data › records real players only, with bot partner actions and no names |
| TG-DATA-002 | Журнал решений о партнёрах | да | `qa.test.ts` › 10. strategy data › logs proposal decisions |
| TG-DATA-003 | Без персональных данных | да | `qa.test.ts` › 10. strategy data › records real players only, with bot partner actions and no names |
| TG-DATA-004 | Одна строка JSONL на мероприятие | да | `qa.test.ts` › 10. strategy data › appends events, keeps earlier ones and skips duplicates<br>`qa.test.ts` › 10. strategy data › records real players only, with bot partner actions and no names |
| TG-DATA-005 | Защита от дублей | да | `qa.test.ts` › 10. strategy data › appends events, keeps earlier ones and skips duplicates |
| TG-DATA-006 | Онлайн: запись при завершении | частично | `qa.test.ts` › 10. strategy data › appends events, keeps earlier ones and skips duplicates |
| TG-DATA-007 | Тренировка: локальная очередь | нет | — |
| TG-DATA-008 | Приём записей тренировки | нет | — |
| TG-DATA-009 | Выгрузка для владельца | нет | — |

### Нагрузка, боты и платформа

| Требование | Название | Автотест | Тесты |
|---|---|---|---|
| TG-LOAD-001 | До 600 участников в комнате | да | `game.test.ts` › rules › pairs only within a block, 600-player full run finishes |
| TG-LOAD-002 | Заполнение ботами | да | `qa.test.ts` › 6. no new players after start › fillBots does nothing after start<br>`event.test.ts` › Итоги 2026 remote › fills a rehearsal lobby to 600 once, preserving real players |
| TG-LOAD-003 | Архетипы ботов | частично | `game.test.ts` › rules › detective exploits a pushover<br>`game.test.ts` › sly bot and masked names › sly copies then cheats on the last turn |
| TG-LOAD-004 | Замаскированные имена ботов | да | `game.test.ts` › sly bot and masked names › 40 first and last names, bot name has no strategy |
| TG-LOAD-005 | Темп ходов ботов | да | `game.test.ts` › single-player launch and paced simulation › delays every bot turn by 1000–2000 ms after the reveal |
| TG-LOAD-006 | Несыгранные ходы ботов не доигрываются | да | `game.test.ts` › single-player launch and paced simulation › does not instantaneously finish unplayed bot turns at the deadline<br>`game.test.ts` › partner refusals › does not bypass bot refusals when finishing games |
| TG-LOAD-007 | Комнаты в памяти и срок жизни | нет | — |
| TG-LOAD-008 | Продвижение игры по запросам | нет | — |
| TG-LOAD-009 | Один процесс, деплой стирает комнаты | нет | — |
| TG-LOAD-010 | Конфигурация Amvera | нет | — |
| TG-LOAD-011 | Повтор при 429 | нет | — |
| TG-LOAD-012 | Режим «нет связи» | нет | — |
| TG-LOAD-013 | Ответы API не кешируются | нет | — |
| TG-LOAD-014 | Тренировка на устройстве | нет | — |
| TG-LOAD-015 | Снимки для графиков | нет | — |
| TG-LOAD-016 | Контракт `/api/room` | нет | — |
| TG-LOAD-017 | Cache-Control для HTML и ассетов | да | `v117.test.ts` › v1.17 fixes › TG-LOAD-017: HTML is never cached, hashed build files are cached forever, API answers are left alone |

## Ручные проверки v1.18

Выполнены 23.12.2026 сценарием в браузере (Playwright, сервер разработки, 393 px). Кейсы для тестера — С3.5, С3.10, С9.3, С9.5, С8.1 и С10.3 в [qa-brief.md](qa-brief.md).

| Требование | Что проверить | Результат 23.12.2026 |
|---|---|---|
| TG-MATCH-008 | Онлайн-игра и архитекторы, один игрок без ботов: имя в карточке соперника / коллеги одно и то же до первого хода, после трёх ходов подряд и после F5. | пройдено: 5 замеров в каждом режиме (до хода, после ходов 1–3, после F5) — имя одно и то же |
| TG-PLAY-007, TG-PLAY-017 | Итоги игрока: счёт со словом «балл» в правильной форме. | в браузере увидено «6 баллов» (оба режима); формы «балл» и «балла» проверены только автотестом `v118.test.tsx` |

## Ручные проверки v1.17

Шаги и ожидаемые результаты всех ручных кейсов собраны в [qa-brief.md](qa-brief.md) — это бриф, который получает тестер или ИИ-агент. Здесь остаётся только покрытие: какое требование чем проверено и результат последнего прогона. Ручной кейс добавлен, изменён или удалён — бриф обновляется в том же коммите.

Для вёрстки, текста и сборки. Выполнены 23.12.2026 сценарием в браузере (Playwright, сервер разработки) и запросами к собранному серверу `node .output/server/index.mjs`.

| Требование | Что проверить | Результат 23.12.2026 |
|---|---|---|
| TG-JOIN-017 | После старта второй телефон без token вводит «Юрий»: сообщение «Игра уже началась. Вернуться можно только с телефона, с которого вы вошли.», форма входа остаётся; первый телефон после перезагрузки возвращается в игру без ввода имени. На собранном сервере: join « юрий » без token и с чужим token → 409 `started`, со своим token → `reconnected: true`. | пройдено (393 и 320 px) |
| TG-PLAY-027 | «Как играть» на 320 px: заголовок «Баллы за ход», ячейки +3, +2, 0, 0, −1 с подписями, кружков нет, горизонтальной прокрутки нет. Проверено на этапе 1; на этапах 2–4 та же легенда стоит над легендой репутации. | пройдено на этапе 1 (320 px) |
| TG-HOST-018 | 7 игроков → 3 блока: в паузе перед игрой 6 у ведущего «3 скрытых блока», во время игры панель «Баллы по 3 блокам» и 3 линии в легенде графика. Вариант с 6 блоками проверен только автотестом. | пройдено для 3 блоков (1280 px) |
| TG-HOST-019 | Главная: в карточке «Тренировка» текст «Вы и 599 ботов в 6 блоках. Все 9 игр по таймеру.», в подвале v1.17. | пройдено |
| TG-LOAD-017 | Сборка для Amvera (`nitro node-server`): `/`, `/play`, `/itogi`, страница 404 — `no-cache, no-store, must-revalidate`; файл из `/assets/` — `public, max-age=31536000, immutable`; `/api/room` — `no-store`. | пройдено |

A-11 (удаление мёртвого кода): поиск по `src/` не находит `TurnRow`, `OutcomeDot`, `smallestBlock`; в `addPlayer` нет ветки вне лобби; все тесты проходят. `trust-itogi` остаётся в `itogi.host.tsx` — код «Итогов 2026» не меняется.

## Отменённые требования

| Требование | Название | Причина | Тесты |
|---|---|---|---|
| TG-JOIN-007 | После старта имя возвращает зарегистрированного игрока | отменено в v1.17, заменено TG-JOIN-017 | прежний тест заменён тестами TG-JOIN-017 |
| TG-EVT-019 | «Начать мероприятие» показывает правила этапа 1 | раздел «Итоги 2026» больше не развивается; не реализовано | не пишутся; TG-EVT-007 и его тест действуют |
| TG-EVT-020 | «Завершить игру» и «Дополнить ботами» с шагом | то же | не пишутся |
| TG-EVT-021 | Сброс лобби с экрана аппаратной | то же | не пишутся |
| TG-EVT-022 | Текст `/itogi` без «персональных ссылок» | то же | не пишутся |
| TG-DATA-010 | Режим `itogi` в записи стратегий | то же | не пишутся |

## Требования без автотестов

Требования этого списка, которые видны в браузере, проверяются вручную по сценариям С1–С10 из [qa-brief.md](qa-brief.md); те, что вручную не проверяются (сервер и сетевой обмен), перечислены в конце раздела 5 брифа.

Кандидаты на новые тесты. В скобках — подходящий уровень: **движок** (модульный тест чистых функций), **API** (вызов обработчика маршрута), **компонент** (Testing Library), **браузер** (Playwright).

### Вход и идентификация игроков (API / компонент)

- TG-JOIN-005 — Клиент хранит и отправляет token
- TG-JOIN-006 — F5 возвращает в игру без ввода имени
- TG-JOIN-010 — Комната вмещает до 600 участников
- TG-JOIN-011 — Неизвестный token сбрасывается
- TG-JOIN-012 — Комната не найдена
- TG-JOIN-013 — Вход без кода комнаты
- TG-JOIN-014 — Код комнаты без учёта регистра
- TG-JOIN-016 — Пустое имя не принимается

### Матчи и очки (движок)

- TG-MATCH-003 — Одновременный и окончательный выбор
- TG-MATCH-012 — Детерминированная случайность
- TG-MATCH-015 — Таймер по серверным часам

### Репутация (компонент)

- TG-REP-004 — В игре 1 репутации нет
- TG-REP-009 — Легенда репутации в правилах
- TG-REP-010 — 15 ячеек помещаются на 320 px

### Подбор пар и выбор партнёра (компонент)

- TG-PAIR-002 — Партнёр анонимен до согласия
- TG-PAIR-010 — Тексты кнопок выбора партнёра
- TG-PAIR-011 — Ожидание ответа партнёра

### Блоки, итоги и призы (движок / компонент)

- TG-BLOCK-005 — Блок скрыт до этапа 4
- TG-BLOCK-015 — Палитра шести блоков
- TG-BLOCK-016 — Личные места

### Экраны игрока (компонент / браузер)

- TG-PLAY-001 — Мобильная раскладка
- TG-PLAY-002 — Экран лобби игрока
- TG-PLAY-003 — Экран паузы с правилами
- TG-PLAY-004 — Показ блока на этапе 4
- TG-PLAY-005 — Верхняя строка экрана хода
- TG-PLAY-006 — Счёт по центру без наложений
- TG-PLAY-008 — Карточка соперника
- TG-PLAY-009 — Шапка игрового блока
- TG-PLAY-010 — Ряд из 10 ячеек ходов
- TG-PLAY-014 — Пульсация таймера
- TG-PLAY-015 — Экран завершённой игры
- TG-PLAY-016 — Окно «Как играть»
- TG-PLAY-018 — История ходов числовыми ячейками
- TG-PLAY-019 — Навигация в итогах
- TG-PLAY-020 — Без звука и вибрации
- TG-PLAY-021 — Сообщение о потере связи
- TG-PLAY-022 — Частота опроса игрока
- TG-PLAY-023 — Темы оформления
- TG-PLAY-024 — Тренировка: шапка
- TG-PLAY-025 — Страницы ошибок на русском
- TG-PLAY-027 — «Как играть»: легенда исходов цветными ячейками (ручная проверка выполнена)

### Ведущий (компонент / браузер)

- TG-HOST-001 — Создание и восстановление комнаты
- TG-HOST-002 — Недействительная комната
- TG-HOST-003 — Лобби ведущего
- TG-HOST-005 — Пауза: запуск следующей игры
- TG-HOST-006 — Во время игры — только «Завершить игру»
- TG-HOST-007 — Статус игры
- TG-HOST-008 — Анонимный график динамики баллов
- TG-HOST-009 — График блоков только на этапе 4
- TG-HOST-011 — Разворот графика на весь экран
- TG-HOST-012 — Без рейтинга во время игры
- TG-HOST-014 — Нет скачивания данных в интерфейсе
- TG-HOST-015 — Опрос ведущего
- TG-HOST-017 — «Новая игра»
- TG-HOST-019 — Текст карточки тренировки (ручная проверка выполнена)

### Аппаратная и пульт («Итоги 2026») (API / браузер)

- TG-EVT-001 — Постоянная комната
- TG-EVT-002 — Комната не удаляется по времени
- TG-EVT-003 — Ссылки и ключ
- TG-EVT-004 — Экран аппаратной
- TG-EVT-005 — Синхронизация пульта и экрана
- TG-EVT-006 — Пульт: сбор участников
- TG-EVT-009 — Пульт: строка состояния
- TG-EVT-011 — Защита от случайного тапа
- TG-EVT-013 — Пульт подхватывает состояние
- TG-EVT-015 — Раскладка пульта
- TG-EVT-016 — Страница раздела
- TG-EVT-017 — Недействительная ссылка

### QR-коды и возврат игроков (компонент)

- TG-QR-001 — QR на белой подложке
- TG-QR-002 — Панель «Вернуть игроков в игру»
- TG-QR-005 — QR «Итогов 2026» ведёт в постоянную комнату

### Телеметрия: данные о стратегиях (API)

- TG-DATA-007 — Тренировка: локальная очередь
- TG-DATA-008 — Приём записей тренировки
- TG-DATA-009 — Выгрузка для владельца

### Нагрузка, боты и платформа (движок / API)

- TG-LOAD-007 — Комнаты в памяти и срок жизни
- TG-LOAD-008 — Продвижение игры по запросам
- TG-LOAD-009 — Один процесс, деплой стирает комнаты
- TG-LOAD-010 — Конфигурация Amvera
- TG-LOAD-011 — Повтор при 429
- TG-LOAD-012 — Режим «нет связи»
- TG-LOAD-013 — Ответы API не кешируются
- TG-LOAD-014 — Тренировка на устройстве
- TG-LOAD-015 — Снимки для графиков
- TG-LOAD-016 — Контракт `/api/room`

## Требования с частичным покрытием

- TG-JOIN-002 — Нормализация имени
- TG-JOIN-015 — Отметка «(вы)» по id
- TG-MATCH-002 — Матч из 10 ходов
- TG-MATCH-004 — Показ исхода хода около секунды
- TG-MATCH-005 — Длительность игры и дедлайн
- TG-MATCH-009 — Накопление счёта
- TG-MATCH-010 — Досрочное завершение всей игры ведущим
- TG-MATCH-011 — Фазы комнаты
- TG-REP-001 — Ячейка репутации — баллы за ход
- TG-REP-003 — Лента из 15 последних ходов
- TG-PAIR-001 — Предложения внутри блока
- TG-PAIR-003 — Обоюдное согласие создаёт матч, отказ возвращает в поиск
- TG-PAIR-004 — Отказавшиеся не встречаются снова в этой игре
- TG-PAIR-007 — Срок предложения 20 секунд
- TG-PAIR-009 — В играх с выбором нет домашнего бота
- TG-BLOCK-001 — Распределение по блокам при старте
- TG-BLOCK-002 — В маленькой комнате блоков меньше
- TG-BLOCK-003 — Число блоков задаёт ведущий (только онлайн)
- TG-BLOCK-006 — Сумма блока
- TG-BLOCK-012 — Лидерборд ТОП-20
- TG-PLAY-017 — Состав итогового экрана игрока
- TG-HOST-004 — Кнопка старта неактивна при нуле игроков
- TG-HOST-013 — Итоги у ведущего
- TG-HOST-016 — Главная страница
- TG-EVT-018 — Формат игры — как у архитекторов
- TG-QR-004 — Возврат по QR
- TG-DATA-006 — Онлайн: запись при завершении
- TG-LOAD-003 — Архетипы ботов

## Тест → требования

| Тест | Требования |
|---|---|
| `game.test.ts` › rules › payoffs | TG-MATCH-001 |
| `game.test.ts` › rules › detective exploits a pushover | TG-LOAD-003 |
| `game.test.ts` › rules › pairs only within a block, 600-player full run finishes | TG-MATCH-002, TG-MATCH-005, TG-MATCH-008, TG-MATCH-011, TG-PAIR-001, TG-BLOCK-001, TG-BLOCK-004, TG-LOAD-001 |
| `game.test.ts` › rules › red cross only for cheating a cooperator | TG-MATCH-009, TG-REP-001 |
| `game.test.ts` › bot partner choice › bots decide in 5–10 s and accept about 70% of proposals | TG-PAIR-008 |
| `game.test.ts` › partner refusals › excludes rejected partners from availability and never pairs them again in the same game | TG-PAIR-001, TG-PAIR-003, TG-PAIR-004, TG-PAIR-005 |
| `game.test.ts` › partner refusals › does not bypass bot refusals when finishing games | TG-PAIR-008, TG-LOAD-006 |
| `game.test.ts` › final prizes and distributions › awards Самый хитрый to the overall score leader from a losing block | TG-BLOCK-009 |
| `game.test.ts` › final prizes and distributions › does not duplicate the winning block's first place | TG-BLOCK-009 |
| `game.test.ts` › final prizes and distributions › uses ten identical global bins in every block and includes global extrema | TG-BLOCK-011 |
| `game.test.ts` › single-player launch and paced simulation › keeps an empty room in the lobby | TG-MATCH-013, TG-HOST-004 |
| `game.test.ts` › single-player launch and paced simulation › starts with one player paired with Copycat | TG-MATCH-008, TG-MATCH-013 |
| `game.test.ts` › single-player launch and paced simulation › delays every bot turn by 1000–2000 ms after the reveal | TG-MATCH-004, TG-LOAD-005 |
| `game.test.ts` › single-player launch and paced simulation › does not instantaneously finish unplayed bot turns at the deadline | TG-MATCH-005, TG-MATCH-006, TG-LOAD-006 |
| `game.test.ts` › single-player launch and paced simulation › uses actual decisions for cooperation and excludes timeout placeholders | TG-HOST-010 |
| `game.test.ts` › sly bot and masked names › sly copies then cheats on the last turn | TG-LOAD-003 |
| `game.test.ts` › sly bot and masked names › 40 first and last names, bot name has no strategy | TG-LOAD-004 |
| `game.test.ts` › host block count › splits players into the host-chosen number of blocks | TG-BLOCK-001, TG-BLOCK-003 |
| `game.test.ts` › architects stage four schedule › has only games six and seven in stage four | TG-MATCH-014 |
| `game.test.ts` › architects stage four schedule › gives games six and seven two minutes, like games four and five | TG-MATCH-014 |
| `game.test.ts` › architects stage four schedule › preserves nine games and one-minute stage four for online and training | TG-MATCH-014 |
| `qa.test.ts` › 1. several winning blocks › all blocks with the max total win, including all-zero | TG-BLOCK-006, TG-BLOCK-007, TG-HOST-013 |
| `qa.test.ts` › 2. top-3 with ties › awards everyone at or above the third score | TG-BLOCK-008 |
| `qa.test.ts` › 2. top-3 with ties › computes top-3 per winning block and badges every prize winner | TG-BLOCK-008, TG-PLAY-017, TG-HOST-013 |
| `qa.test.ts` › 3. several craftiest players › awards all absolute leaders outside every winning block | TG-BLOCK-009 |
| `qa.test.ts` › 3. several craftiest players › no prize when the leaders are all in winning blocks | TG-BLOCK-009 |
| `qa.test.ts` › 4. dense block ranking › (таблица примеров, it.each) | TG-BLOCK-010 |
| `qa.test.ts` › 4. dense block ranking › ignores empty blocks and matches own block by id | TG-BLOCK-010 |
| `qa.test.ts` › 5. skipped turns in reputation › no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0 | TG-MATCH-006, TG-MATCH-007, TG-REP-001, TG-REP-002, TG-PAIR-009 |
| `qa.test.ts` › 6. no new players after start › fillBots does nothing after start | TG-LOAD-002 |
| `qa.test.ts` › 7. irrevocable partner consent › first answer is final | TG-PAIR-006 |
| `qa.test.ts` › 7. irrevocable partner consent › ignores answers for another proposal and expired proposals | TG-PAIR-006, TG-PAIR-007 |
| `qa.test.ts` › 8. architect phrases › contains only phrases verified at 320px | TG-PLAY-013 |
| `qa.test.ts` › 9. block count wording › declines блок | TG-BLOCK-014 |
| `qa.test.ts` › 9. block count wording › player view reports formed block count | TG-BLOCK-002, TG-BLOCK-014 |
| `qa.test.ts` › 10. strategy data › records real players only, with bot partner actions and no names | TG-MATCH-010, TG-DATA-001, TG-DATA-003, TG-DATA-004 |
| `qa.test.ts` › 10. strategy data › logs proposal decisions | TG-PAIR-003, TG-DATA-002 |
| `qa.test.ts` › 10. strategy data › appends events, keeps earlier ones and skips duplicates | TG-DATA-004, TG-DATA-005, TG-DATA-006 |
| `join.test.ts` › player identity (online | architects / Итоги 2026) › refuses a taken name in the lobby, ignoring case and outer spaces | TG-JOIN-002, TG-JOIN-003 |
| `join.test.ts` › player identity (…) › gives two different names two different players and tokens | TG-JOIN-001 |
| `join.test.ts` › player identity (…) › a reload with the saved token returns the same player, whatever name is typed | TG-JOIN-004, TG-QR-004 |
| `join.test.ts` › player identity (…) › TG-JOIN-017: after the start a second device with the same name cannot control a registered player | TG-JOIN-017, TG-JOIN-008, TG-QR-004 |
| `join.test.ts` › player identity (…) › TG-JOIN-017: the refusal holds in every phase after the lobby | TG-JOIN-017 |
| `join.test.ts` › player identity (…) › keeps bots out of name checks and never hands out a bot | TG-JOIN-009 |
| `join.test.ts` › player identity (…) › tells the player screen who they are by id | TG-JOIN-015 |
| `event.test.ts` › Итоги 2026 remote › a repeated or simultaneous start moves the game exactly one step | TG-EVT-007, TG-EVT-012 |
| `event.test.ts` › Итоги 2026 remote › a double next from the same step starts only one game | TG-EVT-012 |
| `event.test.ts` › Итоги 2026 remote › the remote can reset only in the lobby, keeping code and host token | TG-EVT-008 |
| `event.test.ts` › Итоги 2026 remote › hides the next-game button while a game runs and after the last game | TG-MATCH-011, TG-EVT-010, TG-EVT-018 |
| `event.test.ts` › Итоги 2026 remote › stores QR visibility on the room and ignores repeats | TG-QR-003 |
| `event.test.ts` › Итоги 2026 remote › fills a rehearsal lobby to 600 once, preserving real players | TG-EVT-014, TG-LOAD-002 |
| `pilot.test.tsx` › Pilot rules › pointsWord (it.each: 1, 21, 101, 2–4, 22–24, 0, 5–20, 25–30, 11–14, отрицательные) | TG-PLAY-007 |
| `pilot.test.tsx` › Pilot rules › gives only architects two minutes for game one | TG-MATCH-014, TG-PLAY-026 |
| `pilot.test.tsx` › Pilot rules › removes tie explanations only from architect rules | TG-PLAY-026 |
| `pilot.test.tsx` › Pilot rules › keeps fifteen visible architect marks while normal game two keeps its ten | TG-REP-005 |
| `pilot.test.tsx` › Pilot rules › shows the colleague's updated reputation after a resolved move | TG-REP-006 |
| `pilot.test.tsx` › Pilot rules › keeps the same latest fifteen partner marks before and after acceptance | TG-REP-003, TG-REP-007 |
| `pilot.test.tsx` › replaces choices with factual quotes and restores choices after the reveal | TG-MATCH-004, TG-PLAY-012, TG-PLAY-013 |
| `pilot.test.tsx` › animates reputation for a new mark but not for a game transition | TG-REP-008 |
| `buttons.test.tsx` › Move buttons › shows only the plain labels in the normal mode | TG-PLAY-011 |
| `buttons.test.tsx` › Move buttons › also shows only the plain labels for architects | TG-PLAY-011 |
| `rank.test.ts` › rankWindow › hidden inside top-20 | TG-BLOCK-012, TG-BLOCK-013 |
| `rank.test.ts` › rankWindow › neighbours around 25th | TG-BLOCK-013 |
| `rank.test.ts` › rankWindow › last place shows three last | TG-BLOCK-013 |
| `app-routing.test.tsx` › App routing › matches a page for / instead of falling back to not found | TG-HOST-016 |
| `v117.test.ts` › v1.17 fixes › TG-PLAY-028: stage 4 rules mention «Самый хитрый» in every mode | TG-PLAY-028, TG-PLAY-026 |
| `v117.test.ts` › v1.17 fixes › TG-HOST-018: the host view reports the number of blocks actually formed | TG-HOST-018, TG-BLOCK-002 |
| `v117.test.ts` › v1.17 fixes › TG-LOAD-017: HTML is never cached, hashed build files are cached forever, API answers are left alone | TG-LOAD-017 |
| `game.test.ts` › single-player launch and paced simulation › TG-MATCH-008: the house bot keeps one masked name for the whole match, in both online modes | TG-MATCH-008, TG-PLAY-008 |
| `v118.test.tsx` › v1.18 fixes › TG-PLAY-007: the final screen declines the total | TG-PLAY-007, TG-PLAY-017 |
