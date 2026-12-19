// Checks the analysis against the research numbers for sacarov's whole history.
// The 20 MB history isn't committed, so this runs only where CHESS_LENS_FULL points at it.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { normalize } from "@/data/normalize";
import { gameFacts } from "@/data/facts";
import { buildReport, score, timeClasses } from "@/analysis/report";
import { buildInsights, verdict } from "@/analysis/insights";
import { personality } from "@/analysis/personality";
import { buildPlan } from "@/analysis/plan";
import type { Game, GameX, RawGame } from "@/data/types";

const path = process.env.CHESS_LENS_FULL;
const run = path && existsSync(path) ? describe : describe.skip;

run("full sacarov history", () => {
  if (!path || !existsSync(path)) return; // skipped: nothing to read
  const { games: raw } = JSON.parse(readFileSync(path, "utf8")) as { games: RawGame[] };
  const games = raw
    .map((r) => normalize(r, "sacarov"))
    .filter((g): g is Game => !!g)
    .map((g) => ({ ...g, f: gameFacts(g) }))
    .filter((g): g is GameX => !!g.f);
  const r = buildReport(games, "blitz");

  it("matches the research counts", () => {
    expect(r.all.n).toBe(5461);
    expect(r.colour.w.n).toBe(2734);
    expect(r.heat.matedAt[62]).toBe(184); // g1
    expect(r.mated.n).toBe(856);
    expect(Math.round((r.mated.backRank / r.mated.n) * 100)).toBe(58);
    expect(r.mates.n).toBe(988);
    expect(Math.abs(r.clock.lostOnTime - 868)).toBeLessThanOrEqual(2);
    expect(r.tree.w.get("e4")!.n).toBe(2671);
    const vienna = r.tree.w.get("e4 e5 Nc3")!;
    expect(vienna.n).toBe(1147);
    expect(Math.round(score(vienna) * 100)).toBe(57);
  });

  it("keeps the opening tree consistent", () => {
    for (const t of [r.tree.w, r.tree.b]) for (const node of t.values()) for (const c of node.children) expect(t.get(c)!.n).toBeLessThanOrEqual(node.n);
  });

  it("ranks insights", () => {
    const ins = buildInsights(r);
    console.log(
      `clock: trouble ${r.clock.trouble.n} @ ${Math.round(score(r.clock.trouble) * 100)}%, calm ${r.clock.calm.n} @ ${Math.round(score(r.clock.calm) * 100)}%\n` +
        ins.map((i) => `#${i.rank} ${i.id} p=${i.priority.toFixed(1)} eff=${i.effect.toFixed(1)} n=${i.n} :: ${i.headline}`).join("\n") +
        `\nVERDICT: ${verdict(ins, r.all)}`,
    );
    expect(ins.length).toBeGreaterThan(3);
  });

  it("matches the v2 research numbers", () => {
    expect(r.phases).toEqual({ opening: 1106, middlegame: 834, endgame: 135, never: 530 });
    expect(r.conversion.n).toBe(3450);
    expect(r.conversion.w).toBe(2012);
    expect(r.comeback.n).toBe(3427);
    expect(r.form.bestStreak).toBe(13);
    expect(r.form.peak!.r).toBe(1222);
    const p = personality(r)!;
    const plan = buildPlan(buildInsights(r));
    console.log(
      `PERSONALITY: ${p.type.name} (streak ${p.streak.name}) :: ${p.traits.map((t) => `${t.name} ${t.value}`).join(", ")}\n` +
        plan.map((s, k) => `PLAN ${k + 1}: ${s.title} · −${s.cost.toFixed(1)}/100 · ${Math.round(s.now * 100)}% → ${Math.round(s.target * 100)}% ${s.rateLabel}`).join("\n"),
    );
  });

  it("logs the v3 KPIs", () => {
    const tcs = timeClasses(games);
    const all = buildReport(games, "all");
    expect(tcs[0].tc).toBe("all");
    expect(all.all.n).toBe(tcs[0].n);
    expect(tcs.slice(1).reduce((a, c) => a + c.n, 0)).toBe(tcs[0].n);
    for (const rep of [r, all]) {
      expect(Object.values(rep.how.losses).reduce((a, b) => a + b, 0)).toBe(rep.all.l);
      expect(Object.values(rep.how.wins).reduce((a, b) => a + b, 0)).toBe(rep.all.w);
    }
    const pct = (t: { n: number; pts: number }) => `${Math.round(score(t as never) * 100)}%`;
    const line = (rep: typeof r) =>
      `[${rep.tc}] n=${rep.all.n} W/D/L ${rep.all.w}/${rep.all.d}/${rep.all.l}\n` +
      `  how losses ${JSON.stringify(rep.how.losses)}\n  how wins ${JSON.stringify(rep.how.wins)}\n` +
      `  favWhite ${rep.kpi.favWhite?.name} (${rep.kpi.favWhite?.t.n}, ${rep.kpi.favWhite && pct(rep.kpi.favWhite.t)}) · favBlack ${rep.kpi.favBlack?.name} (${rep.kpi.favBlack?.t.n}, ${rep.kpi.favBlack && pct(rep.kpi.favBlack.t)})\n` +
      `  avgOpp ${rep.kpi.avgOppRating.toFixed(1)} · accuracy ${rep.kpi.accuracy?.toFixed(1)} · tcMix ${rep.kpi.tcMix.map((c) => `${c.tc} ${c.n}`).join(", ")}\n` +
      `  lossBy ${rep.lossBy.opening.map((o) => `${o.name} ${o.t.l}/${o.t.n}`).join("; ")}\n` +
      `  nemeses ${rep.nemeses.map((o) => `${o.name} ${pct(o.t)} of ${o.t.n}`).join("; ")}\n` +
      `  oppNames ${rep.oppNames.length}`;
    console.log(`TIME CLASSES ${tcs.map((c) => `${c.tc} ${c.n}`).join(", ")}\n${line(r)}\n${line(all)}`);
  });
});
