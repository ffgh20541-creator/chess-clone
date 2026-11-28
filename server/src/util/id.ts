import { randomInt } from 'node:crypto';

/** Код игровой комнаты без похожих символов (l, i, 1, 0, o). */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function roomCode(len = 6): string {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function guestName(): string {
  return `Гость-${1000 + randomInt(9000)}`;
}
