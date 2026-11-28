import { Link, useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import type { GameEndReason } from '../../types';
import { Modal } from '../ui/Modal';

const REASON_TITLES: Record<GameEndReason, string> = {
  checkmate: 'Мат',
  resignation: 'Сдача',
  timeout: 'Время истекло',
  'timeout-insufficient-material': 'Время истекло — у соперника нет материала для мата',
  'draw-agreed': 'Ничья по соглашению сторон',
  stalemate: 'Пат',
  'insufficient-material': 'Недостаточно материала для мата',
  'threefold-repetition': 'Троекратное повторение позиции',
  'fifty-move-rule': 'Правило 50 ходов',
  abandoned: 'Партия покинута',
};

/** Итоговое окно: счёт, причина, новая партия или разбор. */
export function ResultModal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const outcome = useGameStore((s) => s.outcome);
  const mode = useGameStore((s) => s.mode);
  const timeControl = useGameStore((s) => s.timeControl);
  const ratingDelta = useGameStore((s) => s.ratingDelta);
  const chess = useGameStore((s) => s.chess);
  const startGame = useGameStore((s) => s.startGame);
  const resetGame = useGameStore((s) => s.resetGame);

  if (!outcome) return null;

  const title =
    outcome.winner === 'white'
      ? 'Белые победили!'
      : outcome.winner === 'black'
        ? 'Черные победили!'
        : 'Ничья';
  const score =
    outcome.result === '1-0' ? '1 – 0' : outcome.result === '0-1' ? '0 – 1' : '½ – ½';

  const openAnalysis = () => {
    const pgn = chess?.pgn() ?? '';
    navigate('/analysis', { state: { pgn } });
  };

  return (
    <Modal onClose={onClose}>
      <div className="text-center">
        <div className="font-clock text-3xl font-bold text-accent">{score}</div>
        <h2 className="mt-2 text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-ink-dim">{REASON_TITLES[outcome.reason]}</p>
        {mode === 'online' && ratingDelta != null && (
          <p className="mt-2 text-sm font-semibold">
            Рейтинг: <span className={ratingDelta >= 0 ? 'text-accent' : 'text-danger'}>
              {ratingDelta > 0 ? `+${ratingDelta}` : ratingDelta}
            </span>
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              if (mode === 'online') resetGame();
              else startGame(mode, timeControl);
            }}
            className="rounded bg-accent px-4 py-2.5 text-sm font-bold text-shell transition hover:bg-accent-strong"
          >
            Новая партия
          </button>
          <button
            type="button"
            onClick={openAnalysis}
            className="rounded bg-raised px-4 py-2.5 text-sm font-semibold transition hover:bg-edge"
          >
            Анализ партии
          </button>
          {mode === 'bot' && (
            <button
              type="button"
              onClick={() => {
                resetGame();
                onClose();
              }}
              className="rounded bg-raised px-4 py-2.5 text-sm font-semibold transition hover:bg-edge"
            >
              Изменить настройки
            </button>
          )}
          <Link
            to="/"
            className="rounded px-4 py-2.5 text-sm font-semibold text-ink-dim transition hover:text-ink"
          >
            На главную
          </Link>
        </div>
      </div>
    </Modal>
  );
}
