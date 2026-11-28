# Деплой на бесплатный хостинг

Приложение деплоится **одним сервисом**: Node-сервер (Express + Socket.io) раздаёт
собранный клиент и работает с SQLite. Отдельный хостинг для клиента не нужен.

## Вариант 1 — Render.com (рекомендуется)

1. Залейте репозиторий на GitHub (публичный или приватный).
2. На [render.com](https://render.com) зарегистрируйтесь (бесплатно, без карты).
3. **New → Blueprint** → укажите репозиторий → Render сам прочитает `render.yaml`
   и создаст сервис (бесплатный тариф `plan: free`, `JWT_SECRET` сгенерируется автоматически).
4. Через 3–5 минут приложение будет доступно по адресу
   `https://chess-clone.onrender.com` (или вашему имени).

**Ручной вариант** (New → Web Service):
- Runtime: **Node**
- Build Command:
  ```
  npm --prefix client install && npm --prefix client run copy:engine && npm --prefix client run sounds && npm --prefix client run build && npm --prefix server install && npm --prefix server run db:push && npm --prefix server run build
  ```
- Start Command: `npm --prefix server run start`
- Environment: `JWT_SECRET` — любая длинная случайная строка.

## Вариант 2 — Koyeb.com

Аналогично: Create App → из GitHub-репозитория, Builder «Buildpack», те же команды
сборки/запуска, тариф Instance «Free».

## Ограничения бесплатных тарифов

| Ограничение | Как проявляется | Что делать |
|---|---|---|
| Засыпание (15 мин без трафика) | Первый запрос через ~30–60 с | Норма для демо; «разбудит» любой заход |
| Эфемерный диск | SQLite (`dev.db`) и аккаунты сбрасываются при каждом деплое/перезапуске | Для долговечного рейтинга подключите бесплатный Postgres (например, [Neon](https://neon.tech)): в `server/prisma/schema.prisma` смените `provider = "postgresql"`, задайте `DATABASE_URL` и выполните `prisma db push` |
| Холодная сборка | ~5–10 минут с установкой Stockfish (161 МБ) | Норма |

## Проверка перед деплоем (локальный production-режим)

```bash
npm run build     # сборка client и server
npm start         # сервер на :3001 раздаёт клиент и API
# откройте http://localhost:3001
```
