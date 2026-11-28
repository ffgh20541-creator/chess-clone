import { useEffect, useRef } from 'react';
import type { Square } from 'chess.js';
import { getBotEngine } from '../engine';
import { useGameStore } from '../store/gameStore';

/**
 * Следит за партией против компьютера: когда наступает очередь бота,
 * запрашивает ход у движка и применяет его к позиции.
 */
export function useEngineGame() {
  const mode = useGameStore((s) => s.mode);
  const active = useGameStore((s) => s.active);
  const bot = useGameStore((s) => s.bot);
  const fen = useGameStore((s) => (s.chess ? s.chess.fen() : null));
  const turn = useGameStore((s) => (s.chess ? s.chess.turn() : null));
  const thinking = useRef(false);

  useEffect(() => {
    if (mode !== 'bot' || !active || !bot || !fen || !turn || turn !== bot.color) return;
    if (thinking.current) return;

    thinking.current = true;
    useGameStore.setState({ botThinking: true });

    let cancelled = false;
    void (async () => {
      try {
        const engine = await getBotEngine();
        const move = await engine.bestMove(fen, bot.level);
        const s = useGameStore.getState();
        if (!cancelled && s.active && move && s.chess && s.chess.turn() === bot.color) {
          s.makeMove(move.from as Square, move.to as Square, move.promotion);
        }
      } catch (err) {
        console.error('Движок не смог найти ход:', err);
      } finally {
        if (!cancelled) {
          thinking.current = false;
          useGameStore.setState({ botThinking: false });
        }
      }
    })();

    return () => {
      cancelled = true;
      thinking.current = false;
    };
  }, [mode, active, bot, fen, turn]);
}
