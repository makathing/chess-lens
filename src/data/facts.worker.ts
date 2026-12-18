/// <reference lib="webworker" />
// Replays games off the main thread: thousands of PGNs take a few seconds with chess.js.
import { gameFacts } from "./facts";
import type { Game, GameFacts } from "./types";

type Req = { id: number; games: Pick<Game, "id" | "pgn" | "fen" | "color" | "how" | "outcome" | "base" | "standard">[] };
type Res = { id: number; facts: [string, GameFacts | null][] };

self.onmessage = (e: MessageEvent<Req>) => {
  const facts: Res["facts"] = e.data.games.map((g) => [g.id, gameFacts(g)]);
  (self as unknown as Worker).postMessage({ id: e.data.id, facts } satisfies Res);
};
