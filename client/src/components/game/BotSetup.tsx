import { useState } from 'react';
import { COACHES, type CoachStyle } from '../../data/coaches';
import { LEVEL_TITLES } from '../../engine/stockfish';
import { useGameStore, type Side } from '../../store/gameStore';
import { TIME_CONTROLS, findTimeControl, type PieceColor } from '../../types';

type ColorChoice = 'w' | 'b' | 'random';

const COLOR_BUTTONS: [ColorChoice, string][] = [
  ['w', '♔ Белые'],
  ['b', '♚ Черные'],
  ['random', '🎲 Случайно'],
];

const STYLE_LABELS: Record<CoachStyle, string> = {
  solid: 'солидный',
  aggressive: 'атакующий',
  defensive: 'оборонительный',
  tricky: 'хитрый',
};

/** Настройка партии против компьютера: тренер, уровень, цвет, контроль времени. */
export function BotSetup() {
  const startGame = useGameStore((s) => s.startGame);
  const [coachId, setCoachId] = useState('sofia');
  const [level, setLevel] = useState(8);
  const [color, setColor] = useState<ColorChoice>('w');
  const [tcId, setTcId] = useState('10+0');

  const coach = COACHES.find((c) => c.id === coachId) ?? COACHES[0];

  const pickCoach = (id: string) => {
    setCoachId(id);
    const c = COACHES.find((x) => x.id === id);
    if (c) setLevel(c.level);
  };

  const start = () => {
    // color — это выбор ИГРОКА («ваш цвет»); бот играет противоположным цветом
    const humanColor: PieceColor =
      color === 'random'
        ? Math.random() < 0.5
          ? 'white'
          : 'black'
        : color === 'w'
          ? 'white'
          : 'black';
    const botColor: Side = humanColor === 'white' ? 'b' : 'w';
    const tc = findTimeControl(tcId) ?? TIME_CONTROLS[TIME_CONTROLS.length - 1];
    startGame('bot', tc, {
      orientation: humanColor,
      bot: { level, color: botColor, coach: coach.id },
    });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-center text-2xl font-bold">Против компьютера</h1>
      <p className="mt-2 text-center text-sm text-ink-dim">
        Stockfish 19 в браузере. Выберите <b className="text-ink">тренера</b> — каждый играет в
        своём стиле, — уровень, цвет и контроль времени.
      </p>

      {/* Выбор тренера (как на Chess.com) */}
      <div className="mt-6">
        <div className="mb-2 text-sm font-semibold">Ваш тренер</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {COACHES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => pickCoach(c.id)}
              className={`flex items-start gap-3 rounded-lg border p-3 text-left transition ${
                coachId === c.id
                  ? 'border-accent bg-accent/10 shadow-[0_0_0_1px_var(--color-accent)]'
                  : 'border-edge bg-panel hover:border-accent/50'
              }`}
            >
              <img
                src={c.img}
                alt={`${c.name} ${c.title}`}
                className="h-14 w-14 shrink-0 rounded-full border border-edge object-cover shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                loading="lazy"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="font-bold">{c.name}</span>
                  <span className="text-xs text-ink-dim">{c.title}</span>
                </span>
                <span className="mt-0.5 block text-xs text-ink-dim">{c.bio}</span>
                <span className="mt-1 block text-xs">
                  <span className="rounded bg-raised px-1.5 py-0.5 text-ink-dim">
                    стиль: {STYLE_LABELS[c.style]}
                  </span>{' '}
                  <span className="rounded bg-raised px-1.5 py-0.5 text-ink-dim">
                    ур. {c.level}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Выбранный тренер говорит */}
      <div className="mt-3 flex items-center gap-3 rounded-lg border border-edge bg-panel-deep p-3">
        <img
          src={coach.img}
          alt={coach.name}
          className="h-10 w-10 shrink-0 rounded-full border border-edge object-cover"
        />
        <span className="text-sm italic text-ink-dim">
          «{coach.quote}» — {coach.name} {coach.title}
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-edge bg-panel p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold">Уровень сложности</span>
            <span className="text-sm font-bold text-accent">
              {level} · {LEVEL_TITLES[level] ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            className="mt-3 w-full accent-[#81b64c]"
          />
          <div className="flex justify-between text-[10px] text-ink-dim">
            <span>1 · Новичок</span>
            <span>10 · Мастер</span>
          </div>
        </div>

        <div className="rounded-lg border border-edge bg-panel p-4">
          <div className="mb-2 text-sm font-semibold">Контроль времени</div>
          <div className="grid grid-cols-2 gap-2">
            {TIME_CONTROLS.map((tc) => (
              <button
                key={tc.id}
                type="button"
                onClick={() => setTcId(tc.id)}
                className={`rounded-lg border px-3 py-2.5 transition ${
                  tcId === tc.id
                    ? 'border-accent bg-accent/15'
                    : 'border-edge bg-panel-deep hover:border-accent/50'
                }`}
              >
                <span className="font-clock text-lg font-bold">{tc.id}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Цвет */}
      <div className="mt-4">
        <div className="mb-2 text-sm font-semibold">Ваш цвет</div>
        <div className="grid grid-cols-3 gap-2">
          {COLOR_BUTTONS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setColor(value)}
              className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                color === value
                  ? 'border-accent bg-accent/15 text-ink'
                  : 'border-edge bg-panel text-ink-dim hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={start}
        className="mt-6 w-full rounded-lg bg-accent py-3.5 text-center text-sm font-bold text-shell shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_3px_14px_rgba(129,182,76,0.4)] transition hover:bg-accent-strong"
      >
        Играть с тренером {coach.name}
      </button>
    </div>
  );
}
