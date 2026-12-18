import { useEffect, useState, type ReactNode } from "react";
import { Board } from "@/board/Board";
import { useReplay } from "@/board/useReplay";
import { useInView } from "@/lib/hooks";
import { Info } from "@/ui/kit";

export const SECTIONS = [
  { id: "you", label: "You" },
  { id: "form", label: "Form" },
  { id: "leaks", label: "Points lost" },
  { id: "decided", label: "Turning points" },
  { id: "openings", label: "Openings" },
  { id: "games", label: "Best games" },
  { id: "plan", label: "Plan" },
] as const;
export type SectionId = (typeof SECTIONS)[number]["id"];

export const explorerHref = (base: string, tc: string, q: string) => `#${base}/explore?tc=${tc}&${q}`;

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const jumpTo = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault(); // keep the hash router's route
  document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" });
};

/** Sticky 1–7 bar; the section in view is filled in. */
export function SectionNav({ ids }: { ids: SectionId[] }) {
  const [active, setActive] = useState<SectionId>(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(`s-${id}`)).filter((x): x is HTMLElement => !!x);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id.slice(2) as SectionId);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return (
    <nav aria-label="Report sections" className="sticky top-2 z-20 -mx-1 cl-noscroll overflow-x-auto rounded-2xl border-[1.5px] border-ink bg-[#fbfaf7]/95 p-1.5 backdrop-blur">
      <ol className="flex min-w-max gap-1">
        {SECTIONS.filter((s) => ids.includes(s.id)).map((s, k) => {
          const on = s.id === active;
          return (
            <li key={s.id}>
              <a
                href={`#s-${s.id}`}
                onClick={jumpTo(s.id)}
                aria-current={on ? "true" : undefined}
                className={`flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13.5px] font-semibold transition-colors ${on ? "bg-ink text-white" : "text-ink hover:bg-accent-soft"}`}
              >
                <span className="font-mono text-xs opacity-70">{k + 1}</span>
                {s.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** A numbered report section: kicker, one-line answer, then the evidence. */
export function Section({
  id,
  n,
  kicker,
  title,
  info,
  children,
  tone = "accent",
}: {
  id: SectionId;
  n: number;
  kicker: string;
  title?: ReactNode;
  info?: ReactNode;
  children: ReactNode;
  tone?: "accent" | "loss";
}) {
  return (
    <section id={`s-${id}`} aria-labelledby={`h-${id}`} className="flex scroll-mt-20 flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className={`font-mono text-[13px] ${tone === "loss" ? "text-loss-ink" : "text-accent"}`}>
          {n} · {kicker}
        </div>
        {title && (
          <h2 id={`h-${id}`} className="max-w-[860px] text-[clamp(28px,3.4vw,40px)] font-extrabold leading-[1.08] tracking-[-0.035em]">
            {title}
          </h2>
        )}
        {info && <Info>{info}</Info>}
      </div>
      {children}
    </section>
  );
}

export function Panel({ children, className = "", hero = false, as: As = "div" }: { children: ReactNode; className?: string; hero?: boolean; as?: "div" | "article" | "figure" }) {
  return <As className={`min-w-0 rounded-[22px] border-[1.5px] border-ink bg-white ${hero ? "shadow-[0_8px_0_#11263c]" : ""} ${className}`}>{children}</As>;
}

export function Fact({ big, label, sub, tone }: { big: ReactNode; label: string; sub?: ReactNode; tone?: "weak" | "strong" }) {
  return (
    <div className="flex flex-col gap-1 border-t-[3px] border-ink pt-3">
      <span className={`font-mono text-[26px] font-bold tabular-nums ${tone === "weak" ? "text-loss-ink" : tone === "strong" ? "text-accent" : ""}`}>{big}</span>
      <span className="text-sm font-bold">{label}</span>
      {sub && <span className="text-[13px] text-ink-2">{sub}</span>}
    </div>
  );
}

/** A game replayed on a loop once it scrolls into view, with move caption and check/mate called out. */
export function ReplayBoard({
  sans,
  color,
  from,
  href,
  label,
  coords = true,
  controls = false,
}: {
  sans: string[];
  color: "w" | "b";
  from: number;
  href?: string;
  label: string;
  coords?: boolean;
  controls?: boolean;
}) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const rp = useReplay(sans, { from, autoplay: seen, loop: true });
  const moveNo = Math.ceil(rp.ply / 2);
  const said = rp.step.mate ? "checkmate" : rp.step.check ? "check" : "";
  const moveText = rp.step.san ? `${moveNo}${rp.ply % 2 ? "." : "…"}${rp.step.san}` : "Start";
  const board = <Board fen={rp.step.fen} lastMove={rp.step} orientation={color} coords={coords} label={`${label}. Move ${moveNo}.`} />;
  return (
    <div ref={ref} className="flex min-w-0 flex-col gap-2.5">
      {href ? (
        <a href={href} className="block overflow-hidden rounded-lg shadow-[0_0_0_1.5px_#11263c]" aria-label={`${label}: open in the explorer`}>
          {board}
        </a>
      ) : (
        <div className="overflow-hidden rounded-lg shadow-[0_0_0_1.5px_#11263c]">{board}</div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-2" aria-live="polite">
        <span className="rounded-md bg-ink px-2 py-0.5 font-mono font-semibold text-white">{moveText}</span>
        {said && <span className={`rounded-md px-2 py-0.5 font-semibold text-white ${rp.step.mate ? "bg-[#b91c1c]" : "bg-[#dc2626]"}`}>{said}</span>}
        {controls && (
          <button type="button" onClick={rp.toggle} className="ml-auto h-8 rounded-lg border-[1.5px] border-ink bg-white px-3 text-xs font-bold hover:bg-accent-soft">
            {rp.playing ? "Pause" : "Play"}
          </button>
        )}
      </div>
    </div>
  );
}

/** A score bar with a tick at a baseline. */
export function ScoreBar({ s, base, color }: { s: number; base: number; color: string }) {
  return (
    <span className="relative block h-4 rounded bg-[#eef1f4]">
      <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${s * 100}%`, background: color }} />
      <span className="absolute -bottom-1 -top-1 w-[2px] bg-ink" style={{ left: `${base * 100}%` }} aria-hidden="true" />
    </span>
  );
}
