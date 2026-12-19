import { useEffect, useMemo } from "react";
import { verdict, type Insight } from "@/analysis/insights";
import type { Personality } from "@/analysis/personality";
import { buildPlan } from "@/analysis/plan";
import { score, type Report as R } from "@/analysis/report";
import { fmt, pct } from "@/lib/hooks";
import { sectionHref } from "@/lib/route";
import { SectionIcon } from "@/ui/icons";
import { DecidedSection } from "./report/Decided";
import { FormSection } from "./report/Form";
import { HighlightsSection } from "./report/Highlights";
import { Kpis } from "./report/Kpis";
import { LeaksSection } from "./report/Leaks";
import { OpponentsSection } from "./report/Opponents";
import { PersonalitySection } from "./report/Personality";
import { PlanSection } from "./report/Plan";
import { RepertoireSection, repertoire } from "./report/Repertoire";
import { explorerHref, Panel, SectionNav, sectionLabel, type SectionId } from "./report/shared";

/** One report page at a time, in the order a player asks: who am I, am I improving, where do points go, when do games turn, who do I play, what to play, best moments, what next. */
export function Report({
  report: r,
  insights,
  personality,
  base,
  section,
}: {
  report: R;
  insights: Insight[];
  personality: Personality | null;
  base: string;
  section: SectionId;
}) {
  const explore = (q: string) => explorerHref(base, r.tc, q);
  const plan = useMemo(() => buildPlan(insights), [insights]);
  const lines = useMemo(() => repertoire(r), [r]);
  const sigCount = [r.sig.best, r.sig.fastestMate, r.sig.longest, r.sig.toughest].filter(Boolean).length;

  const ids: SectionId[] = ["overview"];
  if (personality) ids.push("you");
  ids.push("form", "leaks", "decided", "opponents");
  if (lines.length) ids.push("openings");
  if (sigCount) ids.push("games");
  if (plan.length) ids.push("plan");
  const page: SectionId = ids.includes(section) ? section : "overview";
  const n = (id: SectionId) => ids.indexOf(id);
  const href = (id: SectionId) => sectionHref(base, id, r.tc);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, r.tc]);

  const teaser = (id: SectionId): string => {
    switch (id) {
      case "you":
        return personality ? `Your type: ${personality.type.name}.` : "";
      case "form":
        return r.form.last100.n ? `${pct(score(r.form.last100))} over your last ${fmt(r.form.last100.n)} games.` : "How your results move over time.";
      case "leaks": {
        const top = insights.find((i) => i.tone === "weak");
        return top ? top.headline : "No single leak stands out.";
      }
      case "decided": {
        const L = r.all.l;
        if (!L) return "No losses to look at yet.";
        const early = r.phases.opening + r.phases.middlegame;
        return `In ${pct(early / L)} of your losses you fell 3 points behind before move 36.`;
      }
      case "opponents": {
        const k = r.nemeses?.length ?? 0;
        return k ? `How you lose, and your ${k === 1 ? "toughest regular opponent" : `${fmt(k)} toughest regular opponents`}.` : "How you lose, and where your opponents are from.";
      }
      case "openings": {
        const fix = lines.filter((l) => l.verdict === "Fix").length;
        return `${fmt(lines.length)} main ${lines.length === 1 ? "line" : "lines"}${fix ? `, ${fmt(fix)} to fix` : ""}.`;
      }
      case "games":
        return `${sigCount} standout ${sigCount === 1 ? "game" : "games"} to replay.`;
      case "plan":
        return `${plan.length} ${plan.length === 1 ? "step" : "steps"} for the next month.`;
      default:
        return "";
    }
  };

  const at = ids.indexOf(page);
  const prev = at > 0 ? ids[at - 1] : undefined;
  const next = at < ids.length - 1 ? ids[at + 1] : undefined;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-5 pb-8 pt-6 sm:px-8">
      {page !== "overview" && <Kpis r={r} compact />}
      <SectionNav ids={ids} active={page} base={base} tc={r.tc} />

      {page === "overview" && (
        <section aria-labelledby="h-overview" id="s-overview" className="flex flex-col gap-8">
          <Kpis r={r} />
          <div className="flex flex-col gap-2">
            <div className="font-mono text-[13px] text-accent">In one line</div>
            <h2 id="h-overview" className="max-w-[860px] text-[clamp(26px,3.2vw,36px)] font-extrabold leading-[1.1] tracking-[-0.035em]">
              {verdict(insights, r.all)}
            </h2>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ids
              .filter((id) => id !== "overview")
              .map((id) => (
                <li key={id} className="flex">
                  <a
                    href={href(id)}
                    className="group flex w-full items-start gap-4 rounded-[22px] border-[1.5px] border-ink bg-white p-5 transition-colors hover:bg-accent-soft focus-visible:bg-accent-soft"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-white">
                      <SectionIcon id={id} size={22} />
                    </span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[17px] font-bold">{sectionLabel(id)}</span>
                      <span className="text-sm leading-snug text-ink-2">{teaser(id)}</span>
                    </span>
                  </a>
                </li>
              ))}
          </ul>
        </section>
      )}

      {page === "you" && personality && <PersonalitySection p={personality} n={n("you")} />}
      {page === "form" && <FormSection r={r} n={n("form")} />}
      {page === "leaks" && <LeaksSection r={r} insights={insights} n={n("leaks")} explore={explore} />}
      {page === "decided" && <DecidedSection r={r} n={n("decided")} />}
      {page === "opponents" && <OpponentsSection r={r} n={n("opponents")} explore={explore} />}
      {page === "openings" && <RepertoireSection r={r} n={n("openings")} explore={explore} />}
      {page === "games" && <HighlightsSection r={r} n={n("games")} explore={explore} />}
      {page === "plan" && <PlanSection steps={plan} n={n("plan")} explore={explore} />}

      {page !== "overview" && (
        <nav aria-label="Previous and next page" className="grid grid-cols-2 gap-3">
          {prev ? <PageLink href={href(prev)} id={prev} dir="prev" /> : <span />}
          {next ? <PageLink href={href(next)} id={next} dir="next" /> : <span />}
        </nav>
      )}
      {page === "plan" && <Methodology r={r} />}
    </div>
  );
}

function PageLink({ href, id, dir }: { href: string; id: SectionId; dir: "prev" | "next" }) {
  const isNext = dir === "next";
  return (
    <Panel className={`flex transition-colors hover:bg-accent-soft ${isNext ? "col-start-2" : ""}`}>
      <a href={href} rel={dir} className={`flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 ${isNext ? "flex-row-reverse text-right" : ""}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <path d={isNext ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} />
        </svg>
        <span className="flex min-w-0 flex-col">
          <span className="text-xs font-semibold text-ink-2">{isNext ? "Next" : "Previous"}</span>
          <span className="flex items-center gap-1.5 font-bold">
            <SectionIcon id={id} size={16} />
            {sectionLabel(id)}
          </span>
        </span>
      </a>
    </Panel>
  );
}

function Methodology({ r }: { r: R }) {
  const which = r.tc === "all" ? "standard" : `standard ${r.tc}`;
  return (
    <section aria-labelledby="method" className="rounded-[22px] bg-[#eceae3] p-6 text-sm leading-relaxed text-ink-2">
      <h2 id="method" className="mb-2 text-base font-bold text-ink">How this report is worked out</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Counts only {which} games from the normal starting position ({fmt(r.all.n)} games). Switch time control at the top.</li>
        <li>Every game is replayed in your browser to read material, clocks, checks and mates move by move. Nothing is sent anywhere but Chess.com.</li>
        <li>Leaks are ranked by the points they cost you per 100 games, trusting larger samples more. Anything from fewer than 30 games is hidden.</li>
        <li>Heatmaps are drawn from your side: as Black the board is flipped, so your back rank is always the bottom row.</li>
        <li>Each section’s “How it’s calculated” button gives its exact rule. The personality scores are a first draft.</li>
      </ul>
    </section>
  );
}
