# Деплой на бесплатный хостинг

Приложение деплоится **одним сервисом**: Node-сервер (Express + Socket.io) раздаёт
собранный клиент и подключается к PostgreSQL (Neon). Отдельный хостинг для клиента не нужен.

## Пошагово (≈10 минут)

### 1. Репозиторий на GitHub

```bash
cd "D:\Проект шахматы"
# создайте пустой репозиторий на github.com, затем:
git remote add origin https://github.com/ВАШ_ЛОГИН/chess-clone.git
git push -u origin master
```

### 2. База данных — Neon (бесплатный Postgres)

1. Зарегистрируйтесь на [neon.tech](https://neon.tech) (без карты).
2. **Create project** (регион — любой, например Europe/Frankfurt).
3. На дашборде проекта скопируйте **Connection string** — он вида
   `postgresql://user:pass@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   ⚠ Берите **Direct**-строку (галочка «Connection pooling» выключена).

### 3. Render — сам деплой

1. Зарегистрируйтесь на [render.com](https://render.com) (можно через GitHub-аккаунт).
2. **New → Blueprint** → выберите репозиторий `chess-clone`.
3. Render прочитает `render.yaml`. При создании сервиса появится поле **DATABASE_URL** —
   вставьте строку из Neon. `JWT_SECRET` сгенерируется сам.
4. **Apply** → через 5–10 минут приложение доступно на
   `https://chess-clone.onrender.com`.

Сборка на Render проходит так: копирует Stockfish + звуки → собирает клиент →
генерирует Prisma-клиент по Postgres-схеме (`db:generate:pg`) → создаёт таблицы
(`db:push:pg`) → собирает сервер. **Рейтинг и история переживают перезапуски** —
данные живут в Neon.

### Проверка после деплоя

- `/api/health` → `{"ok":true,"db":"ok",...}`
- Зарегистрируйте пару аккаунтов → сыграйте рейтинговую партию → проверьте `/leaderboard` и «Историю».

## Ограничения бесплатных тарифов

| Ограничение | Как проявляется | Что делать |
|---|---|---|
| Засыпание Render (15 мин без трафика) | Первый запрос ~30–60 с | Норма для демо; «будит» любой заход |
| Холодная сборка | ~5–10 минут (Stockfish 161 МБ) | Норма |
| Neon free | База приостанавливается при простое | Просыпается автоматически при запросе |

## Локальная разработка — без изменений

Dev-режим (`npm run dev`) использует SQLite (`server/prisma/dev.db`) — никакой настройки не нужно.
Проверить Postgres-путь локально (по желанию): положите строку Neon в `server/.env` →

```bash
echo 'DATABASE_URL=postgresql://...' > server/.env
npm --prefix server run db:push:pg
```

## Проверка production-режима локально (SQLite)

```bash
npm run build     # сборка client и server
npm start         # сервер на :3001 раздаёт клиент и API
# откройте http://localhost:3001
```
