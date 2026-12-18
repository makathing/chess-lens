/**
 * Opening names for move sequences, longest match wins. Standard names only; this is the vocabulary
 * the explorer uses so every branch reads as chess ("Vienna Game · 1.e4 e5 2.Nc3"), not just moves.
 */
const BOOK: Record<string, string> = {
  e4: "King’s Pawn",
  d4: "Queen’s Pawn",
  c4: "English Opening",
  Nf3: "Réti Opening",
  e3: "Van ’t Kruijs Opening",
  g3: "King’s Fianchetto",
  b3: "Nimzo-Larsen Attack",
  f4: "Bird’s Opening",
  "e4 e5": "Open Game",
  "e4 c5": "Sicilian Defence",
  "e4 e6": "French Defence",
  "e4 c6": "Caro-Kann Defence",
  "e4 d5": "Scandinavian Defence",
  "e4 d6": "Pirc Defence",
  "e4 g6": "Modern Defence",
  "e4 Nf6": "Alekhine’s Defence",
  "e4 b6": "Owen’s Defence",
  "e4 Nc6": "Nimzowitsch Defence",
  "e4 e5 Nf3": "King’s Knight Opening",
  "e4 e5 Nc3": "Vienna Game",
  "e4 e5 Bc4": "Bishop’s Opening",
  "e4 e5 f4": "King’s Gambit",
  "e4 e5 d4": "Centre Game",
  "e4 e5 Qh5": "Wayward Queen Attack",
  "e4 e5 d3": "King’s Pawn, d3 line",
  "e4 e5 Nf3 Nc6": "King’s Knight Opening",
  "e4 e5 Nf3 Nf6": "Petrov’s Defence",
  "e4 e5 Nf3 d6": "Philidor Defence",
  "e4 e5 Nf3 Nc6 Bb5": "Ruy Lopez",
  "e4 e5 Nf3 Nc6 Bc4": "Italian Game",
  "e4 e5 Nf3 Nc6 d4": "Scotch Game",
  "e4 e5 Nf3 Nc6 Nc3": "Three Knights Game",
  "e4 e5 Nc3 Nf6": "Vienna Game, Falkbeer",
  "e4 e5 Nc3 Nc6": "Vienna Game, Max Lange",
  "e4 c5 Nf3": "Open Sicilian",
  "e4 c5 c3": "Alapin Sicilian",
  "e4 c5 Nc3": "Closed Sicilian",
  "e4 c5 d4": "Smith-Morra Gambit",
  "e4 d5 exd5": "Scandinavian Defence",
  "e4 d5 exd5 Qxd5": "Scandinavian, Main Line",
  "e4 d5 exd5 Qxd5 Nc3": "Scandinavian, Main Line",
  "e4 c6 d4": "Caro-Kann Defence",
  "e4 e6 d4": "French Defence",
  "d4 d5": "Closed Game",
  "d4 Nf6": "Indian Defence",
  "d4 d5 c4": "Queen’s Gambit",
  "d4 d5 Bf4": "London System",
  "d4 Nf6 Bf4": "London System",
  "d4 d5 Nf3": "Queen’s Pawn Game",
  "d4 d5 e3": "Queen’s Pawn Game",
  "d4 d5 Nc3": "Veresov Attack",
  "d4 d5 Bg5": "Pseudo-Trompowsky",
  "d4 d5 c4 e6": "Queen’s Gambit Declined",
  "d4 d5 c4 c6": "Slav Defence",
  "d4 d5 c4 dxc4": "Queen’s Gambit Accepted",
  "d4 Nf6 c4": "Indian Game",
  "d4 Nf6 c4 g6": "King’s Indian Defence",
  "d4 Nf6 c4 e6": "Indian Game",
  "d4 f5": "Dutch Defence",
  "c4 e5": "English, Reversed Sicilian",
  "Nf3 d5": "Réti Opening",
};

/** Name for a sequence of SAN moves (longest book prefix). */
export function openingName(sans: string[]): string {
  for (let k = Math.min(sans.length, 6); k > 0; k--) {
    const name = BOOK[sans.slice(0, k).join(" ")];
    if (name) return name;
  }
  return "";
}

/** "e4 e5 Nc3" → "1.e4 e5 2.Nc3"; startPly lets you number a sub-line. */
export function numbered(sans: string[], startPly = 0): string {
  return sans
    .map((s, i) => {
      const ply = startPly + i;
      if (ply % 2 === 0) return `${ply / 2 + 1}.${s}`;
      return i === 0 ? `${Math.floor(ply / 2) + 1}…${s}` : s;
    })
    .join(" ");
}
