import { Link } from 'react-router-dom';

const OTHER_MODES: {
  to: string;
  icon: string;
  title: string;
  subtitle: string;
  ready?: boolean;
  step?: number;
}[] = [
  {
    to: '/play/bot',
    icon: '♞',
    title: 'Против компьютера',
    subtitle: 'Stockfish WASM · уровни 1–10',
    ready: true,
  },
  {
    to: '/play/online',
    icon: '♟',
    title: 'Играть онлайн',
    subtitle: 'Матчмейкинг по WebSocket',
    step: 4,
  },
  {
    to: '/history',
    icon: '📖',
    title: 'Анализ и история',
    subtitle: 'Оценка позиции, разбор партий',
    step: 5,
  },
];

/** Лобби: локальная партия уже играбельна, остальные режимы подключаются по шагам. */
export function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold">Новая партия</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-dim">
        Шаги 1–3 выполнены: локальные партии и игра против компьютера (Stockfish) полностью
        играбельны. Онлайн-режим подключается на Шаге 4.
      </p>

      <Link
        to="/play/local"
        className="mt-8 block rounded-lg border border-edge bg-panel transition hover:border-accent"
      >
        <div className="flex items-center gap-6 p-6">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-accent text-5xl">
            ♔
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xl font-bold">
              Локальная партия
              <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent">
                Готово
              </span>
            </div>
            <div className="mt-1 text-sm text-ink-dim">
              Pass &amp; Play на одном экране: Пуля 1+0 · Блиц 3+0 и 3+2 · Рапид 10+0
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {OTHER_MODES.map((m) => (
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
