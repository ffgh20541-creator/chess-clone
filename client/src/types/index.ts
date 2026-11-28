/** Общие типы приложения. Используются на клиенте; часть из них
 *  будет совместно с сервером (Шаг 4: события Socket.io). */

export type GameMode = 'local' | 'bot' | 'online';

export type PieceColor = 'white' | 'black';

export type TimeCategory = 'bullet' | 'blitz' | 'rapid';

export interface TimeControl {
  id: string; // "1+0"
  label: string; // "1 минута"
  baseSec: number; // базовое время
  incSec: number; // инкремент
  category: TimeCategory;
}

/** Поддерживаемые контроли времени (как на Chess.com). */
export const TIME_CONTROLS: readonly TimeControl[] = [
  { id: '1+0', label: '1 минута', baseSec: 60, incSec: 0, category: 'bullet' },
  { id: '3+0', label: '3 минуты', baseSec: 180, incSec: 0, category: 'blitz' },
  { id: '3+2', label: '3 + 2', baseSec: 180, incSec: 2, category: 'blitz' },
  { id: '10+0', label: '10 минут', baseSec: 600, incSec: 0, category: 'rapid' },
];

export function findTimeControl(id: string): TimeControl | undefined {
  return TIME_CONTROLS.find((tc) => tc.id === id);
}

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

/** Пользователь (REST и авторизация). */
export interface AuthUser {
  id: string;
  username: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}

/** Строка истории партий. */
export interface MyGameRow {
  id: string;
  result: string | null;
  reason: string | null;
  timeControl: string;
  white: string;
  black: string;
  myColor: 'w' | 'b';
  myDelta: number | null;
  endedAt: string | null;
}

/** Полная запись партии (для анализа). */
export interface GameRecord {
  id: string;
  pgn: string;
  result: string | null;
  reason: string | null;
  timeControl: string;
  white: { username: string; ratingBefore: number | null };
  black: { username: string; ratingBefore: number | null };
  whiteRatingDelta: number | null;
  blackRatingDelta: number | null;
  endedAt: string | null;
}

export type GameEndReason =
  | 'checkmate'
  | 'resignation'
  | 'timeout'
  | 'timeout-insufficient-material'
  | 'draw-agreed'
  | 'stalemate'
  | 'insufficient-material'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'abandoned';

export interface GameOutcome {
  result: GameResult;
  reason: GameEndReason;
  winner: PieceColor | null; // null при ничьей
}
