import { points } from "@/data/normalize";
import type { Color, GameX, PieceType, TcFilter, TimeClass } from "@/data/types";
import { rankOf } from "@/chess/squares";

export const TREE_DEPTH = 12;
/** Below this share of the starting clock you are "in time trouble". */
export const TROUBLE = 0.1;
/** A game is "lost on the board" from the first move you are this many points of material behind. */
export const SWING = 3;
export const PHASES = [
  { key: "opening", label: "Opening", range: "by move 15", max: 15 },
  { key: "middlegame", label: "Middlegame", range: "moves 16–35", max: 35 },
  { key: "endgame", label: "Endgame", range: "move 36 on", max: Infinity },
] as const;
export type Phase = (typeof PHASES)[number]["key"];
export const RATING_GAPS = [
  { label: "Much stronger", range: "+200 or more", min: 200, max: Infinity },
  { label: "Stronger", range: "+50 to +199", min: 50, max: 200 },
  { label: "Even", range: "within 50", min: -50, max: 50 },
  { label: "Weaker", range: "−50 to −199", min: -200, max: -50 },
  { label: "Much weaker", range: "−200 or less", min: -Infinity, max: -200 },
] as const;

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

/** How a decisive game ended. */
export type HowKey = "checkmated" | "timeout" | "resigned" | "abandoned" | "other";
export const HOW_KEYS: HowKey[] = ["checkmated", "timeout", "resigned", "abandoned", "other"];
export const howKey = (how: string): HowKey =>
  how === "checkmated" || how === "timeout" || how === "resigned" || how === "abandoned" ? how : "other";
const howTally = (): Record<HowKey, number> => ({ checkmated: 0, timeout: 0, resigned: 0, abandoned: 0, other: 0 });

/** An opening needs this many games before it can show up in lossBy. */
export const LOSS_BY_MIN = 20;
/** An opponent needs this many games before they can count as a nemesis. */
export const NEMESIS_MIN = 5;
export const OPP_NAMES_MAX = 500;

export interface Report {
  tc: TcFilter;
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
  /** Ratings are separate pools per time class, so with "all" they follow the most-played class only. */
  ratingTc: TimeClass;
  sessions: { byIndex: { label: string; t: Tally }[]; afterLoss: Tally; afterWin: Tally; count: number };
  examples: {
    backRankMate?: string;
    flagWhileAhead?: string;
    troubleCollapse?: { id: string; ply: number; mat: number };
    earlyCollapse?: { id: string; ply: number };
  };
  /** Up to three recent game ids for each kind of leak, newest first. */
  samples: Record<"trouble" | "flag" | "backRank" | "early" | "mated", string[]>;
  /** When each loss first fell SWING points behind. */
  phases: Record<Phase | "never", number>;
  conversion: Tally; // games where you were ever SWING+ points up
  comeback: Tally; // games where you were ever SWING+ points down
  vsRating: { label: string; range: string; t: Tally }[];
  form: { first100: Tally; last100: Tally; lastYear: Tally; bestStreak: number; peak?: { r: number; t: number }; current?: number };
  length: { avgMoves: number; short: Tally; long: Tally };
  variety: { openings: number; for80: number; gambits: Tally };
  /** How decisive games ended: losses by your result code, wins by the opponent's. Draws excluded. */
  how: { losses: Record<HowKey, number>; wins: Record<HowKey, number> };
  /** Openings (by g.opening) with LOSS_BY_MIN+ games, highest loss share first, max 8. */
  lossBy: { opening: { name: string; t: Tally }[] };
  /** Opponents met NEMESIS_MIN+ times, worst score first, max 10. Names are lowercase. */
  nemeses: { name: string; t: Tally }[];
  kpi: {
    favWhite?: { name: string; t: Tally };
    favBlack?: { name: string; t: Tally };
    avgOppRating: number;
    /** Mean of g.accuracy where Chess.com reported one, 0–100. */
    accuracy?: number;
    tcMix: { tc: TimeClass; n: number }[];
  };
  /** Up to OPP_NAMES_MAX most recent distinct opponent usernames, lowercase, newest first. */
  oppNames: string[];
  /** Lowercase opponent name → tally, for the names in oppNames. */
  oppTally: Map<string, Tally>;
}

const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" });

function classCounts(games: GameX[]): { tc: TimeClass; n: number }[] {
  const m = new Map<TimeClass, number>();
  for (const g of games) if (g.standard) m.set(g.tc, (m.get(g.tc) ?? 0) + 1);
  return [...m.entries()].map(([tc, n]) => ({ tc, n })).sort((a, b) => b.n - a.n);
}

/** "all" first (every standard game), then each time class by game count. Empty if there are no standard games. */
export function timeClasses(games: GameX[]): { tc: TcFilter; n: number }[] {
  const per = classCounts(games);
  if (!per.length) return [];
  return [{ tc: "all", n: per.reduce((a, c) => a + c.n, 0) }, ...per];
}

export function buildReport(allGames: GameX[], tc: TcFilter): Report {
  const games = allGames.filter((g) => g.standard && (tc === "all" || g.tc === tc) && g.f).sort((a, b) => a.end - b.end);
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
  let earlyCollapse: Report["examples"]["earlyCollapse"];
  const samples: Report["samples"] = { trouble: [], flag: [], backRank: [], early: [], mated: [] };
  const push = (k: keyof Report["samples"], id: string) => {
    samples[k].unshift(id);
    if (samples[k].length > 3) samples[k].pop();
  };
  const phases: Report["phases"] = { opening: 0, middlegame: 0, endgame: 0, never: 0 };
  const conversion = tally(), comeback = tally();
  const vsRating = RATING_GAPS.map((b) => ({ label: b.label, range: b.range, t: tally() }));
  const short = tally(), long = tally();
  let moveSum = 0;
  const openingCount = new Map<string, number>();
  const gambits = tally();
  const how = { losses: howTally(), wins: howTally() };
  const byOpening = new Map<string, Tally>();
  const byColourOpening: Record<Color, Map<string, Tally>> = { w: new Map(), b: new Map() };
  const byOpp = new Map<string, Tally>();
  let oppRatingSum = 0, accSum = 0, accN = 0;
  const tallyOf = <K,>(m: Map<K, Tally>, k: K) => {
    let t = m.get(k);
    if (!t) m.set(k, (t = tally()));
    return t;
  };

  const ratingTc: TimeClass = tc === "all" ? (classCounts(games)[0]?.tc ?? "blitz") : tc;
  for (const g of games) {
    const f = g.f;
    add(all, g);
    add(colour[g.color], g);
    if (g.tc === ratingTc) rating.push({ t: g.end, r: g.myRating });
    f.myDest.forEach((i) => heat.myDest[i]++);
    f.lostAt.forEach((i) => heat.lostAt[i]++);
    if (f.matedAt !== null) {
      heat.matedAt[f.matedAt]++;
      mated.n++;
      push("mated", g.id);
      if (rankOf(f.matedAt) === 1) {
        mated.backRank++;
        backRankMate = g.id; // keeps the most recent
        push("backRank", g.id);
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
        push("flag", g.id);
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
        push("trouble", g.id);
        break;
      }
    }
    // swings: when you first fell behind, and whether you were ever well ahead or behind
    const firstDown = f.material.findIndex((m) => m !== undefined && m <= -SWING);
    if (f.material.some((m) => m >= SWING)) add(conversion, g);
    if (firstDown >= 0) add(comeback, g);
    if (g.outcome === "L") {
      if (firstDown < 0) phases.never++;
      else {
        const ph = PHASES.find((p) => firstDown <= p.max)!;
        phases[ph.key]++;
        if (ph.key === "opening") {
          earlyCollapse = { id: g.id, ply: Math.min(f.plies, firstDown * 2) };
          push("early", g.id);
        }
      }
    }
    const gap = g.oppRating - g.myRating;
    add(vsRating[RATING_GAPS.findIndex((b) => gap >= b.min && gap < b.max)].t, g);
    const gameMoves = Math.ceil(f.plies / 2);
    moveSum += gameMoves;
    if (gameMoves <= 25) add(short, g);
    if (gameMoves > 50) add(long, g);
    if (g.opening) openingCount.set(g.opening, (openingCount.get(g.opening) ?? 0) + 1);
    if (/gambit/i.test(g.opening)) add(gambits, g);
    if (g.outcome === "L") how.losses[howKey(g.how)]++;
    else if (g.outcome === "W") how.wins[howKey(g.how)]++;
    if (g.opening) {
      add(tallyOf(byOpening, g.opening), g);
      add(tallyOf(byColourOpening[g.color], g.opening), g);
    }
    if (g.oppName) add(tallyOf(byOpp, g.oppName.toLowerCase()), g);
    oppRatingSum += g.oppRating;
    if (typeof g.accuracy === "number" && Number.isFinite(g.accuracy)) {
      accSum += g.accuracy;
      accN++;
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

  // openings it takes to cover 80% of games
  const counts = [...openingCount.values()].sort((a, b) => b - a);
  let covered = 0, for80 = 0;
  for (const c of counts) {
    if (covered >= 0.8 * n) break;
    covered += c;
    for80++;
  }

  const lossShare = (t: Tally) => (t.n ? t.l / t.n : 0);
  const lossByOpening = [...byOpening.entries()]
    .filter(([, t]) => t.n >= LOSS_BY_MIN)
    .map(([name, t]) => ({ name, t }))
    .sort((a, b) => lossShare(b.t) - lossShare(a.t) || b.t.n - a.t.n)
    .slice(0, 8);
  const nemeses = [...byOpp.entries()]
    .filter(([, t]) => t.n >= NEMESIS_MIN)
    .map(([name, t]) => ({ name, t }))
    .sort((a, b) => score(a.t) - score(b.t) || b.t.n - a.t.n)
    .slice(0, 10);
  const favourite = (c: Color) => {
    let top: { name: string; t: Tally } | undefined;
    for (const [name, t] of byColourOpening[c]) if (!top || t.n > top.t.n) top = { name, t };
    return top;
  };
  const oppNames: string[] = [];
  const oppTally = new Map<string, Tally>();
  for (let i = games.length - 1; i >= 0 && oppNames.length < OPP_NAMES_MAX; i--) {
    const name = games[i].oppName?.toLowerCase();
    if (!name || oppTally.has(name)) continue;
    oppNames.push(name);
    oppTally.set(name, byOpp.get(name)!);
  }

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
    examples: { backRankMate, flagWhileAhead, troubleCollapse, earlyCollapse },
    samples,
    phases,
    conversion,
    comeback,
    vsRating,
    ratingTc,
    form: form(games, ratingTc),
    length: { avgMoves: games.length ? moveSum / games.length : 0, short, long },
    variety: { openings: openingCount.size, for80, gambits },
    how,
    lossBy: { opening: lossByOpening },
    nemeses,
    kpi: {
      favWhite: favourite("w"),
      favBlack: favourite("b"),
      avgOppRating: games.length ? oppRatingSum / games.length : 0,
      accuracy: accN ? accSum / accN : undefined,
      tcMix: classCounts(games),
    },
    oppNames,
    oppTally,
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

function form(games: GameX[], ratingTc: TimeClass): Report["form"] {
  const rated = games.filter((g) => g.tc === ratingTc);
  const first100 = tally(), last100 = tally(), lastYear = tally();
  games.slice(0, 100).forEach((g) => add(first100, g));
  games.slice(-100).forEach((g) => add(last100, g));
  const end = games.length ? games[games.length - 1].end : 0;
  games.filter((g) => g.end > end - 365 * 86400).forEach((g) => add(lastYear, g));
  let best = 0, run = 0;
  let peak: Report["form"]["peak"];
  for (const g of games) {
    run = g.outcome === "W" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  for (const g of rated) if (!peak || g.myRating > peak.r) peak = { r: g.myRating, t: g.end };
  return { first100, last100, lastYear, bestStreak: best, peak, current: rated[rated.length - 1]?.myRating };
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
