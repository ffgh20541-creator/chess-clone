#!/usr/bin/env node
/**
 * Проверка всех уроков и задач дня: каждый FEN должен загружаться в chess.js,
 * и у каждой задачи должен существовать хотя бы один ход-решение.
 * Запуск (из папки client): node scripts/verify-lessons.mjs
 */
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const data = JSON.parse(
  readFileSync(new URL('../src/data/lessons.json', import.meta.url), 'utf8'),
);

let errors = 0;
let puzzleSteps = 0;
let showSteps = 0;

function validatePuzzle(tag, step) {
  const chess = new Chess(step.fen);
  const moves = chess.moves({ verbose: true });
  const ok = moves.some((m) => {
    if (step.accept?.includes(m.from + m.to)) return true;
    if (step.targetSquare && m.to === step.targetSquare) return true;
    const test = new Chess(step.fen);
    test.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (step.givesCheck && test.isCheck()) return true;
    if (step.givesMate && test.isCheckmate()) return true;
    return false;
  });
  if (!ok) {
    console.error(`✖ ${tag}: ни один легальный ход не является решением`);
    errors++;
  }
}

function opponentInCheck(fen) {
  // Позиция некорректна, если сторона, чья очередь НЕ наступила, уже под шахом
  const flipped = fen.includes(' w ') ? fen.replace(' w ', ' b ') : fen.replace(' b ', ' w ');
  try {
    const c = new Chess(flipped);
    return c.isCheck();
  } catch {
    return false;
  }
}

for (const lesson of data.lessons) {
  lesson.steps.forEach((step, i) => {
    const tag = `${lesson.id} шаг ${i + 1}`;
    let chess;
    try {
      chess = new Chess(step.fen);
    } catch (e) {
      console.error(`✖ ${tag}: FEN не загружается — ${e.message}`);
      errors++;
      return;
    }
    if (opponentInCheck(step.fen)) {
      console.error(`✖ ${tag}: сторона не в очереди стоит под шахом`);
      errors++;
    }
    if (step.kind === 'puzzle') {
      puzzleSteps++;
      validatePuzzle(tag, step);
    } else {
      showSteps++;
    }
  });
}

for (const p of data.dailyPuzzles) {
  try {
    new Chess(p.fen);
  } catch (e) {
    console.error(`✖ задача дня ${p.id}: FEN не загружается — ${e.message}`);
    errors++;
    continue;
  }
  if (opponentInCheck(p.fen)) {
    console.error(`✖ задача дня ${p.id}: сторона не в очереди под шахом`);
    errors++;
  }
  validatePuzzle(`задача дня ${p.id}`, p);
}

if (errors > 0) {
  console.error(`\n✘ Ошибок: ${errors}`);
  process.exit(1);
}
console.log(
  `✔ Все позиции корректны: уроков ${data.lessons.length}, задач ${puzzleSteps} + демо ${showSteps}, задач дня ${data.dailyPuzzles.length}`,
);
