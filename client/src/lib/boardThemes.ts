import type { TextureKind } from './textures';

/** Цветовые темы доски — теперь с процедурными текстурами. */
export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
  texture: TextureKind;
  seed: number;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'green', name: 'Классика', light: '#eeeed2', dark: '#779656', texture: 'canvas', seed: 11 },
  { id: 'brown', name: 'Дерево', light: '#f0d9b5', dark: '#b58863', texture: 'wood', seed: 3 },
  { id: 'walnut', name: 'Орех', light: '#d9c3a0', dark: '#7b5138', texture: 'wood', seed: 8 },
  { id: 'blue', name: 'Мрамор', light: '#dee3e6', dark: '#5d8aa8', texture: 'marble', seed: 5 },
  { id: 'purple', name: 'Аметист', light: '#e0d8f0', dark: '#6a5aa0', texture: 'velvet', seed: 7 },
  { id: 'gray', name: 'Сланец', light: '#d8d8d8', dark: '#6b6b6b', texture: 'stone', seed: 9 },
];

export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}
