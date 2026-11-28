import 'dotenv/config';
import path from 'node:path';
import { existsSync } from 'node:fs';
import http from 'node:http';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { prisma } from './db.js';
import { authRouter } from './rest/auth.js';
import { usersRouter } from './rest/users.js';
import { gamesRouter } from './rest/games.js';
import { setupSocket } from './socket/index.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// ── REST API ────────────────────────────────────────────────────────────────

app.get('/api/health', async (_req: Request, res: Response) => {
  let db = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = 'unavailable';
  }
  res.json({ ok: true, db, server: 'chess-server', time: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/games', gamesRouter);

app.get('/api/leaderboard', async (_req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    orderBy: { rating: 'desc' },
    take: 50,
    select: {
      id: true,
      username: true,
      rating: true,
      wins: true,
      losses: true,
      draws: true,
    },
  });
  res.json(users);
});

// ── Production: раздача собранного клиента (деплой одним сервисом) ──────────

const distCandidates = [
  process.env.CLIENT_DIST,
  path.resolve(process.cwd(), 'client/dist'),
  path.resolve(process.cwd(), '../client/dist'),
];
const clientDist = distCandidates.find((d): d is string => Boolean(d && existsSync(d)));

if (clientDist) {
  console.log(`[static] клиент: ${clientDist}`);
  app.use(express.static(clientDist));
  // SPA: все не-API запросы отдают index.html
  app.use((req: Request, res: Response) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/socket.io')) {
      res.sendFile(path.join(clientDist, 'index.html'));
      return;
    }
    res.status(404).json({ error: 'Не найдено' });
  });
}

// ── WebSocket (Socket.io) ───────────────────────────────────────────────────

const httpServer = http.createServer(app);
setupSocket(httpServer);

// По умолчанию 3001: на порту 3000 на этой машине работает другое приложение.
// Порт можно переопределить переменной окружения PORT.
const PORT = Number(process.env.PORT ?? 3001);

httpServer.listen(PORT, () => {
  console.log(`[ok] chess-server: http://localhost:${PORT}`);
  console.log('     REST:  /api/health, /api/auth, /api/users, /api/games, /api/leaderboard');
  console.log('     WS:    socket.io (клиент подключается через прокси Vite)');
});
