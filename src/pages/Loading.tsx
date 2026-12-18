import { Board } from "@/board/Board";
import type { LoadProgress } from "@/data/types";
import { fmt } from "@/lib/hooks";

const monthLabel = (m: string) => (m ? new Date(`${m}-15`).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "");

export function Loading({ user, progress, analysed }: { user: string; progress: LoadProgress | null; analysed: number }) {
  const p = progress;
  const months = p?.monthCounts ?? [];
  const max = Math.max(1, ...months.map((m) => m.n ?? 0));
  const done = p && p.monthsTotal > 0 && p.monthsDone === p.monthsTotal;
  return (
    <section className="bg-ink text-canvas" aria-live="polite" aria-busy="true">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="font-mono text-[13px] text-[#93c5fd]">
            {!p ? `Looking up ${user} on Chess.com…` : done ? "Replaying every game…" : "Fetching games, newest month first"}
          </div>
          {p && p.monthsTotal > 0 && (
            <div className="text-sm text-[#c7d2de]">
              {done ? (
                <>
                  Analysed <b className="text-white">{fmt(analysed)}</b> of {fmt(p.games)}
                </>
              ) : (
                <>
                  Reading <b className="text-white">{monthLabel(p.month)}</b> · month {p.monthsDone} of {p.monthsTotal}
                </>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-10">
          <div className="flex flex-col gap-1">
            <div className="text-[clamp(56px,9vw,88px)] font-extrabold leading-[0.9] tracking-[-0.05em] tabular-nums">{fmt(p?.games ?? 0)}</div>
            <div className="text-[15px] text-[#c7d2de]">games found so far</div>
          </div>
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2">
            <div className="flex h-[72px] items-end gap-[2px]" role="img" aria-label={`Games per month: ${p?.monthsDone ?? 0} of ${p?.monthsTotal ?? 0} months loaded`}>
              {months.map((m) => (
                <div
                  key={m.month}
                  title={`${monthLabel(m.month)}: ${m.n ?? "…"} games`}
                  className="flex-1 rounded-[1px] transition-all duration-300"
                  style={{ height: m.n === null ? 4 : Math.max(3, Math.round((m.n / max) * 72)), background: m.n === null ? "rgba(255,255,255,.16)" : "#60a5fa" }}
                />
              ))}
            </div>
            {months.length > 0 && (
              <div className="flex justify-between font-mono text-xs text-[#93a4b8]">
                <span>{monthLabel(months[0].month)}</span>
                <span>{monthLabel(months[months.length - 1].month)}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3.5">
          {(p?.recentFens ?? []).slice(0, 5).map((fen, i) => (
            <div key={`${i}-${fen}`} className="w-[92px] overflow-hidden rounded cl-rise" style={{ opacity: 1 - i * 0.16 }}>
              <Board fen={fen} coords={false} light="#dfe5ec" dark="#7f93ab" label="A final position from a game that just loaded" speed={0} />
            </div>
          ))}
          <span className="text-sm text-[#c7d2de]">Final positions flick past as each month arrives. Past months are cached, so a second visit is quick.</span>
        </div>
      </div>
    </section>
  );
}
