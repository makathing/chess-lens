import { Chess } from "chess.js";
import type { Game, GameFacts, PieceType } from "./types";
import { kingSquare, rel } from "@/chess/squares";

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Seconds left after each ply, from the PGN's [%clk h:mm:ss.s] comments. */
export function parseClocks(pgn: string): number[] {
  const out: number[] = [];
  for (const m of pgn.matchAll(/%clk (\d+):(\d+):(\d+(?:\.\d+)?)/g)) out.push(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  return out;
}

/** Replays one game and extracts everything the analysis needs. Returns null if the PGN can't be read. */
export function gameFacts(g: Pick<Game, "pgn" | "fen" | "color" | "how" | "outcome" | "base" | "standard">): GameFacts | null {
  if (!g.pgn || !g.standard) return null;
  const chess = new Chess();
  try {
    chess.loadPgn(g.pgn);
  } catch {
    return null;
  }
  const hist = chess.history({ verbose: true });
  const my = g.color;
  const pieceMoves: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const pieceLost = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const myDest: number[] = [];
  const lostAt: number[] = [];
  const material: number[] = [0];
  let castle: GameFacts["castle"] = null;
  let castleMove: number | null = null;
  let promotions = 0;
  let mat = 0;
  hist.forEach((m, i) => {
    const moveNo = Math.floor(i / 2) + 1;
    if (m.color === my) {
      myDest.push(rel(m.to, my));
      pieceMoves[m.piece as PieceType]++;
      if (!castle && (m.san.startsWith("O-O"))) {
        castle = m.san.startsWith("O-O-O") ? "Q" : "K";
        castleMove = moveNo;
      }
      if (m.promotion) {
        promotions++;
        mat += VALUE[m.promotion] - 1;
      }
      if (m.captured) mat += VALUE[m.captured];
    } else {
      if (m.captured) {
        lostAt.push(rel(m.to, my));
        if (m.captured !== "k") pieceLost[m.captured as keyof typeof pieceLost]++;
        mat -= VALUE[m.captured];
      }
      if (m.promotion) mat -= VALUE[m.promotion] - 1;
    }
    // record after the second ply of each full move (and after the last ply)
    if (i % 2 === 1 || i === hist.length - 1) material[moveNo] = mat;
  });
  const clocks = parseClocks(g.pgn);
  const myClocks = clocks.filter((_, i) => (i % 2 === 0) === (my === "w"));
  const opp = my === "w" ? "b" : "w";
  const myKing = g.fen ? kingSquare(g.fen, my) : null;
  const oppKing = g.fen ? kingSquare(g.fen, opp) : null;
  return {
    plies: hist.length,
    sans: hist.map((m) => m.san),
    clocks,
    myDest,
    lostAt,
    pieceMoves,
    pieceLost,
    castle,
    castleMove,
    promotions,
    material,
    matedAt: g.outcome === "L" && g.how === "checkmated" && myKing ? rel(myKing, my) : null,
    mateGivenAt: g.outcome === "W" && g.how === "checkmated" && oppKing ? rel(oppKing, my) : null,
    minClockShare: g.base > 0 && myClocks.length ? Math.min(...myClocks) / g.base : null,
  };
}
