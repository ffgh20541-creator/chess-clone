import { useState } from 'react';
import { LEVEL_TITLES } from '../../engine/stockfish';
import { useGameStore, type Side } from '../../store/gameStore';
import { TIME_CONTROLS, findTimeControl, type PieceColor } from '../../types';

type ColorChoice = 'w' | 'b' | 'random';

const COLOR_BUTTONS: [ColorChoice, string][] = [
  ['w', '♔ Белые'],
  ['b', '♚ Черные'],
  ['random', '🎲 Случайно'],
];

/** Настройка партии против компьютера: уровень, цвет, контроль времени. */
export function BotSetup() {
  const startGame = useGameStore((s) => s.startGame);
  const [level, setLevel] = useState(5);
  const [color, setColor] = useState<ColorChoice>('w');
  const [tcId, setTcId] = useState('10+0');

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
    startGame('bot', tc, { orientation: humanColor, bot: { level, color: botColor } });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-center text-2xl font-bold">Против компьютера</h1>
      <p className="mt-2 text-center text-sm text-ink-dim">
        Stockfish 19 (WASM) работает прямо в браузере. Выберите уровень, цвет и контроль времени.
      </p>

      <div className="mt-6 rounded-lg border border-edge bg-panel p-4">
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

      <div className="mt-4">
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
                  : 'border-edge bg-panel hover:border-accent/50'
              }`}
            >
              <span className="font-clock text-lg font-bold">{tc.id}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={start}
        className="mt-6 w-full rounded-lg bg-accent py-3 text-center text-sm font-bold text-shell transition hover:bg-accent-strong"
      >
        Играть
      </button>
    </div>
  );
}
