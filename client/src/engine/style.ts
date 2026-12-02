import { Chess } from 'chess.js';
import type { CoachStyle } from '../data/coaches';
import type { EngineCandidate, EngineMove, EngineMoveResult } from './types';

function isCapture(fen: string, uci: string): boolean {
  const chess = new Chess(fen);
  return Boolean(
    chess.moves({ verbose: true }).find((m) => m.from + m.to === uci)?.captured,
  );
}

function givesCheck(fen: string, uci: string): boolean {
  const chess = new Chess(fen);
  try {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] as never });
    return chess.isCheck();
  } catch {
    return false;
  }
}

function toEngineMove(uci: string): EngineMove {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length === 5 ? (uci[4] as 'q' | 'r' | 'b' | 'n') : undefined,
  };
}

/**
 * Стиль тренера выбирает ход среди близких по силе кандидатов (MultiPV).
 * Оценки candidates — от точки зрения ходящей стороны (бота).
 */
export function pickStyledMove(
  result: EngineMoveResult,
  style: CoachStyle,
  fen: string,
): EngineMove | null {
  const { best, candidates } = result;
  if (!best || style === 'solid' || candidates.length < 2) return best;

  const bestCp = candidates[0].cp;
  const within = (c: EngineCandidate, margin: number) => bestCp - c.cp <= margin;

  if (style === 'aggressive') {
    const attack = candidates.find(
      (c) => within(c, 45) && (isCapture(fen, c.move) || givesCheck(fen, c.move)),
    );
    return attack ? toEngineMove(attack.move) : best;
  }

  if (style === 'tricky') {
    // нестандартные ходы: берём самый «дальний» из почти равных
    const near = candidates.filter((c) => within(c, 60));
    const offbeat = near.length > 1 ? near[near.length - 1] : null;
    return offbeat ? toEngineMove(offbeat.move) : best;
  }

  if (style === 'defensive') {
    const quiet = candidates.find((c) => within(c, 30) && !isCapture(fen, c.move));
    return quiet ? toEngineMove(quiet.move) : best;
  }

  return best;
}
