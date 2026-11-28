import type { BoardTheme } from './boardThemes';

/** Базовый цвет клетки с учётом темы. */
export function baseColor(square: string, theme: BoardTheme): string {
  const file = square.charCodeAt(0) - 97; // a=0 … h=7
  const rank = Number(square[1]);
  return (file + rank) % 2 === 0 ? theme.light : theme.dark;
}

/** Полупрозрачная заливка поверх базового цвета клетки (последний ход, выбор). */
export function overlayStyle(square: string, rgba: string, theme: BoardTheme) {
  return { background: `linear-gradient(${rgba}, ${rgba}), ${baseColor(square, theme)}` };
}

/** Красное свечение — король под шахом. */
export function checkStyle(square: string, theme: BoardTheme) {
  return {
    background: `radial-gradient(ellipse at center, rgba(233,4,4,0.55) 0 25%, rgba(181,0,0,0.35) 45%, transparent 68%), ${baseColor(square, theme)}`,
  };
}

/** Точка на клетке — возможный тихий ход. */
export function dotStyle(square: string, theme: BoardTheme) {
  return {
    background: `radial-gradient(circle, rgba(0,0,0,0.19) 0 23%, transparent 24%), ${baseColor(square, theme)}`,
  };
}

/** Кольцо на клетке — возможное взятие. */
export function ringStyle(square: string, theme: BoardTheme) {
  return {
    background: `radial-gradient(circle, transparent 0 78%, rgba(0,0,0,0.19) 79% 100%), ${baseColor(square, theme)}`,
  };
}
