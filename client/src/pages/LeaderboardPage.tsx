import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import type { AuthUser } from '../types';

/** Таблица лидеров по рейтингу Эло. */
export function LeaderboardPage() {
  const me = useAuthStore((s) => s.user);
  const [users, setUsers] = useState<AuthUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .leaderboard()
      .then(setUsers)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold">Рейтинг игроков</h1>
      {error && <div className="mt-4 rounded bg-danger/15 px-4 py-2 text-sm">{error}</div>}
      {users === null && <div className="mt-6 text-center text-ink-dim">Загрузка…</div>}
      {users !== null && users.length === 0 && (
        <div className="mt-6 rounded-lg border border-edge bg-panel p-6 text-center text-sm text-ink-dim">
          Пока никто не зарегистрирован.
        </div>
      )}
      <div className="mt-6 overflow-hidden rounded-lg border border-edge bg-panel">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-edge text-left text-xs uppercase tracking-wide text-ink-dim">
              <th className="px-4 py-2">#</th>
              <th className="px-4 py-2">Игрок</th>
              <th className="px-4 py-2 text-right">Рейтинг</th>
              <th className="px-4 py-2 text-right">В/П/Н</th>
            </tr>
          </thead>
          <tbody>
            {users?.map((u, i) => (
              <tr
                key={u.id}
                className={`border-b border-edge/50 last:border-0 ${
                  me?.id === u.id ? 'bg-accent/10' : ''
                }`}
              >
                <td className="px-4 py-2.5 text-ink-dim">{i + 1}</td>
                <td className="px-4 py-2.5 font-semibold">{u.username}</td>
                <td className="px-4 py-2.5 text-right font-clock font-bold">{u.rating}</td>
                <td className="px-4 py-2.5 text-right text-ink-dim">
                  {u.wins}/{u.losses}/{u.draws}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
