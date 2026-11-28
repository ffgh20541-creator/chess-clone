import { useGameStore } from '../../store/gameStore';
import { TIME_CONTROLS, type TimeCategory } from '../../types';

const CATEGORY_TITLES: Record<TimeCategory, string> = {
  bullet: 'Пуля',
  blitz: 'Блиц',
  rapid: 'Рапид',
};

/** Выбор контроля времени перед локальной партией (как на Chess.com). */
export function LocalSetup() {
  const startGame = useGameStore((s) => s.startGame);

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-center text-2xl font-bold">Локальная партия</h1>
      <p className="mt-2 text-center text-sm text-ink-dim">
        Играйте вдвоём на одном устройстве. Выберите контроль времени — партия начнётся сразу.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {TIME_CONTROLS.map((tc) => (
          <button
            key={tc.id}
            type="button"
            onClick={() => startGame('local', tc)}
            className="flex flex-col items-center rounded-lg border border-edge bg-panel px-4 py-5 transition hover:border-accent"
          >
            <span className="text-xs font-bold uppercase tracking-wide text-accent">
              {CATEGORY_TITLES[tc.category]}
            </span>
            <span className="mt-1 font-clock text-2xl font-bold">{tc.id}</span>
            <span className="mt-1 text-xs text-ink-dim">{tc.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
