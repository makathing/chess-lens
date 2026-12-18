import { useMemo } from "react";
import type { Insight } from "@/analysis/insights";
import type { Personality } from "@/analysis/personality";
import { buildPlan } from "@/analysis/plan";
import type { Report as R } from "@/analysis/report";
import { fmt } from "@/lib/hooks";
import { DecidedSection } from "./report/Decided";
import { FormSection } from "./report/Form";
import { HighlightsSection } from "./report/Highlights";
import { LeaksSection } from "./report/Leaks";
import { PersonalitySection } from "./report/Personality";
import { PlanSection } from "./report/Plan";
import { RepertoireSection, repertoire } from "./report/Repertoire";
import { explorerHref, SectionNav, type SectionId } from "./report/shared";

/** The report in the order a player asks: who am I, am I improving, where do points go, when do games turn, what to play, best moments, what next. */
export function Report({ report: r, insights, personality, base }: { report: R; insights: Insight[]; personality: Personality | null; base: string }) {
  const explore = (q: string) => explorerHref(base, r.tc, q);
  const plan = useMemo(() => buildPlan(insights), [insights]);
  const hasLines = useMemo(() => repertoire(r).length > 0, [r]);
  const sig = !!(r.sig.best || r.sig.fastestMate || r.sig.longest || r.sig.toughest);

  const ids: SectionId[] = [];
  if (personality) ids.push("you");
  ids.push("form", "leaks", "decided");
  if (hasLines) ids.push("openings");
  if (sig) ids.push("games");
  if (plan.length) ids.push("plan");
  const n = (id: SectionId) => ids.indexOf(id) + 1;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-14 px-5 pb-8 pt-6 sm:px-8">
      <SectionNav ids={ids} />
      {personality && <PersonalitySection p={personality} n={n("you")} />}
      <FormSection r={r} n={n("form")} />
      <LeaksSection r={r} insights={insights} n={n("leaks")} explore={explore} />
      <DecidedSection r={r} n={n("decided")} />
      {hasLines && <RepertoireSection r={r} n={n("openings")} explore={explore} />}
      {sig && <HighlightsSection r={r} n={n("games")} explore={explore} />}
      <PlanSection steps={plan} n={n("plan")} explore={explore} />
      <Methodology r={r} />
    </div>
  );
}

function Methodology({ r }: { r: R }) {
  return (
    <section aria-labelledby="method" className="rounded-[22px] bg-[#eceae3] p-6 text-sm leading-relaxed text-ink-2">
      <h2 id="method" className="mb-2 text-base font-bold text-ink">How this report is worked out</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Counts only standard {r.tc} games from the normal starting position ({fmt(r.all.n)} games). Switch time control at the top.</li>
        <li>Every game is replayed in your browser to read material, clocks, checks and mates move by move. Nothing is sent anywhere but Chess.com.</li>
        <li>Leaks are ranked by the points they cost you per 100 games, trusting larger samples more. Anything from fewer than 30 games is hidden.</li>
        <li>Heatmaps are drawn from your side: as Black the board is flipped, so your back rank is always the bottom row.</li>
        <li>Each section’s “How it’s calculated” button gives its exact rule. The personality scores are a first draft.</li>
      </ul>
    </section>
  );
}
