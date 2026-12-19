import { Board, PIECE } from "@/board/Board";
import type { LoadProgress } from "@/data/types";
import { fmt, useReducedMotion } from "@/lib/hooks";
import { Avatar } from "@/ui/Avatar";

const monthLabel = (m: string) => (m ? new Date(`${m}-15`).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "");

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

/**
 * Where the pawn stands (0-7). Fetching months walks it from square 1 to 6;
 * analysing games walks it from 6 to 8. It only steps a whole square at a time.
 */
function pawnSquare(p: LoadProgress | null, fetched: boolean, analysed: number): number {
  if (!p || p.monthsTotal <= 0) return 0;
  if (!fetched) return Math.min(5, Math.floor((5 * p.monthsDone) / p.monthsTotal));
  if (p.games <= 0) return 5;
  return Math.min(7, 5 + Math.floor((2 * Math.min(analysed, p.games)) / p.games));
}

function PawnStrip({ square, promoted, reduced }: { square: number; promoted: boolean; reduced: boolean }) {
  const move = reduced ? "none" : "transform 600ms cubic-bezier(.2,.7,.2,1)";
  const fade = reduced ? "none" : "opacity 500ms ease, transform 500ms ease, filter 500ms ease";
  return (
    <div className="flex flex-col gap-2.5">
      <div
        className="relative w-[min(100%,720px)]"
        role="progressbar"
        aria-label="Loading progress, shown as a pawn walking to the 8th square"
        aria-valuemin={1}
        aria-valuemax={8}
        aria-valuenow={square + 1}
        aria-valuetext={promoted ? "Pawn promoted to a queen: every game is read" : `Pawn on square ${square + 1} of 8`}
      >
        <div className="grid grid-cols-8 overflow-hidden rounded-[14px] border-[1.5px] border-ink shadow-[0_0_0_1.5px_rgba(255,255,255,.35)]">
          {FILES.map((f, i) => (
            <div key={f} className="relative aspect-square" style={{ background: i % 2 === 0 ? "#b7c6d4" : "#e8edf2" }}>
              {i < square && <div className="absolute inset-0 bg-accent/20" aria-hidden="true" />}
              <span className="absolute bottom-1 right-1.5 font-mono text-[10px] font-semibold text-ink/50 sm:text-[11px]" aria-hidden="true">
                {f}
              </span>
            </div>
          ))}
        </div>
        <div
          className="pointer-events-none absolute left-0 top-0 aspect-square w-[12.5%]"
          style={{ transform: `translateX(${square * 100}%)`, transition: move }}
          aria-hidden="true"
        >
          <img
            src={PIECE.wP}
            alt=""
            className="absolute inset-[8%] h-[84%] w-[84%]"
            style={{ opacity: promoted ? 0 : 1, transform: promoted ? "scale(.6)" : "scale(1)", transition: fade }}
          />
          {promoted && <div className={`absolute inset-[12%] rounded-full bg-[#f5c542]/35 blur-md ${reduced ? "" : "cl-promo-glow"}`} />}
          <img
            src={PIECE.wQ}
            alt=""
            className="absolute inset-[8%] h-[84%] w-[84%]"
            style={{
              opacity: promoted ? 1 : 0,
              transform: promoted ? "scale(1)" : "scale(.6)",
              filter: promoted ? "drop-shadow(0 0 6px #f5c542) drop-shadow(0 0 14px rgba(245,197,66,.7))" : "none",
              transition: fade,
            }}
          />
          {promoted && (
            <span className="absolute -top-3 right-0 rounded-full border-[1.5px] border-ink bg-[#f5c542] px-1.5 py-px font-mono text-[11px] font-bold text-ink">
              =Q
            </span>
          )}
        </div>
      </div>
      <div className="text-sm text-[#c7d2de]">
        {promoted ? "Promoted: every game is read." : "Pawn to the 8th: promoting when every game is read."}
      </div>
    </div>
  );
}

export function Loading({ user, progress, analysed, avatar }: { user: string; progress: LoadProgress | null; analysed: number; avatar?: string }) {
  const reduced = useReducedMotion();
  const p = progress;
  const months = p?.monthCounts ?? [];
  const max = Math.max(1, ...months.map((m) => m.n ?? 0));
  const done = !!p && p.monthsTotal > 0 && p.monthsDone === p.monthsTotal;
  const square = pawnSquare(p, done, analysed);
  const promoted = done && !!p && p.games > 0 && analysed >= p.games;
  return (
    <section className="bg-ink text-canvas" aria-live="polite" aria-busy={!promoted}>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-7 px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar src={avatar} name={user} size={40} />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[15px] font-bold text-white">{user}</span>
              <span className="font-mono text-[13px] text-[#93c5fd]">
                {!p ? `Looking up ${user} on Chess.com…` : done ? "Replaying every game…" : "Fetching games, newest month first"}
              </span>
            </div>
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
        <PawnStrip square={square} promoted={promoted} reduced={reduced} />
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
