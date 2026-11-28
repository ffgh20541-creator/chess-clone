import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LessonBoard } from '../components/lesson/LessonBoard';
import { LESSONS, checkLessonMove, findLesson } from '../data/lessons';
import { playSound } from '../lib/sound';
import { useSettingsStore } from '../store/settingsStore';

type Feedback = 'none' | 'wrong' | 'solved';

/** Прохождение урока: демонстрации и интерактивные задачи с проверкой. */
export function LessonViewPage() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const lesson = findLesson(lessonId);

  const completed = useSettingsStore((s) => s.completedLessons);
  const completeLesson = useSettingsStore((s) => s.completeLesson);

  const [stepIdx, setStepIdx] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>('none');
  const [showHint, setShowHint] = useState(false);
  const [lastSan, setLastSan] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  // сброс при смене урока
  useEffect(() => {
    setStepIdx(0);
    setFeedback('none');
    setShowHint(false);
    setLastSan(null);
    setFinished(false);
  }, [lessonId]);

  const nextLesson = useMemo(() => {
    if (!lesson) return null;
    const idx = LESSONS.findIndex((l) => l.id === lesson.id);
    return idx >= 0 && idx + 1 < LESSONS.length ? LESSONS[idx + 1] : null;
  }, [lesson]);

  if (!lesson) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-ink-dim">
        Урок не найден. <Link to="/lessons" className="text-accent hover:underline">К списку</Link>
      </div>
    );
  }

  const step = lesson.steps[Math.min(stepIdx, lesson.steps.length - 1)];
  const isLast = stepIdx === lesson.steps.length - 1;

  const onMove = (move: { from: string; to: string }): boolean => {
    if (step.kind !== 'puzzle' || feedback === 'solved') return false;
    const res = checkLessonMove(step.fen, step, move.from, move.to);
    if (!res.ok) {
      setFeedback('wrong');
      return false;
    }
    setFeedback('solved');
    setLastSan(res.san ?? null);
    playSound('move');
    return true;
  };

  const goNext = () => {
    if (isLast) {
      completeLesson(lesson.id);
      playSound('game-end');
      setFinished(true);
      return;
    }
    setStepIdx(stepIdx + 1);
    setFeedback('none');
    setShowHint(false);
    setLastSan(null);
  };

  if (finished) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-lg border border-accent/40 bg-accent/10 p-8">
          <div className="text-5xl">🏆</div>
          <h1 className="mt-4 text-xl font-bold">Урок «{lesson.title}» пройден!</h1>
          <div className="mt-6 flex flex-col gap-2">
            {nextLesson && (
              <button
                type="button"
                onClick={() => navigate(`/lessons/${nextLesson.id}`)}
                className="rounded bg-accent px-4 py-2.5 text-sm font-bold text-shell transition hover:bg-accent-strong"
              >
                Следующий урок: {nextLesson.title}
              </button>
            )}
            <Link
              to="/lessons"
              className="rounded bg-raised px-4 py-2.5 text-sm font-semibold transition hover:bg-edge"
            >
              К списку уроков
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4 p-4 lg:flex-row lg:p-6">
      <div className="flex min-w-0 flex-1 items-center justify-center">
        <LessonBoard
          fen={step.fen}
          interactive={step.kind === 'puzzle'}
          onMove={onMove}
        />
      </div>

      <aside className="flex w-full flex-col gap-3 lg:w-[340px] lg:shrink-0">
        <div className="rounded-lg bg-panel px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg">{lesson.icon}</span>
            <span className="text-xs text-ink-dim">
              шаг {stepIdx + 1} / {lesson.steps.length}
              {completed.includes(lesson.id) && <span className="ml-2 text-accent">✓ пройден</span>}
            </span>
          </div>
          <h1 className="mt-1 text-lg font-bold">{lesson.title}</h1>
          <div className="mt-2 text-xs font-bold uppercase tracking-wide text-accent">
            {step.title}
          </div>
          <p className="mt-1 text-sm text-ink">{step.text}</p>
        </div>

        <div className="min-h-24 rounded-lg border border-edge bg-panel p-4 text-sm">
          {feedback === 'wrong' && (
            <p className="font-semibold text-danger">
              Не то поле. Подумайте ещё — попробуйте другой ход!
            </p>
          )}
          {feedback === 'solved' && (
            <div>
              <p className="font-semibold text-accent">
                Верно!{lastSan ? ` ${lastSan}` : ''}
              </p>
              {step.success && <p className="mt-1 text-ink-dim">{step.success}</p>}
            </div>
          )}
          {feedback === 'none' && step.kind === 'puzzle' && (
            <p className="text-ink-dim">Сделайте ход на доске.</p>
          )}
          {feedback === 'none' && step.kind === 'show' && (
            <p className="text-ink-dim">Изучите позицию и продолжайте.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {step.kind === 'puzzle' && feedback !== 'solved' && (
            <>
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="rounded bg-raised px-4 py-2 text-sm font-semibold transition hover:bg-edge"
              >
                {showHint ? 'Скрыть подсказку' : '💡 Подсказка'}
              </button>
              <button
                type="button"
                onClick={() => setFeedback('none')}
                className="rounded bg-raised px-4 py-2 text-sm font-semibold transition hover:bg-edge"
              >
                Заново
              </button>
            </>
          )}
          {(step.kind === 'show' || feedback === 'solved') && (
            <button
              type="button"
              onClick={goNext}
              className="rounded bg-accent px-4 py-2 text-sm font-bold text-shell transition hover:bg-accent-strong"
            >
              {isLast ? 'Завершить урок 🏆' : 'Далее →'}
            </button>
          )}
          <Link
            to="/lessons"
            className="ml-auto rounded px-3 py-2 text-sm font-semibold text-ink-dim transition hover:text-ink"
          >
            Уроки
          </Link>
        </div>

        {showHint && step.hint && (
          <div className="rounded-lg border border-edge bg-panel-deep p-3 text-sm text-ink-dim">
            💡 {step.hint}
          </div>
        )}
      </aside>
    </div>
  );
}
