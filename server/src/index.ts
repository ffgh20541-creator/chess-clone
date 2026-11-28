import http from 'node:http';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { Server } from 'socket.io';
import { prisma } from './db.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Шаг 5 добавит сюда настоящие REST-маршруты (auth, история, лидерборд).
// Пока — проверка работоспособности, включая доступность БД.
app.get('/api/health', async (_req: Request, res: Response) => {
  let db = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = 'unavailable';
  }
  res.json({ ok: true, db, server: 'chess-server', time: new Date().toISOString() });
});

const httpServer = http.createServer(app);

// Socket.io: на Шаге 4 здесь появятся матчмейкинг и игровые комнаты.
const io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
});

io.on('connection', (socket) => {
  console.log(`[io] connect ${socket.id}`);
  socket.on('ping', (cb: unknown) => {
    if (typeof cb === 'function') (cb as (ack: string) => void)('pong');
  });
  socket.on('disconnect', (reason) => {
    console.log(`[io] disconnect ${socket.id} (${String(reason)})`);
  });
});

// По умолчанию 3001: на порту 3000 на этой машине уже работает другое приложение.
// Порт можно переопределить переменной окружения PORT
// (тогда поправьте target прокси в client/vite.config.ts).
const PORT = Number(process.env.PORT ?? 3001);

httpServer.listen(PORT, () => {
  console.log(`[ok] chess-server: http://localhost:${PORT}`);
  console.log('     REST: GET /api/health');
  console.log('     WS:   socket.io (клиент подключается через прокси Vite)');
});
