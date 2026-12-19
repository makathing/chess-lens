import { useMemo } from "react";
import { HOW_KEYS, LOSS_BY_MIN, NEMESIS_MIN, OPP_NAMES_MAX, score, TREE_DEPTH, type HowKey, type Report, type Tally } from "@/analysis/report";
import { useOpponentCountries } from "@/api/opponents";
import { C, TableView } from "@/charts/charts";
import type { Color } from "@/data/types";
import { fmt, pct } from "@/lib/hooks";
import { Formula } from "@/ui/kit";
import { CountryMap } from "./CountryMap";
import { Panel, ScoreBar, Section } from "./shared";

/** How a decisive game ended, in words. Shared with the KPI cards. */
export const HOW_LABEL: Record<HowKey, string> = {
  checkmated: "Checkmate",
  timeout: "Time",
  resigned: "Resignation",
  abandoned: "Abandoned",
  other: "Other",
};
const HOW_NOUN: Record<HowKey, string> = {
  checkmated: "checkmate",
  timeout: "a timeout",
  resigned: "resignation",
  abandoned: "abandonment",
  other: "some other way",
};
const HOW_COLOR: Record<HowKey, string> = {
  checkmated: C.ink,
  timeout: C.loss,
  resigned: C.win,
  abandoned: "#93c5fd",
  other: "#a3adb8",
};

/** The most common way a set of games ended, with its count and share; undefined if there are none. */
export function topHow(counts: Record<HowKey, number>): { key: HowKey; n: number; share: number; total: number } | undefined {
  const total = HOW_KEYS.reduce((s, k) => s + counts[k], 0);
  if (!total) return undefined;
  const key = HOW_KEYS.reduce((a, k) => (counts[k] > counts[a] ? k : a), HOW_KEYS[0]);
  return { key, n: counts[key], share: counts[key] / total, total };
}

const lossShare = (t: Tally) => (t.n ? t.l / t.n : 0);

function titleOf(r: Report): string {
  const top = topHow(r.how.losses);
  if (!top) return "You haven’t lost a game here.";
  const how = top.share >= 0.5 ? `Most of your losses end in ${HOW_NOUN[top.key]}` : `More of your losses end in ${HOW_NOUN[top.key]} than any other way`;
  const worst = r.lossBy.opening[0];
  return worst && worst.name.length <= 28 ? `${how}, and the ${worst.name} beats you most.` : `${how}.`;
}

/**
 * An explorer link for an opening name: the colour you played it with most, then the moves
 * most of those games share (each step followed by at least half of them), within the opening tree.
 */
function openingQuery(r: Report, name: string): string {
  const games = r.games.filter((g) => g.opening === name);
  const w = games.filter((g) => g.color === "w").length;
  const color: Color = w * 2 >= games.length ? "w" : "b";
  let pool = games.filter((g) => g.color === color);
  const need = pool.length / 2;
  const path: string[] = [];
  for (let d = 0; d < TREE_DEPTH; d++) {
    const next = new Map<string, number>();
    for (const g of pool) {
      const s = g.f.sans[d];
      if (s) next.set(s, (next.get(s) ?? 0) + 1);
    }
    let best = "", bn = 0;
    for (const [s, k] of next) if (k > bn) [best, bn] = [s, k];
    if (!best || bn < need) break;
    const key = [...path, best].join(" ");
    if (!r.tree[color].has(key)) break;
    path.push(best);
    pool = pool.filter((g) => g.f.sans[d] === best);
  }
  return path.length ? `c=${color}&line=${encodeURIComponent(path.join(" "))}` : `c=${color}`;
}

function HowBar({ counts, label, small = false }: { counts: Record<HowKey, number>; label: string; small?: boolean }) {
  const total = HOW_KEYS.reduce((s, k) => s + counts[k], 0);
  const keys = HOW_KEYS.filter((k) => counts[k] > 0);
  const summary = keys.map((k) => `${HOW_LABEL[k]} ${fmt(counts[k])} (${pct(counts[k] / total)})`).join(", ");
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className={small ? "text-sm font-bold" : "text-[15px] font-bold"}>{label}</span>
        <span className="font-mono text-xs tabular-nums text-ink-2">{fmt(total)} games</span>
      </div>
      <div className={`flex gap-[2px] overflow-hidden rounded-md ${small ? "h-3" : "h-7"}`} role="img" aria-label={`${label}: ${summary}`}>
        {keys.map((k) => (
          <div key={k} style={{ width: `${(counts[k] / total) * 100}%`, background: HOW_COLOR[k] }} />
        ))}
      </div>
      <ul className={`flex flex-wrap gap-x-5 gap-y-1.5 ${small ? "text-xs" : "text-[13px]"}`} aria-hidden="true">
        {keys.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: HOW_COLOR[k] }} />
            <span className="font-semibold">{HOW_LABEL[k]}</span>
            <span className="font-mono tabular-nums text-ink-2">
              {fmt(counts[k])} · {pct(counts[k] / total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function wdl(t: Tally) {
  return `${fmt(t.w)}–${fmt(t.d)}–${fmt(t.l)}`;
}

export function OpponentsSection({ r, n, explore }: { r: Report; n: number; explore: (q: string) => string }) {
  const lossBy = r.lossBy.opening;
  const links = useMemo(() => new Map(lossBy.map((o) => [o.name, openingQuery(r, o.name)])), [r, lossBy]);
  const gaps = r.vsRating.filter((g) => g.t.n >= 30);
  const { countries, loaded, total, done } = useOpponentCountries(r.oppNames);
  const countryData = useMemo(() => {
    const m = new Map<string, { n: number; pts: number }>();
    for (const name of r.oppNames) {
      const code = countries.get(name);
      const t = r.oppTally.get(name);
      if (!code || !t) continue;
      const a = m.get(code) ?? { n: 0, pts: 0 };
      a.n += t.n;
      a.pts += t.pts;
      m.set(code, a);
    }
    return [...m.entries()].map(([code, a]) => ({ code, n: a.n, s: a.n ? a.pts / a.n : 0 }));
  }, [countries, r]);
  const hasLosses = HOW_KEYS.some((k) => r.how.losses[k] > 0);
  const hasWins = HOW_KEYS.some((k) => r.how.wins[k] > 0);

  return (
    <Section
      id="opponents"
      n={n}
      tone="loss"
      kicker="Who you lose to, and how"
      title={titleOf(r)}
      info={
        <>
          <p>
            How a game ended is the result code Chess.com gives each player. For your losses that is your code (checkmated, timeout, resigned, abandoned); for your wins it is your opponent’s. Anything
            else, such as losing on time when the other side can’t mate, counts as other. Draws are left out.
          </p>
          <p>Your score counts a win as 1, a draw as ½ and a loss as 0, as a share of games played.</p>
          <Formula>score = (wins + ½ × draws) ÷ games</Formula>
          <p>
            Openings use the name Chess.com gives the game. Only openings with {LOSS_BY_MIN} or more games are listed, ranked by the share of those games you lost. The explorer link opens the moves most
            of those games share, with the colour you played it with most.
          </p>
          <p>Opponent strength is their rating minus yours in that game; groups with fewer than 30 games are left out.</p>
          <p>Players you meet often are opponents you played {NEMESIS_MIN} or more times, lowest score first, up to 10. Some may be players you usually beat.</p>
          <p>
            Countries come from the public Chess.com profile of your last {fmt(OPP_NAMES_MAX)} different opponents, looked up one by one and saved in your browser. Each country’s games and score add up
            your games against those players.
          </p>
        </>
      }
    >
      {(hasLosses || hasWins) && (
        <Panel className="flex flex-col gap-6 p-6">
          {hasLosses && <HowBar counts={r.how.losses} label="How you lose" />}
          {hasWins && (
            <div className="border-t border-line pt-5">
              <HowBar counts={r.how.wins} label="How you win, by how your opponent lost" small />
            </div>
          )}
        </Panel>
      )}

      {lossBy.length > 0 && (
        <Panel className="flex flex-col gap-3 p-6">
          <div>
            <div className="text-[15px] font-bold">What you lose against</div>
            <p className="text-[13px] text-ink-2">Openings with {LOSS_BY_MIN}+ games, the ones you lose most often first.</p>
          </div>
          <div className="cl-noscroll overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <caption className="sr-only">Openings you lose most often</caption>
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th scope="col" className="w-8 py-2 font-semibold">#</th>
                  <th scope="col" className="py-2 font-semibold">Opening</th>
                  <th scope="col" className="py-2 text-right font-semibold">Games</th>
                  <th scope="col" className="py-2 text-right font-semibold">Your score</th>
                  <th scope="col" className="py-2 text-right font-semibold">Lost</th>
                </tr>
              </thead>
              <tbody>
                {lossBy.map((o, i) => (
                  <tr key={o.name} className="border-b border-line last:border-0">
                    <td className="py-2.5 font-mono text-ink-3 tabular-nums">{i + 1}</td>
                    <td className="py-2.5 pr-3">
                      <a href={explore(links.get(o.name) ?? "")} className="font-semibold underline decoration-line decoration-2 underline-offset-2 hover:text-accent hover:decoration-accent">
                        {o.name}
                      </a>
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{fmt(o.t.n)}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{pct(score(o.t))}</td>
                    <td className="py-2.5 text-right font-mono font-bold tabular-nums">
                      {fmt(o.t.l)} <span className="font-normal text-ink-2">({pct(lossShare(o.t))})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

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

        {r.nemeses.length > 0 && (
          <Panel className="flex flex-col gap-3 p-6">
            <div>
              <div className="text-[15px] font-bold">Players you meet often</div>
              <p className="text-[13px] text-ink-2">Opponents you played {NEMESIS_MIN}+ times, lowest score first.</p>
            </div>
            <div className="cl-noscroll overflow-x-auto">
              <table className="w-full min-w-[360px] text-sm">
                <caption className="sr-only">Opponents you played {NEMESIS_MIN} or more times, lowest score first</caption>
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th scope="col" className="py-2 font-semibold">Player</th>
                    <th scope="col" className="py-2 text-right font-semibold">Games</th>
                    <th scope="col" className="py-2 text-right font-semibold">W–D–L</th>
                    <th scope="col" className="py-2 text-right font-semibold">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {r.nemeses.map((o) => (
                    <tr key={o.name} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-3">
                        <a
                          href={`https://www.chess.com/member/${encodeURIComponent(o.name)}`}
                          className="font-semibold underline decoration-line decoration-2 underline-offset-2 hover:text-accent hover:decoration-accent"
                        >
                          {o.name}
                        </a>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{fmt(o.t.n)}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-ink-2">{wdl(o.t)}</td>
                      <td className="py-2.5 text-right font-mono font-bold tabular-nums">{pct(score(o.t))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>

      {r.oppNames.length > 0 && (
        <Panel className="flex flex-col gap-3 p-6">
          <div>
            <div className="text-[15px] font-bold">Where your opponents are from</div>
            <p className="text-[13px] text-ink-2">Your last {fmt(r.oppNames.length)} different opponents, by the country on their Chess.com profile.</p>
          </div>
          <CountryMap data={countryData} loaded={loaded} total={total} done={done} found={r.oppNames.filter((n) => countries.get(n)).length} />
        </Panel>
      )}
    </Section>
  );
}
