import { Link } from 'react-router-dom';
import { DailyTasks } from '../components/home/DailyTasks';
import { LESSONS } from '../data/lessons';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';

const MODES = [
  {
    to: '/play/local',
    icon: '♔',
    title: 'Локальная партия',
    subtitle: 'Pass & Play на одном экране',
  },
  {
    to: '/play/bot',
    icon: '♞',
    title: 'Против компьютера',
    subtitle: 'Stockfish · уровни 1–10',
  },
  {
    to: '/lessons',
    icon: '🎓',
    title: 'Уроки',
    subtitle: 'От правил фигур до мата в 1 ход',
  },
  {
    to: '/history',
    icon: '📖',
    title: 'Анализ и история',
    subtitle: 'Оценка позиции, разбор партий',
  },
];

/** Лобби: онлайн крупным планом, режимы, уроки и задачи дня. */
export function HomePage() {
  const user = useAuthStore((s) => s.user);
  const completedLessons = useSettingsStore((s) => s.completedLessons);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Статистика игрока / приветствие */}
      {user ? (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-edge bg-panel p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-dim">Рейтинг</div>
            <div className="mt-1 font-clock text-2xl font-bold text-accent">{user.rating}</div>
          </div>
          <div className="rounded-lg border border-edge bg-panel p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-dim">Победы</div>
            <div className="mt-1 font-clock text-2xl font-bold">{user.wins}</div>
          </div>
          <div className="rounded-lg border border-edge bg-panel p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-dim">Поражения</div>
            <div className="mt-1 font-clock text-2xl font-bold">{user.losses}</div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-edge bg-panel p-4 text-center text-sm text-ink-dim">
          <span className="text-ink">Добро пожаловать!</span> Войдите, чтобы получать рейтинг и
          сохранять историю партий.{' '}
          <Link to="/register" className="text-accent hover:underline">
            Регистрация
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Игровые режимы */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Link
            to="/play/online"
            className="block rounded-lg border border-edge bg-panel transition hover:border-accent"
          >
            <div className="flex items-center gap-6 p-6">
              <span className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-accent text-5xl">
                ♟
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xl font-bold">
                  Играть онлайн
                  <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent">
                    Рейтинг
                  </span>
                </div>
                <div className="mt-1 text-sm text-ink-dim">
                  Матчмейкинг или ссылка другу: Пуля 1+0 · Блиц 3+0 и 3+2 · Рапид 10+0
                </div>
              </div>
            </div>
          </Link>

          <div className="grid gap-4 sm:grid-cols-2">
            {MODES.map((m) => (
              <Link
                key={m.to}
                to={m.to}
                className="block rounded-lg border border-edge bg-panel p-5 transition hover:border-accent"
              >
                <div className="flex items-start justify-between">
                  <span className="text-3xl">{m.icon}</span>
                  {m.to === '/lessons' && completedLessons.length > 0 && (
                    <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent">
                      {completedLessons.length}/{LESSONS.length}
                    </span>
                  )}
                </div>
                <div className="mt-3 font-bold">{m.title}</div>
                <div className="mt-1 text-sm text-ink-dim">{m.subtitle}</div>
              </Link>
            ))}
          </div>
        </div>

        {/* Задачи дня */}
        <div className="flex flex-col gap-4">
          <DailyTasks />
          <Link
            to="/daily"
            className="block rounded-lg border border-accent/40 bg-accent/10 p-4 transition hover:border-accent"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🧩</span>
              <div>
                <div className="font-bold">Задача дня</div>
                <div className="text-xs text-ink-dim">Новая позиция каждые сутки</div>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
