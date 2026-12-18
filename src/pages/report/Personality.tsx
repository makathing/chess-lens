import { PIECE } from "@/board/Board";
import type { Archetype, Personality as P } from "@/analysis/personality";
import { Formula } from "@/ui/kit";
import { Panel, Section } from "./shared";

/** The type's piece on a navy tile, with a stripe in the type's colour. */
export function TypeIcon({ type, size = 56 }: { type: Archetype; size?: number }) {
  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-[22%] bg-ink"
      style={{ width: size, height: size, boxShadow: `inset 0 -${Math.round(size * 0.09)}px 0 ${type.color}` }}
      role="img"
      aria-label={`${type.name} icon`}
    >
      {type.piece === "clock" ? (
        <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="13.5" r="8" />
          <path d="M12 13.5V9M12 13.5l3 2M10 3h4" />
        </svg>
      ) : (
        <img src={PIECE[`w${type.piece.toUpperCase()}`]} alt="" style={{ width: size * 0.66, height: size * 0.66, marginTop: -size * 0.06 }} />
      )}
    </span>
  );
}

export function PersonalitySection({ p, n }: { p: P; n: number }) {
  return (
    <Section
      id="you"
      n={n}
      kicker="Your chess personality"
      info={
        <>
          <p>Five traits are each scored 0–100 by placing your numbers inside fixed ranges for club players, so a typical player lands near 50.</p>
          <Formula>Aggression = mates per win · draw rate · queen moves</Formula>
          <Formula>Adventure = gambits · how many openings you spread over</Formula>
          <Formula>Speed = time trouble (less is faster) · wins on time</Formula>
          <Formula>Solidity = draws · how rarely you’re mated · comebacks</Formula>
          <Formula>Endurance = score in games past move 50 · game length</Formula>
          <p>Each type is a blend of traits; yours is the closest match and the runner-up is your streak. The ranges are a first draft and will be tuned.</p>
        </>
      }
    >
      <Panel className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <TypeIcon type={p.type} />
            <div>
              <h2 id="h-you" className="text-[clamp(28px,3.4vw,40px)] font-extrabold leading-none tracking-[-0.035em]">
                {p.type.name}
              </h2>
              <div className="mt-1.5 text-sm text-ink-2">
                with a streak of <b className="text-ink">{p.streak.name.replace("The ", "")}</b> · in the spirit of <b className="text-ink">{p.type.spirit}</b>
              </div>
            </div>
          </div>
          <p className="text-[17px] font-semibold leading-snug">{p.type.tagline}</p>
          <p className="text-[15px] leading-relaxed text-ink-2">{cap(p.evidence.join(", "))}.</p>
          <span className="self-start rounded-full bg-loss-soft px-2.5 py-0.5 text-xs font-semibold text-loss-ink">Draft scoring</span>
        </div>
        <ul className="flex flex-col justify-center gap-3.5" aria-label="Your five traits, 0 to 100">
          {p.traits.map((t) => (
            <li key={t.key} className="grid grid-cols-[96px_minmax(0,1fr)_32px] items-center gap-3">
              <span className="text-sm font-bold">{t.name}</span>
              <span>
                <span className="block h-2 rounded bg-[#e9edf1]">
                  <span className="block h-2 rounded bg-ink" style={{ width: `${t.value}%` }} />
                </span>
                <span className="mt-1 block text-xs text-ink-3">{t.why}</span>
              </span>
              <span className="text-right font-mono text-sm font-bold tabular-nums">{t.value}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </Section>
  );
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
