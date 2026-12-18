import { points } from "@/data/normalize";
import type { Color, GameX, PieceType, TimeClass } from "@/data/types";
import { rankOf } from "@/chess/squares";

export const TREE_DEPTH = 12;
/** Below this share of the starting clock you are "in time trouble". */
export const TROUBLE = 0.1;

export interface Tally {
  n: number;
  w: number;
  d: number;
  l: number;
  pts: number;
}
export const tally = (): Tally => ({ n: 0, w: 0, d: 0, l: 0, pts: 0 });
export function add(t: Tally, g: GameX) {
  t.n++;
  t.pts += points(g.outcome);
  if (g.outcome === "W") t.w++;
  else if (g.outcome === "D") t.d++;
  else t.l++;
}
export const score = (t: Tally) => (t.n ? t.pts / t.n : 0);

export interface TreeNode extends Tally {
  key: string; // "e4 e5 Nc3"
  san: string; // last move
  depth: number;
  children: string[];
  lastGameId: string; // most recent game through this node
}
export type Tree = Map<string, TreeNode>;

export interface SigGame {
  id: string;
  label: string;
  why: string;
}

export interface Report {
  tc: TimeClass;
  games: GameX[]; // the filtered games, oldest first
  byId: Map<string, GameX>;
  all: Tally;
  colour: Record<Color, Tally>;
  heat: { matedAt: number[]; mateGiven: number[]; lostAt: number[]; myDest: number[] };
  mated: { n: number; backRank: number };
  mates: { n: number; backRank: number };
  pieces: { moves: Record<PieceType, number>; lostPerGame: Record<Exclude<PieceType, "k">, number> };
  castling: Record<"K" | "Q" | "none", Tally & { avgMove: number }>;
  promotion: Tally;
  clock: {
    hasClock: boolean;
    trouble: Tally;
    calm: Tally;
    buckets: { label: string; t: Tally }[];
    lostOnTime: number;
    lostByMate: number;
    lostOnTimeAhead: number; // lost on time while up 3+ points of material
    losses: number;
  };
  material: { W: (number | null)[]; L: (number | null)[] };
  tree: Record<Color, Tree>;
  sig: { best?: SigGame; fastestMate?: SigGame; longest?: SigGame; toughest?: SigGame };
  rating: { t: number; r: number }[];
  sessions: { byIndex: { label: string; t: Tally }[]; afterLoss: Tally; afterWin: Tally; count: number };
  examples: { backRankMate?: string; flagWhileAhead?: string; troubleCollapse?: { id: string; ply: number; mat: number } };
}

const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" });

export function timeClasses(games: GameX[]): { tc: TimeClass; n: number }[] {
  const m = new Map<TimeClass, number>();
  for (const g of games) if (g.standard) m.set(g.tc, (m.get(g.tc) ?? 0) + 1);
  return [...m.entries()].map(([tc, n]) => ({ tc, n })).sort((a, b) => b.n - a.n);
}

export function buildReport(allGames: GameX[], tc: TimeClass): Report {
  const games = allGames.filter((g) => g.standard && g.tc === tc && g.f).sort((a, b) => a.end - b.end);
  const z64 = () => Array<number>(64).fill(0);
  const heat = { matedAt: z64(), mateGiven: z64(), lostAt: z64(), myDest: z64() };
  const all = tally();
  const colour = { w: tally(), b: tally() };
  const moves: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const lost = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const castling = { K: { ...tally(), avgMove: 0 }, Q: { ...tally(), avgMove: 0 }, none: { ...tally(), avgMove: 0 } };
  const promotion = tally();
  const trouble = tally();
  const calm = tally();
  const bucketDefs = [
    { label: "under 5%", max: 0.05 },
    { label: "5–10%", max: 0.1 },
    { label: "10–25%", max: 0.25 },
    { label: "25–50%", max: 0.5 },
    { label: "over 50%", max: Infinity },
  ];
  const buckets = bucketDefs.map((b) => ({ label: b.label, t: tally() }));
  let lostOnTime = 0, lostByMate = 0, lostOnTimeAhead = 0, hasClock = false;
  const matSum = { W: Array<number>(61).fill(0), L: Array<number>(61).fill(0) };
  const matN = { W: Array<number>(61).fill(0), L: Array<number>(61).fill(0) };
  const tree: Record<Color, Tree> = { w: new Map(), b: new Map() };
  const rating: Report["rating"] = [];
  const mated = { n: 0, backRank: 0 };
  const mates = { n: 0, backRank: 0 };
  let best: GameX | undefined, fastest: GameX | undefined, longest: GameX | undefined, toughest: GameX | undefined;
  let backRankMate: string | undefined, flagWhileAhead: string | undefined;
  let troubleCollapse: Report["examples"]["troubleCollapse"];

  for (const g of games) {
    const f = g.f;
    add(all, g);
    add(colour[g.color], g);
    rating.push({ t: g.end, r: g.myRating });
    f.myDest.forEach((i) => heat.myDest[i]++);
    f.lostAt.forEach((i) => heat.lostAt[i]++);
    if (f.matedAt !== null) {
      heat.matedAt[f.matedAt]++;
      mated.n++;
      if (rankOf(f.matedAt) === 1) {
        mated.backRank++;
        backRankMate = g.id; // keeps the most recent
      }
    }
    if (f.mateGivenAt !== null) {
      heat.mateGiven[f.mateGivenAt]++;
      mates.n++;
      if (rankOf(f.mateGivenAt) === 8) mates.backRank++;
    }
    for (const k of Object.keys(moves) as PieceType[]) moves[k] += f.pieceMoves[k];
    for (const k of Object.keys(lost) as (keyof typeof lost)[]) lost[k] += f.pieceLost[k];
    const c = castling[f.castle ?? "none"];
    add(c, g);
    if (f.castleMove) c.avgMove += f.castleMove;
    if (f.promotions) add(promotion, g);

    if (f.minClockShare !== null) {
      hasClock = true;
      add(f.minClockShare < TROUBLE ? trouble : calm, g);
      const bi = bucketDefs.findIndex((b) => f.minClockShare! < b.max);
      add(buckets[bi].t, g);
    }
    if (g.outcome === "L") {
      if (g.how === "timeout") {
        lostOnTime++;
        const endMat = f.material[f.material.length - 1] ?? 0;
        if (endMat >= 3) {
          lostOnTimeAhead++;
          flagWhileAhead = g.id;
        }
      } else if (g.how === "checkmated") lostByMate++;
    }
    // ahead on the board when the clock ran low, and lost anyway
    if (g.outcome === "L" && g.base > 0 && f.clocks.length) {
      const mine = g.color === "w" ? 0 : 1;
      for (let i = mine; i < f.clocks.length; i += 2) {
        if (f.clocks[i] >= TROUBLE * g.base) continue;
        const mv = Math.floor(i / 2) + 1;
        const mat = f.material[mv] ?? f.material[mv - 1] ?? 0;
        if (mat >= 2) troubleCollapse = { id: g.id, ply: i + 1, mat };
        break;
      }
    }
    if (g.outcome !== "D") {
      const key = g.outcome as "W" | "L";
      for (let mv = 1; mv <= 60 && mv < f.material.length; mv++) {
        if (f.material[mv] === undefined) continue;
        matSum[key][mv] += f.material[mv];
        matN[key][mv]++;
      }
    }
    // opening tree: every prefix once per game
    const t = tree[g.color];
    let parent = "";
    for (let d = 1; d <= Math.min(TREE_DEPTH, f.sans.length); d++) {
      const key = parent ? `${parent} ${f.sans[d - 1]}` : f.sans[0];
      let node = t.get(key);
      if (!node) {
        node = { ...tally(), key, san: f.sans[d - 1], depth: d, children: [], lastGameId: g.id };
        t.set(key, node);
        if (parent) t.get(parent)!.children.push(key);
      }
      add(node, g);
      node.lastGameId = g.id;
      parent = key;
    }
    // signature games
    if (g.outcome === "W" && (!best || g.oppRating > best.oppRating)) best = g;
    if (g.outcome === "W" && g.how === "checkmated" && (!fastest || f.plies < fastest.f.plies)) fastest = g;
    if (!longest || f.plies > longest.f.plies) longest = g;
    if (g.outcome === "L" && (!toughest || g.oppRating - g.myRating < toughest.oppRating - toughest.myRating)) toughest = g;
  }
  for (const k of ["K", "Q"] as const) castling[k].avgMove = castling[k].n ? castling[k].avgMove / castling[k].n : 0;
  const n = Math.max(1, all.n);
  const lostPerGame = Object.fromEntries(Object.entries(lost).map(([k, v]) => [k, v / n])) as Report["pieces"]["lostPerGame"];
  const avg = (k: "W" | "L") => matSum[k].map((v, i) => (matN[k][i] >= 30 ? v / matN[k][i] : null));

  const moveCount = (g: GameX) => Math.ceil(g.f.plies / 2);
  const sig: Report["sig"] = {};
  if (best) sig.best = { id: best.id, label: "Best win", why: `Beat a ${best.oppRating.toLocaleString("en-US")} · ${fmtDate(best.end)} · ${howWon(best.how)}` };
  if (fastest) sig.fastestMate = { id: fastest.id, label: "Fastest mate", why: `Checkmate in ${moveCount(fastest)} moves · ${fmtDate(fastest.end)}` };
  if (longest) sig.longest = { id: longest.id, label: "Longest game", why: `${moveCount(longest)} moves · ${resultWord(longest)} · ${fmtDate(longest.end)}` };
  if (toughest) sig.toughest = { id: toughest.id, label: "Toughest loss", why: `Lost to a ${toughest.oppRating.toLocaleString("en-US")} · ${fmtDate(toughest.end)}` };

  return {
    tc,
    games,
    byId: new Map(games.map((g) => [g.id, g])),
    all,
    colour,
    heat,
    mated,
    mates,
    pieces: { moves, lostPerGame },
    castling,
    promotion,
    clock: { hasClock, trouble, calm, buckets, lostOnTime, lostByMate, lostOnTimeAhead, losses: all.l },
    material: { W: avg("W"), L: avg("L") },
    tree,
    sig,
    rating,
    sessions: sessions(games),
    examples: { backRankMate, flagWhileAhead, troubleCollapse },
  };
}

function howWon(how: string) {
  return how === "checkmated" ? "by checkmate" : how === "timeout" ? "on time" : how === "resigned" ? "they resigned" : how === "abandoned" ? "they abandoned" : "won";
}
function resultWord(g: GameX) {
  if (g.outcome === "D") return "drawn";
  if (g.outcome === "W") return `won ${howWon(g.how)}`;
  return g.how === "timeout" ? "lost on time" : g.how === "checkmated" ? "lost to mate" : "lost";
}

/** A session is a run of games with less than 30 minutes between them. */
export function sessions(games: GameX[]): Report["sessions"] {
  const labels = ["1st game", "2nd", "3rd", "4th–5th", "6th–9th", "10th+"];
  const idxBucket = (i: number) => (i < 3 ? i : i < 5 ? 3 : i < 9 ? 4 : 5);
  const byIndex = labels.map((label) => ({ label, t: tally() }));
  const afterLoss = tally(), afterWin = tally();
  let count = 0, idx = 0;
  for (let i = 0; i < games.length; i++) {
    const g = games[i];
    const prev = games[i - 1];
    const newSession = !prev || g.end - prev.end > 30 * 60;
    if (newSession) {
      count++;
      idx = 0;
    } else {
      idx++;
      if (prev.outcome === "L") add(afterLoss, g);
      if (prev.outcome === "W") add(afterWin, g);
    }
    add(byIndex[idxBucket(idx)].t, g);
  }
  return { byIndex, afterLoss, afterWin, count };
}
