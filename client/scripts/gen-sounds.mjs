#!/usr/bin/env node
/**
 * Генерирует звуковые эффекты (WAV) в client/public/sounds/.
 * Синтез выполняется кодом — внешние аудиофайлы не нужны.
 *
 * Запуск: `npm run sounds` (из папки client).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100; // частота дискретизации
const dest = resolve(fileURLToPath(new URL('.', import.meta.url)), '../public/sounds');
mkdirSync(dest, { recursive: true });

/** Синтезирует PCM-буфер: fn(t) → отсчёт -1..1 */
function synth(dur, fn) {
  const n = Math.round(SR * dur);
  const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, fn(i / SR)));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  return data;
}

/** Оборачивает PCM в WAV-контейнер (16 бит, моно) */
function wav(pcm) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // моно
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

const env = (t, k) => Math.exp(-t * k); // экспоненциальное затухание
const sine = (t, f) => Math.sin(2 * Math.PI * f * t);

let seed = 42;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return (seed / 0x7fffffff) * 2 - 1;
};

// 1. Ход — глухой деревянный стук
const move = synth(0.09, (t) => 0.55 * sine(t, 240) * env(t, 55) + 0.18 * rnd() * env(t, 220));

// 2. Взятие — двойной удар
const capture = synth(0.14, (t) => {
  const hit = (t0, f) => {
    const dt = t - t0;
    if (dt < 0) return 0;
    return sine(dt, f) * env(dt, 45) + 0.3 * rnd() * env(dt, 260);
  };
  return 0.55 * hit(0, 200) + 0.45 * hit(0.05, 150);
});

// 3. Шах — настойчивый двойной тон
const check = synth(0.24, (t) => {
  const seg = (t0, f) => {
    const dt = t - t0;
    return dt < 0 ? 0 : sine(dt, f) * env(dt, 9);
  };
  return 0.35 * (seg(0, 740) + 0.9 * seg(0.1, 988));
});

// 4. Конец партии — короткое мажорное трезвучие
const gameEnd = synth(0.65, (t) => {
  const note = (t0, f) => {
    const dt = t - t0;
    if (dt < 0) return 0;
    const cutoff = dt < 0.28 ? 1 : Math.max(0, 1 - (dt - 0.28) / 0.08);
    return sine(dt, f) * env(dt, 5) * cutoff;
  };
  return 0.22 * (note(0, 523) + note(0.1, 659) + note(0.2, 784) + 0.9 * note(0.3, 1047));
});

// 5. Уведомление (предложение ничьей)
const notify = synth(0.16, (t) => 0.4 * sine(t, 880) * env(t, 12));

const files = {
  'move.wav': move,
  'capture.wav': capture,
  'check.wav': check,
  'game-end.wav': gameEnd,
  'notify.wav': notify,
};

for (const [name, pcm] of Object.entries(files)) {
  writeFileSync(join(dest, name), wav(pcm));
  console.log(`  sounds/${name} — ${(pcm.length / 1024).toFixed(1)} КБ`);
}
console.log('✔ Звуки сгенерированы → client/public/sounds/');
