import { FallbackEngine } from './fallback';
import { StockfishEngine } from './stockfish';
import type { BotEngine } from './types';

let enginePromise: Promise<BotEngine> | null = null;

/** Определяет точку входа движка (файл скопирован скриптом copy-engine.mjs). */
async function resolveWorkerUrl(): Promise<string> {
  try {
    const res = await fetch('/engine/stockfish/manifest.json');
    const manifest = (await res.json()) as { entry?: string };
    if (manifest.entry) return `/engine/stockfish/${manifest.entry}`;
  } catch {
    /* используем путь по умолчанию */
  }
  return '/engine/stockfish/stockfish-19-lite-single.js';
}

/**
 * Единственный экземпляр движка на всё приложение.
 * Основной вариант — Stockfish WASM; при сбое загрузки — встроенный минимакс,
 * чтобы режим «против компьютера» продолжал работать.
 */
export function getBotEngine(): Promise<BotEngine> {
  enginePromise ??= (async () => {
    try {
      const url = await resolveWorkerUrl();
      const engine = new StockfishEngine(url);
      await engine.init();
      console.info(`Движок загружен: ${engine.name}`);
      return engine;
    } catch (err) {
      console.warn('Stockfish недоступен — включаю встроенный движок:', err);
      return new FallbackEngine();
    }
  })();
  return enginePromise;
}
