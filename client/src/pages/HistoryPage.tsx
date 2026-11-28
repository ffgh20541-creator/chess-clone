import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import type { MyGameRow } from '../types';

function resultChip(row: MyGameRow): { text: string; cls: string } {
  if (!row.result) return { text: '—', cls: 'bg-raised text-ink-dim' };
  const iWon =
    (row.myColor === 'w' && row.result === '1-0') || (row.myColor === 'b' && row.result === '0-1');
  const draw = row.result === '1/2-1/2';
  if (draw) return { text: '½–½', cls: 'bg-raised text-ink' };
  return iWon
    ? { text: 'Победа', cls: 'bg-accent/20 text-accent' }
    : { text: 'Поражение', cls: 'bg-danger/20 text-danger' };
}

/** История моих онлайн-партий. */
export function HistoryPage() {
  const user = useAuthStore((s) => s.user);
  const [rows, setRows] = useState<MyGameRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setRows(null);
    api
      .myGames()
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg font-semibold">История доступна после входа</p>
        <p className="mt-2 text-sm text-ink-dim">
          <Link to="/login" className="text-accent hover:underline">
            Войдите
          </Link>{' '}
          или{' '}
          <Link to="/register" className="text-accent hover:underline">
            зарегистрируйтесь
          </Link>
          , чтобы сохранять партии и рейтинг.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">История партий</h1>
      {error && <div className="mt-4 rounded bg-danger/15 px-4 py-2 text-sm">{error}</div>}
      {rows === null && <div className="mt-6 text-center text-ink-dim">Загрузка…</div>}
      {rows !== null && rows.length === 0 && (
        <div className="mt-6 rounded-lg border border-edge bg-panel p-6 text-center text-sm text-ink-dim">
          Пока нет сыгранных партий.{' '}
          <Link to="/play/online" className="text-accent hover:underline">
            Сыграть первую
          </Link>
        </div>
      )}
      <div className="mt-6 flex flex-col gap-2">
        {rows?.map((row) => {
          const chip = resultChip(row);
          const opponent = row.myColor === 'w' ? row.black : row.white;
          return (
            <Link
              key={row.id}
              to={`/analysis/${row.id}`}
              className="flex items-center gap-3 rounded-lg border border-edge bg-panel px-4 py-3 transition hover:border-accent"
            >
              <span className={`rounded px-2 py-1 text-xs font-bold ${chip.cls}`}>{chip.text}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">
                  vs {opponent}
                  <span className="ml-2 text-sm font-normal text-ink-dim">{row.timeControl}</span>
                </div>
                <div className="text-xs text-ink-dim">
                  {row.reason ? row.reason : ''} ·{' '}
                  {row.endedAt ? new Date(row.endedAt).toLocaleString('ru-RU') : ''}
                </div>
              </div>
              {row.myDelta != null && (
                <span
                  className={`font-clock font-bold ${
                    row.myDelta > 0 ? 'text-accent' : row.myDelta < 0 ? 'text-danger' : 'text-ink-dim'
                  }`}
                >
                  {row.myDelta > 0 ? `+${row.myDelta}` : row.myDelta}
                </span>
              )}
              <span className="text-sm text-ink-dim">разбор →</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
