import { useMemo, useState, type ReactNode } from "react";
import { Board, PIECE } from "@/board/Board";
import { useReplay } from "@/board/useReplay";
import { CHAPTERS, verdict, type Chapter, type Insight } from "@/analysis/insights";
import { score, type Report as R, type SigGame } from "@/analysis/report";
import { ADVICE } from "@/chess/context";
import { numbered, openingName } from "@/chess/openings";
import { sqName } from "@/chess/squares";
import { C, Legend, Lines, ScoreBars, TableView, WDL } from "@/charts/charts";
import { fmt, monthYear, pct, useInView } from "@/lib/hooks";
import { Card, Kicker, Pill, Term } from "@/ui/kit";

const PERSPECTIVE = "Your side at the bottom; White and Black games combined.";

export function Report({ report: r, insights, base }: { report: R; insights: Insight[]; base: string }) {
  const top = insights.slice(0, 3);
  const rest = insights.slice(3);
  const chapterOrder = useMemo(() => {
    const best = new Map<Chapter, number>();
    for (const i of insights) if (!best.has(i.chapter)) best.set(i.chapter, i.rank);
    return (Object.keys(CHAPTERS) as Chapter[]).sort((a, b) => (best.get(a) ?? 99) - (best.get(b) ?? 99));
  }, [insights]);
  const explore = (q: string) => `#${base}/explore?tc=${r.tc}&${q}`;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-16 px-5 pt-10 sm:px-8">
      {/* 1 · verdict */}
      <section aria-labelledby="verdict" className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-end">
        <div>
          <Kicker>The verdict · {fmt(r.all.n)} {r.tc} games</Kicker>
          <h2 id="verdict" className="mt-3 text-[clamp(30px,4.4vw,52px)] font-extrabold leading-[1.05] tracking-[-0.04em]">
            {verdict(insights, r.all)}
          </h2>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline gap-3">
            <span className="text-5xl font-extrabold tracking-[-0.04em] tabular-nums">{pct(score(r.all))}</span>
            <span className="text-sm text-ink-2">
              overall <Term t="score" />
            </span>
          </div>
          <WDL w={r.all.w} d={r.all.d} l={r.all.l} />
        </div>
      </section>

      {/* 2 · the top three */}
      {top.length > 0 && (
        <section aria-labelledby="top">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 id="top" className="text-2xl font-extrabold tracking-[-0.02em]">What matters most</h2>
            <span className="text-sm text-ink-3">Ranked by how much each costs or wins you, and how sure we can be.</span>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <InsightCard i={top[0]} r={r} hero explore={explore} />
            <div className="flex flex-col gap-6">
              {top.slice(1).map((i) => (
                <InsightCard key={i.id} i={i} r={r} explore={explore} />
              ))}
            </div>
          </div>
          {rest.length > 0 && (
            <ol className="mt-6 divide-y divide-line rounded-2xl border-2 border-line bg-paper" aria-label="Further findings">
              {rest.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
                  <span className="w-7 font-mono text-sm font-bold text-ink-3">#{i.rank}</span>
                  <Pill tone={i.tone === "note" ? "neutral" : i.tone}>{i.tone === "strong" ? "Strength" : i.tone === "weak" ? "Leak" : "Note"}</Pill>
                  <span className="min-w-0 flex-1 text-[15px]">{i.headline}</span>
                  <a href={`#ch-${i.chapter}`} onClick={jump(`ch-${i.chapter}`)} className="text-sm font-semibold text-accent hover:underline">
                    {CHAPTERS[i.chapter].title} ↓
                  </a>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* 3 · chapters, most important first */}
      {chapterOrder.map((ch, k) => (
        <ChapterSection key={ch} ch={ch} n={k + 1} findings={insights.filter((i) => i.chapter === ch)}>
          {ch === "king" && <KingChapter r={r} />}
          {ch === "clock" && <ClockChapter r={r} />}
          {ch === "openings" && <OpeningsChapter r={r} explore={explore} />}
          {ch === "material" && <MaterialChapter r={r} />}
          {ch === "habits" && <HabitsChapter r={r} />}
        </ChapterSection>
      ))}

      <SignatureGames r={r} explore={explore} />
      <RatingHistory r={r} />
      <Methodology r={r} />
    </div>
  );
}

const jump = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault(); // keep the hash router's route
  document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};

/* ───────────── insight cards ───────────── */

function InsightCard({ i, r, hero = false, explore }: { i: Insight; r: R; hero?: boolean; explore: (q: string) => string }) {
  const advice = ADVICE[i.advice];
  return (
    <Card as="article" className={`flex flex-col overflow-hidden cl-rise ${hero ? "" : ""}`}>
      <div className={`flex flex-col gap-4 p-6 ${hero ? "sm:p-7" : ""}`}>
        <div className="flex items-center gap-2.5">
          <span className={`grid place-items-center rounded-lg font-mono font-bold text-white ${hero ? "h-9 w-9 text-base" : "h-7 w-7 text-sm"} ${i.tone === "strong" ? "bg-accent" : "bg-ink"}`}>{i.rank}</span>
          <Pill tone={i.tone === "note" ? "neutral" : i.tone}>{i.tone === "strong" ? "Strength" : i.tone === "weak" ? "Leak" : "Note"}</Pill>
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-3">{CHAPTERS[i.chapter].title}</span>
        </div>
        <h3 className={`font-extrabold leading-[1.15] tracking-[-0.02em] ${hero ? "text-[clamp(22px,2.4vw,28px)]" : "text-lg"}`}>{i.headline}</h3>
        <MetricCompare i={i} />
        <Evidence i={i} r={r} explore={explore} compact={!hero} />
        <div className={`grid gap-3 ${hero ? "sm:grid-cols-2" : ""}`}>
          <div>
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-3">What it means</div>
            <p className="text-sm leading-relaxed text-ink-2">
              {advice.context}{" "}
              {i.terms.slice(0, 2).map((t, k) => (
                <span key={t}>
                  {k ? " · " : ""}
                  <Term t={t} />
                </span>
              ))}
            </p>
          </div>
          <div className="rounded-xl bg-accent-soft p-3.5">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-accent">Try this</div>
            <p className="text-sm leading-relaxed text-ink">{advice.tryThis}</p>
          </div>
        </div>
        <a href={`#ch-${i.chapter}`} onClick={jump(`ch-${i.chapter}`)} className="self-start text-sm font-semibold text-accent hover:underline">
          See the evidence ↓
        </a>
      </div>
    </Card>
  );
}

function MetricCompare({ i }: { i: Insight }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
      <div>
        <div className={`text-4xl font-extrabold tracking-[-0.03em] tabular-nums ${i.tone === "weak" ? "text-loss" : i.tone === "strong" ? "text-accent" : "text-ink"}`}>{i.metric.value}</div>
        <div className="text-xs text-ink-2">{i.metric.label}</div>
      </div>
      {i.baseline && (
        <div className="border-l-2 border-line pl-6">
          <div className="text-2xl font-bold tracking-[-0.02em] text-ink-2 tabular-nums">{i.baseline.value}</div>
          <div className="text-xs text-ink-3">{i.baseline.label}</div>
        </div>
      )}
    </div>
  );
}

/** Each top card shows its proof, animated: a replayed game, the opening line being played, or a heatmap filling in. */
function Evidence({ i, r, explore, compact = false }: { i: Insight; r: R; explore: (q: string) => string; compact?: boolean }) {
  const e = i.evidence[0];
  const chart = !compact && e?.kind === "chart" && e.chart === "clockBuckets" ? <ClockBuckets r={r} compact /> : null;
  if (i.replay) {
    const g = r.byId.get(i.replay.gameId);
    if (g) {
      const from = i.replay.fromPly ?? Math.max(0, g.f.sans.length - (i.replay.lastPlies ?? 8));
      return (
        <>
          <ReplayEvidence compact={compact} sans={g.f.sans} color={g.color} from={from} caption={`${i.replay.caption} · ${monthYear(g.end)}`} mark={g.f.matedAt !== null ? sqName(g.color === "w" ? g.f.matedAt : flipRank(g.f.matedAt)) : undefined} href={explore(`g=${encodeURIComponent(g.id)}`)} />
          {chart}
        </>
      );
    }
  }
  if (e?.kind === "line") {
    const sans = e.key.split(" ");
    return <ReplayEvidence compact={compact} sans={sans} color={e.color} from={0} caption={`${openingName(sans) || "Line"} · ${numbered(sans)}`} href={explore(`c=${e.color}&line=${encodeURIComponent(e.key)}`)} />;
  }
  if (e?.kind === "heat") return <HeatEvidence r={r} layer={e.layer} />;
  return chart;
}
const flipRank = (i: number) => (7 - Math.floor(i / 8)) * 8 + (i % 8);

function ReplayEvidence({ sans, color, from, caption, mark, href, compact }: { sans: string[]; color: "w" | "b"; from: number; caption: string; mark?: string; href: string; compact?: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const rp = useReplay(sans, { from, autoplay: seen, loop: true, interval: 850, hold: 2600 });
  const atEnd = rp.ply === rp.last;
  const moveText = rp.step.san ? `${Math.ceil(rp.ply / 2)}${rp.ply % 2 ? "." : "…"} ${rp.step.san}` : "start";
  return (
    <div ref={ref} className={`grid items-center gap-4 ${compact ? "grid-cols-[132px_1fr]" : "sm:grid-cols-[minmax(0,300px)_1fr]"}`}>
      <a href={href} className="block overflow-hidden rounded-lg shadow-[0_0_0_2px_#11263c]" aria-label={`${caption}: open in the explorer`}>
        <Board fen={rp.step.fen} lastMove={rp.step} orientation={color} coords={!compact} marks={atEnd && mark ? [mark] : []} markColor="#ea580c" label={`${caption}. Move ${Math.ceil(rp.ply / 2)}.`} speed={compact ? 200 : 260} />
      </a>
      <div className="flex flex-col gap-2 text-sm">
        <div className={compact ? "text-xs font-semibold text-ink-2" : "font-semibold"}>{caption}</div>
        <div className="font-mono text-xs text-ink-2">
          {moveText}
          {!compact && <> · move {Math.ceil(rp.ply / 2)} of {Math.ceil(rp.last / 2)}</>}
        </div>
        {!compact && (
          <div className="flex gap-2">
            <button onClick={rp.toggle} className="h-8 rounded-lg border-2 border-ink bg-white px-3 text-xs font-bold hover:bg-accent-soft">
              {rp.playing ? "Pause" : "Play"}
            </button>
            <a href={href} className="grid h-8 place-items-center rounded-lg border-2 border-ink bg-ink px-3 text-xs font-bold text-white hover:bg-accent">
              Open in explorer
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function HeatEvidence({ r, layer }: { r: R; layer: "matedAt" | "mateGiven" | "lostAt" }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="max-w-[300px] overflow-hidden rounded-lg shadow-[0_0_0_2px_#11263c]">
      <Board fen="8/8/8/8/8/8/8/8 w - - 0 1" heat={r.heat[layer]} heatRgb={layer === "mateGiven" ? "37,99,235" : "234,88,12"} counts reveal={seen} label="Heatmap" />
    </div>
  );
}

/* ───────────── chapters ───────────── */

function ChapterSection({ ch, n, findings, children }: { ch: Chapter; n: number; findings: Insight[]; children: ReactNode }) {
  return (
    <section id={`ch-${ch}`} aria-labelledby={`h-${ch}`} className="scroll-mt-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
        <div>
          <Kicker>
            Chapter {n} · {CHAPTERS[ch].kicker}
          </Kicker>
          <h2 id={`h-${ch}`} className="mt-1 text-[clamp(26px,3vw,36px)] font-extrabold tracking-[-0.03em]">
            {CHAPTERS[ch].title}
          </h2>
        </div>
        {findings.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {findings.map((f) => (
              <Pill key={f.id} tone={f.tone === "note" ? "neutral" : f.tone}>
                #{f.rank} {f.tag}
              </Pill>
            ))}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}

function Figure({ title, caption, children, className = "" }: { title: string; caption?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <figure className={`flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-line bg-white p-5 ${className}`}>
      <figcaption className="text-[15px] font-bold">{title}</figcaption>
      {children}
      {caption && <p className="text-[13px] leading-relaxed text-ink-2">{caption}</p>}
    </figure>
  );
}

function HeatFigure({ title, heat, rgb, caption, label }: { title: string; heat: number[]; rgb: string; caption: ReactNode; label: string }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const top = heat.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 5);
  return (
    <Figure title={title} caption={caption}>
      <div ref={ref} className="overflow-hidden rounded-lg shadow-[0_0_0_2px_#11263c]">
        <Board fen="8/8/8/8/8/8/8/8 w - - 0 1" heat={heat} heatRgb={rgb} counts reveal={seen} label={label} />
      </div>
      <p className="text-xs text-ink-3">{PERSPECTIVE}</p>
      <TableView caption={title} head={["Square", "Games"]} rows={top.map(([v, i]) => [sqName(i), fmt(v)])} />
    </Figure>
  );
}

function KingChapter({ r }: { r: R }) {
  const share = r.mated.n ? r.mated.backRank / r.mated.n : 0;
  const given = r.mates.n ? r.mates.backRank / r.mates.n : 0;
  const hot = r.heat.matedAt.indexOf(Math.max(...r.heat.matedAt));
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <HeatFigure
        title="Where your king gets mated"
        heat={r.heat.matedAt}
        rgb="234,88,12"
        label={`Heatmap of the ${r.mated.n} squares your king was checkmated on`}
        caption={
          r.mated.n ? (
            <>
              {fmt(r.mated.n)} checkmates against you. {pct(share)} landed on your <Term t="back rank" />; the busiest square is <b>{sqName(hot)}</b>, where a kingside-castled king lives.
            </>
          ) : (
            "No checkmates against you in these games."
          )
        }
      />
      <HeatFigure
        title="Where you deliver mate"
        heat={r.heat.mateGiven}
        rgb="37,99,235"
        label={`Heatmap of the ${r.mates.n} squares where you checkmated the opponent's king`}
        caption={
          <>
            {fmt(r.mates.n)} checkmates you gave. {pct(given)} caught the king on its own back rank, the top row here.
          </>
        }
      />
      <Figure title="How your games end" caption="Losses split by how they ended. A loss on time is a game the board hadn’t decided yet.">
        <EndBars r={r} />
      </Figure>
    </div>
  );
}

function EndBars({ r }: { r: R }) {
  const other = r.all.l - r.clock.lostOnTime - r.clock.lostByMate;
  const rows = [
    { k: "Checkmated", v: r.clock.lostByMate },
    { k: "Lost on time", v: r.clock.lostOnTime },
    { k: "Resigned or other", v: other },
  ];
  const max = Math.max(1, ...rows.map((x) => x.v));
  return (
    <div className="flex flex-col gap-3">
      {rows.map((x) => (
        <div key={x.k}>
          <div className="mb-1 flex justify-between text-sm">
            <span>{x.k}</span>
            <span className="font-mono font-bold tabular-nums">{fmt(x.v)}</span>
          </div>
          <div className="h-3 rounded-r bg-[#f1f3f5]">
            <div className="h-3 rounded-r" style={{ width: `${(x.v / max) * 100}%`, background: C.loss }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ClockBuckets({ r, compact = false }: { r: R; compact?: boolean }) {
  const data = r.clock.buckets.filter((b) => b.t.n > 0).map((b) => ({ label: b.label, score: score(b.t), n: b.t.n }));
  return (
    <div>
      <ScoreBars data={data} baseline={score(r.all)} baselineLabel={`overall ${pct(score(r.all))}`} height={compact ? 190 : 240} label="Your score grouped by the lowest your clock fell during the game" />
      {!compact && <TableView caption="Score by lowest clock" head={["Lowest clock", "Games", "Score"]} rows={data.map((d) => [d.label, fmt(d.n), pct(d.score)])} />}
    </div>
  );
}

function ClockChapter({ r }: { r: R }) {
  if (!r.clock.hasClock) return <p className="text-ink-2">These games carry no clock times, so there’s nothing to read here.</p>;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Figure
        title="Score by the lowest your clock fell"
        caption={
          <>
            Each column is the games where your clock bottomed out in that range, as a share of your starting time. Under 10% counts as <Term t="time trouble" />. Bars below the dashed line score worse than your average.
          </>
        }
      >
        <ClockBuckets r={r} />
      </Figure>
      <div className="flex flex-col gap-4">
        <Stat big={fmt(r.clock.lostOnTime)} label="losses on time" sub={`against ${fmt(r.clock.lostByMate)} by checkmate`} tone="weak" />
        <Stat big={fmt(r.clock.lostOnTimeAhead)} label="lost on time while 3+ points up in material" sub="the board said you were winning" tone="weak" />
        <Stat big={pct(score(r.clock.calm))} label="score when you keep 10% of your time" sub={`${fmt(r.clock.calm.n)} games`} tone="strong" />
      </div>
    </div>
  );
}

function Stat({ big, label, sub, tone }: { big: string; label: string; sub?: string; tone?: "weak" | "strong" }) {
  return (
    <div className="rounded-2xl border-2 border-line bg-white p-5">
      <div className={`text-4xl font-extrabold tracking-[-0.03em] tabular-nums ${tone === "weak" ? "text-loss" : tone === "strong" ? "text-accent" : ""}`}>{big}</div>
      <div className="mt-1 text-sm font-semibold">{label}</div>
      {sub && <div className="text-xs text-ink-3">{sub}</div>}
    </div>
  );
}

function OpeningsChapter({ r, explore }: { r: R; explore: (q: string) => string }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {(["w", "b"] as const).map((c) => {
        const t = r.tree[c];
        const base = score(r.colour[c]);
        // White: your first moves and the main replies. Black: what you meet and how you answer.
        const firsts = [...t.values()].filter((n) => n.depth === 1).sort((a, b) => b.n - a.n).slice(0, 3);
        const rows = firsts.flatMap((f) => [f, ...f.children.map((k) => t.get(k)!).sort((a, b) => b.n - a.n).slice(0, 2)]).filter((n) => n.n >= 15);
        return (
          <Figure
            key={c}
            title={c === "w" ? "As White" : "As Black"}
            caption={
              <>
                {fmt(r.colour[c].n)} games · {pct(base)} overall. Scores are against your own average with this colour; the <Term t="opening tree" /> has every branch.
              </>
            }
          >
            <ul className="flex flex-col">
              {rows.map((n) => (
                <li key={n.key}>
                  <a href={explore(`c=${c}&line=${encodeURIComponent(n.key)}`)} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-lg px-2 py-2 hover:bg-accent-soft" style={{ paddingLeft: 8 + (n.depth - 1) * 18 }}>
                    <span className="min-w-0">
                      <span className="font-mono text-[13px] font-bold">{numbered(n.key.split(" ")).split(" ").slice(n.depth > 1 ? -1 : 0).join(" ")}</span>{" "}
                      <span className="text-[13px] text-ink-2">{openingName(n.key.split(" "))}</span>
                    </span>
                    <span className="font-mono text-xs text-ink-3 tabular-nums">{fmt(n.n)}</span>
                    <ScoreLine s={score(n)} base={base} />
                  </a>
                </li>
              ))}
            </ul>
            <a href={explore(`c=${c}`)} className="self-start rounded-lg border-2 border-ink px-3 py-1.5 text-sm font-bold hover:bg-ink hover:text-white">
              Explore the {c === "w" ? "White" : "Black"} tree →
            </a>
          </Figure>
        );
      })}
    </div>
  );
}

/** A score bar with a tick at the baseline. */
export function ScoreLine({ s, base }: { s: number; base: number }) {
  const weak = s < base - 0.02, strong = s > base + 0.02;
  return (
    <span className="col-span-2 flex items-center gap-2">
      <span className="relative h-2 flex-1 rounded-full bg-[#eef1f4]">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${s * 100}%`, background: weak ? C.loss : strong ? C.win : "#a3adb8" }} />
        <span className="absolute -top-1 h-4 w-[2px] bg-ink" style={{ left: `${base * 100}%` }} aria-hidden="true" />
      </span>
      <span className={`w-10 text-right font-mono text-xs font-bold tabular-nums ${weak ? "text-loss-ink" : strong ? "text-accent" : ""}`}>{pct(s)}</span>
    </span>
  );
}

const PIECES = [
  { k: "p", name: "Pawns", start: 8 },
  { k: "n", name: "Knights", start: 2 },
  { k: "b", name: "Bishops", start: 2 },
  { k: "r", name: "Rooks", start: 2 },
  { k: "q", name: "Queen", start: 1 },
  { k: "k", name: "King", start: 1 },
] as const;

function MaterialChapter({ r }: { r: R }) {
  const totalMoves = Object.values(r.pieces.moves).reduce((a, b) => a + b, 0) || 1;
  const W = r.material.W, L = r.material.L;
  const len = Math.min(41, W.length);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {PIECES.map((p) => (
          <div key={p.k} className="flex flex-col items-center gap-1 rounded-2xl border-2 border-line bg-white p-4 text-center">
            <img src={PIECE[`w${p.k.toUpperCase()}`]} alt="" className="h-12 w-12" />
            <div className="text-sm font-bold">{p.name}</div>
            <div className="text-2xl font-extrabold tabular-nums">{pct(r.pieces.moves[p.k] / totalMoves)}</div>
            <div className="text-[11px] text-ink-3">of your moves</div>
            {p.k !== "k" && (
              <div className="mt-1 text-xs text-ink-2">
                <b className="tabular-nums">{r.pieces.lostPerGame[p.k].toFixed(1)}</b> of {p.start} lost per game
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <HeatFigure
          title="Where your pieces get captured"
          heat={r.heat.lostAt}
          rgb="234,88,12"
          label="Heatmap of the squares where your pieces were captured"
          caption={<>Every capture of one of your pieces, by square. The centre is where trades happen; hot squares outside it are where you leave pieces exposed.</>}
        />
        <Figure
          title="Material balance by move"
          caption={
            <>
              Your <Term t="material" /> lead or deficit in pawns, averaged over games you went on to win and games you lost. Where the lines separate is where games are decided.
            </>
          }
        >
          <Legend items={[{ name: "Games you won", color: C.win }, { name: "Games you lost", color: C.loss }]} />
          <Lines
            series={[
              { name: "Won", color: C.win, values: W.slice(0, len) },
              { name: "Lost", color: C.loss, values: L.slice(0, len) },
            ]}
            label="Average material balance by move number, wins against losses"
            xLabel="Move number"
            yFormat={(v) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1))}
            xFormat={(i) => String(i)}
            zeroLine
          />
          <TableView caption="Material by move" head={["Move", "Won", "Lost"]} rows={[5, 10, 15, 20, 25, 30, 35, 40].filter((m) => m < len).map((m) => [m, W[m]?.toFixed(2) ?? "–", L[m]?.toFixed(2) ?? "–"])} />
        </Figure>
      </div>
    </div>
  );
}

function HabitsChapter({ r }: { r: R }) {
  const tiles = [
    { k: "K" as const, title: "Castle kingside", sub: "O-O" },
    { k: "Q" as const, title: "Castle queenside", sub: "O-O-O" },
    { k: "none" as const, title: "Never castle", sub: "king stays put" },
  ];
  const s = r.sessions;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Figure
        title="Castling"
        caption={
          <>
            <Term t="castling">Castling</Term> tucks the king away and connects the rooks. Scores here are by how each game went for your king.
          </>
        }
      >
        <div className="grid grid-cols-3 gap-3">
          {tiles.map((t) => {
            const c = r.castling[t.k];
            return (
              <div key={t.k} className="rounded-xl bg-[#f4f6f8] p-3">
                <div className="font-mono text-xs text-ink-3">{t.sub}</div>
                <div className="text-sm font-bold">{t.title}</div>
                <div className="mt-2 text-2xl font-extrabold tabular-nums">{pct(c.n / Math.max(1, r.all.n))}</div>
                <div className="text-[11px] text-ink-3">of games · {fmt(c.n)}</div>
                <div className="mt-1 text-xs">
                  scores <b>{c.n ? pct(score(c)) : "–"}</b>
                  {c.avgMove ? <> · move {c.avgMove.toFixed(1)}</> : null}
                </div>
              </div>
            );
          })}
        </div>
        {r.promotion.n > 0 && (
          <p className="text-sm text-ink-2">
            You <Term t="promotion">promoted</Term> a pawn in <b>{fmt(r.promotion.n)}</b> games and scored <b>{pct(score(r.promotion))}</b> in them.
          </p>
        )}
      </Figure>
      <Figure
        title="Score through a session"
        caption={
          <>
            A session is a run of games less than 30 minutes apart ({fmt(s.count)} sessions). After a loss you score {pct(score(s.afterLoss))}; after a win, {pct(score(s.afterWin))}.
          </>
        }
      >
        <ScoreBars data={s.byIndex.filter((b) => b.t.n > 0).map((b) => ({ label: b.label, score: score(b.t), n: b.t.n }))} baseline={score(r.all)} baselineLabel={`overall ${pct(score(r.all))}`} label="Score by game number within a session" />
      </Figure>
    </div>
  );
}

/* ───────────── signature games ───────────── */

function SignatureGames({ r, explore }: { r: R; explore: (q: string) => string }) {
  const list = [r.sig.best, r.sig.fastestMate, r.sig.longest, r.sig.toughest].filter((x): x is SigGame => !!x);
  if (!list.length) return null;
  return (
    <section aria-labelledby="sig">
      <div className="mb-6 border-b-2 border-ink pb-3">
        <Kicker>Games worth replaying</Kicker>
        <h2 id="sig" className="mt-1 text-[clamp(26px,3vw,36px)] font-extrabold tracking-[-0.03em]">Signature games</h2>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((s) => (
          <SigCard key={s.label} s={s} r={r} href={explore(`g=${encodeURIComponent(s.id)}`)} />
        ))}
      </div>
    </section>
  );
}

function SigCard({ s, r, href }: { s: SigGame; r: R; href: string }) {
  const g = r.byId.get(s.id)!;
  const [active, setActive] = useState(false);
  const rp = useReplay(g.f.sans, { from: active ? -8 : g.f.sans.length, autoplay: active, interval: 550 });
  return (
    <a
      href={href}
      className="group flex flex-col gap-3 rounded-2xl border-2 border-ink bg-white p-4 shadow-block-sm transition-transform hover:-translate-y-1"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <div className="overflow-hidden rounded-md">
        <Board fen={rp.step.fen} lastMove={rp.step} orientation={g.color} coords={false} label={`${s.label}: final position`} speed={200} />
      </div>
      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-accent">{s.label}</div>
        <div className="text-sm text-ink-2">{s.why}</div>
      </div>
      <span className="text-xs text-ink-3 group-hover:text-accent">Hover to replay the finish · open ↗</span>
    </a>
  );
}

/* ───────────── rating + method ───────────── */

function RatingHistory({ r }: { r: R }) {
  const pts = r.rating;
  if (pts.length < 10) return null;
  const step = Math.max(1, Math.floor(pts.length / 300));
  const sample = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
  return (
    <section aria-labelledby="rating">
      <div className="mb-6 border-b-2 border-ink pb-3">
        <Kicker>Context</Kicker>
        <h2 id="rating" className="mt-1 text-[clamp(26px,3vw,36px)] font-extrabold tracking-[-0.03em]">Rating over time</h2>
      </div>
      <Figure title={`${r.tc[0].toUpperCase()}${r.tc.slice(1)} rating after each game`}>
        <Lines series={[{ name: "Rating", color: C.ink, values: sample.map((p) => p.r) }]} label="Rating history" yDomain={[Math.min(...sample.map((p) => p.r)) - 50, Math.max(...sample.map((p) => p.r)) + 50]} xFormat={(i) => monthYear(sample[Math.min(i, sample.length - 1)].t)} height={220} />
      </Figure>
    </section>
  );
}

function Methodology({ r }: { r: R }) {
  return (
    <section aria-labelledby="method" className="rounded-2xl bg-[#eceae3] p-6 text-sm leading-relaxed text-ink-2">
      <h2 id="method" className="mb-2 text-base font-bold text-ink">How this is worked out</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Counts only standard {r.tc} games from the normal starting position ({fmt(r.all.n)} games). Switch time control at the top.
        </li>
        <li>Findings are ranked by size × how many games they touch × confidence (a 95% Wilson interval on the sample). Anything from fewer than 30 games is hidden.</li>
        <li>Heatmaps are drawn from your side: as Black the board is flipped, so your back rank is always the bottom row and White and Black games add up.</li>
        <li>“Time trouble” means your clock fell below 10% of its starting time at some point. Material counts pawn 1, knight and bishop 3, rook 5, queen 9.</li>
        <li>Ratings are the values Chess.com reports after each game. Engine reviews run Stockfish in your browser only when you ask.</li>
      </ul>
    </section>
  );
}
