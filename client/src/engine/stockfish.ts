import type { BotEngine, EngineMoveResult } from './types';

/** Настройки уровня сложности: UCI Skill Level (0–20) + лимиты поиска. */
export interface LevelSetting {
  skill: number;
  movetimeMs: number;
  maxDepth: number;
}

export const LEVEL_SETTINGS: Record<number, LevelSetting> = {
  1: { skill: 0, movetimeMs: 150, maxDepth: 1 },
  2: { skill: 1, movetimeMs: 200, maxDepth: 2 },
  3: { skill: 3, movetimeMs: 300, maxDepth: 3 },
  4: { skill: 5, movetimeMs: 400, maxDepth: 4 },
  5: { skill: 7, movetimeMs: 600, maxDepth: 5 },
  6: { skill: 9, movetimeMs: 800, maxDepth: 6 },
  7: { skill: 12, movetimeMs: 1000, maxDepth: 8 },
  8: { skill: 15, movetimeMs: 1200, maxDepth: 10 },
  9: { skill: 18, movetimeMs: 1500, maxDepth: 14 },
  10: { skill: 20, movetimeMs: 2000, maxDepth: 18 },
};

export const LEVEL_TITLES: Record<number, string> = {
  1: 'Новичок',
  2: 'Новичок+',
  3: 'Любитель',
  4: 'Любитель+',
  5: 'Средний',
  6: 'Средний+',
  7: 'Хороший',
  8: 'Сильный',
  9: 'Эксперт',
  10: 'Мастер',
};

interface PendingWait {
  pattern: RegExp;
  resolve: (line: string) => void;
  reject: (err: Error) => void;
}

/**
 * Обёртка над Stockfish WASM (Web Worker, протокол UCI).
 * Команды сериализуются цепочкой промисов — одновременных `go` не бывает.
 */
export class StockfishEngine implements BotEngine {
  readonly name = 'Stockfish 19 (WASM, lite-single)';
  private worker: Worker | null = null;
  private pending: PendingWait | null = null;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly workerUrl: string) {}

  /** Запускает воркер и ждёт uciok/readyok. */
  async init(timeoutMs = 20000): Promise<void> {
    this.worker = new Worker(this.workerUrl);
    this.worker.onmessage = (e: MessageEvent) => {
      const line = typeof e.data === 'string' ? e.data : '';
      if (line && this.pending && this.pending.pattern.test(line)) {
        this.pending.resolve(line);
      }
    };
    this.worker.onerror = () => {
      this.pending?.reject(new Error('Не удалось загрузить Stockfish WASM'));
    };

    const uci = this.waitLine(/^uciok/, timeoutMs);
    this.send('uci');
    await uci;

    const ready = this.waitLine(/^readyok/, timeoutMs);
    this.send('isready');
    await ready;
  }

  bestMove(fen: string, level: number, multiPv = 1): Promise<EngineMoveResult> {
    const run = this.chain.then(() => this.runBestMove(fen, level, multiPv));
    // Очередь живёт даже при ошибке предыдущего запроса
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Оценка позиции (сантипешки от точки зрения белых): ищем на заданную глубину. */
  evaluate(fen: string, depth = 10): Promise<number> {
    const run = this.chain.then(() => this.runEvaluate(fen, depth));
    this.chain = run.catch(() => undefined);
    return run;
  }

  destroy(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  private async runEvaluate(fen: string, depth: number): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Движок не инициализирован'));
        return;
      }
      let lastCp = 0;
      let finished = false;
      const worker = this.worker;
      const cleanup = () => {
        finished = true;
        worker.removeEventListener('message', handler);
      };
      const timer = setTimeout(() => {
        if (!finished) {
          cleanup();
          reject(new Error('Таймаут оценки позиции'));
        }
      }, 30000);
      const handler = (e: MessageEvent) => {
        if (finished) return;
        const line = typeof e.data === 'string' ? e.data : '';
        if (!line) return;
        const info = line.match(/^info .*score (cp|mate) (-?\d+)/);
        if (info) {
          let v = Number(info[2]);
          if (info[1] === 'mate') v = v > 0 ? 10000 : -10000;
          lastCp = v;
        }
        if (line.startsWith('bestmove')) {
          cleanup();
          clearTimeout(timer);
          // UCI score — от точки зрения ходящей стороны; приводим к белым
          const blackToMove = fen.split(' ')[1] === 'b';
          resolve(blackToMove ? -lastCp : lastCp);
        }
      };
      worker.addEventListener('message', handler);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${depth} movetime 300`);
    });
  }

  private send(cmd: string): void {
    this.worker?.postMessage(cmd);
  }

  /** Ожидает строку UCI, соответствующую pattern. Только один запрос одновременно. */
  private waitLine(pattern: RegExp, timeoutMs: number): Promise<string> {
    return new Promise((resolve, reject) => {
      if (this.pending) {
        reject(new Error('Движок занят'));
        return;
      }
      const timer = setTimeout(() => {
        this.pending = null;
        reject(new Error('Таймаут: движок не ответил'));
      }, timeoutMs);
      this.pending = {
        pattern,
        resolve: (line) => {
          clearTimeout(timer);
          this.pending = null;
          resolve(line);
        },
        reject: (err) => {
          clearTimeout(timer);
          this.pending = null;
          reject(err);
        },
      };
    });
  }

  private async runBestMove(fen: string, level: number, multiPv: number): Promise<EngineMoveResult> {
    const cfg = LEVEL_SETTINGS[level] ?? LEVEL_SETTINGS[5];
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Движок не инициализирован'));
        return;
      }
      const worker = this.worker;
      const candidates = new Map<number, { cp: number; move: string; multipv: number }>();
      let finished = false;
      const timer = setTimeout(() => {
        if (!finished) {
          cleanup();
          reject(new Error('Таймаут: движок не нашёл ход'));
        }
      }, cfg.movetimeMs + 20000);

      const cleanup = () => {
        finished = true;
        worker.removeEventListener('message', handler);
      };

      const handler = (e: MessageEvent) => {
        if (finished) return;
        const line = typeof e.data === 'string' ? e.data : '';
        if (!line) return;

        const info = line.match(/^info .*multipv (\d+) score (cp|mate) (-?\d+) .* pv (\S+)/);
        if (info) {
          let cp = Number(info[2]);
          if (info[1] === 'mate') cp = cp > 0 ? 10000 : -10000;
          candidates.set(Number(info[1]), {
            multipv: Number(info[1]),
            cp,
            move: info[3],
          });
        }

        if (line.startsWith('bestmove')) {
          cleanup();
          clearTimeout(timer);
          const token = line.trim().split(/\s+/)[1] ?? '';
          const best = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(token)
            ? {
                from: token.slice(0, 2),
                to: token.slice(2, 4),
                promotion: token.length === 5 ? (token[4] as 'q' | 'r' | 'b' | 'n') : undefined,
              }
            : null;
          resolve({
            best,
            candidates: [...candidates.values()].sort((a, b) => a.multipv - b.multipv),
          });
        }
      };

      worker.addEventListener('message', handler);
      this.send(`setoption name MultiPV value ${multiPv}`);
      this.send(`setoption name Skill Level value ${cfg.skill}`);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${cfg.maxDepth} movetime ${cfg.movetimeMs}`);
    });
  }
}
