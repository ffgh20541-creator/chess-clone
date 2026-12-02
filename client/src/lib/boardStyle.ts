import type { BoardTheme } from './boardThemes';
import { frameGrain, grainLayer } from './textures';

/** Базовый цвет клетки с учётом темы. */
export function baseColor(square: string, theme: BoardTheme): string {
  const file = square.charCodeAt(0) - 97; // a=0 … h=7
  const rank = Number(square[1]);
  return (file + rank) % 2 === 0 ? theme.light : theme.dark;
}

function kindOf(square: string): 'light' | 'dark' {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  return (file + rank) % 2 === 0 ? 'light' : 'dark';
}

/** Собирает стек фонов: слои эффекта поверх зерна поверх базового цвета. */
function stacked(square: string, theme: BoardTheme, layers: string[]) {
  const grain = grainLayer(theme.texture, kindOf(square), theme.seed);
  const images = grain ? [...layers, grain] : layers;
  return {
    backgroundColor: baseColor(square, theme),
    ...(images.length > 0
      ? { backgroundImage: images.join(', '), backgroundSize: '140px 140px' }
      : {}),
  };
}

/** Стиль самой клетки с текстурой темы (для опций доски). */
export function squareBackground(theme: BoardTheme, kind: 'light' | 'dark') {
  const grain = grainLayer(theme.texture, kind, theme.seed);
  return {
    backgroundColor: kind === 'light' ? theme.light : theme.dark,
    ...(grain ? { backgroundImage: grain, backgroundSize: '140px 140px' } : {}),
  };
}

/** Деревянная рамка доски. */
export function frameBackground(theme: BoardTheme) {
  return {
    backgroundColor: theme.dark,
    backgroundImage: `linear-gradient(145deg, rgba(255,255,255,0.09), rgba(0,0,0,0.4)), ${frameGrain()}`,
    backgroundSize: 'auto, 140px 140px',
  };
}

/** Полупрозрачная заливка поверх текстуры клетки (последний ход, выбор). */
export function overlayStyle(square: string, rgba: string, theme: BoardTheme) {
  return stacked(square, theme, [`linear-gradient(${rgba}, ${rgba})`]);
}

/** Красное свечение — король под шахом. */
export function checkStyle(square: string, theme: BoardTheme) {
  return stacked(square, theme, [
    'radial-gradient(ellipse at center, rgba(233,4,4,0.5) 0 25%, rgba(181,0,0,0.3) 45%, transparent 68%)',
  ]);
}

/** Точка на клетке — возможный тихий ход. */
export function dotStyle(square: string, theme: BoardTheme) {
  return stacked(square, theme, [
    'radial-gradient(circle, rgba(0,0,0,0.22) 0 23%, transparent 24%)',
  ]);
}

/** Кольцо на клетке — возможное взятие. */
export function ringStyle(square: string, theme: BoardTheme) {
  return stacked(square, theme, [
    'radial-gradient(circle, transparent 0 78%, rgba(0,0,0,0.22) 79% 100%)',
  ]);
}
