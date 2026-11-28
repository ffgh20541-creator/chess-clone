#!/usr/bin/env node
/**
 * Копирует WASM-файлы Stockfish из node_modules в client/public/engine/stockfish.
 *
 * Пакет `stockfish` весит ~205 МБ и содержит несколько сборок (полная NNUE ~99 МБ,
 * многопоточные, требующие SharedArrayBuffer и COOP/COEP-заголовков). Для браузера
 * берём лёгкую однопоточную сборку `*-lite-single` (~1.9 МБ): она не требует
 * SharedArrayBuffer и работает на обычном dev-сервере.
 *
 * Запуск: `npm run copy:engine` (из папки client).
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const clientRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const binDir = resolve(clientRoot, 'node_modules/stockfish/bin');
const dest = resolve(clientRoot, 'public/engine/stockfish');

if (!existsSync(binDir)) {
  console.error('✖ Файлы Stockfish не найдены: node_modules/stockfish/bin');
  console.error('  Сначала выполните: npm install (в папке client)');
  process.exit(1);
}

const files = readdirSync(binDir);
const pick = (patterns) =>
  patterns.map((p) => files.find((f) => p.test(f))).filter(Boolean);

// Приоритет: однопоточная лёгкая сборка; запасной вариант — полная однопоточная.
const lite = pick([/-lite-single\.js$/, /-lite-single\.wasm$/]);
const single = pick([/-single\.js$/, /-single\.wasm$/]);
const chosen = lite.length === 2 ? lite : single;

if (chosen.length < 2) {
  console.error('✖ В node_modules/stockfish/bin не найдена подходящая однопоточная сборка:');
  console.error('  ' + files.join(', '));
  process.exit(1);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });

for (const f of chosen) {
  copyFileSync(join(binDir, f), join(dest, f));
}
if (files.includes('Copying.txt')) {
  copyFileSync(join(binDir, 'Copying.txt'), join(dest, 'Copying.txt')); // лицензия Stockfish (GPLv3)
}

const entry = chosen.find((f) => f.endsWith('.js'));
writeFileSync(
  join(dest, 'manifest.json'),
  JSON.stringify({ entry, generatedAt: new Date().toISOString() }, null, 2),
);

console.log(`✔ Stockfish скопирован → public/engine/stockfish/`);
for (const f of readdirSync(dest)) {
  const kb = statSync(join(dest, f)).size / 1024;
  console.log(`   ${f} — ${kb > 1024 ? (kb / 1024).toFixed(1) + ' МБ' : Math.round(kb) + ' КБ'}`);
}
console.log(`   Точка входа (Web Worker): /engine/stockfish/${entry}`);
