import { Chess, type Move, type Square } from 'chess.js';
import type {
  ChatMessagePayload,
  ClocksPayload,
  GameStartPayload,
  MovePayload,
  OutcomePayload,
  PlayerPayload,
  Side,
} from '../types.js';

export interface Player {
  socketId: string;
  userId: string | null;
  name: string;
  rating: number | null;
}

export interface MoveRequest {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface MoveResult {
  ok: boolean;
  error?: string;
  move?: MovePayload;
  fen?: string;
  outcome?: OutcomePayload;
}

/** chess.js возвращает широкие типы — сужаем. */
function toPromotion(p: string | undefined): MovePayload['promotion'] {
  return p === 'q' || p === 'r' || p === 'b' || p === 'n' ? p : undefined;
}

function toCaptured(p: string | undefined): string | undefined {
  return p && p !== 'k' ? p : undefined;
}

/**
 * Авторитетное состояние онлайн-партии: валидация ходов (chess.js),
 * серверные часы, ничьи и сдачи. Всё, что здесь произошло, — истина для клиентов.
 */
export class ChessGame {
  readonly roomId: string;
  readonly timeControlId: string;
  readonly timeControl: { baseSec: number; incSec: number };
  readonly rated: boolean;
  readonly createdAt = Date.now();

  chess = new Chess();
  white: Player;
  black: Player;
  status: 'active' | 'finished' = 'active';
  outcome: OutcomePayload | null = null;
  drawOfferBy: Side | null = null;
  moves: MovePayload[] = [];
  offline: { w: boolean; b: boolean } = { w: false, b: false };
  rematchOfferBy: Side | null = null;

  private clock = {
    whiteMs: 0,
    blackMs: 0,
    running: null as Side | null,
    lastMoveAt: 0,
  };

  constructor(
    roomId: string,
    timeControlId: string,
    timeControl: { baseSec: number; incSec: number },
    white: Player,
    black: Player,
  ) {
    this.roomId = roomId;
    this.timeControlId = timeControlId;
    this.timeControl = timeControl;
    this.white = white;
    this.black = black;
    this.rated = white.userId !== null && black.userId !== null;
    this.clock = {
      whiteMs: timeControl.baseSec * 1000,
      blackMs: timeControl.baseSec * 1000,
      running: 'w',
      lastMoveAt: Date.now(),
    };
  }

  playerOf(side: Side): Player {
    return side === 'w' ? this.white : this.black;
  }

  sideOfSocket(socketId: string): Side | null {
    if (this.white.socketId === socketId) return 'w';
    if (this.black.socketId === socketId) return 'b';
    return null;
  }

  setPlayerSocket(side: Side, socketId: string): void {
    const p = this.playerOf(side);
    if (p.userId === null) {
      // гостевой слот закрепляется за новым соединением
    }
    p.socketId = socketId;
    this.setOffline(side, false);
  }

  setOffline(side: Side, offline: boolean): void {
    this.offline[side] = offline;
  }

  /** Живой остаток времени стороны (учитывая тикание). */
  remainingMs(side: Side, now: number): number {
    const base = side === 'w' ? this.clock.whiteMs : this.clock.blackMs;
    if (this.status !== 'active' || this.clock.running !== side) return base;
    return Math.max(0, base - (now - this.clock.lastMoveAt));
  }

  clocksPayload(now = Date.now()): ClocksPayload {
    return {
      whiteMs: this.remainingMs('w', now),
      blackMs: this.remainingMs('b', now),
      running: this.status === 'active' ? this.clock.running : null,
      serverNow: now,
    };
  }

  playerPayload(side: Side): PlayerPayload {
    const p = this.playerOf(side);
    return { name: p.name, rating: p.rating, userId: p.userId };
  }

  startPayload(youAre: Side, gameId: string | null): GameStartPayload {
    return {
      roomId: this.roomId,
      gameId,
      status: this.status,
      timeControlId: this.timeControlId,
      timeControl: this.timeControl,
      fen: this.chess.fen(),
      history: [...this.moves],
      clocks: this.clocksPayload(),
      white: this.playerPayload('w'),
      black: this.playerPayload('b'),
      outcome: this.outcome,
      drawOfferBy: this.drawOfferBy,
      youAre,
    };
  }

  move(side: Side, req: MoveRequest, now = Date.now()): MoveResult {
    if (this.status !== 'active') return { ok: false, error: 'Партия уже завершена' };
    if (this.chess.turn() !== side) return { ok: false, error: 'Не ваш ход' };

    let mv: Move;
    try {
      mv = this.chess.move({ from: req.from, to: req.to, promotion: req.promotion });
    } catch {
      return { ok: false, error: 'Недопустимый ход' };
    }

    // инкремент Фишера сделавшему ход + переключение часов
    const incMs = this.timeControl.incSec * 1000;
    if (side === 'w') this.clock.whiteMs = this.remainingMs('w', now) + incMs;
    else this.clock.blackMs = this.remainingMs('b', now) + incMs;
    this.clock.running = side === 'w' ? 'b' : 'w';
    this.clock.lastMoveAt = now;

    const payload: MovePayload = {
      from: mv.from,
      to: mv.to,
      promotion: toPromotion(mv.promotion),
      san: mv.san,
      color: side,
      captured: toCaptured(mv.captured),
      fenAfter: this.chess.fen(),
    };
    this.moves.push(payload);
    this.drawOfferBy = null;

    const outcome = this.detectOutcome(side);
    if (outcome) this.finish(outcome, now);
    return { ok: true, move: payload, fen: this.chess.fen(), outcome: outcome ?? undefined };
  }

  /** Досрочная отмена партии (пока сделано меньше двух ходов). */
  abort(): OutcomePayload {
    const outcome: OutcomePayload = { result: '1/2-1/2', reason: 'abandoned', winner: null };
    this.finish(outcome, Date.now());
    return outcome;
  }

  resign(side: Side, now = Date.now()): OutcomePayload {
    const outcome: OutcomePayload = {
      result: side === 'w' ? '0-1' : '1-0',
      reason: 'resignation',
      winner: side === 'w' ? 'black' : 'white',
    };
    this.finish(outcome, now);
    return outcome;
  }

  offerDraw(side: Side): boolean {
    if (this.status !== 'active' || this.drawOfferBy) return false;
    this.drawOfferBy = side;
    return true;
  }

  /** Принять ничью может только противоположная сторона. */
  answerDraw(side: Side, accept: boolean, now = Date.now()): OutcomePayload | null {
    if (this.status !== 'active' || !this.drawOfferBy || this.drawOfferBy === side) return null;
    if (!accept) {
      this.drawOfferBy = null;
      return null;
    }
    const outcome: OutcomePayload = { result: '1/2-1/2', reason: 'draw-agreed', winner: null };
    this.finish(outcome, now);
    return outcome;
  }

  /** Проверка падения флага (вызывается общим sweep-интервалом). */
  checkFlag(now = Date.now()): OutcomePayload | null {
    if (this.status !== 'active' || !this.clock.running) return null;
    const side = this.clock.running;
    if (this.remainingMs(side, now) > 0) return null;
    const winner: Side = side === 'w' ? 'b' : 'w';
    const outcome: OutcomePayload = this.hasMatingMaterial(winner)
      ? {
          result: side === 'w' ? '0-1' : '1-0',
          reason: 'timeout',
          winner: winner === 'w' ? 'white' : 'black',
        }
      : { result: '1/2-1/2', reason: 'timeout-insufficient-material', winner: null };
    this.finish(outcome, now);
    return outcome;
  }

  private detectOutcome(mover: Side): OutcomePayload | null {
    if (this.chess.isCheckmate()) {
      return {
        result: mover === 'w' ? '1-0' : '0-1',
        reason: 'checkmate',
        winner: mover === 'w' ? 'white' : 'black',
      };
    }
    if (this.chess.isStalemate()) {
      return { result: '1/2-1/2', reason: 'stalemate', winner: null };
    }
    if (this.chess.isInsufficientMaterial()) {
      return { result: '1/2-1/2', reason: 'insufficient-material', winner: null };
    }
    if (this.chess.isThreefoldRepetition()) {
      return { result: '1/2-1/2', reason: 'threefold-repetition', winner: null };
    }
    if (this.chess.isDraw()) {
      return { result: '1/2-1/2', reason: 'fifty-move-rule', winner: null };
    }
    return null;
  }

  private finish(outcome: OutcomePayload, now: number): void {
    this.outcome = outcome;
    this.status = 'finished';
    this.clock.whiteMs = this.remainingMs('w', now);
    this.clock.blackMs = this.remainingMs('b', now);
    this.clock.running = null;
    this.drawOfferBy = null;
  }

  private hasMatingMaterial(side: Side): boolean {
    for (const row of this.chess.board()) {
      for (const cell of row) {
        if (cell && cell.color === side && cell.type !== 'k') return true;
      }
    }
    return false;
  }
}

/** Служебное сообщение чата от «системы». */
export function systemMessage(text: string): ChatMessagePayload {
  return { from: 'Система', color: 'system', text, at: Date.now() };
}

export type { Square };
