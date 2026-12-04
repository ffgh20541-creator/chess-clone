import { useGameStore, type MoveRecord, type Side } from '../../store/gameStore';
import { formatClock } from '../../lib/time';

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const GLYPHS: Record<Side, Record<string, string>> = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
};

interface PlayerCardProps {
  side: Side;
  name: string;
  thinking?: boolean;
  /** Аватар (эмодзи); по умолчанию король стороны. */
  avatar?: string;
  /** Картинка-аватар (портрет тренера). Приоритетнее avatar. */
  avatarImg?: string;
  /** Подпись под именем (например, фраза тренера). */
  subtitle?: string;
}

function capturedValue(m: MoveRecord): number {
  return PIECE_VALUES[m.captured ?? ''] ?? 0;
}

/** Карточка игрока: имя, съеденные фигуры, перевес в материале, часы. */
export function PlayerCard({ side, name, thinking, avatar, avatarImg, subtitle }: PlayerCardProps) {
  const clock = useGameStore((s) => s.clock);
  const history = useGameStore((s) => s.history);
  const active = useGameStore((s) => s.active);

  const isRunning = active && clock.running === side;
  const ms = side === 'w' ? clock.whiteMs : clock.blackMs;
  const lowTime = ms < 20_000 && isRunning;

  const capturedBySide = history.filter((m) => m.side === side && m.captured);
  const capturedByOpponent = history.filter((m) => m.side !== side && m.captured);
  const materialDiff =
    capturedBySide.reduce((sum, m) => sum + capturedValue(m), 0) -
    capturedByOpponent.reduce((sum, m) => sum + capturedValue(m), 0);

  const opponentGlyphs = side === 'w' ? GLYPHS.b : GLYPHS.w;
  const capturedSorted = [...capturedBySide].sort((a, b) => capturedValue(b) - capturedValue(a));

  return (
    <div className="flex items-center gap-3 rounded-lg bg-panel px-3 py-2">
      {avatarImg ? (
        <img
          src={avatarImg}
          alt=""
          className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-edge object-cover shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        />
      ) : (
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-2xl shadow-inner ${
            side === 'w' ? 'bg-sq-light text-black' : 'bg-panel-deep text-ink'
          }`}
        >
          {avatar ?? (side === 'w' ? '♔' : '♚')}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">
          {name}
          {thinking && (
            <span className="ml-2 animate-pulse text-xs font-semibold text-accent">думает…</span>
          )}
        </div>
        {subtitle && <div className="truncate text-xs italic text-ink-dim">{subtitle}</div>}
        <div className="flex min-h-5 items-center gap-2 text-lg leading-none">
          <span className="flex" aria-label="Взятые фигуры">
            {capturedSorted.map((m) => (
              <span key={m.ply} className="-ml-1 first:ml-0 text-ink-dim">
                {opponentGlyphs[m.captured ?? '']}
              </span>
            ))}
          </span>
          {materialDiff > 0 && (
            <span className="text-xs font-semibold text-ink-dim">+{materialDiff}</span>
          )}
        </div>
      </div>
      <div
        className={`rounded px-3 py-1 font-clock text-2xl font-bold tabular-nums ${
          isRunning ? 'bg-ink text-shell' : 'bg-panel-deep text-ink-dim'
        } ${lowTime ? 'text-danger' : ''}`}
      >
        {formatClock(ms)}
      </div>
    </div>
  );
}
