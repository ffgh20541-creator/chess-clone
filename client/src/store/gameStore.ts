import { Chess, type Move, type Square } from 'chess.js';
import { create } from 'zustand';
import { playSound } from '../lib/sound';
import { TIME_CONTROLS, type GameMode, type GameOutcome, type PieceColor, type TimeControl } from '../types';

export type Side = 'w' | 'b';

/** Один ход партии (в алгебраической нотации + FEN после хода). */
export interface MoveRecord {
  ply: number; // 1-based
  san: string;
  side: Side;
  from: Square;
  to: Square;
  fenAfter: string;
  captured?: 'p' | 'n' | 'b' | 'r' | 'q';
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface ClockState {
  baseSec: number;
  incSec: number;
  whiteMs: number;
  blackMs: number;
  running: Side | null;
  lastTickAt: number | null;
}

interface GameStoreState {
  mode: GameMode;
  timeControl: TimeControl;
  active: boolean;
  outcome: GameOutcome | null;
  initialFen: string;
  chess: Chess | null; // авторитетная позиция (живая)
  history: MoveRecord[];
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  orientation: PieceColor;
  autoFlip: boolean;
  clock: ClockState;
  drawOfferBy: Side | null;
  /** Конфигурация бота (режим «против компьютера») */
  bot: { level: number; color: Side } | null;
  /** Бот обдумывает ход */
  botThinking: boolean;
  /** Просматриваемый полуход: 0 = начальная позиция, k = после k-го хода, history.length = «живая» */
  viewPly: number;

  startGame: (
    mode: GameMode,
    tc: TimeControl,
    opts?: { orientation?: PieceColor; bot?: { level: number; color: Side } },
  ) => void;
  makeMove: (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => boolean;
  navigate: (delta: number) => void;
  navigateTo: (ply: number) => void;
  flipBoard: () => void;
  toggleAutoFlip: () => void;
  resign: (side: Side) => void;
  offerDraw: (side: Side) => void;
  answerDraw: (accept: boolean) => void;
  tickClock: (now: number) => void;
  resetGame: () => void;
}

function sideToColor(side: Side): PieceColor {
  return side === 'w' ? 'white' : 'black';
}

/** Клетка короля, стоящего под шахом (или null). */
function kingInCheckSquare(chess: Chess): Square | null {
  if (!chess.isCheck()) return null;
  const turn = chess.turn();
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === turn) return cell.square;
    }
  }
  return null;
}

/** Есть ли у стороны какая-либо фигура, кроме короля (грубая проверка на возможность мата). */
function hasMatingMaterial(chess: Chess, side: Side): boolean {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.color === side && cell.type !== 'k') return true;
    }
  }
  return false;
}

/** chess.js возвращает широкие типы PieceSymbol — сужаем до реальных значений. */
function narrowCaptured(p: string | undefined): MoveRecord['captured'] {
  return p === 'p' || p === 'n' || p === 'b' || p === 'r' || p === 'q' ? p : undefined;
}

function narrowPromotion(p: string | undefined): MoveRecord['promotion'] {
  return p === 'q' || p === 'r' || p === 'b' || p === 'n' ? p : undefined;
}

export const useGameStore = create<GameStoreState>()((set, get) => ({
  mode: 'local',
  timeControl: TIME_CONTROLS[0],
  active: false,
  outcome: null,
  initialFen: new Chess().fen(),
  chess: null,
  history: [],
  lastMove: null,
  checkSquare: null,
  orientation: 'white',
  autoFlip: true,
  clock: { baseSec: 180, incSec: 0, whiteMs: 180_000, blackMs: 180_000, running: null, lastTickAt: null },
  drawOfferBy: null,
  bot: null,
  botThinking: false,
  viewPly: 0,

  startGame: (mode, tc, opts) => {
    const prev = get();
    // Реванш в режиме бота сохраняет уровень и цвет компьютера
    const bot = mode === 'bot' ? (opts?.bot ?? prev.bot ?? { level: 5, color: 'b' as Side }) : null;
    const orientation =
      opts?.orientation ?? (mode === 'bot' && prev.bot ? prev.orientation : 'white');
    const chess = new Chess();
    set({
      mode,
      timeControl: tc,
      active: true,
      outcome: null,
      initialFen: chess.fen(),
      chess,
      history: [],
      lastMove: null,
      checkSquare: null,
      orientation,
      clock: {
        baseSec: tc.baseSec,
        incSec: tc.incSec,
        whiteMs: tc.baseSec * 1000,
        blackMs: tc.baseSec * 1000,
        running: 'w',
        lastTickAt: Date.now(),
      },
      drawOfferBy: null,
      viewPly: 0,
      bot,
      botThinking: false,
    });
  },

  makeMove: (from, to, promotion) => {
    const s = get();
    if (!s.active || !s.chess) return false;

    let mv: Move;
    try {
      mv = s.chess.move({ from, to, promotion });
    } catch {
      return false; // недопустимый ход — chess.js сам валидирует правила
    }

    const incMs = s.clock.incSec * 1000;
    const now = Date.now();
    const rec: MoveRecord = {
      ply: s.history.length + 1,
      san: mv.san,
      side: mv.color,
      from: mv.from,
      to: mv.to,
      fenAfter: s.chess.fen(),
      captured: narrowCaptured(mv.captured),
      promotion: narrowPromotion(mv.promotion),
    };
    const whiteMs = (mv.color === 'w' ? s.clock.whiteMs + incMs : s.clock.whiteMs);
    const blackMs = (mv.color === 'b' ? s.clock.blackMs + incMs : s.clock.blackMs);
    const nextCheck = kingInCheckSquare(s.chess);

    // Условия окончания партии
    let outcome: GameOutcome | null = null;
    if (s.chess.isCheckmate()) {
      outcome = { result: mv.color === 'w' ? '1-0' : '0-1', reason: 'checkmate', winner: sideToColor(mv.color) };
    } else if (s.chess.isStalemate()) {
      outcome = { result: '1/2-1/2', reason: 'stalemate', winner: null };
    } else if (s.chess.isInsufficientMaterial()) {
      outcome = { result: '1/2-1/2', reason: 'insufficient-material', winner: null };
    } else if (s.chess.isThreefoldRepetition()) {
      outcome = { result: '1/2-1/2', reason: 'threefold-repetition', winner: null };
    } else if (s.chess.isDraw()) {
      outcome = { result: '1/2-1/2', reason: 'fifty-move-rule', winner: null };
    }

    set({
      history: [...s.history, rec],
      lastMove: { from: mv.from, to: mv.to },
      checkSquare: nextCheck,
      clock: {
        ...s.clock,
        whiteMs,
        blackMs,
        running: outcome ? null : mv.color === 'w' ? 'b' : 'w',
        lastTickAt: now,
      },
      // Если пользователь смотрел «живую» позицию — следуем за партией, иначе не трогаем просмотр
      viewPly: s.viewPly === s.history.length ? s.history.length + 1 : s.viewPly,
      orientation:
        s.autoFlip && s.mode === 'local' ? (mv.color === 'w' ? 'black' : 'white') : s.orientation,
      active: !outcome,
      outcome,
      drawOfferBy: null,
    });

    // Звуковые эффекты
    if (outcome) playSound('game-end');
    else if (nextCheck) playSound('check');
    else playSound(mv.captured ? 'capture' : 'move');

    return true;
  },

  navigate: (delta) => {
    const s = get();
    set({ viewPly: Math.min(Math.max(s.viewPly + delta, 0), s.history.length) });
  },

  navigateTo: (ply) => {
    const s = get();
    set({ viewPly: Math.min(Math.max(ply, 0), s.history.length) });
  },

  flipBoard: () => {
    set((s) => ({ orientation: s.orientation === 'white' ? 'black' : 'white' }));
  },

  toggleAutoFlip: () => {
    set((s) => ({ autoFlip: !s.autoFlip }));
  },

  resign: (side) => {
    const s = get();
    if (!s.active) return;
    set({
      active: false,
      outcome: {
        result: side === 'w' ? '0-1' : '1-0',
        reason: 'resignation',
        winner: side === 'w' ? 'black' : 'white',
      },
      clock: { ...s.clock, running: null, lastTickAt: null },
    });
    playSound('game-end');
  },

  offerDraw: (side) => {
    const s = get();
    if (!s.active || s.drawOfferBy) return;
    set({ drawOfferBy: side });
    playSound('notify');
  },

  answerDraw: (accept) => {
    const s = get();
    if (!s.drawOfferBy) return;
    if (accept) {
      set({
        active: false,
        drawOfferBy: null,
        outcome: { result: '1/2-1/2', reason: 'draw-agreed', winner: null },
        clock: { ...s.clock, running: null, lastTickAt: null },
      });
      playSound('game-end');
    } else {
      set({ drawOfferBy: null });
    }
  },

  tickClock: (now) => {
    const s = get();
    if (!s.active || !s.clock.running || s.clock.lastTickAt === null) return;
    const side = s.clock.running;
    const key = side === 'w' ? 'whiteMs' : 'blackMs';
    const elapsed = now - s.clock.lastTickAt;
    const remaining = s.clock[key] - elapsed;
    if (remaining > 0) {
      set({ clock: { ...s.clock, [key]: remaining, lastTickAt: now } });
      return;
    }
    // Флаг: время истекло
    const winner = side === 'w' ? 'b' : 'w';
    const canWin = s.chess ? hasMatingMaterial(s.chess, winner) : true;
    set({
      active: false,
      outcome: canWin
        ? { result: side === 'w' ? '0-1' : '1-0', reason: 'timeout', winner: sideToColor(winner) }
        : { result: '1/2-1/2', reason: 'timeout-insufficient-material', winner: null },
      clock: { ...s.clock, [key]: 0, running: null, lastTickAt: null },
    });
    playSound('game-end');
  },

  resetGame: () => {
    // Возврат к экрану настроек: партия сброшена, конфигурация бота сохранена
    set((s) => ({
      active: false,
      outcome: null,
      chess: null,
      history: [],
      lastMove: null,
      checkSquare: null,
      viewPly: 0,
      drawOfferBy: null,
      botThinking: false,
      clock: { ...s.clock, running: null, lastTickAt: null },
    }));
  },
}));

/** FEN просматриваемой позиции (для доски). */
export function selectViewFen(s: GameStoreState): string {
  return s.viewPly === 0 ? s.initialFen : s.history[s.viewPly - 1].fenAfter;
}
