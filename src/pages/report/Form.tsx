import { score, type Report } from "@/analysis/report";
import { C, Lines, TableView } from "@/charts/charts";
import { fmt, monthYear, pct } from "@/lib/hooks";
import { Formula } from "@/ui/kit";
import { Fact, Panel, ScoreBar, Section } from "./shared";

const day = (t: number) => new Date(t * 1000).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

export function FormSection({ r, n }: { r: Report; n: number }) {
  const f = r.form;
  const recent = score(f.last100);
  const off = f.peak && f.current !== undefined ? f.peak.r - f.current : 0;
  const trend = recent - score(r.all);
  const title =
    off >= 100
      ? `${trend >= 0.03 ? "Trending up" : trend <= -0.03 ? "Slipping" : "Holding steady"} at ${pct(recent)}, ${fmt(off)} points off your ${f.peak ? new Date(f.peak.t * 1000).getFullYear() : ""} peak.`
      : `${trend >= 0.03 ? "Trending up" : trend <= -0.03 ? "Slipping" : "Holding steady"}: ${pct(recent)} over your last 100 games.`;
  const gaps = r.vsRating.filter((g) => g.t.n >= 30);
  const pts = r.rating;
  const step = Math.max(1, Math.floor(pts.length / 300));
  const sample = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);

  return (
    <Section
      id="form"
      n={n}
      kicker="Your form"
      title={title}
      info={
        <>
          <p>Your score counts a win as 1, a draw as ½ and a loss as 0, as a share of games played.</p>
          <Formula>score = (wins + ½ × draws) ÷ games</Formula>
          <p>Ratings are what Chess.com reports after each game. Opponent strength is their rating minus yours in that game; groups with fewer than 30 games are left out.</p>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4">
        <Fact big={pct(recent)} label="Last 100 games" sub={`your first 100: ${pct(score(f.first100))}`} />
        <Fact big={pct(score(f.lastYear))} label="Last 12 months" sub={`${fmt(f.lastYear.n)} games`} />
        {f.peak && <Fact big={fmt(f.peak.r)} label="Peak rating" sub={`${day(f.peak.t)} · now ${fmt(f.current ?? 0)}`} />}
        <Fact big={f.bestStreak} label="Best win streak" sub="wins in a row" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {gaps.length > 0 && (
          <Panel className="flex flex-col gap-3 p-6">
            <div className="text-[15px] font-bold">Score by opponent strength</div>
            <ul className="flex flex-col gap-3">
              {gaps.map((g) => {
                const s = score(g.t);
                return (
                  <li key={g.label} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_44px] items-center gap-3 text-sm">
                    <span>
                      <b>{g.label}</b>
                      <span className="block text-xs text-ink-3">
                        {g.range} · {fmt(g.t.n)}
                      </span>
                    </span>
                    <ScoreBar s={s} base={0.5} color={s < 0.45 ? C.loss : s > 0.55 ? C.win : "#a3adb8"} />
                    <span className="text-right font-mono font-bold tabular-nums">{pct(s)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-ink-3">The line marks 50%.</p>
            <TableView caption="Score by opponent strength" head={["Opponent", "Games", "Score"]} rows={gaps.map((g) => [`${g.label} (${g.range})`, fmt(g.t.n), pct(score(g.t))])} />
          </Panel>
        )}
        {sample.length >= 10 && (
          <Panel className="flex flex-col gap-3 p-6">
            <div className="text-[15px] font-bold">Rating after each game</div>
            <Lines
              series={[{ name: "Rating", color: C.ink, values: sample.map((p) => p.r) }]}
              label="Rating history"
              yDomain={[Math.min(...sample.map((p) => p.r)) - 50, Math.max(...sample.map((p) => p.r)) + 50]}
              xFormat={(i) => monthYear(sample[Math.min(i, sample.length - 1)].t)}
              height={220}
            />
          </Panel>
        )}
      </div>
    </Section>
  );
}
