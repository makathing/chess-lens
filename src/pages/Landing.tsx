import { Board } from "@/board/Board";
import { useReplay } from "@/board/useReplay";
import { Footer, Header, Kicker, Term, UserForm } from "@/ui/kit";
import { DEMO } from "./demo";

const FEATURES = [
  { k: "Your chess personality", t: "Five traits scored from your games and openings, and the playing style they add up to." },
  { k: "Where your points go", t: "Every leak ranked by the points it costs you per 100 games, each shown on a board from your own games." },
  { k: "Openings to keep or fix", t: "Your main lines scored against your own average, with the whole opening tree to explore." },
  { k: "A plan for the month", t: "Your three biggest leaks turned into drills, targets and games to review." },
];

export function Landing() {
  const r = useReplay(DEMO.sans, { from: 0, autoplay: true, loop: true, interval: 1200 });
  const moveNo = Math.ceil(r.ply / 2);
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:gap-16 lg:pt-10">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-5">
            <Kicker>1. e4 · your games, analysed</Kicker>
            <h1 className="text-[clamp(40px,6vw,64px)] font-extrabold leading-[1.02] tracking-display">Every game you’ve played, read back to you.</h1>
            <p className="max-w-[520px] text-lg leading-relaxed text-ink-2">
              Type a Chess.com username. Chess Lens pulls every public game and reads them back the way a coach would: what kind of player you are, where your points go, from the clock to your <Term t="back rank" />, and what to work on next.
            </p>
            <div className="mt-1">
              <UserForm />
            </div>
            <p className="text-[13px] text-ink-3">Public games only. Nothing leaves your browser; no account, no sign-in.</p>
          </div>
          <figure className="mx-auto w-full max-w-[440px] flex-[0_1_440px]">
            <div className="overflow-hidden rounded-[10px] shadow-[0_0_0_2px_#11263c,0_10px_0_#11263c]">
              <Board fen={r.step.fen} lastMove={r.step} label={`A replay of ${DEMO.caption}, move ${moveNo}`} />
            </div>
            <figcaption className="flex justify-between gap-3 pt-4 text-[13px] text-ink-2">
              <span>
                Now replaying: <a href={DEMO.url} className="font-semibold text-ink hover:text-accent">{DEMO.caption}</a>
              </span>
              <span className="font-mono tabular-nums">
                {moveNo ? `${moveNo}${r.ply % 2 ? "." : "…"} ${r.step.san}${r.step.mate ? " · mate" : r.step.check ? " · check" : ""}` : "start"}
              </span>
            </figcaption>
          </figure>
        </section>

        <section className="bg-ink text-canvas">
          <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <div key={f.k} className="flex flex-col gap-2">
                <span className="font-mono text-[13px] text-[#93c5fd]">0{i + 1}</span>
                <h2 className="text-lg font-bold">{f.k}</h2>
                <p className="text-sm leading-relaxed text-[#c7d2de]">{f.t}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
