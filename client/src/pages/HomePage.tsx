import { Link } from 'react-router-dom';

const SMALL_MODES = [
  {
    to: '/play/bot',
    icon: '♞',
    title: 'Против компьютера',
    subtitle: 'Stockfish WASM · уровни 1–10',
    step: 3,
  },
  {
    to: '/play/local',
    icon: '♔',
    title: 'Локальная партия',
    subtitle: 'Pass & Play на одном экране',
    step: 2,
  },
  {
    to: '/history',
    icon: '📖',
    title: 'Анализ и история',
    subtitle: 'Оценка позиции, разбор партий',
    step: 5,
  },
];

/** Лобби (Шаг 1): каркас, режимы будут подключаться по шагам. */
export function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold">Новая партия</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-dim">
        Каркас проекта создан и проверен (Шаг 1: зависимости, конфигурация, база данных).
        Режимы игры подключаются по мере выполнения плана — на карточках указаны шаги.
      </p>

      <Link
        to="/play/online"
        className="mt-8 block rounded-lg border border-edge bg-panel transition hover:border-accent"
      >
        <div className="flex items-center gap-6 p-6">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-accent text-5xl">
            ♟
          </span>
          <div>
            <div className="flex items-center gap-3 text-xl font-bold">
              Играть онлайн
              <span className="rounded-full bg-raised px-2 py-0.5 text-xs font-bold text-ink-dim">
                Шаг 4
              </span>
            </div>
            <div className="mt-1 text-sm text-ink-dim">
              Матчмейкинг по WebSocket: Пуля 1+0 · Блиц 3+0 и 3+2 · Рапид 10+0
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {SMALL_MODES.map((m) => (
          <Link
            key={m.to}
            to={m.to}
            className="block rounded-lg border border-edge bg-panel p-5 transition hover:border-accent"
          >
            <div className="flex items-start justify-between">
              <span className="text-3xl">{m.icon}</span>
              <span className="rounded-full bg-raised px-2 py-0.5 text-xs font-bold text-ink-dim">
                Шаг {m.step}
              </span>
            </div>
            <div className="mt-3 font-bold">{m.title}</div>
            <div className="mt-1 text-sm text-ink-dim">{m.subtitle}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
