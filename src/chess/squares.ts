/** Square helpers. Index 0 = a8, 7 = h8, 56 = a1, 63 = h1 (the order a FEN lists them). */
export const FILES = "abcdefgh";

export function sqIndex(sq: string): number {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]);
  return (8 - r) * 8 + f;
}
export function sqName(i: number): string {
  return FILES[i % 8] + (8 - Math.floor(i / 8));
}
/** Fold a square to the player's side: as Black, mirror the ranks so the player's back rank is always rank 1. */
export function rel(sq: string, color: "w" | "b"): number {
  if (color === "w") return sqIndex(sq);
  return sqIndex(sq[0] + (9 - Number(sq[1])));
}
/** Rank (1–8) of an index. */
export function rankOf(i: number): number {
  return 8 - Math.floor(i / 8);
}
/** Where a king of the given colour stands in a FEN, or null. */
export function kingSquare(fen: string, color: "w" | "b"): string | null {
  const rows = fen.split(" ")[0].split("/");
  const k = color === "w" ? "K" : "k";
  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) f += Number(ch);
      else {
        if (ch === k) return FILES[f] + (8 - r);
        f++;
      }
    }
  }
  return null;
}
