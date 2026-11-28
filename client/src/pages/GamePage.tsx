import { useEffect, useState } from 'react';
import { ChessBoard } from '../components/board/ChessBoard';
import { BotSetup } from '../components/game/BotSetup';
import { GameControls } from '../components/game/GameControls';
import { LocalSetup } from '../components/game/LocalSetup';
import { MoveList } from '../components/game/MoveList';
import { PlayerCard } from '../components/game/PlayerCard';
import { ResultModal } from '../components/game/ResultModal';
import { useEngineGame } from '../hooks/useEngineGame';
import { useGameClock } from '../hooks/useGameClock';
import { useGameStore, type Side } from '../store/gameStore';

interface GamePageProps {
  /** Какой экран настроек показывать до начала партии. */
  setup: 'local' | 'bot';
}

/**
 * Экран партии (в стиле Chess.com): доска слева, панель справа.
 * Локальный режим — Шаг 2, игра против компьютера — Шаг 3, онлайн — Шаг 4.
 */
export function GamePage({ setup }: GamePageProps) {
  useGameClock();
  useEngineGame();

  const active = useGameStore((s) => s.active);
  const mode = useGameStore((s) => s.mode);
  const history = useGameStore((s) => s.history);
  const orientation = useGameStore((s) => s.orientation);
  const outcome = useGameStore((s) => s.outcome);
  const bot = useGameStore((s) => s.bot);
  const botThinking = useGameStore((s) => s.botThinking);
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

  // Партия не начата (или игрок выбрал другой режим) — показываем настройки
  const desiredMode = setup === 'bot' ? 'bot' : 'local';
  if (!active && (mode !== desiredMode || history.length === 0)) {
    return setup === 'bot' ? <BotSetup /> : <LocalSetup />;
  }

  const topSide: Side = orientation === 'white' ? 'b' : 'w';
  const bottomSide: Side = orientation === 'white' ? 'w' : 'b';
  const nameOf = (side: Side): string => {
    if (mode === 'bot' && bot) {
      return side === bot.color ? `Компьютер · ур. ${bot.level}` : 'Вы';
    }
    return side === 'w' ? 'Белые' : 'Черные';
  };
  const isBotThinking = (side: Side): boolean =>
    mode === 'bot' && bot !== null && botThinking && side === bot.color;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 p-4 lg:h-[calc(100dvh-56px)] lg:flex-row lg:p-6">
      <div className="flex min-w-0 flex-1 items-center justify-center">
        <ChessBoard />
      </div>
      <aside className="flex w-full flex-col gap-3 lg:w-[360px] lg:shrink-0">
        <PlayerCard
          side={topSide}
          name={nameOf(topSide)}
          thinking={isBotThinking(topSide)}
        />
        <MoveList />
        <PlayerCard
          side={bottomSide}
          name={nameOf(bottomSide)}
          thinking={isBotThinking(bottomSide)}
        />
        <GameControls />
      </aside>
      {outcome && !resultDismissed && <ResultModal onClose={() => setResultDismissed(true)} />}
    </div>
  );
}
