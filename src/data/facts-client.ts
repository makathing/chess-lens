import type { Game, GameFacts } from "./types";
import { gameFacts } from "./facts";

type Out = [string, GameFacts | null][];

/**
 * Replays games in a pool of Web Workers, one per spare CPU core. Replaying a PGN with chess.js costs
 * about 10 ms, so a 6,000-game history takes a minute on one thread and seconds across several.
 */
export class FactsClient {
  private workers: Worker[] = [];
  private busy: boolean[] = [];
  private queue: { id: number; games: unknown[] }[] = [];
  private seq = 0;
  private pending = new Map<number, (f: Out) => void>();

  constructor(size = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1))) {
    try {
      for (let i = 0; i < size; i++) {
        const w = new Worker(new URL("./facts.worker.ts", import.meta.url), { type: "module" });
        w.onmessage = (e) => {
          this.busy[i] = false;
          const cb = this.pending.get(e.data.id);
          this.pending.delete(e.data.id);
          cb?.(e.data.facts);
          this.pump();
        };
        this.workers.push(w);
        this.busy.push(false);
      }
    } catch {
      this.workers = []; // no worker support: fall back to the main thread
    }
  }

  private pump() {
    for (let i = 0; i < this.workers.length && this.queue.length; i++) {
      if (this.busy[i]) continue;
      this.busy[i] = true;
      this.workers[i].postMessage(this.queue.shift());
    }
  }

  compute(games: Game[]): Promise<Out> {
    const slim = games.map(({ id, pgn, fen, color, how, outcome, base, standard }) => ({ id, pgn, fen, color, how, outcome, base, standard }));
    if (!this.workers.length) return Promise.resolve(slim.map((g) => [g.id, gameFacts(g)]));
    const id = ++this.seq;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.queue.push({ id, games: slim });
      this.pump();
    });
  }

  dispose() {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
  }
}
