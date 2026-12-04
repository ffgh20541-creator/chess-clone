import { useEffect, useRef, useState } from 'react';
import { ChessBoard } from '../components/board/ChessBoard';
import { BotSetup } from '../components/game/BotSetup';
import { Chat } from '../components/game/Chat';
import { GameControls } from '../components/game/GameControls';
import { LocalSetup } from '../components/game/LocalSetup';
import { MoveList } from '../components/game/MoveList';
import { OnlineSetup } from '../components/game/OnlineSetup';
import { PlayerCard } from '../components/game/PlayerCard';
import { ResultModal } from '../components/game/ResultModal';
import { useEngineGame } from '../hooks/useEngineGame';
import { useGameClock } from '../hooks/useGameClock';
import { useOnlineGame } from '../hooks/useOnlineGame';
import { findCoach } from '../data/coaches';
import { useAuthStore } from '../store/authStore';
import { useGameStore, type Side } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';

export interface GamePageProps {
  /** Какой экран настроек показывать до начала партии. */
  setup: 'local' | 'bot' | 'online';
  /** Комната по ссылке (/game/:roomId). */
  roomId?: string;
}

/** Экран партии (в стиле Chess.com): доска слева, панель справа. */
export function GamePage({ setup, roomId }: GamePageProps) {
  useGameClock();
  useEngineGame();
  useOnlineGame(setup === 'online', roomId);

  const active = useGameStore((s) => s.active);
  const mode = useGameStore((s) => s.mode);
  const history = useGameStore((s) => s.history);
  const orientation = useGameStore((s) => s.orientation);
  const outcome = useGameStore((s) => s.outcome);
  const online = useGameStore((s) => s.online);
  const bot = useGameStore((s) => s.bot);
  const botThinking = useGameStore((s) => s.botThinking);
  const navigate = useGameStore((s) => s.navigate);
  const navigateTo = useGameStore((s) => s.navigateTo);
  const authUser = useAuthStore((s) => s.user);
  const localNames = useSettingsStore((s) => s.localNames);

  const [resultDismissed, setResultDismissed] = useState(false);
  const winMarked = useRef(false);

  // Новая партия снова показывает окно результата
  useEffect(() => {
    if (!outcome) {
      setResultDismissed(false);
      winMarked.current = false;
    }
  }, [outcome]);

  // Ежедневная задача «выиграть партию»
  useEffect(() => {
    if (!outcome || winMarked.current) return;
    winMarked.current = true;
    const humanWon =
      mode === 'online'
        ? online != null &&
          ((outcome.winner === 'white' && online.mySide === 'w') ||
            (outcome.winner === 'black' && online.mySide === 'b'))
        : mode === 'bot'
          ? bot != null &&
            ((outcome.winner === 'white' && bot.color === 'b') ||
              (outcome.winner === 'black' && bot.color === 'w'))
          : outcome.winner !== null;
    if (humanWon) useSettingsStore.getState().markDaily('winGame');
  }, [outcome, mode, online, bot]);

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

  // Партия не начата (или выбран другой режим) — показываем настройки.
  // Если партия уже завершена (outcome) — показываем доску и окно результата.
  const desiredMode = setup;
  if (!active && !outcome && (mode !== desiredMode || history.length === 0)) {
    if (setup === 'bot') return <BotSetup />;
    if (setup === 'online') return <OnlineSetup />;
    return <LocalSetup />;
  }

  const topSide: Side = orientation === 'white' ? 'b' : 'w';
  const bottomSide: Side = orientation === 'white' ? 'w' : 'b';

  const nameOf = (side: Side): string => {
    if (mode === 'online' && online) {
      const isMe = side === online.mySide;
      if (isMe) return authUser ? authUser.username : 'Вы';
      const opp = side === 'w' ? online.white : online.black;
      return opp.rating != null ? `${opp.name} (${opp.rating})` : opp.name;
    }
    if (mode === 'bot' && bot) {
      const coach = findCoach(bot.coach);
      return side === bot.color
        ? coach
          ? `${coach.name} ${coach.title} · ур. ${bot.level}`
          : `Компьютер · ур. ${bot.level}`
        : 'Вы';
    }
    if (mode === 'local') {
      return side === 'w'
        ? localNames.white.trim() || 'Белые'
        : localNames.black.trim() || 'Черные';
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
          avatarImg={mode === 'bot' && bot && topSide === bot.color ? findCoach(bot.coach)?.img : undefined}
          avatar={mode === 'bot' && bot && topSide === bot.color ? findCoach(bot.coach)?.icon : undefined}
          subtitle={mode === 'bot' && bot && topSide === bot.color ? findCoach(bot.coach)?.quote : undefined}
        />
        <MoveList />
        <PlayerCard
          side={bottomSide}
          name={nameOf(bottomSide)}
          thinking={isBotThinking(bottomSide)}
        />
        {mode === 'online' && <Chat />}
        <GameControls />
      </aside>
      {outcome && !resultDismissed && <ResultModal onClose={() => setResultDismissed(true)} />}
    </div>
  );
}
