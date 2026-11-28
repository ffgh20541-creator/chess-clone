import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LessonBoard } from '../components/lesson/LessonBoard';
import { checkLessonMove, puzzleOfDay } from '../data/lessons';
import { playSound } from '../lib/sound';
import { todayStr, useSettingsStore } from '../store/settingsStore';

/** Задача дня: детерминированная по дате, решается один раз в сутки. */
export function PuzzlePage() {
  const today = todayStr();
  const puzzle = puzzleOfDay(today);

  const dailyPuzzleDate = useSettingsStore((s) => s.dailyPuzzleDate);
  const dailyPuzzleSolved = useSettingsStore((s) => s.dailyPuzzleSolved);
  const solveDailyPuzzle = useSettingsStore((s) => s.solveDailyPuzzle);
  const touchDaily = useSettingsStore((s) => s.touchDaily);

  const [state, setState] = useState<'idle' | 'wrong' | 'solved'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [solutionSan, setSolutionSan] = useState<string | null>(null);

  useEffect(() => {
    touchDaily();
  }, [touchDaily]);

  const alreadySolved = dailyPuzzleDate === today && dailyPuzzleSolved;
  const solved = state === 'solved' || alreadySolved;

  const onMove = (move: { from: string; to: string }): boolean => {
    if (solved) return false;
    const res = checkLessonMove(puzzle.fen, puzzle, move.from, move.to);
    if (!res.ok) {
      setState('wrong');
      return false;
    }
    setState('solved');
    setSolutionSan(res.san ?? null);
    solveDailyPuzzle();
    playSound('game-end');
    return true;
  };

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4 p-4 lg:flex-row lg:p-6">
      <div className="flex min-w-0 flex-1 items-center justify-center">
        <LessonBoard fen={puzzle.fen} interactive={!solved} onMove={onMove} />
      </div>

      <aside className="flex w-full flex-col gap-3 lg:w-[340px] lg:shrink-0">
        <div className="rounded-lg bg-panel px-4 py-3">
          <div className="text-xs font-bold uppercase tracking-wide text-accent">Задача дня</div>
          <h1 className="mt-1 text-lg font-bold">{puzzle.task}</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {today} · новая задача — каждый день.
          </p>
        </div>

        <div className="min-h-24 rounded-lg border border-edge bg-panel p-4 text-sm">
          {solved ? (
            <div>
              <p className="font-semibold text-accent">
                {alreadySolved && state !== 'solved' ? 'Задача уже решена сегодня ✓' : 'Решено!'}
                {solutionSan ? ` ${solutionSan}` : ` Решение: ${puzzle.solutionSan}`}
              </p>
              <p className="mt-1 text-ink-dim">Возвращайтесь завтра за новой позицией.</p>
            </div>
          ) : state === 'wrong' ? (
            <p className="font-semibold text-danger">Не тот ход — попробуйте ещё раз!</p>
          ) : (
            <p className="text-ink-dim">Белые начинают. Сделайте лучший ход.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {!solved && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="rounded bg-raised px-4 py-2 text-sm font-semibold transition hover:bg-edge"
            >
              {showHint ? 'Скрыть подсказку' : '💡 Подсказка'}
            </button>
          )}
          <Link
            to="/lessons"
            className="ml-auto rounded px-3 py-2 text-sm font-semibold text-ink-dim transition hover:text-ink"
          >
            Все уроки
          </Link>
        </div>

        {showHint && puzzle.hint && (
          <div className="rounded-lg border border-edge bg-panel-deep p-3 text-sm text-ink-dim">
            💡 {puzzle.hint}
          </div>
        )}
      </aside>
    </div>
  );
}
