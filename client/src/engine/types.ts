/** Общий интерфейс шахматного движка (Stockfish WASM или встроенный резервный). */
export interface EngineMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface BotEngine {
  readonly name: string;
  /** Лучший ход для позиции (FEN) на заданном уровне 1–10. */
  bestMove(fen: string, level: number): Promise<EngineMove | null>;
  /** Оценка позиции в сантипешках от точки зрения белых. */
  evaluate(fen: string, depth?: number): Promise<number>;
  destroy(): void;
}

/** Сужает PieceSymbol из chess.js до реальных фигур превращения. */
export function toEnginePromotion(p: string | undefined): EngineMove['promotion'] {
  return p === 'q' || p === 'r' || p === 'b' || p === 'n' ? p : undefined;
}
