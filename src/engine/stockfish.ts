/**
 * Stockfish (lite, single-threaded WASM) in a Web Worker, loaded only when a review is requested.
 * Single-threaded because GitHub Pages can't send the cross-origin-isolation headers threads need.
 */
export interface Eval {
  cp: number; // from White's side, mate scores clamped to ±1500
  mate: number | null;
  best?: string; // UCI
}

export type Judgement = "inaccuracy" | "mistake" | "blunder";

/** Lichess's win-chance curve: centipawns → White's chance of winning, 0–100. */
export function winPct(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
/** Lichess thresholds on the mover's drop in win chance. */
export function judge(drop: number): Judgement | null {
  return drop >= 30 ? "blunder" : drop >= 20 ? "mistake" : drop >= 10 ? "inaccuracy" : null;
}

export class Engine {
  private w: Worker;
  private ready: Promise<void>;
  private listener: ((line: string) => void) | null = null;

  constructor() {
    this.w = new Worker(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`);
    this.w.onmessage = (e) => this.listener?.(String(e.data));
    this.ready = this.until("uciok", "uci").then(() => this.until("readyok", "isready")).then(() => undefined);
  }

  private until(token: string, send: string): Promise<string[]> {
    return new Promise((resolve) => {
      const lines: string[] = [];
      this.listener = (l) => {
        lines.push(l);
        if (l.startsWith(token)) resolve(lines);
      };
      this.w.postMessage(send);
    });
  }

  async evaluate(fen: string, depth = 12): Promise<Eval> {
    await this.ready;
    this.w.postMessage(`position fen ${fen}`);
    const lines = await this.until("bestmove", `go depth ${depth}`);
    const whiteToMove = fen.split(" ")[1] === "w";
    let cp = 0, mate: number | null = null;
    for (const l of lines) {
      const m = l.match(/score (cp|mate) (-?\d+)/);
      if (m && l.includes(" pv ")) {
        if (m[1] === "cp") {
          cp = Number(m[2]);
          mate = null;
        } else {
          mate = Number(m[2]);
          cp = Math.sign(mate || 1) * 1500;
        }
      }
    }
    const best = lines.find((l) => l.startsWith("bestmove"))?.split(" ")[1];
    if (!whiteToMove) {
      cp = -cp;
      if (mate !== null) mate = -mate;
    }
    // side to move is already mated: score from the mover's loss
    if (best === "(none)" && mate === 0) cp = whiteToMove ? -1500 : 1500;
    return { cp, mate, best };
  }

  dispose() {
    this.w.terminate();
  }
}
