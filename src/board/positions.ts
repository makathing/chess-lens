import { Chess } from "chess.js";
import { kingSquare } from "@/chess/squares";

export interface Step {
  fen: string;
  from?: string;
  to?: string;
  san?: string;
  /** Square of the king that is in check after this move, if any. */
  check?: string;
  /** Square of the king that is checkmated, if this move mates. */
  mate?: string;
}

/** Positions after each move of a SAN list; [0] is the start. Stops quietly at an unreadable move. */
export function positions(sans: string[], startFen?: string): Step[] {
  const c = new Chess(startFen);
  const out: Step[] = [{ fen: c.fen() }];
  for (const s of sans) {
    try {
      const m = c.move(s);
      const fen = c.fen();
      const k = c.inCheck() ? kingSquare(fen, c.turn()) ?? undefined : undefined;
      out.push({ fen, from: m.from, to: m.to, san: m.san, check: k, mate: k && c.isCheckmate() ? k : undefined });
    } catch {
      break;
    }
  }
  return out;
}

export type PieceCode = "wK" | "wQ" | "wR" | "wB" | "wN" | "wP" | "bK" | "bQ" | "bR" | "bB" | "bN" | "bP";

/** FEN placement → 64 squares (a8 first), each a piece code or null. */
export function boardOf(fen: string): (PieceCode | null)[] {
  const out: (PieceCode | null)[] = [];
  for (const row of fen.split(" ")[0].split("/")) {
    for (const ch of row) {
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) out.push(null);
      else out.push(((ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase()) as PieceCode);
    }
  }
  while (out.length < 64) out.push(null);
  return out.slice(0, 64);
}
