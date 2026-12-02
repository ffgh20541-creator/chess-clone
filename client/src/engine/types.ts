/** Общий интерфейс шахматного движка (Stockfish WASM или встроенный резервный). */
export interface EngineMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface EngineMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

/** Кандидат из MultiPV: индекс и оценка (cp от точки зрения ходящей стороны). */
export interface EngineCandidate {
  multipv: number;
  cp: number;
  move: string; // UCI, например e2e4
}

/** Результат поиска: лучший ход + кандидаты (для стиля тренера). */
export interface EngineMoveResult {
  best: EngineMove | null;
  candidates: EngineCandidate[];
}

export interface BotEngine {
  readonly name: string;
  /** Лучший ход для позиции (FEN) на заданном уровне 1–10. */
  bestMove(fen: string, level: number, multiPv?: number): Promise<EngineMoveResult>;
  /** Оценка позиции в сантипешках от точки зрения белых. */
  evaluate(fen: string, depth?: number): Promise<number>;
  destroy(): void;
}

/** Сужает PieceSymbol из chess.js до реальных фигур превращения. */
export function toEnginePromotion(p: string | undefined): EngineMove['promotion'] {
  return p === 'q' || p === 'r' || p === 'b' || p === 'n' ? p : undefined;
}
