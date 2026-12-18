import { Board } from "@/board/Board";
import type { Insight } from "@/analysis/insights";
import { score, type Report } from "@/analysis/report";
import { ADVICE } from "@/chess/context";
import { numbered, openingName } from "@/chess/openings";
import { ScoreBars, TableView } from "@/charts/charts";
import { fmt, monthYear, pct, useInView } from "@/lib/hooks";
import { Formula, Info, Term } from "@/ui/kit";
import { Panel, ReplayBoard, Section } from "./shared";

export const per100 = (x: number) => `${Math.round(Math.abs(x))}`;

/** The board that proves a finding: a replayed game, the opening line, or a heatmap. */
export function EvidenceBoard({ i, r, explore, coords = true, controls = false }: { i: Insight; r: Report; explore: (q: string) => string; coords?: boolean; controls?: boolean }) {
  if (i.replay) {
    const g = r.byId.get(i.replay.gameId);
    if (g) {
      const from = i.replay.fromPly ?? Math.max(0, g.f.sans.length - (i.replay.lastPlies ?? 8));
      return <ReplayBoard sans={g.f.sans} color={g.color} from={from} coords={coords} controls={controls} href={explore(`g=${encodeURIComponent(g.id)}`)} label={`${i.replay.caption}, ${monthYear(g.end)}`} />;
    }
  }
  const e = i.evidence[0];
  if (e?.kind === "line") {
    const sans = e.key.split(" ");
    return <ReplayBoard sans={sans} color={e.color} from={0} coords={coords} controls={controls} href={explore(`c=${e.color}&line=${encodeURIComponent(e.key)}`)} label={`${openingName(sans) || "Line"}: ${numbered(sans)}`} />;
  }
  if (e?.kind === "heat") return <HeatBoard heat={r.heat[e.layer]} rgb="234,88,12" label="Where your king was checkmated, from your side" />;
  return null;
}

export function HeatBoard({ heat, rgb, label }: { heat: number[]; rgb: string; label: string }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="overflow-hidden rounded-lg shadow-[0_0_0_1.5px_#11263c]">
      <Board fen="8/8/8/8/8/8/8/8 w - - 0 1" heat={heat} heatRgb={rgb} counts reveal={seen} label={label} />
    </div>
  );
}

function Compare({ i }: { i: Insight }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
      <div>
        <div className={`text-4xl font-extrabold tabular-nums tracking-[-0.03em] ${i.tone === "weak" ? "text-loss-ink" : "text-accent"}`}>{i.metric.value}</div>
        <div className="text-xs text-ink-2">{i.metric.label}</div>
      </div>
      {i.baseline && (
        <div className="border-l-2 border-line pl-6">
          <div className="text-2xl font-bold tabular-nums tracking-[-0.02em] text-ink-2">{i.baseline.value}</div>
          <div className="text-xs text-ink-3">{i.baseline.label}</div>
        </div>
      )}
    </div>
  );
}

function ClockBuckets({ r }: { r: Report }) {
  const data = r.clock.buckets.filter((b) => b.t.n > 0).map((b) => ({ label: b.label, score: score(b.t), n: b.t.n }));
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[15px] font-bold">Your score by the lowest your clock fell</div>
      <ScoreBars data={data} baseline={score(r.all)} baselineLabel={`overall ${pct(score(r.all))}`} height={200} label="Your score grouped by the lowest your clock fell during the game" />
      <TableView caption="Score by lowest clock" head={["Lowest clock", "Games", "Score"]} rows={data.map((d) => [d.label, fmt(d.n), pct(d.score)])} />
    </div>
  );
}

export function LeaksSection({ r, insights, n, explore }: { r: Report; insights: Insight[]; n: number; explore: (q: string) => string }) {
  const weak = insights.filter((i) => i.tone !== "strong" && i.cost > 0).sort((a, b) => b.cost - a.cost);
  const strong = insights.filter((i) => i.tone === "strong").sort((a, b) => b.cost - a.cost);
  const [hero, ...others] = weak;
  const pair = others.slice(0, 2);
  const rest = others.slice(2);
  return (
    <Section
      id="leaks"
      n={n}
      tone="loss"
      kicker="Where your points go"
      title={hero ? <>{cap(hero.tag)} cost{hero.tag.endsWith("s") ? "" : "s"} you about {per100(hero.cost)} points every 100 games.</> : "Nothing stands out as costing you points."}
      info={
        <>
          <p>Each leak is ranked by how many points it costs you per 100 games. For a situation you play in (time trouble, an opening line), that is how often it happens times how much lower you score in it:</p>
          <Formula>cost = share of games affected × (score without it − score with it) × 100</Formula>
          <p>For a way of losing (on time, by mate, collapsing early) it is the points you’d get back if half those games were saved:</p>
          <Formula>cost = share of games it happens in × ½ × 100</Formula>
          <p>Findings from fewer than 30 games are hidden, and smaller samples are trusted less (a 95% Wilson interval on the score).</p>
        </>
      }
    >
      {hero && (
        <Panel hero as="article" className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start">
          <EvidenceBoard i={hero} r={r} explore={explore} controls />
          <div className="flex min-w-0 flex-col gap-4">
            <div className="font-mono text-[13px] text-loss-ink">Biggest leak · −{per100(hero.cost)} points per 100 games</div>
            <h3 className="text-[clamp(22px,2.4vw,28px)] font-extrabold leading-[1.15] tracking-[-0.025em]">{hero.headline}</h3>
            <Compare i={hero} />
            <p className="text-[15px] leading-relaxed text-ink-2">
              {ADVICE[hero.advice].context}{" "}
              {hero.terms.slice(0, 2).map((t, k) => (
                <span key={t}>
                  {k ? " · " : ""}
                  <Term t={t} />
                </span>
              ))}
            </p>
            <div className="rounded-xl bg-accent-soft p-4">
              <div className="mb-1 text-xs font-bold uppercase tracking-wide text-accent">Try this</div>
              <p className="text-sm leading-relaxed">{ADVICE[hero.advice].tryThis}</p>
            </div>
            {hero.id === "clock-trouble" && (
              <Info label="Show the numbers">
                <ClockBuckets r={r} />
              </Info>
            )}
          </div>
        </Panel>
      )}
      {pair.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          {pair.map((i) => (
            <Panel as="article" key={i.id} className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] items-start gap-5 p-5">
              <EvidenceBoard i={i} r={r} explore={explore} coords={false} />
              <div className="flex min-w-0 flex-col gap-2">
                <div className="font-mono text-[12.5px] text-loss-ink">−{per100(i.cost)} per 100 games</div>
                <h3 className="text-lg font-extrabold leading-tight tracking-[-0.02em]">{cap(i.tag)}</h3>
                <p className="text-sm leading-relaxed text-ink-2">{i.headline}</p>
              </div>
            </Panel>
          ))}
        </div>
      )}
      {(rest.length > 0 || strong.length > 0) && (
        <Panel className="divide-y divide-line">
          {rest.map((i) => (
            <Row key={i.id} i={i} />
          ))}
          {strong.map((i) => (
            <Row key={i.id} i={i} />
          ))}
        </Panel>
      )}
    </Section>
  );
}

function Row({ i }: { i: Insight }) {
  const weak = i.tone !== "strong";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
      <span className={`w-20 font-mono text-sm font-bold tabular-nums ${weak ? "text-loss-ink" : "text-accent"}`}>
        {weak ? `−${per100(i.cost)} / 100` : "Strength"}
      </span>
      <span className="min-w-0 flex-1 text-[15px]">{i.headline}</span>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
