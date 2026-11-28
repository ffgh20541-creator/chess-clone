import { useEffect, useState } from 'react';
import { ChessBoard } from '../components/board/ChessBoard';
import { GameControls } from '../components/game/GameControls';
import { LocalSetup } from '../components/game/LocalSetup';
import { MoveList } from '../components/game/MoveList';
import { PlayerCard } from '../components/game/PlayerCard';
import { ResultModal } from '../components/game/ResultModal';
import { useGameClock } from '../hooks/useGameClock';
import { useGameStore } from '../store/gameStore';

/**
 * Экран партии (в стиле Chess.com): доска слева, панель справа.
 * Шаг 2 — локальный режим (Pass & Play); бот и онлайн подключатся к этому же экрану.
 */
export function GamePage() {
  useGameClock();

  const active = useGameStore((s) => s.active);
  const history = useGameStore((s) => s.history);
  const orientation = useGameStore((s) => s.orientation);
  const outcome = useGameStore((s) => s.outcome);
  const navigate = useGameStore((s) => s.navigate);
  const navigateTo = useGameStore((s) => s.navigateTo);

  const [resultDismissed, setResultDismissed] = useState(false);

  // Новая партия снова показывает окно результата
  useEffect(() => {
    if (!outcome) setResultDismissed(false);
  }, [outcome]);

  // Навигация по истории ходов стрелками клавиатуры
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') navigate(-1);
      else if (e.key === 'ArrowRight') navigate(1);
      else if (e.key === 'ArrowUp') navigateTo(0);
      else if (e.key === 'ArrowDown') navigateTo(useGameStore.getState().history.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, navigateTo]);

  // Партия ещё не начата — показываем выбор контроля времени
  if (!active && history.length === 0 && !outcome) {
    return <LocalSetup />;
  }

  const topSide = orientation === 'white' ? 'b' : 'w';
  const bottomSide = orientation === 'white' ? 'w' : 'b';
  const nameOf = (side: 'w' | 'b') => (side === 'w' ? 'Белые' : 'Черные');

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 p-4 lg:h-[calc(100dvh-56px)] lg:flex-row lg:p-6">
      <div className="flex min-w-0 flex-1 items-center justify-center">
        <ChessBoard />
      </div>
      <aside className="flex w-full flex-col gap-3 lg:w-[360px] lg:shrink-0">
        <PlayerCard side={topSide} name={nameOf(topSide)} />
        <MoveList />
        <PlayerCard side={bottomSide} name={nameOf(bottomSide)} />
        <GameControls />
      </aside>
      {outcome && !resultDismissed && <ResultModal onClose={() => setResultDismissed(true)} />}
    </div>
  );
}
