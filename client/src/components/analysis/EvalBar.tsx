/** Формат оценки для подписи: +1.2 / -0.3 / M (мат). */
export function formatEval(cp: number): string {
  if (Math.abs(cp) >= 10000) return cp > 0 ? '+M' : '-M';
  const pawns = cp / 100;
  return `${pawns > 0 ? '+' : pawns < 0 ? '−' : ''}${Math.abs(pawns).toFixed(1)}`;
}

/** Перевод сантипешек в «шансы белых» (0..100%), как на Chess.com. */
export function whiteAdvantagePct(cp: number): number {
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

/** Вертикальная полоса оценки позиции (белые — снизу). */
export function EvalBar({ cp }: { cp: number | null }) {
  const value = cp ?? 0;
  const pct = whiteAdvantagePct(value);
  return (
    <div
      className="relative hidden w-6 shrink-0 self-stretch overflow-hidden rounded bg-[#403d39] lg:block"
      title={`Оценка: ${formatEval(value)}`}
    >
      <div className="absolute inset-x-0 bottom-0 bg-sq-light" style={{ height: `${pct}%` }} />
      <div className="absolute inset-x-0 top-1/2 h-px bg-danger/50" />
      <span className="absolute inset-x-0 top-1 text-center text-[9px] font-bold text-shell">
        {formatEval(value)}
      </span>
    </div>
  );
}
