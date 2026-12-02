import { Chess, type Move } from 'chess.js';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { EvalBar, formatEval } from '../components/analysis/EvalBar';
import { frameBackground, overlayStyle, squareBackground } from '../lib/boardStyle';
import { getBoardTheme } from '../lib/boardThemes';
import { getBotEngine } from '../engine';
import { api } from '../lib/api';
import { useSettingsStore } from '../store/settingsStore';

interface AnalysisMeta {
  pgn: string;
  white: string;
  black: string;
  label: string;
}

interface MoveView {
  san: string;
  color: 'w' | 'b';
  from: string;
  to: string;
}

type Quality = 'inaccuracy' | 'mistake' | 'blunder';

const QUALITY_META: Record<Quality, { icon: string; cls: string; title: string }> = {
  inaccuracy: { icon: '?!', cls: 'text-[#f7c631]', title: 'Неточность' },
  mistake: { icon: '?', cls: 'text-[#ff8e3c]', title: 'Ошибка' },
  blunder: { icon: '??', cls: 'text-danger', title: 'Грубая ошибка' },
};

/** Оценки всех позиций: движок идёт последовательно, прогресс виден сразу. */
function useEngineEvals(positions: string[] | null) {
  const [evals, setEvals] = useState<(number | null)[]>([]);
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (!positions || positions.length === 0) return;
    let cancelled = false;
    setEvals(positions.map(() => null));
    setDone(0);

    void (async () => {
      let engine;
      try {
        engine = await getBotEngine();
      } catch {
        return;
      }
      const acc: (number | null)[] = positions.map(() => null);
      for (let i = 0; i < positions.length; i++) {
        if (cancelled) return;
        try {
          acc[i] = await engine.evaluate(positions[i], 12);
        } catch {
          acc[i] = null;
        }
        if (cancelled) return;
        setEvals([...acc]);
        setDone(i + 1);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [positions]);

  return { evals, done };
}

/** Классификация хода по изменению оценки (в пешках, с точки зрения ходившего). */
function classify(evals: (number | null)[], k: number, color: 'w' | 'b'): Quality | null {
  const before = evals[k];
  const after = evals[k + 1];
  if (before == null || after == null) return null;
  const delta = (color === 'w' ? after - before : before - after) / 100;
  if (delta <= -3) return 'blunder';
  if (delta <= -1.5) return 'mistake';
  if (delta <= -0.5) return 'inaccuracy';
  return null;
}

function AnalysisBoard({ fen, lastMove }: { fen: string; lastMove: MoveView | null }) {
  const theme = getBoardTheme(useSettingsStore((s) => s.boardTheme));
  const animations = useSettingsStore((s) => s.animations);

  const squareStyles = useMemo<Record<string, CSSProperties>>(() => {
    const st: Record<string, CSSProperties> = {};
    if (lastMove) {
      st[lastMove.from] = overlayStyle(lastMove.from, 'rgba(247, 246, 105, 0.41)', theme);
      st[lastMove.to] = overlayStyle(lastMove.to, 'rgba(247, 246, 105, 0.41)', theme);
    }
    return st;
  }, [lastMove, theme]);

  return (
    <div
      className="relative mx-auto w-full rounded-lg p-[10px]"
      style={{
        ...frameBackground(theme),
        maxWidth: 'min(100%, calc(100dvh - 180px))',
        boxShadow: '0 14px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
      }}
    >
      <Chessboard
        options={{
          id: 'analysis-board',
          position: fen,
          animationDurationInMs: animations ? 150 : 0,
          allowDragging: false,
          boardStyle: {
            borderRadius: '2px',
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.45)',
          },
          darkSquareStyle: squareBackground(theme, 'dark'),
          lightSquareStyle: squareBackground(theme, 'light'),
          squareStyles,
        }}
      />
    </div>
  );
}

/** Экран анализа: доска, полоса оценки, ходы с классификацией (Chess.com Game Review). */
export function AnalysisPage() {
  const { gameId } = useParams();
  const location = useLocation();
  const statePgn = (location.state as { pgn?: string } | null)?.pgn ?? null;

  const [meta, setMeta] = useState<AnalysisMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewPly, setViewPly] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setMeta(null);
    setError(null);
    setViewPly(0);
    void (async () => {
      try {
        if (statePgn) {
          if (!cancelled)
            setMeta({ pgn: statePgn, white: 'Белые', black: 'Черные', label: 'Ваша партия' });
        } else if (gameId) {
          const g = await api.game(gameId);
          if (!cancelled) {
            setMeta({
              pgn: g.pgn,
              white: g.white.username,
              black: g.black.username,
              label: `Контроль ${g.timeControl}`,
            });
          }
        } else {
          if (!cancelled) setError('Партия не указана — сыграйте или выберите из истории');
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gameId, statePgn]);

  const parsed = useMemo(() => {
    if (!meta) return null;
    try {
      const chess = new Chess();
      chess.loadPgn(meta.pgn);
      const verbose = chess.history({ verbose: true }) as Move[];
      const replayer = new Chess();
      const positions: string[] = [replayer.fen()];
      for (const mv of verbose) {
        replayer.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
        positions.push(replayer.fen());
      }
      const moves: MoveView[] = verbose.map((mv) => ({
        san: mv.san,
        color: mv.color,
        from: mv.from,
        to: mv.to,
      }));
      return { positions, moves };
    } catch {
      return null;
    }
  }, [meta]);

  const { evals, done } = useEngineEvals(parsed?.positions ?? null);

  // Навигация стрелками
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const len = parsed?.moves.length ?? 0;
      if (e.key === 'ArrowLeft') setViewPly((p) => Math.max(0, p - 1));
      else if (e.key === 'ArrowRight') setViewPly((p) => Math.min(len, p + 1));
      else if (e.key === 'ArrowUp') setViewPly(0);
      else if (e.key === 'ArrowDown') setViewPly(len);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [parsed]);

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="font-semibold">{error}</p>
      </div>
    );
  }

  if (!meta || !parsed) {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-ink-dim">Загрузка…</div>;
  }

  const { positions, moves } = parsed;
  const fen = positions[Math.min(viewPly, positions.length - 1)];
  const lastMove = viewPly > 0 ? moves[viewPly - 1] : null;
  const analyzing = done < positions.length;

  const counts = { inaccuracy: 0, mistake: 0, blunder: 0 } as Record<Quality, number>;
  const qualities: (Quality | null)[] = moves.map((m, k) => {
    const q = classify(evals, k, m.color);
    if (q) counts[q] += 1;
    return q;
  });

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 p-4 lg:h-[calc(100dvh-56px)] lg:flex-row lg:p-6">
      <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
        <EvalBar cp={evals[viewPly] ?? null} />
        <div className="min-w-0 flex-1">
          <AnalysisBoard fen={fen} lastMove={lastMove} />
        </div>
      </div>

      <aside className="flex w-full flex-col gap-3 lg:w-[360px] lg:shrink-0">
        <div className="rounded-lg bg-panel px-4 py-3">
          <div className="flex items-center justify-between gap-2 text-sm font-semibold">
            <span className="min-w-0 truncate">♔ {meta.white}</span>
            <span className="shrink-0 text-ink-dim">vs</span>
            <span className="min-w-0 truncate text-right">{meta.black} ♚</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-ink-dim">
            <span>{meta.label}</span>
            <span>
              {analyzing ? `Анализ движком… ${done}/${positions.length}` : 'Анализ завершён'}
            </span>
          </div>
          {(counts.blunder > 0 || counts.mistake > 0 || counts.inaccuracy > 0) && (
            <div className="mt-2 flex gap-3 text-xs">
              <span className={QUALITY_META.blunder.cls}>?? {counts.blunder}</span>
              <span className={QUALITY_META.mistake.cls}>? {counts.mistake}</span>
              <span className={QUALITY_META.inaccuracy.cls}>?! {counts.inaccuracy}</span>
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-panel max-h-72 lg:max-h-none">
          <div className="border-b border-edge px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-ink-dim">
            Ходы и оценки
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-1">
            <div className="grid grid-cols-[2rem_1fr_1fr] items-center gap-x-1">
              {Array.from({ length: Math.ceil(moves.length / 2) }, (_, row) => {
                const wIdx = row * 2;
                const bIdx = wIdx + 1;
                const renderMove = (idx: number) => {
                  const q = qualities[idx];
                  const qm = q ? QUALITY_META[q] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setViewPly(idx + 1)}
                      className={`flex items-center justify-between gap-1 truncate rounded px-2 py-0.5 text-left font-mono text-sm ${
                        viewPly === idx + 1
                          ? 'bg-raised font-semibold text-ink'
                          : 'text-ink-dim hover:bg-panel-deep'
                      }`}
                    >
                      <span>
                        {moves[idx].san}
                        {qm && (
                          <span className={`ml-1 font-bold ${qm.cls}`} title={qm.title}>
                            {qm.icon}
                          </span>
                        )}
                      </span>
                      {evals[idx + 1] != null && (
                        <span className="shrink-0 text-[10px] text-ink-dim">
                          {formatEval(evals[idx + 1]!)}
                        </span>
                      )}
                    </button>
                  );
                };
                return (
                  <div key={row} className="col-span-3 grid grid-cols-[2rem_1fr_1fr] items-center gap-x-1">
                    <span className="px-1 text-right font-mono text-xs text-ink-dim">{row + 1}.</span>
                    {renderMove(wIdx)}
                    {bIdx < moves.length ? (
                      renderMove(bIdx)
                    ) : (
                      <span />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-center gap-2 border-t border-edge p-2">
            <button
              type="button"
              title="В начало"
              disabled={viewPly === 0}
              onClick={() => setViewPly(0)}
              className="grid h-8 w-10 place-items-center rounded bg-raised text-sm transition hover:bg-edge disabled:opacity-40"
            >
              ⏮
            </button>
            <button
              type="button"
              title="Назад"
              disabled={viewPly === 0}
              onClick={() => setViewPly((p) => Math.max(0, p - 1))}
              className="grid h-8 w-10 place-items-center rounded bg-raised text-sm transition hover:bg-edge disabled:opacity-40"
            >
              ◀
            </button>
            <button
              type="button"
              title="Вперёд"
              disabled={viewPly >= moves.length}
              onClick={() => setViewPly((p) => Math.min(moves.length, p + 1))}
              className="grid h-8 w-10 place-items-center rounded bg-raised text-sm transition hover:bg-edge disabled:opacity-40"
            >
              ▶
            </button>
            <button
              type="button"
              title="В конец"
              disabled={viewPly >= moves.length}
              onClick={() => setViewPly(moves.length)}
              className="grid h-8 w-10 place-items-center rounded bg-raised text-sm transition hover:bg-edge disabled:opacity-40"
            >
              ⏭
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
