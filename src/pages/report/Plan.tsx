import type { PlanStep } from "@/analysis/plan";
import { pct } from "@/lib/hooks";
import { Formula } from "@/ui/kit";
import { per100 } from "./Leaks";
import { Panel, Section } from "./shared";

export function PlanSection({ steps, n, explore }: { steps: PlanStep[]; n: number; explore: (q: string) => string }) {
  if (!steps.length) return null;
  const total = Math.round(steps.reduce((a, s) => a + s.cost, 0));
  return (
    <Section
      id="plan"
      n={n}
      kicker="Your plan for the next month"
      title={steps.length === 1 ? "One thing to work on." : `${steps.length === 2 ? "Two" : "Three"} things worth about ${total} points every 100 games.`}
      info={
        <>
          <p>The plan takes your most costly leaks from “Where your points go”. Each gets a drill and a target for one month: about a fifth better than today, and at least 3 points.</p>
          <Formula>target = now − max(3 points, 20% of now)</Formula>
          <p>The points are what each leak costs you now, so they overlap a little: the same lost game can be both a time-trouble game and an early collapse. Run your report again in a month to see whether the targets moved.</p>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-3">
        {steps.map((s, k) => (
          <Panel as="article" key={s.id} className="flex flex-col gap-3 p-6">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-[34px] font-bold leading-none">{k + 1}</span>
              <span className="font-mono text-xs font-bold text-loss-ink">−{per100(s.cost)} per 100 games</span>
            </div>
            <h3 className="text-xl font-extrabold leading-tight tracking-[-0.02em]">{s.title}</h3>
            <p className="text-[14.5px] leading-relaxed text-ink-2">{s.drill}</p>
            <div className="mt-auto flex flex-col gap-2 border-t border-line pt-3">
              <div className="text-[13px]">
                <b>Target:</b> {pct(s.target)} {s.rateLabel}, from {pct(s.now)}
              </div>
              <div className="relative h-2 rounded bg-[#eef1f4]" aria-hidden="true">
                <span className="absolute inset-y-0 left-0 rounded bg-loss" style={{ width: `${s.now * 100}%` }} />
                <span className="absolute -bottom-1 -top-1 w-[3px] rounded bg-accent" style={{ left: `${s.target * 100}%` }} />
              </div>
              {s.samples.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold">
                  <span className="text-ink-3">Review:</span>
                  {s.samples.map((id, j) => (
                    <a key={id} href={explore(`g=${encodeURIComponent(id)}`)} className="text-accent hover:underline">
                      game {j + 1}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </Panel>
        ))}
      </div>
      <p className="text-sm text-ink-2">Run your report again in a month and these numbers will show whether it worked.</p>
    </Section>
  );
}
