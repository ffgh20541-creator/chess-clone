import { Chess } from 'chess.js';
import { toEnginePromotion, type BotEngine, type EngineMove, type EngineMoveResult } from './types';

/** Резервный движок (минимакс + альфа-бета), если Stockfish WASM не загрузился. */

const VALUES: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function materialScore(chess: Chess): number {
  let score = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) score += (cell.color === 'w' ? 1 : -1) * VALUES[cell.type];
    }
  }
  return score; // с точки зрения белых
}

const DEPTH_BY_LEVEL: Record<number, number> = {
  1: 0, // почти случайно
  2: 1,
  3: 1,
  4: 2,
  5: 2,
  6: 2,
  7: 2,
  8: 3,
  9: 3,
  10: 3,
};

function minimax(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -100000 + depth : 100000 - depth;
  if (chess.isDraw() || depth === 0) return materialScore(chess);

  const maximizing = chess.turn() === 'w';
  let best = maximizing ? -Infinity : Infinity;
  for (const mv of chess.moves({ verbose: true })) {
    chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
    const score = minimax(chess, depth - 1, alpha, beta);
    chess.undo();
    if (maximizing) {
      if (score > best) best = score;
      if (score > alpha) alpha = score;
    } else {
      if (score < best) best = score;
      if (score < beta) beta = score;
    }
    if (beta <= alpha) break;
  }
  return best;
}

export class FallbackEngine implements BotEngine {
  readonly name = 'Встроенный движок (минимакс)';

  async bestMove(fen: string, level: number): Promise<EngineMoveResult> {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) return { best: null, candidates: [] };

    const depth = DEPTH_BY_LEVEL[level] ?? 2;

    // Слабые уровни: почти случайные ходы с предпочтением взятий
    if (depth === 0) {
      const scored = moves.map((m) => ({
        m,
        s: (m.captured ? VALUES[m.captured] : 0) + Math.random() * 50,
      }));
      scored.sort((a, b) => b.s - a.s);
      const pick = scored[0].m;
      return {
        best: { from: pick.from, to: pick.to, promotion: toEnginePromotion(pick.promotion) },
        candidates: [],
      };
    }

    const maximizing = chess.turn() === 'w';
    let bestScore = maximizing ? -Infinity : Infinity;
    let best: EngineMove | null = null;
    for (const mv of moves) {
      chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
      const score = minimax(chess, depth - 1, -Infinity, Infinity);
      chess.undo();
      const better = maximizing ? score > bestScore : score < bestScore;
      if (better || best === null) {
        bestScore = score;
        best = { from: mv.from, to: mv.to, promotion: toEnginePromotion(mv.promotion) };
      }
    }
    return { best, candidates: [] };
  }

  async evaluate(fen: string): Promise<number> {
    try {
      return materialScore(new Chess(fen));
    } catch {
      return 0;
    }
  }

  destroy(): void {
    /* нечего освобождать */
  }
}
