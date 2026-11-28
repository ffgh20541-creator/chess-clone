/** Цветовые темы доски (в стиле Chess.com). */
export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'green', name: 'Классика', light: '#eeeed2', dark: '#769656' },
  { id: 'brown', name: 'Дерево', light: '#f0d9b5', dark: '#b58863' },
  { id: 'blue', name: 'Океан', light: '#dee3e6', dark: '#5d8aa8' },
  { id: 'purple', name: 'Аметист', light: '#e0d8f0', dark: '#6a5aa0' },
  { id: 'gray', name: 'Сланец', light: '#d8d8d8', dark: '#6b6b6b' },
];

export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}
