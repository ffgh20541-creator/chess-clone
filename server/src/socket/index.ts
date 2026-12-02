import type { Server as HTTPServer } from 'node:http';
import { Server, type Server as IOServer, type Socket as IOSocket } from 'socket.io';
import { verifyToken } from '../auth.js';
import { prisma } from '../db.js';
import { guestName } from '../util/id.js';
import type { ClientToServerEvents, ServerToClientEvents } from '../types.js';
import type { Player } from '../game/ChessGame.js';
import { joinQueue, leaveQueue } from './matchmaking.js';
import {
  createPrivateRoom,
  handleChat,
  handleDisconnect,
  handleDrawAnswer,
  handleDrawOffer,
  handleMove,
  handleResign,
  joinPrivateRoom,
  resumeGame,
  sweepClocks,
  handleRematchOffer,
  handleRematchAnswer,
  handleAbort,
} from './rooms.js';

type IO = IOServer<ClientToServerEvents, ServerToClientEvents>;
type SocketT = IOSocket<ClientToServerEvents, ServerToClientEvents>;

function guestPlayer(socketId: string): Player {
  return { socketId, userId: null, name: guestName(), rating: null };
}

/** Socket.io: авторизация по JWT (или гость), матчмейкинг и игровые комнаты. */
export function setupSocket(httpServer: HTTPServer): IO {
  const io: IO = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: { origin: true, credentials: true },
  });

  // Определяем игрока по JWT из handshake.auth.token; без токена — гость
  io.use(async (socket, next) => {
    try {
      const token =
        typeof socket.handshake.auth?.token === 'string' ? (socket.handshake.auth.token as string) : null;
      const tokenUser = verifyToken(token);
      let player = guestPlayer(socket.id);
      if (tokenUser) {
        const user = await prisma.user.findUnique({ where: { id: tokenUser.id } });
        if (user) player = { socketId: socket.id, userId: user.id, name: user.username, rating: user.rating };
      }
      socket.data.player = player;
      next();
    } catch {
      socket.data.player = guestPlayer(socket.id);
      next();
    }
  });

  io.on('connection', (socket) => {
    const player = (socket.data.player ?? guestPlayer(socket.id)) as Player;
    console.log(`[io] connect ${socket.id} (${player.name})`);

    socket.on('queue:join', (tcId, ack) => joinQueue(io, socket, player, tcId, ack));
    socket.on('queue:leave', () => leaveQueue(socket.id));
    socket.on('room:create', (tcId, ack) => createPrivateRoom(io, socket, player, tcId, ack));
    socket.on('room:join', (roomId, ack) => joinPrivateRoom(io, socket, player, roomId, ack));
    socket.on('resume', (roomId) => resumeGame(io, socket, roomId));
    socket.on('game:move', (roomId, move) => handleMove(io, socket, roomId, move));
    socket.on('game:resign', (roomId) => handleResign(io, socket, roomId));
    socket.on('game:draw:offer', (roomId) => handleDrawOffer(io, socket, roomId));
    socket.on('game:draw:answer', (roomId, accept) => handleDrawAnswer(io, socket, roomId, accept));
    socket.on('game:chat', (roomId, text) => handleChat(io, socket, roomId, text));
    socket.on('game:rematch:offer', (roomId) => handleRematchOffer(io, socket, roomId));
    socket.on('game:rematch:answer', (roomId, accept) =>
      handleRematchAnswer(io, socket, roomId, accept),
    );
    socket.on('game:abort', (roomId) => handleAbort(io, socket, roomId));
    socket.on('disconnect', () => {
      leaveQueue(socket.id);
      handleDisconnect(io, socket);
    });
  });

  // Общий цикл: флаги, периодическая синхронизация часов
  const timer = setInterval(() => sweepClocks(io), 250);
  timer.unref?.();

  return io;
}
