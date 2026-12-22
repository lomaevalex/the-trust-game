# ADR-0012. Деплой на Amvera как Node-сервер

**Статус:** принято (v1.0), стандарт воркспейса Product Gamer

## Контекст
Образовательные игры Product Gamer размещаются на Amvera. Комнаты в памяти требуют долгоживущего процесса, а не бессерверных функций.

## Решение
- TanStack Start (SSR) с Nitro-пресетом `node-server`; сборка в `.output`, запуск `node .output/server/index.mjs` (`npm start`).
- `amvera.yaml`: Node 22, `npm ci || npm install`, `npm run build`, порт контейнера 3000, постоянный том `/data`.
- В корне `.npmrc` с `legacy-peer-deps=true`.
- Серверные маршруты — файлы `src/routes/api/*.ts` с обработчиками GET и POST.
- Без внешних баз данных, без WebSocket.

## Последствия
- Доступны Node-API (файловая система для `strategies.jsonl`).
- Один экземпляр процесса (ADR-0002).
- Публикация через встроенный хостинг Lovable не является целевой: предпросмотр там работает, но целевая среда — Amvera.
