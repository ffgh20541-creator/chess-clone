import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSocket } from '../../lib/socket';
import { useGameStore } from '../../store/gameStore';
import { useAuthStore } from '../../store/authStore';
import { TIME_CONTROLS } from '../../types';

/** Экран онлайн-игры: быстрый подбор соперника или комната по ссылке. */
export function OnlineSetup() {
  const [tcId, setTcId] = useState('3+0');
  const [searching, setSearching] = useState(false);
  const [linkRoom, setLinkRoom] = useState<string | null>(null);
  const joinError = useGameStore((s) => s.onlineJoinError);
  const setJoinError = useGameStore((s) => s.setOnlineJoinError);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!joinError) return;
    const t = setTimeout(() => setJoinError(null), 6000);
    return () => clearTimeout(t);
  }, [joinError, setJoinError]);

  const socket = getSocket();

  const joinQueue = (id: string) => {
    setTcId(id);
    setSearching(true);
    socket.emit('queue:join', id, (res) => {
      if (!res.ok) {
        setSearching(false);
        setJoinError(res.error ?? 'Не удалось встать в очередь');
      }
    });
  };

  const cancelSearch = () => {
    socket.emit('queue:leave');
    setSearching(false);
  };

  const createLink = () => {
    socket.emit('room:create', tcId, (res) => {
      if (res.ok && res.roomId) setLinkRoom(res.roomId);
      else setJoinError(res.error ?? 'Не удалось создать комнату');
    });
  };

  const linkUrl = linkRoom ? `${location.origin}/game/${linkRoom}` : '';

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-center text-2xl font-bold">Играть онлайн</h1>
      <p className="mt-2 text-center text-sm text-ink-dim">
        {user
          ? `Вы вошли как ${user.username} (${user.rating}). Партии влияют на рейтинг.`
          : 'Вы играете как гость. Войдите, чтобы получать рейтинг и историю партий.'}
      </p>

      {joinError && (
        <div className="mt-4 rounded-lg border border-danger bg-danger/15 px-4 py-2 text-center text-sm">
          {joinError}
        </div>
      )}

      {searching ? (
        <div className="mt-8 rounded-lg border border-edge bg-panel p-6 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-edge border-t-accent" />
          <div className="mt-4 text-lg font-bold">Ищем соперника…</div>
          <div className="mt-1 text-sm text-ink-dim">Контроль времени: {tcId}</div>
          <button
            type="button"
            onClick={cancelSearch}
            className="mt-4 rounded bg-raised px-4 py-2 text-sm font-semibold transition hover:bg-edge"
          >
            Отменить поиск
          </button>
        </div>
      ) : linkRoom ? (
        <div className="mt-8 rounded-lg border border-edge bg-panel p-6 text-center">
          <div className="text-lg font-bold">Комната создана</div>
          <div className="mt-2 text-sm text-ink-dim">
            Отправьте ссылку другу — партия начнётся автоматически.
          </div>
          <div className="mt-4 flex items-center gap-2">
            <input
              readOnly
              value={linkUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded bg-panel-deep px-3 py-2 font-mono text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => void navigator.clipboard?.writeText(linkUrl)}
              className="rounded bg-accent px-3 py-2 text-sm font-bold text-shell transition hover:bg-accent-strong"
            >
              Копировать
            </button>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-dim">
            <span className="h-3 w-3 animate-pulse rounded-full bg-accent" />
            Ждём второго игрока…
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6">
            <div className="mb-2 text-center text-sm font-semibold">Быстрый подбор</div>
            <div className="grid grid-cols-2 gap-3">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => joinQueue(tc.id)}
                  className="flex flex-col items-center rounded-lg border border-edge bg-panel px-4 py-5 transition hover:border-accent"
                >
                  <span className="font-clock text-2xl font-bold">{tc.id.replace('+', ' | ')}</span>
                  <span className="mt-1 text-xs text-ink-dim">{tc.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-edge bg-panel p-4">
            <div className="text-sm font-semibold">Играть с другом по ссылке</div>
            <div className="mt-1 text-xs text-ink-dim">
              Создайте комнату и отправьте ссылку — играть можно с любого устройства.
            </div>
            <button
              type="button"
              onClick={createLink}
              className="mt-3 w-full rounded-lg bg-raised py-2.5 text-sm font-semibold transition hover:bg-edge"
            >
              Создать комнату ({tcId})
            </button>
          </div>

          {!user && (
            <p className="mt-6 text-center text-sm text-ink-dim">
              Хотите рейтинг? <Link to="/register" className="text-accent hover:underline">Зарегистрируйтесь</Link> — это займёт полминуты.
            </p>
          )}
        </>
      )}
    </div>
  );
}
