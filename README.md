# ♞ Шахматы — клон Chess.com

Полноценное веб-приложение для игры в шахматы: онлайн-матчи в реальном времени, игра против
ИИ (Stockfish 19, WASM), локальные партии на одном экране (Pass & Play), анализ сыгранных
партий, история и рейтинг Эло. Тёмная тема в стиле Chess.com (`#312e2b`, доска `#769656`/`#eeeed2`).

## Технологии

| Слой | Технологии |
|---|---|
| Клиент | React 19 · Vite 8 · TypeScript 5.9 · Tailwind CSS 4 · `chess.js` · `react-chessboard` · zustand |
| Real-time | Socket.io 4 (WebSocket): матчмейкинг, комнаты, серверная валидация ходов и часы |
| ИИ | Stockfish 19 (WASM `lite-single`, ~1.9 МБ, без SharedArrayBuffer) — уровни 1–10 |
| Сервер | Node.js 22 · Express 5 · Socket.io 4 |
| БД | SQLite + Prisma 6 (пользователи, партии в PGN, рейтинг) |

## Быстрый старт

```bash
npm run setup   # зависимости client+server, копирование Stockfish, инициализация БД
npm run dev     # клиент → http://localhost:5173 · сервер → http://localhost:3001
```

Vite проксирует `/api` и `/socket.io` на сервер (`client/vite.config.ts`), поэтому CORS не требуется.
Сервер слушает порт из переменной окружения `PORT` (по умолчанию **3001**); при смене порта
обновите `target` прокси в `client/vite.config.ts`.

> Примечание для PowerShell: если команда `npm` выдаёт ошибку «выполнение скриптов отключено»,
> запускайте через `npm.cmd run dev` или двойным кликом по `dev.cmd` в корне проекта.

Полезные команды:

```bash
npm run typecheck   # проверка типов client и server
npm run build       # production-сборка client и server
```

Звуковые эффекты (`client/public/sounds/`) генерируются скриптом
`npm --prefix client run sounds` — уже входит в `npm run setup`.

## Структура

```
client/            React-приложение (Vite + TS + Tailwind 4)
  public/engine/   Stockfish WASM (копируется из node_modules скриптом copy-engine.mjs)
server/            Express + Socket.io + Prisma
  prisma/          schema.prisma (модели User, Game) и dev.db (SQLite)
```

## План разработки

| Шаг | Содержание | Статус |
|---|---|---|
| 1 | Структура, зависимости, конфигурация, БД, каркас UI | ✅ |
| 2 | Доска (react-chessboard), правила (chess.js), таймеры, Pass & Play, звуки | ✅ |
| 3 | Игра против Stockfish: уровни 1–10, выбор цвета | ✅ |
| 4 | Онлайн: Socket.io, матчмейкинг, комнаты по ссылке, чат | ✅ |
| 5 | Авторизация (JWT), история партий, рейтинг Эло, анализ | ✅ |

## Деплой

Пошаговая инструкция для бесплатного хостинга — в [DEPLOY.md](DEPLOY.md):
**Render.com** (один сервис, Blueprint в `render.yaml`) + **бесплатный Postgres от Neon**
(рейтинг и история переживают перезапуски). Локальная разработка остаётся на SQLite.

Локальная проверка production-режима:

```bash
npm run build && npm start   # http://localhost:3001 — сервер раздаёт клиент
```
