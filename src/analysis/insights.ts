import type { Color } from "@/data/types";
import type { AdviceKey, Term } from "@/chess/context";
import { numbered, openingName } from "@/chess/openings";
import { score, type Report, type Tally, type TreeNode } from "./report";

export type Chapter = "king" | "clock" | "openings" | "decided" | "habits";
export const CHAPTERS: Record<Chapter, { title: string }> = {
  king: { title: "King safety" },
  clock: { title: "The clock" },
  openings: { title: "Openings" },
  decided: { title: "Turning points" },
  habits: { title: "Habits" },
};

export type Evidence =
  | { kind: "heat"; layer: "matedAt" | "mateGiven" | "lostAt" }
  | { kind: "game"; gameId: string; lastPlies: number }
  | { kind: "line"; color: Color; key: string }
  | { kind: "chart"; chart: "clockBuckets" | "sessions" | "colour" | "castling" };

export interface Insight {
  id: string;
  chapter: Chapter;
  tone: "weak" | "strong" | "note";
  /** Short noun phrase for the verdict: "the clock", "back-rank mates", "the Vienna Game". */
  tag: string;
  headline: string;
  metric: { value: string; label: string };
  baseline?: { value: string; label: string };
  n: number;
  /** Size of the finding in percentage points. */
  effect: number;
  /** How much of your chess it touches, 0–1. */
  reach: number;
  rank: number; // filled in by rankInsights
  priority: number;
  advice: AdviceKey;
  terms: Term[];
  evidence: Evidence[];
  /**
   * Points per 100 games this costs you (weak) or earns you (strong).
   * Conditions: share of games affected × score gap. Events (losses on time, mates, early collapses): share of games × 50,
   * the points you'd get back if half of those games were saved.
   */
  cost: number;
  /** The rate a plan step tracks, 0–1. */
  rate?: { now: number; label: string; higherIsBetter?: boolean };
  /** Recent example games, newest first. */
  samples?: string[];
  replay?: { gameId: string; lastPlies?: number; fromPly?: number; caption: string };
}

export const MIN_N = 30;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Half-width of the 95% Wilson interval for a proportion p over n trials. */
export function wilsonHalfWidth(p: number, n: number): number {
  if (n <= 0) return 1;
  const z = 1.96;
  const denom = 1 + (z * z) / n;
  return (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
}
/** 1 when the sample is large, toward 0 as the interval gets as wide as the effect. */
export function confidence(effectPts: number, p: number, n: number): number {
  const hw = wilsonHalfWidth(p, n) * 100;
  return Math.max(0, Math.min(1, 1 - hw / Math.max(1, Math.abs(effectPts) * 2)));
}

export function rankInsights(list: Omit<Insight, "rank" | "priority">[], p: (i: Omit<Insight, "rank" | "priority">) => number): Insight[] {
  return list
    .filter((i) => i.n >= MIN_N)
    .map((i) => ({ ...i, rank: 0, priority: Math.abs(i.cost) * confidence(i.effect, p(i), i.n) }))
    .filter((i) => i.priority > 0.25)
    .sort((a, b) => b.priority - a.priority)
    .map((i, k) => ({ ...i, rank: k + 1 }));
}

const lineLabel = (node: TreeNode, color: Color) => {
  const sans = node.key.split(" ");
  const name = openingName(sans);
  return { name: name || numbered(sans), moves: numbered(sans), side: color === "w" ? "as White" : "as Black" };
};

/** Every candidate finding, from the report, then ranked. */
export function buildInsights(r: Report): Insight[] {
  const out: (Omit<Insight, "rank" | "priority"> & { p: number })[] = [];
  const N = r.all.n;
  if (!N) return [];

  // 1 · Time trouble
  const { trouble, calm } = r.clock;
  if (r.clock.hasClock && trouble.n >= MIN_N && calm.n >= MIN_N) {
    const diff = (score(calm) - score(trouble)) * 100;
    out.push({
      id: "clock-trouble",
      chapter: "clock",
      tone: diff > 0 ? "weak" : "strong",
      tag: "the clock",
      headline:
        diff > 0
          ? `Once your clock drops under 10%, you score ${pct(score(trouble))}. With time in hand you score ${pct(score(calm))}.`
          : `You hold up in time trouble: ${pct(score(trouble))} when your clock drops under 10%, against ${pct(score(calm))} otherwise.`,
      metric: { value: pct(score(trouble)), label: `score in ${trouble.n.toLocaleString()} time-trouble games` },
      baseline: { value: pct(score(calm)), label: "in your other games" },
      n: trouble.n,
      effect: diff,
      reach: trouble.n / N,
      cost: (trouble.n / N) * diff,
      rate: { now: trouble.n / N, label: "of games reach time trouble" },
      samples: r.samples.trouble,
      advice: "clock",
      terms: ["time trouble", "score"],
      evidence: [{ kind: "chart", chart: "clockBuckets" }],
      replay: r.examples.troubleCollapse
        ? { gameId: r.examples.troubleCollapse.id, fromPly: Math.max(0, r.examples.troubleCollapse.ply - 2), caption: `Up ${r.examples.troubleCollapse.mat} points when your clock dropped under 10%, then lost` }
        : undefined,
      p: score(trouble),
    });
  }

  // 2 · Losses on time
  if (r.clock.losses >= MIN_N && r.clock.lostOnTime >= 10) {
    const share = r.clock.lostOnTime / r.clock.losses;
    const ahead = r.clock.lostOnTimeAhead;
    out.push({
      id: "flagging",
      chapter: "clock",
      tone: "weak",
      tag: "losses on time",
      headline:
        r.clock.lostOnTime >= r.clock.lostByMate
          ? `You lose more games on time (${r.clock.lostOnTime.toLocaleString()}) than to checkmate (${r.clock.lostByMate.toLocaleString()}).`
          : `${pct(share)} of your losses come on time: ${r.clock.lostOnTime.toLocaleString()} games where the board still had moves in it.`,
      metric: { value: pct(share), label: `of ${r.clock.losses.toLocaleString()} losses were on time` },
      baseline: ahead ? { value: ahead.toLocaleString(), label: "of them with 3+ points of material in hand" } : undefined,
      n: r.clock.losses,
      effect: share * 100 * 0.6,
      reach: r.clock.lostOnTime / N,
      cost: (r.clock.lostOnTime / N) * 50,
      rate: { now: share, label: "of losses are on time" },
      samples: r.samples.flag,
      advice: "flagging",
      terms: ["flag", "material"],
      evidence: r.examples.flagWhileAhead ? [{ kind: "game", gameId: r.examples.flagWhileAhead, lastPlies: 10 }] : [{ kind: "chart", chart: "clockBuckets" }],
      replay: r.examples.flagWhileAhead ? { gameId: r.examples.flagWhileAhead, lastPlies: 10, caption: "Your most recent loss on time while ahead in material" } : undefined,
      p: share,
    });
  }

  // 3 · Back-rank mates
  if (r.mated.n >= MIN_N) {
    const share = r.mated.backRank / r.mated.n;
    out.push({
      id: "back-rank",
      chapter: "king",
      tone: share >= 0.4 ? "weak" : "note",
      tag: "back-rank mates",
      headline: `${pct(share)} of the checkmates against you land on your own back rank.`,
      metric: { value: pct(share), label: `of ${r.mated.n.toLocaleString()} mates against you were on the back rank` },
      baseline: { value: `${r.mated.backRank.toLocaleString()}`, label: `games, ${pct(r.mated.backRank / Math.max(1, r.all.l))} of all your losses` },
      n: r.mated.n,
      effect: (r.mated.backRank / Math.max(1, r.all.l)) * 100 * 1.6,
      reach: r.mated.backRank / N,
      cost: (r.mated.backRank / N) * 50,
      rate: { now: r.mated.n / Math.max(1, r.all.l), label: "of losses end in checkmate" },
      samples: r.samples.backRank,
      advice: "backRank",
      terms: ["back rank", "back-rank mate", "luft"],
      evidence: [{ kind: "heat", layer: "matedAt" }],
      replay: r.examples.backRankMate ? { gameId: r.examples.backRankMate, lastPlies: 8, caption: "Your most recent back-rank mate, replayed" } : undefined,
      p: share,
    });
  }

  // 4 · Opening lines vs colour baseline
  for (const color of ["w", "b"] as Color[]) {
    const base = r.colour[color];
    if (base.n < MIN_N * 2) continue;
    const minN = Math.max(MIN_N, Math.round(base.n * 0.04));
    const nodes = [...r.tree[color].values()].filter((t) => t.depth >= 2 && t.depth <= 6 && t.n >= minN);
    const scored = nodes.map((t) => ({ t, diff: (score(t) - score(base)) * 100 }));
    // keep the deepest-meaningful node per direction: largest |diff| × sqrt(n)
    const pick = (sign: 1 | -1) =>
      scored.filter((x) => Math.sign(x.diff) === sign && Math.abs(x.diff) >= 4).sort((a, b) => Math.abs(b.diff) * Math.sqrt(b.t.n) - Math.abs(a.diff) * Math.sqrt(a.t.n))[0];
    for (const sign of [-1, 1] as const) {
      const hit = pick(sign);
      if (!hit) continue;
      const L = lineLabel(hit.t, color);
      out.push({
        id: `line-${color}-${sign > 0 ? "strong" : "weak"}`,
        chapter: "openings",
        tone: sign > 0 ? "strong" : "weak",
        tag: `the ${L.name} ${L.side}`,
        headline:
          sign > 0
            ? `${L.name} (${L.moves}) is your best-scoring line ${L.side}: ${pct(score(hit.t))} over ${hit.t.n.toLocaleString()} games.`
            : `${L.name} (${L.moves}) is where you struggle ${L.side}: ${pct(score(hit.t))} over ${hit.t.n.toLocaleString()} games.`,
        metric: { value: pct(score(hit.t)), label: `score in ${L.moves}` },
        baseline: { value: pct(score(base)), label: `your overall score ${L.side}` },
        n: hit.t.n,
        effect: hit.diff,
        reach: hit.t.n / N,
        cost: (hit.t.n / N) * Math.abs(hit.diff),
        rate: { now: score(hit.t), label: `score in ${L.moves}`, higherIsBetter: true },
        advice: sign > 0 ? "strongLine" : "weakLine",
        terms: ["opening tree", "repertoire"],
        evidence: [{ kind: "line", color, key: hit.t.key }],
        p: score(hit.t),
      });
    }
  }

  // 4b · Losses decided in the opening
  const early = r.phases.opening;
  if (r.all.l >= MIN_N && early >= MIN_N) {
    const share = early / r.all.l;
    const ec = r.examples.earlyCollapse;
    out.push({
      id: "early",
      chapter: "decided",
      tone: share >= 0.3 ? "weak" : "note",
      tag: "early collapses",
      headline: `${pct(share)} of your losses are already decided by move 15: you’re 3 points of material down before the middlegame starts.`,
      metric: { value: pct(share), label: `of ${r.all.l.toLocaleString()} losses were 3+ points down by move 15` },
      baseline: { value: early.toLocaleString(), label: "games" },
      n: r.all.l,
      effect: share * 100 * 0.6,
      reach: early / N,
      cost: (early / N) * 50,
      rate: { now: share, label: "of losses decided by move 15" },
      samples: r.samples.early,
      advice: "early",
      terms: ["material"],
      evidence: ec ? [{ kind: "game", gameId: ec.id, lastPlies: 8 }] : [],
      replay: ec ? { gameId: ec.id, fromPly: Math.max(0, ec.ply - 6), caption: "Your most recent loss that was over by move 15" } : undefined,
      p: share,
    });
  }

  // 5 · Colour gap
  if (r.colour.w.n >= MIN_N && r.colour.b.n >= MIN_N) {
    const diff = (score(r.colour.w) - score(r.colour.b)) * 100;
    if (Math.abs(diff) >= 3) {
      const weaker = diff > 0 ? "Black" : "White";
      out.push({
        id: "colour",
        chapter: "openings",
        tone: "weak",
        tag: `your ${weaker} games`,
        headline: `You score ${pct(score(r.colour.w))} with White and ${pct(score(r.colour.b))} with Black.`,
        metric: { value: `${Math.abs(Math.round(diff))} pts`, label: `gap between your White and Black score` },
        n: Math.min(r.colour.w.n, r.colour.b.n),
        effect: Math.abs(diff) * 0.8,
        reach: 0.5,
        cost: (Math.min(r.colour.w.n, r.colour.b.n) / N) * Math.abs(diff) * 0.5,
        rate: { now: score(diff > 0 ? r.colour.b : r.colour.w), label: `score with ${weaker}`, higherIsBetter: true },
        advice: "colour",
        terms: ["repertoire", "score"],
        evidence: [{ kind: "chart", chart: "colour" }],
        p: score(diff > 0 ? r.colour.b : r.colour.w),
      });
    }
  }

  // 6 · Tilt: score after a loss vs after a win
  const { afterLoss, afterWin } = r.sessions;
  if (afterLoss.n >= MIN_N && afterWin.n >= MIN_N) {
    const diff = (score(afterWin) - score(afterLoss)) * 100;
    const tilt = diff >= 4;
    out.push({
      id: "tilt",
      chapter: "habits",
      tone: tilt ? "weak" : "strong",
      tag: tilt ? "playing on after losses" : "your composure",
      headline: tilt
        ? `Straight after a loss you score ${pct(score(afterLoss))}; after a win, ${pct(score(afterWin))}.`
        : `A loss doesn’t follow you into the next game: ${pct(score(afterLoss))} after a loss, ${pct(score(afterWin))} after a win.`,
      metric: { value: pct(score(afterLoss)), label: `score in the game after a loss (${afterLoss.n.toLocaleString()} games)` },
      baseline: { value: pct(score(afterWin)), label: "after a win" },
      n: afterLoss.n,
      effect: tilt ? diff : Math.max(0, 6 - Math.abs(diff)) * 0.5,
      reach: afterLoss.n / N,
      cost: tilt ? (afterLoss.n / N) * diff : 0,
      rate: { now: score(afterLoss), label: "score in the game after a loss", higherIsBetter: true },
      advice: tilt ? "tilt" : "noTilt",
      terms: ["score"],
      evidence: [{ kind: "chart", chart: "sessions" }],
      p: score(afterLoss),
    });
  }

  // 7 · Never castling
  const none = r.castling.none;
  const castled = { n: r.castling.K.n + r.castling.Q.n, pts: r.castling.K.pts + r.castling.Q.pts } as Tally;
  if (none.n >= MIN_N && castled.n >= MIN_N) {
    const diff = (castled.pts / castled.n - score(none)) * 100;
    if (diff >= 3)
      out.push({
        id: "no-castle",
        chapter: "habits",
        tone: "weak",
        tag: "uncastled kings",
        headline: `In the ${none.n.toLocaleString()} games where you never castle you score ${pct(score(none))}, against ${pct(castled.pts / castled.n)} when you do.`,
        metric: { value: pct(score(none)), label: "score when you never castle" },
        baseline: { value: pct(castled.pts / castled.n), label: "when you castle" },
        n: none.n,
        effect: diff,
        reach: none.n / N,
        cost: (none.n / N) * diff,
        rate: { now: none.n / N, label: "of games without castling" },
        advice: "castling",
        terms: ["castling"],
        evidence: [{ kind: "chart", chart: "castling" }],
        p: score(none),
      });
  }

  const ps = new Map(out.map((o) => [o.id, o.p]));
  return rankInsights(
    out.map(({ p: _p, ...rest }) => rest),
    (i) => ps.get(i.id) ?? 0.5,
  );
}

/** One sentence that sums the report up, built from the top findings. */
export function verdict(ins: Insight[], overall: Tally): string {
  const weak = ins.filter((i) => i.tone === "weak").slice(0, 2);
  const strong = ins.find((i) => i.tone === "strong");
  const s = `${Math.round(score(overall) * 100)}%`;
  if (!weak.length && !strong) return `You score ${s} across these games, with no single pattern standing out from the rest.`;
  const join = (a: string[]) => (a.length === 2 ? `${a[0]} and ${a[1]}` : a[0]);
  const parts: string[] = [];
  if (weak.length) parts.push(`${cap(join(weak.map((w) => w.tag)))} cost you the most points`);
  if (strong) parts.push(`${strong.tag} is where you’re strongest`);
  return parts.join("; ") + ".";
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
