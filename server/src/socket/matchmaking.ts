import type { Server as IOServer, Socket as IOSocket } from 'socket.io';
import type { Player } from '../game/ChessGame.js';
import type { Ack, ClientToServerEvents, ServerToClientEvents } from '../types.js';
import { createGame, emitStart } from './rooms.js';

type IO = IOServer<ClientToServerEvents, ServerToClientEvents>;
type SocketT = IOSocket<ClientToServerEvents, ServerToClientEvents>;

interface QueueEntry {
  socketId: string;
  player: Player;
  tcId: string;
}

/** Очередь матчмейкинга: по одной на каждый контроль времени. */
const queues = new Map<string, QueueEntry[]>();

export function leaveQueue(socketId: string): void {
  for (const q of queues.values()) {
    const idx = q.findIndex((e) => e.socketId === socketId);
    if (idx >= 0) q.splice(idx, 1);
  }
}

export function queueSize(tcId: string): number {
  return queues.get(tcId)?.length ?? 0;
}

export function joinQueue(
  io: IO,
  socket: SocketT,
  player: Player,
  tcId: string,
  ack: (res: Ack) => void,
): void {
  leaveQueue(socket.id);
  const q = queues.get(tcId) ?? [];
  q.push({ socketId: socket.id, player, tcId });
  queues.set(tcId, q);
  ack?.({ ok: true });

  while (q.length >= 2) {
    const a = q.shift()!;
    const b = q.shift()!;
    const game = createGame(a.player, b.player, a.tcId, Math.random() < 0.5 ? 'w' : 'b');
    emitStart(io, game);
  }
}
