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
    subtitle: 'Выбор тренера · 5 стилей · 10 уровней',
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

/** Лобби: баннер, статистика, онлайн крупным планом, режимы, уроки и задачи дня. */
export function HomePage() {
  const user = useAuthStore((s) => s.user);
  const completedLessons = useSettingsStore((s) => s.completedLessons);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Баннер */}
      <div className="relative overflow-hidden rounded-xl border border-edge shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
        <img
          src="/img/hero.svg"
          alt=""
          className="h-52 w-full object-cover sm:h-64 md:h-72"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-shell/95 via-shell/55 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10">
          <h1 className="text-2xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-4xl">
            Играйте в шахматы
          </h1>
          <p className="mt-2 max-w-md text-sm text-ink-dim drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] sm:text-base">
            Онлайн с рейтингом, против Stockfish с выбором тренера, уроки и разбор партий — всё в
            одном месте.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/play/online"
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-shell transition hover:bg-accent-strong"
            >
              ♟ Играть онлайн
            </Link>
            <Link
              to="/lessons"
              className="rounded-lg bg-raised/90 px-5 py-2.5 text-sm font-semibold text-ink backdrop-blur transition hover:bg-edge"
            >
              🎓 Начать обучение
            </Link>
          </div>
        </div>
      </div>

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
