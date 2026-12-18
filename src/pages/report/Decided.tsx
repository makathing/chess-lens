import { useState } from "react";
import { PHASES, score, type Report } from "@/analysis/report";
import { C, Legend, Lines, TableView } from "@/charts/charts";
import { sqName } from "@/chess/squares";
import { fmt, pct } from "@/lib/hooks";
import { Formula, Term } from "@/ui/kit";
import { HeatBoard } from "./Leaks";
import { Panel, Section } from "./shared";

const LAYERS = [
  { k: "matedAt", label: "Where you’re mated", rgb: "234,88,12" },
  { k: "mateGiven", label: "Where you mate", rgb: "37,99,235" },
  { k: "lostAt", label: "Where you lose pieces", rgb: "17,38,60" },
] as const;

export function DecidedSection({ r, n }: { r: Report; n: number }) {
  const L = r.all.l || 1;
  const ph = r.phases;
  const segs = [
    { k: "opening", n: ph.opening, bg: "#c2410c", fg: "#fff", text: `${fmt(ph.opening)} · by move 15` },
    { k: "middlegame", n: ph.middlegame, bg: "#fdba74", fg: "#11263c", text: `${fmt(ph.middlegame)} · moves 16–35` },
    { k: "endgame", n: ph.endgame, bg: "#fed7aa", fg: "#11263c", text: `${fmt(ph.endgame)} · 36+` },
    { k: "never", n: ph.never, bg: "#475569", fg: "#fff", text: `${fmt(ph.never)} · never 3 down` },
  ];
  const decided = ph.opening + ph.middlegame;
  const conv = score(r.conversion), back = score(r.comeback);
  const title =
    r.conversion.n >= 30 && r.comeback.n >= 30
      ? `3 points up, you score ${pct(conv)}. 3 points down, you still score ${pct(back)}.`
      : decided / L >= 0.5
        ? "Most of your losses are decided before the endgame."
        : "Your losses tend to be decided late, or by the clock.";
  const [layer, setLayer] = useState<(typeof LAYERS)[number]["k"]>("matedAt");
  const lay = LAYERS.find((x) => x.k === layer)!;
  const heat = r.heat[layer];
  const hot = heat.indexOf(Math.max(...heat));
  const W = r.material.W, Lm = r.material.L;
  const len = Math.min(41, W.length);

  return (
    <Section
      id="decided"
      n={n}
      kicker={`How your games are decided · ${fmt(r.all.l)} losses`}
      title={title}
      info={
        <>
          <p>
            After every move we count <Term t="material" />: pawn 1, knight 3, bishop 3, rook 5, queen 9. A loss counts as decided at the first move you are 3 or more points behind.
          </p>
          <Formula>{PHASES.map((p) => `${p.label} ${p.range}`).join(" · ")}</Formula>
          <p>“Never 3 down” losses were lost on time, by a sudden mate, or resigned with material still level. Conversion is your score in every game where you were 3+ points ahead at some point; comebacks, where you were 3+ behind.</p>
        </>
      }
    >
      <Panel className="flex flex-col gap-4 p-6 sm:p-7">
        <div className="text-[15px] font-bold">When each loss first fell 3+ points behind</div>
        <div className="flex h-12 gap-[3px] overflow-hidden rounded-xl font-mono text-[13px] font-bold" role="img" aria-label={segs.map((s) => `${s.k}: ${s.n}`).join(", ")}>
          {segs.filter((s) => s.n > 0).map((s) => (
            <div key={s.k} className="flex min-w-0 items-center overflow-hidden whitespace-nowrap px-3" style={{ flex: s.n, background: s.bg, color: s.fg }}>
              {s.n / L > 0.12 ? s.text : ""}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
          {segs.map((s) => (
            <span key={s.k} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm" style={{ background: s.bg }} aria-hidden="true" />
              <b className="text-ink">{s.k === "never" ? "Never 3 down" : s.k[0].toUpperCase() + s.k.slice(1)}</b> {fmt(s.n)}
            </span>
          ))}
        </div>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border-b-[10px] border-accent bg-[#eff6ff] p-5 text-[#1e3a8a]">
            <div className="font-mono text-5xl font-bold leading-none tabular-nums">{pct(score(r.conversion))}</div>
            <div className="mt-1.5 text-[13.5px]">
              conversion when 3+ up · won {fmt(r.conversion.w)} of {fmt(r.conversion.n)}
            </div>
          </div>
          <div className="rounded-2xl border-b-[10px] border-loss bg-loss-soft p-5 text-loss-ink">
            <div className="font-mono text-5xl font-bold leading-none tabular-nums">{pct(score(r.comeback))}</div>
            <div className="mt-1.5 text-[13.5px]">score after falling 3+ behind · {fmt(r.comeback.n)} games</div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <Panel className="flex flex-col gap-4 p-6">
          <div role="tablist" aria-label="Board heatmap" className="flex flex-wrap gap-1.5">
            {LAYERS.map((x) => (
              <button
                key={x.k}
                type="button"
                role="tab"
                aria-selected={x.k === layer}
                onClick={() => setLayer(x.k)}
                className={`h-8 rounded-lg border-[1.5px] border-ink px-3 text-[13px] font-semibold ${x.k === layer ? "bg-ink text-white" : "bg-white hover:bg-accent-soft"}`}
              >
                {x.label}
              </button>
            ))}
          </div>
          <HeatBoard key={layer} heat={heat} rgb={lay.rgb} label={`${lay.label}, heatmap from your side`} />
          <p className="text-[13px] leading-relaxed text-ink-2">
            Busiest square: <b className="text-ink">{sqName(hot)}</b> ({fmt(heat[hot])}). Drawn from your side, so your back rank is the bottom row whether you had White or Black.
          </p>
          <TableView caption={lay.label} head={["Square", "Games"]} rows={heat.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([v, i]) => [sqName(i), fmt(v)])} />
        </Panel>
        <Panel className="flex flex-col gap-3 p-6">
          <div className="text-[15px] font-bold">Material balance by move, wins against losses</div>
          <Legend items={[{ name: "Games you won", color: C.win }, { name: "Games you lost", color: C.loss }]} />
          <Lines
            series={[
              { name: "Won", color: C.win, values: W.slice(0, len) },
              { name: "Lost", color: C.loss, values: Lm.slice(0, len) },
            ]}
            label="Average material balance by move number, wins against losses"
            xLabel="Move number"
            yFormat={(v) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1))}
            xFormat={(i) => String(i)}
            zeroLine
          />
          <p className="text-[13px] leading-relaxed text-ink-2">Where the lines pull apart is where games are decided.</p>
          <TableView caption="Material by move" head={["Move", "Won", "Lost"]} rows={[5, 10, 15, 20, 25, 30, 35, 40].filter((m) => m < len).map((m) => [m, W[m]?.toFixed(2) ?? "–", Lm[m]?.toFixed(2) ?? "–"])} />
        </Panel>
      </div>
    </Section>
  );
}
