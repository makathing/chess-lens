import { ADVICE } from "@/chess/context";
import type { Insight } from "./insights";

export interface PlanStep {
  id: string;
  title: string;
  why: string;
  cost: number; // points per 100 games
  drill: string;
  now: number;
  target: number;
  rateLabel: string;
  higherIsBetter: boolean;
  samples: string[];
}

const TITLES: Partial<Record<Insight["advice"], (i: Insight) => string>> = {
  clock: () => "Bank time in the opening",
  flagging: () => "Simplify when you’re short of time",
  backRank: () => "Make luft after castling",
  early: () => "Blunder-check the first 15 moves",
  weakLine: (i) => `Repair ${i.tag}`,
  colour: (i) => `Shore up ${i.tag}`,
  tilt: () => "Stop after two losses in a row",
  castling: () => "Castle in the first ten moves",
};

/** A month's target: a fifth of the way better, at least 3 points. */
export function targetFor(now: number, higherIsBetter: boolean): number {
  const step = Math.max(0.03, now * 0.2);
  return higherIsBetter ? Math.min(1, now + Math.max(0.03, (1 - now) * 0.1)) : Math.max(0, now - step);
}

/** The three leaks that cost the most points, turned into steps with a drill, a target and games to review. */
export function buildPlan(insights: Insight[]): PlanStep[] {
  return insights
    .filter((i) => i.tone === "weak" && i.rate && TITLES[i.advice])
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 3)
    .map((i) => {
      const rate = i.rate!;
      const hib = !!rate.higherIsBetter;
      return {
        id: i.id,
        title: TITLES[i.advice]!(i),
        why: i.headline,
        cost: i.cost,
        drill: ADVICE[i.advice].tryThis,
        now: rate.now,
        target: targetFor(rate.now, hib),
        rateLabel: rate.label,
        higherIsBetter: hib,
        samples: i.samples ?? (i.replay ? [i.replay.gameId] : []),
      };
    });
}
