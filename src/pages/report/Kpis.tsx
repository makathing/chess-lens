import type { ReactNode } from "react";
import { score, type Report } from "@/analysis/report";
import { fmt, pct } from "@/lib/hooks";
import { HOW_LABEL, topHow } from "./Opponents";

const day = (t: number) => new Date(t * 1000).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

type Card = { key: string; label: string; value: ReactNode; mono?: boolean; sub?: string };

function cards(r: Report): Card[] {
  const a = r.all;
  const { peak } = r.form;
  const fav = (f: Report["kpi"]["favWhite"]) => (f ? { value: f.name, sub: `${fmt(f.t.n)} games · ${pct(score(f.t))} score` } : { value: "–", sub: "no named openings" });
  const way = (c: Report["how"]["losses"], what: string) => {
    const t = topHow(c);
    return t ? { value: HOW_LABEL[t.key], sub: `${pct(t.share)} of ${fmt(t.total)} ${what}` } : { value: "–", sub: `no ${what}` };
  };
  const reviewed = r.kpi.accuracy !== undefined ? r.games.filter((g) => g.accuracy !== undefined).length : 0;
  const out: Card[] = [
    { key: "games", label: "Games and score", value: <>{fmt(a.n)} <span className="text-ink-2">· {pct(score(a))}</span></>, mono: true, sub: `${fmt(a.w)} won · ${fmt(a.d)} drawn · ${fmt(a.l)} lost` },
    {
      key: "peak",
      label: r.tc === "all" ? `Peak ${r.ratingTc} rating` : "Peak rating",
      value: peak ? fmt(peak.r) : "–",
      mono: true,
      sub: peak ? day(peak.t) : "no rated games",
    },
    { key: "white", label: "Favourite opening as White", ...fav(r.kpi.favWhite) },
    { key: "black", label: "Favourite opening as Black", ...fav(r.kpi.favBlack) },
    { key: "opp", label: "Average opponent rating", value: a.n ? fmt(Math.round(r.kpi.avgOppRating)) : "–", mono: true, sub: `over ${fmt(a.n)} games` },
    { key: "streak", label: "Best win streak", value: fmt(r.form.bestStreak), mono: true, sub: "wins in a row" },
    { key: "win", label: "Top way you win", ...way(r.how.wins, "wins") },
    { key: "lose", label: "Top way you lose", ...way(r.how.losses, "losses") },
  ];
  if (r.kpi.accuracy !== undefined)
    out.push({ key: "acc", label: "Average accuracy", value: r.kpi.accuracy.toFixed(1), mono: true, sub: `over ${fmt(reviewed)} games Chess.com reviewed` });
  return out;
}

/** Headline numbers for the selected games: a grid of cards, or one scrollable row when compact. */
export function Kpis({ r, compact = false }: { r: Report; compact?: boolean }) {
  const list = cards(r);
  if (compact)
    return (
      <div role="region" aria-label="Key numbers" tabIndex={0} className="cl-noscroll -mx-1 overflow-x-auto px-1 py-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
        <dl className="flex min-w-max gap-2">
          {list.map((c) => (
            <div key={c.key} className="flex w-[168px] flex-col-reverse justify-end gap-0.5 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2">
              <dt className="truncate text-[11.5px] text-ink-2" title={c.label}>{c.label}</dt>
              <dd className={`truncate text-[15px] font-bold ${c.mono ? "font-mono tabular-nums" : ""}`} title={typeof c.value === "string" ? c.value : undefined}>
                {c.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  return (
    <dl className={`grid grid-cols-2 gap-3 ${list.length > 8 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
      {list.map((c) => (
        <div key={c.key} className="flex min-w-0 flex-col-reverse justify-end gap-1 rounded-[22px] border-[1.5px] border-ink bg-white p-4 sm:p-5">
          <dt className="flex flex-col gap-0.5">
            <span className="text-sm font-bold">{c.label}</span>
            {c.sub && <span className="text-[12.5px] text-ink-2">{c.sub}</span>}
          </dt>
          <dd className={`font-bold leading-tight ${c.mono ? "font-mono text-[26px] tabular-nums" : "line-clamp-2 text-[17px] tracking-[-0.01em]"}`}>{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}
