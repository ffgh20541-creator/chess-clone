import { Chess } from 'chess.js';
import raw from './lessons.json';

/** Шаг урока: демонстрация или интерактивная задача. */
export interface LessonStep {
  kind: 'show' | 'puzzle';
  fen: string;
  title: string;
  text: string;
  /** ход-решение в UCI (например, 'e1g1'); любой из списка верный */
  accept?: string[];
  /** ход должен закончиться на этом поле */
  targetSquare?: string;
  /** ход должен объявлять шах */
  givesCheck?: boolean;
  /** ход должен давать мат */
  givesMate?: boolean;
  hint?: string;
  success?: string;
}

export interface Lesson {
  id: string;
  title: string;
  icon: string;
  level: string;
  description: string;
  steps: LessonStep[];
}

export interface DailyPuzzle {
  id: string;
  fen: string;
  task: string;
  hint?: string;
  accept?: string[];
  givesCheck?: boolean;
  givesMate?: boolean;
  solutionSan: string;
}

export const LESSONS: Lesson[] = raw.lessons as Lesson[];
export const DAILY_PUZZLES: DailyPuzzle[] = raw.dailyPuzzles as DailyPuzzle[];

export function findLesson(id: string | undefined): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/** Детерминированный выбор задачи дня по дате (одинаковая для всех пользователей). */
export function puzzleOfDay(dateStr: string): DailyPuzzle {
  let h = 0;
  for (let i = 0; i < dateStr.length; i++) {
    h = (h * 31 + dateStr.charCodeAt(i)) | 0;
  }
  return DAILY_PUZZLES[Math.abs(h) % DAILY_PUZZLES.length];
}

/** Проверяет ход пользователя в позиции шага. Возвращает true + SAN, если ход — решение. */
export function checkLessonMove(
  fen: string,
  step: Pick<LessonStep, 'accept' | 'targetSquare' | 'givesCheck' | 'givesMate'>,
  from: string,
  to: string,
): { ok: boolean; san?: string } {
  const probe = new Chess(fen);
  const legal = probe
    .moves({ verbose: true })
    .find((m) => m.from === from && m.to === to);
  if (!legal) return { ok: false };

  const applied = new Chess(fen);
  applied.move({ from, to, promotion: legal.promotion });
  const uci = from + to;

  if (step.accept?.includes(uci)) return { ok: true, san: applied.history()[0] };
  if (step.targetSquare && to === step.targetSquare) return { ok: true, san: applied.history()[0] };
  if (step.givesCheck && applied.isCheck()) return { ok: true, san: applied.history()[0] };
  if (step.givesMate && applied.isCheckmate()) return { ok: true, san: applied.history()[0] };
  return { ok: false };
}
