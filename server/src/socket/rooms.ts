import type { Server as IOServer, Socket as IOSocket } from 'socket.io';
import { ChessGame, systemMessage, type Player } from '../game/ChessGame.js';
import { eloDelta } from '../elo.js';
import { prisma } from '../db.js';
import { roomCode } from '../util/id.js';
import type {
  Ack,
  ClientToServerEvents,
  MovePayload,
  OutcomePayload,
  RatingPayload,
  ServerToClientEvents,
  Side,
} from '../types.js';
import { findTimeControl, TIME_CONTROLS } from '../types.js';

type IO = IOServer<ClientToServerEvents, ServerToClientEvents>;
type SocketT = IOSocket<ClientToServerEvents, ServerToClientEvents>;

interface WaitingRoom {
  roomId: string;
  host: Player;
  hostSide: Side;
  tcId: string;
  createdAt: number;
}

export const games = new Map<string, ChessGame>();
const waitingRooms = new Map<string, WaitingRoom>();
const socketRoom = new Map<string, string>();
const lastClockSync = new Map<string, number>();

function newRoomId(): string {
  for (let i = 0; i < 50; i++) {
    const id = roomCode();
    if (!games.has(id) && !waitingRooms.has(id)) return id;
  }
  return roomCode(8);
}

export function createGame(host: Player, guest: Player, tcId: string, hostSide: Side): ChessGame {
  const tc = findTimeControl(tcId) ?? TIME_CONTROLS[1]; // «3+0» как запасной вариант
  const roomId = newRoomId();
  const white = hostSide === 'w' ? host : guest;
  const black = hostSide === 'w' ? guest : host;
  const game = new ChessGame(
    roomId,
    tc.id,
    { baseSec: tc.baseSec, incSec: tc.incSec },
    white,
    black,
  );
  games.set(roomId, game);
  return game;
}

/** Подключает оба сокета к комнате и рассылает им состояние партии. */
export function emitStart(io: IO, game: ChessGame): void {
  for (const [side, socketId] of [
    ['w', game.white.socketId],
    ['b', game.black.socketId],
  ] as [Side, string][]) {
    const s = io.sockets.sockets.get(socketId);
    if (!s) continue;
    s.join(game.roomId);
    socketRoom.set(socketId, game.roomId);
    s.emit('game:start', game.startPayload(side, null));
  }
}

/** Создание приватной комнаты (игра по ссылке). */
export function createPrivateRoom(
  io: IO,
  socket: SocketT,
  player: Player,
  tcId: string,
  ack: (res: Ack & { roomId?: string }) => void,
): void {
  const tc = findTimeControl(tcId);
  if (!tc) {
    ack?.({ ok: false, error: 'Неизвестный контроль времени' });
    return;
  }
  const roomId = newRoomId();
  waitingRooms.set(roomId, {
    roomId,
    host: player,
    hostSide: Math.random() < 0.5 ? 'w' : 'b',
    tcId: tc.id,
    createdAt: Date.now(),
  });
  socket.join(roomId);
  socketRoom.set(socket.id, roomId);
  ack?.({ ok: true, roomId });
}

/** Занимает место в партии (по userId или свободный офлайн-гостевой слот). */
function claimSeat(game: ChessGame, player: Player): Side | null {
  if (player.userId) {
    if (game.white.userId === player.userId) return 'w';
    if (game.black.userId === player.userId) return 'b';
  }
  if (game.offline.w && game.white.userId === null) return 'w';
  if (game.offline.b && game.black.userId === null) return 'b';
  return null;
}

/** Вход в комнату по ссылке: ждущая комната → старт; активная → восстановление. */
export function joinPrivateRoom(
  io: IO,
  socket: SocketT,
  player: Player,
  roomId: string,
  ack: (res: Ack) => void,
): void {
  const waiting = waitingRooms.get(roomId);
  if (waiting) {
    if (waiting.host.socketId === socket.id) {
      ack?.({ ok: true });
      return;
    }
    const game = createGame(waiting.host, player, waiting.tcId, waiting.hostSide);
    waitingRooms.delete(roomId);
    ack?.({ ok: true });
    emitStart(io, game);
    return;
  }

  const game = games.get(roomId);
  if (game) {
    const side = claimSeat(game, player);
    if (!side) {
      ack?.({ ok: false, error: 'В этой партии оба места заняты' });
      return;
    }
    game.setPlayerSocket(side, socket.id);
    socket.join(roomId);
    socketRoom.set(socket.id, roomId);
    socket.emit('game:start', game.startPayload(side, null));
    io.to(roomId).emit('game:opponent:offline', roomId, false);
    ack?.({ ok: true });
    return;
  }

  ack?.({ ok: false, error: 'Комната не найдена' });
}

/** Восстановление партии после переподключения. */
export function resumeGame(io: IO, socket: SocketT, roomId: string): void {
  const game = games.get(roomId);
  if (!game) {
    socket.emit('error:msg', 'Партия не найдена');
    return;
  }
  const player = (socket.data.player ?? {}) as Player;
  const side = claimSeat(game, player);
  if (!side) {
    socket.emit('error:msg', 'Оба места заняты');
    return;
  }
  game.setPlayerSocket(side, socket.id);
  socket.join(roomId);
  socketRoom.set(socket.id, roomId);
  socket.emit('game:start', game.startPayload(side, null));
  io.to(roomId).emit('game:opponent:offline', roomId, false);
}

export function handleMove(
  io: IO,
  socket: SocketT,
  roomId: string,
  move: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' },
): void {
  const game = games.get(roomId);
  if (!game) return;
  const side = game.sideOfSocket(socket.id);
  if (!side) return;
  const res = game.move(side, move);
  if (!res.ok || !res.move || !res.fen) {
    socket.emit('error:msg', res.error ?? 'Ход отклонён');
    return;
  }
  io.to(roomId).emit('game:move', roomId, res.move, res.fen, game.clocksPayload());
  if (res.outcome) void finishGame(io, game);
}

export function handleResign(io: IO, socket: SocketT, roomId: string): void {
  const game = games.get(roomId);
  if (!game) return;
  const side = game.sideOfSocket(socket.id);
  if (!side || game.status !== 'active') return;
  game.resign(side);
  void finishGame(io, game);
}

export function handleDrawOffer(io: IO, socket: SocketT, roomId: string): void {
  const game = games.get(roomId);
  if (!game) return;
  const side = game.sideOfSocket(socket.id);
  if (!side || !game.offerDraw(side)) return;
  io.to(roomId).emit('game:draw:offered', roomId, side);
}

export function handleDrawAnswer(io: IO, socket: SocketT, roomId: string, accept: boolean): void {
  const game = games.get(roomId);
  if (!game) return;
  const side = game.sideOfSocket(socket.id);
  if (!side) return;
  const outcome = game.answerDraw(side, accept);
  if (outcome) {
    void finishGame(io, game);
  } else {
    io.to(roomId).emit('game:draw:declined', roomId, side);
  }
}

export function handleChat(io: IO, socket: SocketT, roomId: string, text: string): void {
  const game = games.get(roomId);
  if (!game) return;
  const side = game.sideOfSocket(socket.id);
  if (!side) return;
  const clean = (text ?? '').trim().slice(0, 300);
  if (!clean) return;
  const player = game.playerOf(side);
  io.to(roomId).emit('game:chat', roomId, {
    from: player.name,
    color: side,
    text: clean,
    at: Date.now(),
  });
}

/** Предложение реванша после завершённой партии. */
export function handleRematchOffer(io: IO, socket: SocketT, roomId: string): void {
  const game = games.get(roomId);
  if (!game || game.status !== 'finished') return;
  const side = game.sideOfSocket(socket.id);
  if (!side) return;
  game.rematchOfferBy = side;
  io.to(roomId).emit('game:rematch:offered', roomId, side);
}

/** Ответ на реванш: создаём новую партию теми же игроками, цвета меняются. */
export function handleRematchAnswer(io: IO, socket: SocketT, roomId: string, accept: boolean): void {
  const game = games.get(roomId);
  if (!game || game.status !== 'finished') return;
  const side = game.sideOfSocket(socket.id);
  if (!side || !game.rematchOfferBy || game.rematchOfferBy === side) return;

  if (!accept) {
    io.to(roomId).emit('game:chat', roomId, systemMessage('Реванш отклонён'));
    game.rematchOfferBy = null;
    return;
  }

  const newGame = new ChessGame(
    newRoomId(),
    game.timeControlId,
    game.timeControl,
    game.black, // цвета меняются
    game.white,
  );
  games.set(newGame.roomId, newGame);
  emitStart(io, newGame);
}

/** Досрочная отмена (пока не сделано двух ходов). Без изменения рейтинга. */
export function handleAbort(io: IO, socket: SocketT, roomId: string): void {
  const game = games.get(roomId);
  if (!game || game.status !== 'active' || game.moves.length >= 2) return;
  game.abort();
  void finishGame(io, game);
}

export function handleDisconnect(io: IO, socket: SocketT): void {
  // закрыть ждущую приватную комнату, если ушёл хост
  for (const [id, w] of waitingRooms) {
    if (w.host.socketId === socket.id) waitingRooms.delete(id);
  }
  const roomId = socketRoom.get(socket.id);
  if (!roomId) return;
  socketRoom.delete(socket.id);
  const game = games.get(roomId);
  if (!game) return;
  const side = game.sideOfSocket(socket.id);
  if (!side) return;
  game.setOffline(side, true);
  io.to(roomId).emit('game:opponent:offline', roomId, true);
  io.to(roomId).emit(
    'game:chat',
    roomId,
    systemMessage(`${side === 'w' ? 'Белые' : 'Черные'} отключились — часы продолжают идти`),
  );
}

/** Периодическая проверка флагов + синхронизация часов. */
export function sweepClocks(io: IO): void {
  const now = Date.now();
  for (const game of games.values()) {
    if (game.status === 'active') {
      const outcome = game.checkFlag(now);
      if (outcome) {
        void finishGame(io, game);
        continue;
      }
      const last = lastClockSync.get(game.roomId) ?? 0;
      if (now - last > 2000) {
        lastClockSync.set(game.roomId, now);
        io.to(game.roomId).emit('game:clock', game.roomId, game.clocksPayload(now));
      }
    }
  }
  // чистка забытых ждущих комнат (15 минут)
  for (const [id, w] of waitingRooms) {
    if (now - w.createdAt > 15 * 60 * 1000) waitingRooms.delete(id);
  }
}

async function persistGame(game: ChessGame): Promise<RatingPayload | null> {
  const out = game.outcome;
  const wId = game.white.userId;
  const bId = game.black.userId;
  if (!out || !wId || !bId || out.reason === 'abandoned') return null; // гостевые и отменённые партии не сохраняются
  try {
    const [w, b] = await Promise.all([
      prisma.user.findUnique({ where: { id: wId } }),
      prisma.user.findUnique({ where: { id: bId } }),
    ]);
    if (!w || !b) return null;

    const scoreWhite = out.result === '1-0' ? 1 : out.result === '0-1' ? 0 : 0.5;
    const wd = eloDelta(w.rating, b.rating, scoreWhite);
    const bd = eloDelta(b.rating, w.rating, 1 - scoreWhite);

    game.chess.header('White', w.username, 'Black', b.username, 'Date', new Date().toISOString().slice(0, 10));
    const row = await prisma.game.create({
      data: {
        pgn: game.chess.pgn(),
        result: out.result,
        reason: out.reason,
        timeControl: game.timeControlId,
        whiteId: wId,
        blackId: bId,
        whiteRatingBefore: w.rating,
        blackRatingBefore: b.rating,
        whiteRatingDelta: wd,
        blackRatingDelta: bd,
        status: 'finished',
        endedAt: new Date(),
      },
    });

    await prisma.user.update({
      where: { id: wId },
      data: {
        rating: Math.max(100, w.rating + wd),
        wins: { increment: scoreWhite === 1 ? 1 : 0 },
        losses: { increment: scoreWhite === 0 ? 1 : 0 },
        draws: { increment: scoreWhite === 0.5 ? 1 : 0 },
      },
    });
    await prisma.user.update({
      where: { id: bId },
      data: {
        rating: Math.max(100, b.rating + bd),
        wins: { increment: scoreWhite === 0 ? 1 : 0 },
        losses: { increment: scoreWhite === 1 ? 1 : 0 },
        draws: { increment: scoreWhite === 0.5 ? 1 : 0 },
      },
    });
    return { whiteDelta: wd, blackDelta: bd, gameId: row.id };
  } catch (err) {
    console.error('[db] не удалось сохранить партию:', err);
    return null;
  }
}

/** Завершение партии: сохранение (для рейтинговых) и рассылка результата. */
export async function finishGame(io: IO, game: ChessGame): Promise<void> {
  if (game.status !== 'finished' || !game.outcome) return;
  const rating = await persistGame(game);
  io.to(game.roomId).emit('game:over', game.roomId, game.outcome, rating);
  setTimeout(() => {
    games.delete(game.roomId);
    lastClockSync.delete(game.roomId);
  }, 5 * 60 * 1000).unref?.();
}
