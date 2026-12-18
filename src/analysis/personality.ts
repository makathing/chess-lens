import { score, type Report } from "./report";

export type TraitKey = "aggression" | "speed" | "endurance" | "solidity" | "adventure";
export type ArchetypeKey = "attacker" | "tactician" | "gambiteer" | "strategist" | "grinder" | "fortress" | "speedster";

export interface Trait {
  key: TraitKey;
  name: string;
  value: number; // 0–100
  /** The numbers behind the score, in plain words. */
  why: string;
}

export interface Archetype {
  key: ArchetypeKey;
  name: string;
  piece: "q" | "n" | "p" | "b" | "r" | "k" | "clock";
  color: string;
  tagline: string;
  spirit: string;
}

export const ARCHETYPES: Record<ArchetypeKey, Archetype & { weights: Partial<Record<TraitKey, number>> }> = {
  attacker: { key: "attacker", name: "The Attacker", piece: "q", color: "#dc2626", tagline: "Goes straight for the king: lots of mates, few draws.", spirit: "Mikhail Tal", weights: { aggression: 1, solidity: -0.4, adventure: 0.2 } },
  tactician: { key: "tactician", name: "The Tactician", piece: "n", color: "#2563eb", tagline: "Wins short, sharp games where one combination decides it.", spirit: "Garry Kasparov", weights: { aggression: 0.6, adventure: 0.5, endurance: -0.5 } },
  gambiteer: { key: "gambiteer", name: "The Gambiteer", piece: "p", color: "#ea580c", tagline: "Gives material early for time and the initiative.", spirit: "Paul Morphy", weights: { adventure: 1.2, aggression: 0.3 } },
  strategist: { key: "strategist", name: "The Strategist", piece: "b", color: "#7c3aed", tagline: "Quiet openings and plans that pay off late.", spirit: "Anatoly Karpov", weights: { endurance: 0.6, solidity: 0.6, aggression: -0.5, adventure: -0.4 } },
  grinder: { key: "grinder", name: "The Grinder", piece: "r", color: "#0f766e", tagline: "Squeezes long games and scores in the endgame.", spirit: "Magnus Carlsen", weights: { endurance: 1.2, solidity: 0.3 } },
  fortress: { key: "fortress", name: "The Fortress", piece: "k", color: "#475569", tagline: "Hard to beat: rarely mated, saves bad positions.", spirit: "Tigran Petrosian", weights: { solidity: 1.2, aggression: -0.3 } },
  speedster: { key: "speedster", name: "The Speed Demon", piece: "clock", color: "#ca8a04", tagline: "Lives on the clock and wins on time.", spirit: "Hikaru Nakamura", weights: { speed: 1.2 } },
};

export interface Personality {
  type: Archetype;
  streak: Archetype;
  traits: Trait[];
  evidence: string[];
}

/** Maps x from the range [lo, hi] onto 0–100, clamped. lo may be above hi for "less is more". */
const band = (x: number, lo: number, hi: number) => Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100));
const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
const pc = (x: number) => `${Math.round(x * 100)}%`;
const share = (a: number, b: number) => (b ? a / b : 0);

/**
 * Five traits, each scored against fixed reference ranges for club players, then the closest archetype.
 * The ranges are a first draft: they put typical play near 50 and are not fitted to a population yet.
 */
export function personality(r: Report): Personality | null {
  const N = r.all.n;
  if (N < 50) return null;
  const mateWins = share(r.mates.n, r.all.w);
  const drawRate = share(r.all.d, N);
  const totalMoves = Object.values(r.pieces.moves).reduce((a, b) => a + b, 0) || 1;
  const queenShare = r.pieces.moves.q / totalMoves;
  const troubleShare = r.clock.hasClock ? share(r.clock.trouble.n, N) : 0.25;
  const winsOnTime = share(r.games.filter((g) => g.outcome === "W" && g.how === "timeout").length, r.all.w);
  const longScore = r.length.long.n >= 20 ? score(r.length.long) : 0.5;
  const matedShare = share(r.mated.n, r.all.l);
  const comeback = r.comeback.n >= 20 ? score(r.comeback) : 0.3;
  const gambitShare = share(r.variety.gambits.n, N);
  const varietyPer1000 = (r.variety.for80 / N) * 1000;

  const traits: Trait[] = [
    { key: "aggression", name: "Aggression", value: mean([band(mateWins, 0.15, 0.45), band(drawRate, 0.12, 0.02), band(queenShare, 0.08, 0.16)]), why: `${pc(mateWins)} of wins by mate · ${pc(drawRate)} draws` },
    { key: "adventure", name: "Adventure", value: mean([band(gambitShare, 0.02, 0.15), band(Math.min(varietyPer1000, 40), 5, 30)]), why: `${r.variety.for80} openings cover 80% of your games · ${pc(gambitShare)} gambits` },
    { key: "speed", name: "Speed", value: mean([band(troubleShare, 0.5, 0.1), band(winsOnTime, 0.05, 0.3)]), why: `${pc(troubleShare)} of games reach time trouble · ${pc(winsOnTime)} of wins on time` },
    { key: "solidity", name: "Solidity", value: mean([band(drawRate, 0.02, 0.12), band(matedShare, 0.5, 0.15), band(comeback, 0.25, 0.45)]), why: `${pc(matedShare)} of losses by mate · ${pc(comeback)} after falling behind` },
    { key: "endurance", name: "Endurance", value: mean([band(longScore, 0.35, 0.6), band(r.length.avgMoves, 25, 45)]), why: `${pc(longScore)} in games past move 50 · ${r.length.avgMoves.toFixed(0)} moves a game` },
  ];
  const v = Object.fromEntries(traits.map((t) => [t.key, t.value - 50])) as Record<TraitKey, number>;
  const fit = Object.values(ARCHETYPES)
    .map((a) => ({ a, s: Object.entries(a.weights).reduce((sum, [k, w]) => sum + v[k as TraitKey] * (w ?? 0), 0) }))
    .sort((x, y) => y.s - x.s);
  const strip = ({ weights: _w, ...a }: (typeof ARCHETYPES)[ArchetypeKey]): Archetype => a;

  const evidence: string[] = [];
  if (r.length.short.n >= 30) evidence.push(`You score ${pc(score(r.length.short))} in games of 25 moves or fewer`);
  if (r.length.long.n >= 30) evidence.push(`${pc(score(r.length.long))} in games past move 50`);
  evidence.push(`${pc(mateWins)} of your wins end in mate`, `you draw ${pc(drawRate)} of the time`);
  return { type: strip(fit[0].a), streak: strip(fit[1].a), traits: traits.sort((a, b) => b.value - a.value), evidence };
}
