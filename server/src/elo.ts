/** Система Эло (K=32). score: 1 — победа, 0.5 — ничья, 0 — поражение. */
export function expectedScore(myRating: number, oppRating: number): number {
  return 1 / (1 + 10 ** ((oppRating - myRating) / 400));
}

export function eloDelta(myRating: number, oppRating: number, score: number, k = 32): number {
  return Math.round(k * (score - expectedScore(myRating, oppRating)));
}
