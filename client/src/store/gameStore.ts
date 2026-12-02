import { Chess, type Move, type Square } from 'chess.js';
import { create } from 'zustand';
import { playSound } from '../lib/sound';
import { useSettingsStore } from '../store/settingsStore';
import { TIME_CONTROLS, type GameMode, type GameOutcome, type PieceColor, type TimeControl } from '../types';
import type { ChatMessagePayload, ClocksPayload, GameStartPayload, MovePayload, OutcomePayload, RatingPayload, Side } from '../types/online';

export type { Side };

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

/** Мост к онлайн-серверу (регистрируется хуком useOnlineGame). */
export interface OnlineBridge {
  sendMove(move: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }): void;
  resign(): void;
  offerDraw(): void;
  answerDraw(accept: boolean): void;
  sendChat(text: string): void;
  abort(): void;
  rematchOffer(): void;
  rematchAnswer(accept: boolean): void;
}

export interface OnlineInfo {
  roomId: string;
  mySide: Side;
  gameId: string | null;
  white: { name: string; rating: number | null };
  black: { name: string; rating: number | null };
  /** Ход, отправленный на сервер и ожидающий подтверждения (оптимистичный UX) */
  pendingMove: { from: Square; to: Square; promotion?: 'q' | 'r' | 'b' | 'n' } | null;
  /** Соперник предложил реванш */
  rematchOfferBy: Side | null;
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
  bot: { level: number; color: Side; coach?: string } | null;
  /** Бот обдумывает ход */
  botThinking: boolean;
  /** Онлайн-партия */
  online: OnlineInfo | null;
  onlineBridge: OnlineBridge | null;
  ratingDelta: number | null;
  onlineJoinError: string | null;
  chat: ChatMessagePayload[];
  /** Предход (онлайн): ход, который выполнится, когда придёт ваша очередь */
  premove: { from: Square; to: Square; promotion?: 'q' | 'r' | 'b' | 'n' } | null;
  /** Подсказка движка (стрелка + SAN) */
  hintMove: { from: Square; to: Square; san: string } | null;
  /** Просматриваемый полуход: 0 = начальная позиция, k = после k-го хода, history.length = «живая» */
  viewPly: number;

  startGame: (
    mode: GameMode,
    tc: TimeControl,
    opts?: { orientation?: PieceColor; bot?: { level: number; color: Side; coach?: string } },
  ) => void;
  makeMove: (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n', opts?: { remote?: boolean }) => boolean;
  navigate: (delta: number) => void;
  navigateTo: (ply: number) => void;
  flipBoard: () => void;
  toggleAutoFlip: () => void;
  resign: (side: Side) => void;
  offerDraw: (side: Side) => void;
  answerDraw: (accept: boolean) => void;
  tickClock: (now: number) => void;
  resetGame: () => void;

  // ── Онлайн ──────────────────────────────────────────────────────────────
  setOnlineBridge: (bridge: OnlineBridge | null) => void;
  startOnlineGame: (p: GameStartPayload) => void;
  applyOnlineClocks: (c: ClocksPayload) => void;
  endOnlineGame: (outcome: OutcomePayload, rating: RatingPayload | null) => void;
  setRemoteDrawOffer: (by: Side | null) => void;
  addChatMessage: (m: ChatMessagePayload) => void;
  setOnlineJoinError: (message: string | null) => void;
  setPremove: (m: { from: Square; to: Square; promotion?: 'q' | 'r' | 'b' | 'n' } | null) => void;
  setHintMove: (m: { from: Square; to: Square; san: string } | null) => void;
  setRemoteRematchOffer: (by: Side | null) => void;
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

/** MovePayload с сервера → MoveRecord стора. */
function toRecord(p: MovePayload, ply: number): MoveRecord {
  return {
    ply,
    san: p.san,
    side: p.color,
    from: p.from as Square,
    to: p.to as Square,
    fenAfter: p.fenAfter,
    captured: narrowCaptured(p.captured),
    promotion: narrowPromotion(p.promotion),
  };
}

/** OutcomePayload (reason — свободная строка) → типизированный GameOutcome стора. */
function toOutcome(p: OutcomePayload): GameOutcome {
  return { result: p.result, reason: p.reason as GameOutcome['reason'], winner: p.winner };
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
  online: null,
  onlineBridge: null,
  ratingDelta: null,
  onlineJoinError: null,
  chat: [],
  premove: null,
  hintMove: null,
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
      online: null,
      ratingDelta: null,
      chat: [],
    });

    // Ежедневные задачи
    useSettingsStore.getState().markDaily('playGame');
    if (mode === 'bot') useSettingsStore.getState().markDaily('playBot');
  },

  makeMove: (from, to, promotion, opts) => {
    const s = get();
    if (!s.active || !s.chess) return false;

    // Онлайн: ход применяется оптимистично и сразу уходит на сервер;
    // подтверждение (эхо) не применяет его повторно
    if (!opts?.remote && s.mode === 'online' && s.online) {
      if (s.chess.turn() !== s.online.mySide) return false;
      if (s.online.pendingMove) return false; // ждём подтверждения предыдущего
      const pending = { from, to, promotion };
      set({ online: { ...s.online, pendingMove: pending }, premove: null, hintMove: null });
      const applied = get().makeMove(from, to, promotion, { remote: true });
      if (!applied) {
        set({ online: { ...get().online!, pendingMove: null } });
        return false;
      }
      s.onlineBridge?.sendMove({ from, to, promotion });
      return true;
    }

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
        viewPly: s.viewPly === s.history.length ? s.history.length + 1 : s.viewPly,
      orientation:
        s.autoFlip && s.mode === 'local' ? (mv.color === 'w' ? 'black' : 'white') : s.orientation,
      active: !outcome,
      outcome,
      drawOfferBy: null,
      hintMove: null,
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
    if (s.mode === 'online') {
      s.onlineBridge?.resign();
      return;
    }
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
    if (s.mode === 'online') {
      s.onlineBridge?.offerDraw();
      set({ drawOfferBy: side }); // локально блокируем повторное предложение
      playSound('notify');
      return;
    }
    set({ drawOfferBy: side });
    playSound('notify');
  },

  answerDraw: (accept) => {
    const s = get();
    if (!s.drawOfferBy) return;
    if (s.mode === 'online') {
      s.onlineBridge?.answerDraw(accept);
      set({ drawOfferBy: null });
      return;
    }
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
    // Флаг: время истекло. В онлайн-режиме истину скажет сервер — ждём его события
    if (s.mode === 'online') {
      set({ clock: { ...s.clock, [key]: 0, lastTickAt: null } });
      return;
    }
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
      online: null,
      ratingDelta: null,
      chat: [],
      premove: null,
      hintMove: null,
      clock: { ...s.clock, running: null, lastTickAt: null },
    }));
  },

  // ── Онлайн ──────────────────────────────────────────────────────────────

  setOnlineBridge: (bridge) => {
    set({ onlineBridge: bridge });
  },

  startOnlineGame: (p) => {
    const chess = new Chess(p.fen);
    const history = p.history.map((m, i) => toRecord(m, i + 1));
    const lastRec = history[history.length - 1] ?? null;
    set({
      mode: 'online',
      active: p.status === 'active',
      outcome: p.outcome ? toOutcome(p.outcome) : null,
      initialFen: new Chess().fen(),
      chess,
      history,
      lastMove: lastRec ? { from: lastRec.from, to: lastRec.to } : null,
      checkSquare: kingInCheckSquare(chess),
      orientation: p.youAre === 'w' ? 'white' : 'black',
      autoFlip: false,
      timeControl: {
        id: `${p.timeControl.baseSec}+${p.timeControl.incSec}`,
        label: p.timeControlId,
        baseSec: p.timeControl.baseSec,
        incSec: p.timeControl.incSec,
        category: p.timeControl.baseSec <= 60 ? 'bullet' : p.timeControl.baseSec <= 300 ? 'blitz' : 'rapid',
      },
      clock: {
        baseSec: p.timeControl.baseSec,
        incSec: p.timeControl.incSec,
        whiteMs: p.clocks.whiteMs,
        blackMs: p.clocks.blackMs,
        running: p.status === 'active' ? p.clocks.running : null,
        lastTickAt: Date.now(),
      },
      drawOfferBy: p.drawOfferBy,
      viewPly: history.length,
      bot: null,
      botThinking: false,
      online: {
        roomId: p.roomId,
        mySide: p.youAre,
        gameId: p.gameId,
        white: { name: p.white.name, rating: p.white.rating },
        black: { name: p.black.name, rating: p.black.rating },
        pendingMove: null,
        rematchOfferBy: null,
      },
      ratingDelta: null,
      chat: [],
    });

    // Ежедневная задача «сыграть партию»
    useSettingsStore.getState().markDaily('playGame');
  },

  applyOnlineClocks: (c) => {
    const s = get();
    if (s.mode !== 'online') return;
    set({
      clock: {
        ...s.clock,
        whiteMs: c.whiteMs,
        blackMs: c.blackMs,
        running: s.active ? c.running : null,
        lastTickAt: Date.now(),
      },
    });
  },

  endOnlineGame: (outcome, rating) => {
    const s = get();
    const myDelta = s.online
      ? s.online.mySide === 'w'
        ? rating?.whiteDelta ?? null
        : rating?.blackDelta ?? null
      : null;
    set({
      active: false,
      outcome: toOutcome(outcome),
      drawOfferBy: null,
      ratingDelta: myDelta,
      online: s.online ? { ...s.online, pendingMove: null } : null,
      clock: { ...s.clock, running: null, lastTickAt: null },
    });
    playSound('game-end');
  },

  setRemoteDrawOffer: (by) => {
    set({ drawOfferBy: by });
  },

  addChatMessage: (m) => {
    set((s) => ({ chat: [...s.chat, m].slice(-100) }));
  },

  setOnlineJoinError: (message) => {
    set({ onlineJoinError: message });
  },

  setPremove: (m) => {
    set({ premove: m });
  },

  setHintMove: (m) => {
    set({ hintMove: m });
  },

  setRemoteRematchOffer: (by) => {
    set((s) => ({ online: s.online ? { ...s.online, rematchOfferBy: by } : null }));
  },
}));

/** FEN просматриваемой позиции (для доски). */
export function selectViewFen(s: GameStoreState): string {
  return s.viewPly === 0 ? s.initialFen : s.history[s.viewPly - 1].fenAfter;
}
