import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DAILY_PUZZLES, LESSONS } from '../data/lessons';
import { useSettingsStore } from '../store/settingsStore';

/** Каталог уроков с прогрессом + карточка задачи дня. */
export function LessonsPage() {
  const completed = useSettingsStore((s) => s.completedLessons);
  const touchDaily = useSettingsStore((s) => s.touchDaily);
  useEffect(() => {
    touchDaily();
  }, [touchDaily]);

  const progress = Math.round((completed.length / LESSONS.length) * 100);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Уроки шахмат</h1>
        <span className="text-sm text-ink-dim">
          Пройдено {completed.length} из {LESSONS.length} · {progress}%
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-panel-deep">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${Math.max(progress, 3)}%` }}
        />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {LESSONS.map((lesson, idx) => {
          const isDone = completed.includes(lesson.id);
          return (
            <Link
              key={lesson.id}
              to={`/lessons/${lesson.id}`}
              className={`flex items-center gap-4 rounded-lg border p-4 transition hover:border-accent ${
                isDone ? 'border-accent/40 bg-accent/10' : 'border-edge bg-panel'
              }`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-raised text-2xl">
                {lesson.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-bold">
                  {idx + 1}. {lesson.title}
                  {isDone && <span className="text-accent">✓</span>}
                </div>
                <div className="mt-0.5 truncate text-sm text-ink-dim">{lesson.description}</div>
                <div className="mt-1 text-xs text-ink-dim">{lesson.level}</div>
              </div>
              <span className="shrink-0 text-ink-dim">→</span>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 rounded-lg border border-edge bg-panel p-4 text-center text-sm text-ink-dim">
        Новая задача появляется каждый день · в банке {DAILY_PUZZLES.length} позиций
      </div>
    </div>
  );
}
