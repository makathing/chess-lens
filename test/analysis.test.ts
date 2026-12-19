import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { normalize, openingFromEco, parseTimeControl } from "@/data/normalize";
import { gameFacts, parseClocks } from "@/data/facts";
import { buildReport, score, sessions, timeClasses } from "@/analysis/report";
import { buildInsights, confidence, wilsonHalfWidth } from "@/analysis/insights";
import { kingSquare, rel, sqIndex, sqName } from "@/chess/squares";
import { numbered, openingName } from "@/chess/openings";
import { positions } from "@/board/positions";
import { personality } from "@/analysis/personality";
import { buildPlan, targetFor } from "@/analysis/plan";
import type { Game, GameX, RawGame } from "@/data/types";

const raw = (JSON.parse(readFileSync("test/fixtures/sacarov-sample.json", "utf8")) as { games: RawGame[] }).games;
const games = raw
  .map((r) => normalize(r, "SACAROV"))
  .filter((g): g is Game => !!g)
  .map((g) => ({ ...g, f: gameFacts(g)! }))
  .filter((g): g is GameX => !!g.f);

describe("squares", () => {
  it("indexes a8..h1", () => {
    expect(sqIndex("a8")).toBe(0);
    expect(sqIndex("h1")).toBe(63);
    expect(sqName(62)).toBe("g1");
  });
  it("folds Black's squares to the player's side", () => {
    expect(rel("g8", "b")).toBe(sqIndex("g1"));
    expect(rel("g8", "w")).toBe(sqIndex("g8"));
  });
  it("finds kings in a FEN", () => {
    expect(kingSquare("6k1/5ppp/8/8/8/8/5PPP/3r2K1 w - - 0 30", "w")).toBe("g1");
    expect(kingSquare("6k1/5ppp/8/8/8/8/5PPP/3r2K1 w - - 0 30", "b")).toBe("g8");
  });
});

describe("normalize", () => {
  it("reads opening names from ECO urls", () => {
    expect(openingFromEco("https://www.chess.com/openings/Vienna-Game-Max-Lange-Defense-3.Bc4")).toBe("Vienna Game Max Lange Defense");
    expect(openingFromEco(undefined)).toBe("");
  });
  it("parses time controls", () => {
    expect(parseTimeControl("180+2")).toEqual({ base: 180, inc: 2 });
    expect(parseTimeControl("1/86400")).toEqual({ base: 0, inc: 0 });
  });
  it("matches the username case-insensitively and keeps every fixture game", () => {
    expect(games.length).toBe(raw.length);
    expect(games.every((g) => g.tc === "blitz")).toBe(true);
  });
  it("classifies results from the player's side", () => {
    const draws = games.filter((g) => g.outcome === "D");
    expect(draws.length).toBe(6);
    expect(games.filter((g) => g.outcome === "L" && g.how === "timeout").length).toBe(12);
  });
});

describe("facts", () => {
  it("parses clocks", () => {
    expect(parseClocks("1. e4 {[%clk 0:02:59.9]} 1... e5 {[%clk 0:03:00]}")).toEqual([179.9, 180]);
  });
  it("records a mate square only for checkmates", () => {
    for (const g of games) {
      if (g.outcome === "L" && g.how === "checkmated") expect(g.f.matedAt).not.toBeNull();
      else expect(g.f.matedAt).toBeNull();
    }
  });
  it("counts each own move once", () => {
    for (const g of games) {
      const own = Object.values(g.f.pieceMoves).reduce((a, b) => a + b, 0);
      expect(own).toBe(g.f.myDest.length);
      expect(own).toBe(g.color === "w" ? Math.ceil(g.f.plies / 2) : Math.floor(g.f.plies / 2));
    }
  });
});

describe("report", () => {
  const r = buildReport(games, "blitz");
  it("tallies every game", () => {
    expect(r.all.n).toBe(games.length);
    expect(r.all.w + r.all.d + r.all.l).toBe(r.all.n);
    expect(r.colour.w.n + r.colour.b.n).toBe(r.all.n);
  });
  it("keeps child nodes no larger than their parents", () => {
    for (const t of [r.tree.w, r.tree.b]) for (const node of t.values()) for (const c of node.children) expect(t.get(c)!.n).toBeLessThanOrEqual(node.n);
  });
  it("sums first-move nodes to the games of that colour", () => {
    const roots = [...r.tree.w.values()].filter((t) => t.depth === 1).reduce((a, t) => a + t.n, 0);
    expect(roots).toBe(r.colour.w.n);
  });
  it("splits sessions on 30-minute gaps", () => {
    const mk = (end: number, outcome: "W" | "L"): GameX => ({ ...games[0], end, outcome });
    const s = sessions([mk(0, "W"), mk(600, "L"), mk(1200, "W"), mk(10_000, "L")]);
    expect(s.count).toBe(2);
    expect(s.afterLoss.n).toBe(1);
    expect(score(s.afterLoss)).toBe(1);
  });
});

describe("insights", () => {
  it("shrinks confidence for small samples", () => {
    expect(wilsonHalfWidth(0.5, 30)).toBeGreaterThan(wilsonHalfWidth(0.5, 3000));
    expect(confidence(10, 0.5, 3000)).toBeGreaterThan(confidence(10, 0.5, 40));
  });
  it("hides findings with too few games and ranks the rest in order", () => {
    const ins = buildInsights(buildReport(games, "blitz"));
    expect(ins.every((i) => i.n >= 30)).toBe(true);
    ins.forEach((i, k) => {
      expect(i.rank).toBe(k + 1);
      if (k) expect(ins[k - 1].priority).toBeGreaterThanOrEqual(i.priority);
    });
  });
});

describe("openings", () => {
  it("names lines by their longest book prefix", () => {
    expect(openingName(["e4", "e5", "Nc3", "Nf6", "Bc4"])).toBe("Vienna Game, Falkbeer");
    expect(openingName(["e4", "c5"])).toBe("Sicilian Defence");
  });
  it("numbers moves", () => {
    expect(numbered(["e4", "e5", "Nc3"])).toBe("1.e4 e5 2.Nc3");
    expect(numbered(["c5"], 1)).toBe("1…c5");
  });
});

describe("positions", () => {
  it("flags check and mate with the king's square", () => {
    const steps = positions(["e4", "g5", "d4", "f5", "Qh5#"]);
    expect(steps.at(-1)!.mate).toBe("e8");
    expect(steps.at(-1)!.check).toBe("e8");
    expect(steps.slice(0, -1).every((s) => !s.check)).toBe(true);
  });
  it("flags a plain check without mate", () => {
    const steps = positions(["e4", "f5", "Qh5+"]);
    expect(steps.at(-1)!.check).toBe("e8");
    expect(steps.at(-1)!.mate).toBeUndefined();
  });
});

describe("v2 analysis", () => {
  const r = buildReport(games, "blitz");
  it("puts every loss in exactly one phase", () => {
    const p = r.phases;
    expect(p.opening + p.middlegame + p.endgame + p.never).toBe(r.all.l);
  });
  it("covers every game in the rating-gap buckets", () => {
    expect(r.vsRating.reduce((a, b) => a + b.t.n, 0)).toBe(r.all.n);
  });
  it("scores personality traits inside 0–100", () => {
    const p = personality(r)!;
    expect(p).not.toBeNull();
    for (const t of p.traits) {
      expect(t.value).toBeGreaterThanOrEqual(0);
      expect(t.value).toBeLessThanOrEqual(100);
    }
    expect(p.type.key).not.toBe(p.streak.key);
    expect(personality(r)!.type.key).toBe(p.type.key); // deterministic
  });
  it("prices time trouble as share × score gap", () => {
    const ins = buildInsights(r).find((i) => i.id === "clock-trouble");
    if (!ins) return;
    const t = r.clock.trouble, c = r.clock.calm;
    expect(ins.cost).toBeCloseTo((t.n / r.all.n) * (score(c) - score(t)) * 100, 6);
  });
  it("sets targets a fifth better, at least 3 points", () => {
    expect(targetFor(0.33, false)).toBeCloseTo(0.264, 6);
    expect(targetFor(0.1, false)).toBeCloseTo(0.07, 6);
    for (const step of buildPlan(buildInsights(r))) expect(step.target).toBeLessThan(step.now + (step.higherIsBetter ? 1 : 0));
  });
});

describe("v3 analysis", () => {
  const r = buildReport(games, "blitz");
  // a second time class so "all" spans more than one
  const mixed: GameX[] = [...games, ...games.slice(0, 7).map((g) => ({ ...g, id: g.id + "#r", tc: "rapid" as const }))];
  it("sums how-losses to all losses and how-wins to all wins", () => {
    expect(Object.values(r.how.losses).reduce((a, b) => a + b, 0)).toBe(r.all.l);
    expect(Object.values(r.how.wins).reduce((a, b) => a + b, 0)).toBe(r.all.w);
    expect(r.how.losses.timeout).toBe(12);
  });
  it("lists \"all\" first with every standard game", () => {
    const tcs = timeClasses(mixed);
    expect(tcs[0].tc).toBe("all");
    expect(tcs[0].n).toBe(tcs.slice(1).reduce((a, c) => a + c.n, 0));
    const all = buildReport(mixed, "all");
    expect(all.tc).toBe("all");
    expect(all.all.n).toBe(tcs[0].n);
    expect(all.kpi.tcMix.reduce((a, c) => a + c.n, 0)).toBe(all.all.n);
    expect(buildReport(mixed, "rapid").all.n).toBe(7);
  });
  it("picks the most-played White opening as favourite", () => {
    const counts = new Map<string, number>();
    for (const g of games) if (g.color === "w" && g.opening) counts.set(g.opening, (counts.get(g.opening) ?? 0) + 1);
    const max = Math.max(...counts.values());
    expect(r.kpi.favWhite).toBeDefined();
    expect(r.kpi.favWhite!.t.n).toBe(max);
    expect(counts.get(r.kpi.favWhite!.name)).toBe(max);
  });
  it("lists nemeses with 5+ games, worst score first", () => {
    expect(r.nemeses.length).toBeLessThanOrEqual(10);
    r.nemeses.forEach((x, k) => {
      expect(x.t.n).toBeGreaterThanOrEqual(5);
      if (k) expect(score(r.nemeses[k - 1].t)).toBeLessThanOrEqual(score(x.t));
    });
  });
  it("keeps opening losses to 20+ games, highest loss share first", () => {
    expect(r.lossBy.opening.length).toBeLessThanOrEqual(8);
    r.lossBy.opening.forEach((x, k) => {
      expect(x.t.n).toBeGreaterThanOrEqual(20);
      if (k) expect(r.lossBy.opening[k - 1].t.l / r.lossBy.opening[k - 1].t.n).toBeGreaterThanOrEqual(x.t.l / x.t.n);
    });
  });
  it("lists distinct lowercase opponents, at most 500, with tallies", () => {
    expect(new Set(r.oppNames).size).toBe(r.oppNames.length);
    expect(r.oppNames.length).toBeLessThanOrEqual(500);
    expect(r.oppNames.length).toBeGreaterThan(0);
    for (const name of r.oppNames) {
      expect(name).toBe(name.toLowerCase());
      expect(r.oppTally.get(name)!.n).toBeGreaterThan(0);
    }
    expect(r.oppNames[0]).toBe(r.games.at(-1)!.oppName.toLowerCase());
  });
  it("averages opponent rating and accuracy over the games", () => {
    expect(r.kpi.avgOppRating).toBeCloseTo(games.reduce((a, g) => a + g.oppRating, 0) / games.length, 6);
    if (r.kpi.accuracy !== undefined) {
      expect(r.kpi.accuracy).toBeGreaterThan(0);
      expect(r.kpi.accuracy).toBeLessThanOrEqual(100);
    }
  });
});
