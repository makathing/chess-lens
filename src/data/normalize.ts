import type { Game, RawGame, TimeClass } from "./types";

export const DRAW_CODES = new Set(["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"]);
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/** "https://www.chess.com/openings/Vienna-Game-Max-Lange-Defense-3.Bc4" → "Vienna Game Max Lange Defense". */
export function openingFromEco(eco?: string): string {
  if (!eco) return "";
  const slug = decodeURIComponent(eco.split("/openings/")[1] ?? "");
  if (!slug) return "";
  const words: string[] = [];
  for (const w of slug.split("-")) {
    if (/^\d/.test(w) || w.includes("...")) break; // move numbers start the move list
    words.push(w);
  }
  return words.join(" ").replace(/\s+/g, " ").trim();
}

export function parseTimeControl(tc: string): { base: number; inc: number } {
  if (!tc || tc.includes("/")) return { base: 0, inc: 0 }; // daily: "1/86400"
  const [b, i] = tc.split("+");
  return { base: Number(b) || 0, inc: Number(i) || 0 };
}

/** Raw API game → Game from `username`'s side, or null if the game isn't theirs. */
export function normalize(raw: RawGame, username: string): Game | null {
  const u = username.toLowerCase();
  const isWhite = raw.white.username.toLowerCase() === u;
  const isBlack = raw.black.username.toLowerCase() === u;
  if (!isWhite && !isBlack) return null;
  const me = isWhite ? raw.white : raw.black;
  const op = isWhite ? raw.black : raw.white;
  const outcome = me.result === "win" ? "W" : DRAW_CODES.has(me.result) ? "D" : "L";
  const { base, inc } = parseTimeControl(raw.time_control);
  const tc = (["bullet", "blitz", "rapid", "daily"].includes(raw.time_class) ? raw.time_class : "blitz") as TimeClass;
  const acc = raw.accuracies ? (isWhite ? raw.accuracies.white : raw.accuracies.black) : undefined;
  return {
    id: raw.url,
    url: raw.url,
    end: raw.end_time,
    tc,
    base,
    inc,
    rated: raw.rated !== false,
    standard: raw.rules === "chess" && (!raw.initial_setup || raw.initial_setup.startsWith(START)),
    color: isWhite ? "w" : "b",
    myRating: me.rating,
    oppRating: op.rating,
    oppName: op.username,
    outcome,
    how: outcome === "W" ? op.result : me.result,
    opening: openingFromEco(raw.eco),
    pgn: raw.pgn ?? "",
    fen: raw.fen ?? "",
    accuracy: acc,
  };
}

/** Score as a share: win 1, draw ½, loss 0. */
export function points(o: Game["outcome"]): number {
  return o === "W" ? 1 : o === "D" ? 0.5 : 0;
}
