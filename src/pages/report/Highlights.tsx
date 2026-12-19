import { useState } from "react";
import { Board } from "@/board/Board";
import { useReplay } from "@/board/useReplay";
import { score, type Report, type SigGame } from "@/analysis/report";
import { fmt, pct } from "@/lib/hooks";
import { Section } from "./shared";

export function HighlightsSection({ r, n, explore }: { r: Report; n: number; explore: (q: string) => string }) {
  const list = [r.sig.best, r.sig.fastestMate, r.sig.longest, r.sig.toughest].filter((x): x is SigGame => !!x);
  if (!list.length) return null;
  const fast = r.sig.fastestMate && r.byId.get(r.sig.fastestMate.id);
  const title = fast ? `Your fastest mate took ${Math.ceil(fast.f.plies / 2)} moves.` : "Four games worth replaying.";
  return (
    <Section
      id="games"
      n={n}
      kicker="Signature games · hover or focus to replay the finish"
      title={title}
      info={
        <p>
          Best win: the highest-rated player you beat. Fastest mate: your shortest win by checkmate. Longest game: the most moves. Toughest loss: the loss to the player rated furthest below you.
        </p>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((s) => (
          <SigCard key={s.label} s={s} r={r} href={explore(`g=${encodeURIComponent(s.id)}`)} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4">
        {r.promotion.n > 0 && (
          <div className="border-t-[3px] border-ink pt-3">
            <div className="font-mono text-[26px] font-bold tabular-nums">{pct(score(r.promotion))}</div>
            <div className="text-sm font-bold">When you promote</div>
            <div className="text-[13px] text-ink-2">{fmt(r.promotion.n)} games with a promotion</div>
          </div>
        )}
        <div className="border-t-[3px] border-ink pt-3">
          <div className="font-mono text-[26px] font-bold tabular-nums">{pct(r.mates.n / Math.max(1, r.all.w))}</div>
          <div className="text-sm font-bold">Wins by checkmate</div>
          <div className="text-[13px] text-ink-2">{fmt(r.mates.n)} of {fmt(r.all.w)} wins</div>
        </div>
        <div className="border-t-[3px] border-ink pt-3">
          <div className="font-mono text-[26px] font-bold tabular-nums">{fmt(r.form.bestStreak)}</div>
          <div className="text-sm font-bold">Best win streak</div>
          <div className="text-[13px] text-ink-2">wins in a row</div>
        </div>
        <div className="border-t-[3px] border-ink pt-3">
          <div className="font-mono text-[26px] font-bold tabular-nums">{fmt(r.form.peak?.r ?? 0)}</div>
          <div className="text-sm font-bold">Peak {r.tc === "all" ? `${r.ratingTc} ` : ""}rating</div>
          <div className="text-[13px] text-ink-2">best after any game</div>
        </div>
      </div>
    </Section>
  );
}

function SigCard({ s, r, href }: { s: SigGame; r: Report; href: string }) {
  const g = r.byId.get(s.id)!;
  const [active, setActive] = useState(false);
  const rp = useReplay(g.f.sans, { from: active ? -8 : g.f.sans.length, autoplay: active });
  const tone = s.label === "Toughest loss" ? "text-loss-ink" : s.label === "Longest game" ? "text-ink" : "text-accent";
  return (
    <a
      href={href}
      className="group flex flex-col gap-3 text-ink"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <div className="overflow-hidden rounded-lg shadow-[0_0_0_1.5px_#11263c] transition-transform group-hover:-translate-y-1">
        <Board fen={rp.step.fen} lastMove={rp.step} orientation={g.color} coords={false} label={`${s.label}: ${s.why}`} />
      </div>
      <span className={`text-xs font-bold uppercase tracking-wider ${tone}`}>{s.label}</span>
      <span className="text-[13.5px] leading-snug text-ink-2">{s.why}</span>
    </a>
  );
}
