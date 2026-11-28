import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { todayStr, useSettingsStore } from '../../store/settingsStore';

const TASK_META: { key: 'playGame' | 'playBot' | 'winGame' | 'solvePuzzle'; icon: string; label: string; to: string }[] = [
  { key: 'playGame', icon: '♟', label: 'Сыграть партию', to: '/play/online' },
  { key: 'playBot', icon: '🤖', label: 'Партия против компьютера', to: '/play/bot' },
  { key: 'winGame', icon: '🏆', label: 'Выиграть партию', to: '/play/online' },
  { key: 'solvePuzzle', icon: '🧩', label: 'Решить задачу дня', to: '/daily' },
];

/** Панель ежедневных задач (как «миссии» на Chess.com). */
export function DailyTasks() {
  const tasks = useSettingsStore((s) => s.dailyTasks);
  const streak = useSettingsStore((s) => s.streak);
  const touchDaily = useSettingsStore((s) => s.touchDaily);

  useEffect(() => {
    touchDaily();
  }, [touchDaily]);

  const done = Object.values(tasks).filter(Boolean).length;
  const allDone = done === TASK_META.length;

  return (
    <div className="rounded-lg border border-edge bg-panel p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink-dim">Задачи дня</h2>
        <span className="text-sm font-bold" title="Серия дней с полностью закрытыми задачами">
          {streak > 0 && `🔥 ${streak}`}
        </span>
      </div>
      <div className="mt-1 text-xs text-ink-dim">{todayStr()}</div>

      <ul className="mt-3 flex flex-col gap-1.5">
        {TASK_META.map((t) => {
          const isDone = tasks[t.key];
          return (
            <li key={t.key}>
              <Link
                to={t.to}
                className={`flex items-center gap-3 rounded px-2 py-1.5 text-sm transition hover:bg-panel-deep ${
                  isDone ? 'text-accent' : 'text-ink'
                }`}
              >
                <span className="w-5 text-center">{isDone ? '✓' : t.icon}</span>
                <span className={isDone ? 'line-through decoration-accent/50' : ''}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 text-center">
        {allDone ? (
          <span className="text-sm font-bold text-accent">Все задачи выполнены! 🎉</span>
        ) : (
          <span className="text-xs text-ink-dim">
            Выполнено {done} из {TASK_META.length}
          </span>
        )}
      </div>
    </div>
  );
}
