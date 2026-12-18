import { useId, useState, type ReactNode } from "react";
import { GLOSSARY, type Term as TermKey } from "@/chess/context";
import { go } from "@/lib/route";
import { LogoMark } from "./Logo";

export function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2.5 rounded-md" aria-label="Chess Lens home">
      <LogoMark size={34} />
      <span className="text-[17px] font-extrabold tracking-[-0.02em]">Chess Lens</span>
    </a>
  );
}

export function Header({ children, aside }: { children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="border-b border-line bg-[#fbfaf7]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1 text-sm font-medium">{children}</nav>
        <div className="flex min-w-0 items-center gap-4 max-sm:w-full sm:ml-auto [&_form]:max-sm:flex-1 [&_input]:max-sm:w-full">
          {aside}
          <a href="https://github.com/makathing/chess-lens" className="text-sm font-medium hover:text-accent">Source</a>
        </div>
      </div>
    </header>
  );
}

/** "How it's calculated": a native disclosure, so it works with the keyboard and without script. */
export function Info({ children, label = "How it’s calculated", className = "" }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <details className={`cl-info group max-w-[720px] ${className}`}>
      <summary className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-white px-3 text-[13px] font-semibold text-ink hover:bg-accent-soft">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 11v6M12 7.5v.01" />
        </svg>
        {label}
        <svg className="cl-chev transition-transform" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="mt-2.5 flex flex-col gap-2 rounded-2xl border border-line bg-[#fbfaf7] px-4 py-3.5 text-sm leading-relaxed text-ink-2">{children}</div>
    </details>
  );
}

/** A formula line inside an Info panel. */
export function Formula({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-line bg-white px-3 py-2 font-mono text-[13px] text-ink">{children}</div>;
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-5 py-8 text-xs leading-relaxed text-ink-3 sm:px-8">
        <p>
          Built by <a className="font-semibold text-ink hover:text-accent" href="https://nickmakarov.com">Nick Makarov</a>. Game data from the public{" "}
          <a className="underline hover:text-accent" href="https://www.chess.com/news/view/published-data-api">Chess.com Published-Data API</a>; Chess Lens isn’t affiliated with Chess.com.
        </p>
        <p>
          Pieces: cburnett set by Colin M.L. Burnett (GPLv2+). Engine: Stockfish (GPLv3). Chess Lens is free software under the{" "}
          <a className="underline hover:text-accent" href="https://github.com/makathing/chess-lens/blob/main/LICENSE">GPLv3</a>. Everything runs in your browser; no data is sent anywhere but Chess.com.
        </p>
      </div>
    </footer>
  );
}

/** A chess term with its plain-language definition, on hover, focus or tap. */
export function Term({ t, children }: { t: TermKey; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        className="cursor-help border-b-[1.5px] border-dotted border-current font-[inherit] leading-[inherit]"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
      >
        {children ?? t}
      </button>
      {open && (
        <span id={id} role="tooltip" className="absolute bottom-full left-1/2 z-20 mb-2 block w-64 -translate-x-1/2 rounded-xl border-2 border-ink bg-white p-3 text-left text-[13px] font-normal normal-case leading-snug tracking-normal text-ink shadow-block-sm">
          <b className="mb-0.5 block capitalize">{t}</b>
          {GLOSSARY[t]}
        </span>
      )}
    </span>
  );
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`font-mono text-[13px] font-medium text-accent ${className}`}>{children}</div>;
}

export function Card({ children, className = "", as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "article" | "section" | "figure" }) {
  return <As className={`rounded-2xl border-2 border-ink bg-white shadow-block-sm ${className}`}>{children}</As>;
}

export function UserForm({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const [v, setV] = useState(initial);
  const id = useId();
  const submit = (name: string) => {
    const u = name.trim().replace(/^https?:\/\/(www\.)?chess\.com\/member\//i, "").replace(/\/.*$/, "");
    if (u) go(`/u/${encodeURIComponent(u.toLowerCase())}`);
  };
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit(v);
      }}
    >
      <label htmlFor={id} className={compact ? "sr-only" : "text-[13px] font-semibold"}>
        Chess.com username
      </label>
      <div className={`flex ${compact ? "gap-1.5" : "flex-wrap gap-2.5"}`}>
        <div className={`flex min-w-0 items-center border-ink bg-white focus-within:ring-4 focus-within:ring-accent/30 ${compact ? "h-10 w-[200px] rounded-[10px] border-[1.5px] pl-3 pr-1" : "flex-[1_1_260px] h-16 rounded-[14px] border-2 pl-4 pr-2 shadow-[0_6px_0_#11263c]"}`}>
          {!compact && <span className="hidden font-mono text-[15px] text-ink-3 sm:inline">chess.com/member/</span>}
          <input
            id={id}
            value={v}
            onChange={(e) => setV(e.target.value)}
            placeholder={compact ? "Chess.com username" : "username"}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={`min-w-0 flex-1 bg-transparent pl-0.5 font-bold text-ink outline-none placeholder:font-medium placeholder:text-ink-3/70 ${compact ? "text-[15px]" : "text-[22px]"}`}
          />
        </div>
        <button type="submit" className={`font-bold text-white ${compact ? "h-10 shrink-0 rounded-[10px] bg-accent px-3.5 text-sm hover:bg-[#1d4ed8]" : "h-[68px] rounded-[14px] border-2 border-ink bg-accent px-6 text-[17px] shadow-[0_6px_0_#11263c] transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#11263c]"}`}>
          {compact ? "Go" : "Analyse games →"}
        </button>
      </div>
      {!compact && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13.5px] text-ink-2">
          <span>Try</span>
          {["sacarov", "hikaru", "magnuscarlsen"].map((d) => (
            <button key={d} type="button" onClick={() => submit(d)} className="h-8 rounded-full border border-[#c9d2dc] bg-white px-3 font-mono text-[13px] text-ink hover:border-ink">
              {d}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}

/** A rating shown as a two-faced chess clock: now and best. */
export function ChessClock({ label, now, best, active }: { label: string; now?: number; best?: number; active?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 ${active ? "" : "opacity-80"}`}>
      <div className="flex items-center justify-between text-xs font-semibold text-ink-2">
        <span>{label}</span>
      </div>
      <div className="relative flex overflow-hidden rounded-xl border-2 border-ink bg-ink p-[3px] shadow-[0_4px_0_#11263c]">
        <span className="absolute left-[22%] top-[-5px] h-2 w-5 rounded-t bg-ink" aria-hidden="true" />
        <div className={`flex flex-1 flex-col items-center rounded-l-lg py-1.5 ${active ? "bg-white" : "bg-[#eef1f4]"}`}>
          <span className="font-mono text-xl font-bold tabular-nums">{now ?? "–"}</span>
          <span className="text-[10px] uppercase tracking-wide text-ink-3">now</span>
        </div>
        <div className="w-[3px]" />
        <div className="flex flex-1 flex-col items-center rounded-r-lg bg-[#dfe5ec] py-1.5">
          <span className="font-mono text-xl font-bold tabular-nums text-ink-2">{best ?? "–"}</span>
          <span className="text-[10px] uppercase tracking-wide text-ink-3">best</span>
        </div>
      </div>
    </div>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "weak" | "strong" }) {
  const c = tone === "weak" ? "bg-loss-soft text-loss-ink border-[#fdba74]" : tone === "strong" ? "bg-accent-soft text-accent border-[#bfdbfe]" : "bg-white text-ink-2 border-line";
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${c}`}>{children}</span>;
}

/** A score bar with a tick at a baseline, and the score beside it. */
export function ScoreLine({ s, base }: { s: number; base: number }) {
  const weak = s < base - 0.02, strong = s > base + 0.02;
  return (
    <span className="col-span-2 flex items-center gap-2">
      <span className="relative h-2 flex-1 rounded-full bg-[#eef1f4]">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${s * 100}%`, background: weak ? "#ea580c" : strong ? "#2563eb" : "#a3adb8" }} />
        <span className="absolute -top-1 h-4 w-[2px] bg-ink" style={{ left: `${base * 100}%` }} aria-hidden="true" />
      </span>
      <span className={`w-10 text-right font-mono text-xs font-bold tabular-nums ${weak ? "text-loss-ink" : strong ? "text-accent" : ""}`}>{Math.round(s * 100)}%</span>
    </span>
  );
}
