import { Fragment, useEffect, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';

function NavBtn({
  label,
  title,
  onClick,
  disabled,
}: {
  label: string;
  title: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-10 place-items-center rounded bg-raised text-sm text-ink transition hover:bg-edge disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}

function PlyBtn({
  san,
  active,
  onClick,
}: {
  san: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`truncate rounded px-2 py-0.5 text-left font-mono text-sm ${
        active ? 'bg-raised font-semibold text-ink' : 'text-ink-dim hover:bg-panel-deep'
      }`}
    >
      {san}
    </button>
  );
}

/** Список ходов в алгебраической нотации + навигация по истории. */
export function MoveList() {
  const history = useGameStore((s) => s.history);
  const viewPly = useGameStore((s) => s.viewPly);
  const navigate = useGameStore((s) => s.navigate);
  const navigateTo = useGameStore((s) => s.navigateTo);

  const isLive = viewPly === history.length;
  const listRef = useRef<HTMLDivElement>(null);

  // Автопрокрутка к последнему ходу
  useEffect(() => {
    const el = listRef.current;
    if (isLive && el) el.scrollTop = el.scrollHeight;
  }, [history.length, isLive]);

  const rows = Math.ceil(history.length / 2);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-panel max-h-64 lg:max-h-none">
      <div className="border-b border-edge px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-ink-dim">
        Ходы партии
      </div>
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2 py-1">
        {rows === 0 && (
          <div className="px-2 py-4 text-center text-sm text-ink-dim">Ходов пока нет</div>
        )}
        <div className="grid grid-cols-[2rem_1fr_1fr] items-center gap-x-1">
          {Array.from({ length: rows }, (_, row) => {
            const wIdx = row * 2;
            const bIdx = wIdx + 1;
            return (
              <Fragment key={row}>
                <span className="px-1 text-right font-mono text-xs text-ink-dim">{row + 1}.</span>
                <PlyBtn
                  san={history[wIdx].san}
                  active={viewPly === wIdx + 1}
                  onClick={() => navigateTo(wIdx + 1)}
                />
                {bIdx < history.length ? (
                  <PlyBtn
                    san={history[bIdx].san}
                    active={viewPly === bIdx + 1}
                    onClick={() => navigateTo(bIdx + 1)}
                  />
                ) : (
                  <span />
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 border-t border-edge p-2">
        <NavBtn label="⏮" title="В начало (стрелка вверх)" onClick={() => navigateTo(0)} disabled={viewPly === 0} />
        <NavBtn label="◀" title="Назад (стрелка влево)" onClick={() => navigate(-1)} disabled={viewPly === 0} />
        <NavBtn label="▶" title="Вперёд (стрелка вправо)" onClick={() => navigate(1)} disabled={isLive} />
        <NavBtn
          label="⏭"
          title="В конец (стрелка вниз)"
          onClick={() => navigateTo(history.length)}
          disabled={isLive}
        />
      </div>
    </div>
  );
}
