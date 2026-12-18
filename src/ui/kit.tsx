import { useId, useState, type ReactNode } from "react";
import { GLOSSARY, type Term as TermKey } from "@/chess/context";
import { go } from "@/lib/route";

export function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2.5 rounded-md" aria-label="Chess Lens home">
      <span className="grid h-[30px] w-[30px] grid-cols-2 overflow-hidden rounded-md" aria-hidden="true">
        <span className="bg-ink" />
        <span className="bg-[#dfe5ec]" />
        <span className="bg-[#dfe5ec]" />
        <span className="relative bg-ink">
          <span className="absolute inset-[3px] rounded-full bg-accent" />
        </span>
      </span>
      <span className="text-[17px] font-extrabold tracking-[-0.02em]">Chess Lens</span>
    </a>
  );
}

export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Logo />
      <nav className="flex items-center gap-5 text-sm font-medium">
        {children}
        <a href="https://github.com/makathing/chess-lens" className="hover:text-accent">Source</a>
      </nav>
    </header>
  );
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
      <div className={`flex gap-2.5 ${compact ? "" : "flex-wrap"}`}>
        <div className={`flex min-w-0 flex-[1_1_260px] items-center rounded-[14px] border-2 border-ink bg-white pl-4 pr-2 shadow-[0_6px_0_#11263c] focus-within:ring-4 focus-within:ring-accent/30 ${compact ? "h-12" : "h-16"}`}>
          <span className="hidden font-mono text-[15px] text-ink-3 sm:inline">chess.com/member/</span>
          <input
            id={id}
            value={v}
            onChange={(e) => setV(e.target.value)}
            placeholder="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={`min-w-0 flex-1 bg-transparent pl-0.5 font-bold text-ink outline-none placeholder:font-medium placeholder:text-ink-3/70 ${compact ? "text-lg" : "text-[22px]"}`}
          />
        </div>
        <button type="submit" className={`rounded-[14px] border-2 border-ink bg-accent px-6 font-bold text-white shadow-[0_6px_0_#11263c] transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#11263c] ${compact ? "h-[52px] shrink-0 px-4 text-sm" : "h-[68px] text-[17px]"}`}>
          {compact ? "Analyse →" : "Analyse games →"}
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
