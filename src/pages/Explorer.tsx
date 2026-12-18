import { useEffect, useMemo, useRef, useState } from "react";
import { Board } from "@/board/Board";
import { positions } from "@/board/positions";
import { useReplay } from "@/board/useReplay";
import { score, type Report as R } from "@/analysis/report";
import { numbered, openingName } from "@/chess/openings";
import { C, Legend, Lines, WDL } from "@/charts/charts";
import { Engine, judge, winPct, type Eval, type Judgement } from "@/engine/stockfish";
import type { Color, GameX } from "@/data/types";
import { clockText, fmt, monthYear, pct } from "@/lib/hooks";
import { go } from "@/lib/route";
import { Card, Kicker, Pill, Term } from "@/ui/kit";
import { ScoreLine } from "@/ui/kit";

export function Explorer({ report: r, params, base }: { report: R; params: URLSearchParams; base: string }) {
  const gid = params.get("g");
  const game = gid ? r.byId.get(gid) : undefined;
  const link = (q: string) => `${base}/explore?tc=${r.tc}${q ? `&${q}` : ""}`;
  return (
    <div className="mx-auto max-w-[1200px] px-5 pt-8 sm:px-8">
      {game ? <GameView g={game} back={() => go(link(`c=${game.color}`))} /> : <TreeView r={r} color={(params.get("c") as Color) || "w"} line={params.get("line") ?? ""} link={link} />}
    </div>
  );
}

/* ───────────── opening tree ───────────── */

function TreeView({ r, color, line, link }: { r: R; color: Color; line: string; link: (q: string) => string }) {
  const t = r.tree[color];
  const path = line ? line.split(" ").filter(Boolean) : [];
  const node = line ? t.get(line) : undefined;
  const steps = useMemo(() => positions(path), [line]);
  const cur = steps[steps.length - 1];
  const base = score(r.colour[color]);
  const kids = (node ? node.children.map((k) => t.get(k)!) : [...t.values()].filter((n) => n.depth === 1)).sort((a, b) => b.n - a.n);
  const games = useMemo(
    () =>
      r.games
        .filter((g) => g.color === color && path.every((s, i) => g.f.sans[i] === s))
        .slice(-8)
        .reverse(),
    [r, color, line],
  );
  const name = openingName(path);
  const set = (q: string) => go(link(q));
  const yourMove = path.length % 2 === (color === "w" ? 0 : 1);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <div className="overflow-hidden rounded-[10px] shadow-[0_0_0_2px_#11263c,0_8px_0_#11263c]">
          <Board fen={cur.fen} lastMove={cur} orientation={color} label={`Opening position after ${path.length ? numbered(path) : "no moves"}`} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => set(`c=${color}&line=${encodeURIComponent(path.slice(0, -1).join(" "))}`)} disabled={!path.length} className="h-9 rounded-lg border-2 border-ink bg-white px-3 text-sm font-bold disabled:opacity-40">
            ← Back
          </button>
          <button onClick={() => set(`c=${color}`)} disabled={!path.length} className="h-9 rounded-lg border-2 border-ink bg-white px-3 text-sm font-bold disabled:opacity-40">
            Start
          </button>
          <span className="ml-auto text-xs text-ink-3">Board shown from your side</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Your colour" className="flex rounded-xl border-2 border-ink p-1">
            {(["w", "b"] as const).map((c) => (
              <button key={c} role="tab" aria-selected={c === color} onClick={() => set(`c=${c}`)} className={`h-9 rounded-lg px-4 text-sm font-bold ${c === color ? "bg-ink text-white" : ""}`}>
                As {c === "w" ? "White" : "Black"} <span className="font-mono text-xs opacity-70">{fmt(r.colour[c].n)}</span>
              </button>
            ))}
          </div>
          <span className="text-sm text-ink-2">
            Your <Term t="repertoire" /> · {pct(base)} overall with this colour
          </span>
        </div>

        <div>
          <Kicker>{path.length ? `${fmt(node?.n ?? 0)} games reached this position` : "Starting position"}</Kicker>
          <h2 className="mt-1 text-[clamp(26px,3vw,36px)] font-extrabold tracking-[-0.03em]">{name || (path.length ? "Unnamed line" : "Your opening tree")}</h2>
          <nav aria-label="Moves so far" className="mt-2 flex flex-wrap gap-1 font-mono text-sm">
            {path.map((s, i) => (
              <button key={i} onClick={() => set(`c=${color}&line=${encodeURIComponent(path.slice(0, i + 1).join(" "))}`)} className="rounded px-1.5 py-0.5 hover:bg-accent-soft">
                {i % 2 === 0 ? `${i / 2 + 1}.` : ""}
                {s}
              </button>
            ))}
          </nav>
          {node && (
            <div className="mt-3 max-w-md">
              <WDL w={node.w} d={node.d} l={node.l} />
            </div>
          )}
        </div>

        <Card className="p-2">
          <div className="flex items-center justify-between px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-ink-3">
            <span>{yourMove ? "Moves you play here" : "Moves opponents play here"}</span>
            <span>games · score vs your average</span>
          </div>
          {kids.length === 0 && <p className="px-3 py-4 text-sm text-ink-2">The tree goes 12 moves deep. Open a game below to keep going.</p>}
          <ul>
            {kids.slice(0, 12).map((k) => (
              <li key={k.key}>
                <button onClick={() => set(`c=${color}&line=${encodeURIComponent(k.key)}`)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2.5 text-left hover:bg-accent-soft">
                  <span className="w-16 font-mono text-[15px] font-bold">{numbered([k.san], k.depth - 1)}</span>
                  <span className="truncate text-sm text-ink-2">{openingName(k.key.split(" ")) !== name ? openingName(k.key.split(" ")) : ""}</span>
                  <span className="font-mono text-xs text-ink-3 tabular-nums">{fmt(k.n)}</span>
                  <span className="col-span-3">
                    <span className="grid grid-cols-2">
                      <ScoreLine s={score(k)} base={base} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {games.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-bold">Your most recent games through this position</h3>
            <ul className="divide-y divide-line rounded-2xl border-2 border-line bg-white">
              {games.map((g) => (
                <li key={g.id}>
                  <a href={`#${link(`g=${encodeURIComponent(g.id)}`)}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent-soft">
                    <Pill tone={g.outcome === "W" ? "strong" : g.outcome === "L" ? "weak" : "neutral"}>{g.outcome === "W" ? "Won" : g.outcome === "L" ? "Lost" : "Draw"}</Pill>
                    <span className="flex-1">
                      vs {g.oppName} <span className="text-ink-3">({g.oppRating})</span>
                    </span>
                    <span className="text-xs text-ink-3">
                      {Math.ceil(g.f.plies / 2)} moves · {monthYear(g.end)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────── one game ───────────── */

const HOW: Record<string, string> = { checkmated: "checkmate", timeout: "time", resigned: "resignation", abandoned: "abandonment", agreed: "agreement", repetition: "repetition", stalemate: "stalemate", insufficient: "insufficient material", timevsinsufficient: "time vs insufficient material", "50move": "the 50-move rule" };

function GameView({ g, back }: { g: GameX; back: () => void }) {
  const rp = useReplay(g.f.sans, { from: 0, interval: 1100 });
  const [review, setReview] = useState<{ evals: Eval[]; done: number } | null>(null);
  const engine = useRef<Engine | null>(null);
  useEffect(() => () => engine.current?.dispose(), []);

  // keyboard: ← → to step
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") rp.seek(rp.ply + 1);
      if (e.key === "ArrowLeft") rp.seek(rp.ply - 1);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [rp]);

  const clocks = g.f.clocks;
  const mine = clocks.filter((_, i) => (i % 2 === 0) === (g.color === "w"));
  const theirs = clocks.filter((_, i) => (i % 2 === 0) !== (g.color === "w"));
  const plyClock = (ply: number, who: "me" | "opp") => {
    // clock after the latest move by that side at or before this ply
    const side = who === "me" ? g.color : g.color === "w" ? "b" : "w";
    for (let p = ply; p >= 1; p--) if ((p % 2 === 1) === (side === "w")) return clocks[p - 1];
    return g.base || undefined;
  };
  const myTurn = (rp.ply % 2 === 0) === (g.color === "w");
  const moveIdx = Math.ceil(rp.ply / 2);

  const judgements = useMemo(() => {
    if (!review || review.done < rp.steps.length) return new Map<number, Judgement>();
    const m = new Map<number, Judgement>();
    for (let p = 1; p < review.evals.length; p++) {
      const before = winPct(review.evals[p - 1].cp), after = winPct(review.evals[p].cp);
      const whiteMoved = p % 2 === 1;
      const drop = whiteMoved ? before - after : after - before;
      const j = judge(drop);
      if (j) m.set(p, j);
    }
    return m;
  }, [review, rp.steps.length]);

  const runReview = async () => {
    engine.current ??= new Engine();
    const evals: Eval[] = [];
    setReview({ evals, done: 0 });
    for (const s of rp.steps) {
      evals.push(await engine.current.evaluate(s.fen, 11));
      setReview({ evals: [...evals], done: evals.length });
    }
  };
  const mineJ = [...judgements.entries()].filter(([p]) => (p % 2 === 1) === (g.color === "w"));
  const count = (k: Judgement) => mineJ.filter(([, j]) => j === k).length;
  const result = g.outcome === "W" ? "Won" : g.outcome === "L" ? "Lost" : "Drawn";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start">
        <PlayerBar name={g.oppName} rating={g.oppRating} clock={plyClock(rp.ply, "opp")} active={!myTurn && rp.ply < rp.last} />
        <div className="overflow-hidden rounded-[10px] shadow-[0_0_0_2px_#11263c,0_8px_0_#11263c]">
          <Board fen={rp.step.fen} lastMove={rp.step} orientation={g.color} label={`Game against ${g.oppName}, move ${moveIdx}${rp.step.san ? `, ${rp.step.san}` : ""}`} />
        </div>
        <PlayerBar name="You" rating={g.myRating} clock={plyClock(rp.ply, "me")} active={myTurn && rp.ply < rp.last} you />
        <div className="flex items-center gap-2">
          <button aria-label="First move" onClick={() => rp.seek(0)} className="h-10 w-10 rounded-lg border-2 border-ink bg-white font-bold">⏮</button>
          <button aria-label="Previous move" onClick={() => rp.seek(rp.ply - 1)} className="h-10 w-10 rounded-lg border-2 border-ink bg-white font-bold">‹</button>
          <button onClick={rp.toggle} className="h-10 flex-1 rounded-lg border-2 border-ink bg-ink font-bold text-white hover:bg-accent">{rp.playing ? "Pause" : "Play"}</button>
          <button aria-label="Next move" onClick={() => rp.seek(rp.ply + 1)} className="h-10 w-10 rounded-lg border-2 border-ink bg-white font-bold">›</button>
          <button aria-label="Last move" onClick={() => rp.seek(rp.last)} className="h-10 w-10 rounded-lg border-2 border-ink bg-white font-bold">⏭</button>
        </div>
        <input type="range" min={0} max={rp.last} value={rp.ply} onChange={(e) => rp.seek(Number(e.target.value))} aria-label="Scrub through the game" className="w-full accent-accent" />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div>
          <button onClick={back} className="text-sm font-semibold text-accent hover:underline">← Opening tree</button>
          <h2 className="mt-2 text-[clamp(24px,3vw,34px)] font-extrabold tracking-[-0.03em]">
            {result} vs {g.oppName}
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            You played {g.color === "w" ? "White" : "Black"} · {g.outcome === "D" ? "drawn by" : g.outcome === "W" ? "won by" : "lost by"} {HOW[g.how] ?? g.how} · {Math.ceil(g.f.plies / 2)} moves · {monthYear(g.end)}
            {g.opening && <> · {g.opening}</>} ·{" "}
            <a href={g.url} className="font-semibold text-accent hover:underline">
              on Chess.com ↗
            </a>
          </p>
        </div>

        <Card className="p-4">
          <ol className="flex max-h-[220px] flex-wrap gap-x-1 gap-y-0.5 overflow-auto font-mono text-sm" aria-label="Moves">
            {g.f.sans.map((s, i) => {
              const p = i + 1;
              const j = judgements.get(p);
              return (
                <li key={i} className="flex items-center">
                  {i % 2 === 0 && <span className="mr-1 text-ink-3">{i / 2 + 1}.</span>}
                  <button
                    onClick={() => rp.seek(p)}
                    aria-current={rp.ply === p ? "step" : undefined}
                    className={`rounded px-1 py-0.5 ${rp.ply === p ? "bg-ink text-white" : "hover:bg-accent-soft"} ${j === "blunder" ? "text-loss-ink underline decoration-loss decoration-2" : j === "mistake" ? "text-loss-ink" : j === "inaccuracy" ? "text-[#a16207]" : ""}`}
                    title={j}
                  >
                    {s}
                    {j === "blunder" ? "??" : j === "mistake" ? "?" : j === "inaccuracy" ? "?!" : ""}
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>

        {mine.length > 1 && (
          <figure className="flex min-w-0 flex-col gap-2 rounded-2xl border-2 border-line bg-white p-5">
            <figcaption className="text-[15px] font-bold">Clock duel</figcaption>
            <Legend items={[{ name: "Your clock", color: C.win }, { name: `${g.oppName}’s clock`, color: C.loss, dash: true }]} />
            <Lines
              series={[
                { name: "You", color: C.win, values: mine },
                { name: "Them", color: C.loss, values: theirs, dash: "5 4" },
              ]}
              yFormat={(v) => clockText(Math.max(0, v))}
              xFormat={(i) => `Move ${i + 1}`}
              xLabel="Move number · click to jump"
              label="Time left on each clock after every move"
              cursor={Math.max(0, moveIdx - 1)}
              onSeek={(i) => rp.seek(Math.min(rp.last, (i + 1) * 2 - (g.color === "w" ? 1 : 0)))}
              height={200}
            />
          </figure>
        )}

        <figure className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-line bg-white p-5">
          <figcaption className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[15px] font-bold">Engine review</span>
            {!review && (
              <button onClick={runReview} className="h-9 rounded-lg border-2 border-ink bg-accent px-3 text-sm font-bold text-white shadow-[0_3px_0_#11263c]">
                Review with Stockfish
              </button>
            )}
          </figcaption>
          {!review && <p className="text-sm text-ink-2">Runs Stockfish in your browser, about half a second per move. Nothing is uploaded.</p>}
          {review && review.done < rp.steps.length && (
            <div className="flex flex-col gap-2" aria-live="polite">
              <div className="h-2 overflow-hidden rounded-full bg-[#eef1f4]">
                <div className="h-2 bg-accent transition-all" style={{ width: `${(review.done / rp.steps.length) * 100}%` }} />
              </div>
              <span className="text-xs text-ink-2">
                Analysing position {review.done} of {rp.steps.length}…
              </span>
            </div>
          )}
          {review && review.evals.length > 1 && (
            <>
              <Lines
                series={[{ name: "Your winning chances", color: C.ink, values: review.evals.map((e) => Math.round(g.color === "w" ? winPct(e.cp) : 100 - winPct(e.cp))) }]}
                yDomain={[0, 100]}
                yFormat={(v) => `${Math.round(v)}%`}
                xFormat={(i) => (i ? `${Math.ceil(i / 2)}${i % 2 ? "." : "…"} ${g.f.sans[i - 1]}` : "start")}
                label="Your winning chances after each move, from Stockfish"
                cursor={rp.ply}
                onSeek={rp.seek}
                height={180}
              />
              {review.done >= rp.steps.length && (
                <div className="flex flex-wrap gap-2 text-sm">
                  <Pill tone="weak">{count("blunder")} blunders</Pill>
                  <Pill tone="weak">{count("mistake")} mistakes</Pill>
                  <Pill>{count("inaccuracy")} inaccuracies</Pill>
                  <span className="text-xs text-ink-3">your moves only · marked ?? ? ?! in the move list</span>
                </div>
              )}
            </>
          )}
        </figure>
      </div>
    </div>
  );
}

function PlayerBar({ name, rating, clock, active, you }: { name: string; rating: number; clock?: number; active: boolean; you?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-semibold">
        {name} <span className="font-normal text-ink-3">({rating})</span>
        {you && <span className="ml-1.5 text-xs text-accent">you</span>}
      </span>
      {clock !== undefined && (
        <span className={`rounded-lg border-2 px-2.5 py-0.5 font-mono text-base font-bold tabular-nums ${active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2"} ${clock < 10 ? "!text-loss" : ""}`}>{clockText(clock)}</span>
      )}
    </div>
  );
}

