import { useEffect, useMemo } from "react";
import { usePlayer } from "@/data/usePlayer";
import { buildReport, timeClasses } from "@/analysis/report";
import { buildInsights } from "@/analysis/insights";
import { personality as readPersonality } from "@/analysis/personality";
import { LogoMark } from "@/ui/Logo";
import type { TcFilter } from "@/data/types";
import { go, sectionHref, type Route } from "@/lib/route";
import { Avatar } from "@/ui/Avatar";
import { ExplorerIcon, ReportIcon, TcIcon } from "@/ui/icons";
import { fmt } from "@/lib/hooks";
import { ChessClock, Footer, Header, UserForm } from "@/ui/kit";
import { Loading } from "./Loading";
import { Report } from "./Report";
import { Explorer } from "./Explorer";

const TC_LABEL: Record<TcFilter, string> = { all: "All", bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" };

export function PlayerPage({ route }: { route: Route }) {
  const state = usePlayer(route.user);
  const base = `/u/${encodeURIComponent(route.user)}`;

  const classes = useMemo(() => (state.status === "ready" ? timeClasses(state.games) : []), [state]);
  const wanted = (route.params.get("tc") ?? "all") as TcFilter;
  const tc: TcFilter | undefined = classes.find((c) => c.tc === wanted)?.tc ?? classes[0]?.tc;
  // Keep the address in step with what is shown when ?tc= names a class with no games.
  useEffect(() => {
    if (route.page === "report" && tc && route.params.get("tc") && route.params.get("tc") !== tc) location.replace(sectionHref(base, route.section, tc));
  }, [route, tc, base]);
  const avatar = state.status === "loading" ? state.progress?.avatar : undefined;
  /** Same page, other time control. */
  const tcHref = (t: TcFilter) => (route.page === "explore" ? `#${base}/explore?tc=${t}` : sectionHref(base, route.section, t));
  const report = useMemo(() => (state.status === "ready" && tc ? buildReport(state.games, tc) : null), [state, tc]);
  const insights = useMemo(() => (report ? buildInsights(report) : []), [report]);
  const persona = useMemo(() => (report ? readPersonality(report) : null), [report]);

  const nav = (
    <>
      <a href={sectionHref(base, "overview", tc ?? "all")} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${route.page === "report" ? "bg-ink text-white" : "hover:bg-accent-soft"}`} aria-current={route.page === "report" ? "page" : undefined}>
        <ReportIcon size={16} />
        Report
      </a>
      <a href={`#${base}/explore${tc ? `?tc=${tc}` : ""}`} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${route.page === "explore" ? "bg-ink text-white" : "hover:bg-accent-soft"}`} aria-current={route.page === "explore" ? "page" : undefined}>
        <ExplorerIcon size={16} />
        Openings & games
      </a>
    </>
  );

  return (
    <div className="min-h-screen">
      <Header aside={<UserForm compact />}>{nav}</Header>
      <main>
        {state.status === "loading" && (
          <>
            <PlayerIntro user={route.user} />
            <Loading user={route.user} progress={state.progress} analysed={state.analysed} avatar={avatar} />
          </>
        )}
        {state.status === "error" && <ErrorState user={route.user} kind={state.kind} message={state.message} />}
        {state.status === "ready" && !report && <EmptyState user={route.user} hasDaily={state.player.games.length > 0} />}
        {state.status === "ready" && report && tc && (
          <>
            <section className="mx-auto max-w-[1200px] px-5 pt-8 sm:px-8">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="flex min-w-0 items-center gap-5">
                  <div className="relative shrink-0">
                    <LogoMark size={84} className="max-sm:h-16 max-sm:w-16" />
                    <span className="absolute -bottom-1.5 -right-1.5 rounded-[9px] bg-white p-[2px]">
                      <Avatar src={state.player.profile.avatar} name={state.player.profile.username ?? route.user} size={28} />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h1 className="break-words text-[clamp(32px,5vw,52px)] font-extrabold leading-none tracking-[-0.045em]">
                      {state.player.profile.title && <span className="mr-2 rounded bg-loss px-1.5 py-0.5 align-middle text-sm text-white">{state.player.profile.title}</span>}
                      {state.player.profile.username ?? route.user}
                    </h1>
                    <p className="mt-2 text-[15px] text-ink-2">
                      {persona && route.page === "report" && (
                        <>
                          <a href={sectionHref(base, "you", tc)} className="font-bold text-accent hover:underline">{persona.type.name}</a> ·{" "}
                        </>
                      )}
                      {state.player.profile.name && <>{state.player.profile.name} · </>}
                      {fmt(state.games.length)} games over {state.player.months} months
                      {state.player.profile.joined && <> · joined {new Date(state.player.profile.joined * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</>}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(["bullet", "blitz", "rapid", "daily"] as const).map((k) => {
                    const s = state.player.stats[`chess_${k}`];
                    if (!s) return null;
                    return <ChessClock key={k} label={TC_LABEL[k]} now={s.last?.rating} best={s.best?.rating} active={k === tc} />;
                  })}
                </div>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-ink-2" id="tc-label">Analysing</span>
                <div role="tablist" aria-labelledby="tc-label" className="flex flex-wrap gap-2">
                  {classes.map((c) => (
                    <button
                      key={c.tc}
                      role="tab"
                      aria-selected={c.tc === tc}
                      onClick={() => go(tcHref(c.tc).slice(1))}
                      className={`flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-sm font-semibold ${c.tc === tc ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
                    >
                      <TcIcon tc={c.tc} size={16} />
                      {TC_LABEL[c.tc]} <span className="font-mono text-xs opacity-75">{fmt(c.n)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
            {route.page === "report" ? (
              <Report report={report} insights={insights} personality={persona} base={base} section={route.section} />
            ) : (
              <Explorer report={report} params={route.params} base={base} />
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function PlayerIntro({ user }: { user: string }) {
  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-8 pt-4 sm:px-8">
      <h1 className="text-[clamp(32px,5vw,52px)] font-extrabold leading-none tracking-display">{user}</h1>
      <p className="mt-2 text-ink-2">Gathering every public game. Big histories take a minute: Chess.com serves one month at a time.</p>
    </section>
  );
}

function ErrorState({ user, kind, message }: { user: string; kind: string; message: string }) {
  return (
    <section className="mx-auto max-w-[720px] px-5 py-16 sm:px-8">
      <div className="font-mono text-[13px] text-loss-ink">{kind === "notfound" ? "No such player" : kind === "ratelimit" ? "Chess.com is busy" : "Connection problem"}</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.03em]">{kind === "notfound" ? `There’s no Chess.com player called “${user}”.` : message}</h1>
      <p className="mt-3 text-ink-2">{kind === "notfound" ? "Check the spelling; it’s the name in their profile link, chess.com/member/…" : "Your progress so far is cached, so trying again picks up where it stopped."}</p>
      <div className="mt-8">
        <UserForm initial={kind === "notfound" ? "" : user} />
      </div>
    </section>
  );
}

function EmptyState({ user, hasDaily }: { user: string; hasDaily: boolean }) {
  return (
    <section className="mx-auto max-w-[720px] px-5 py-16 sm:px-8">
      <div className="font-mono text-[13px] text-accent">Nothing to read yet</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.03em]">{user} has no standard games to analyse.</h1>
      <p className="mt-3 text-ink-2">
        {hasDaily ? "Their games so far are variants (Chess960, puzzles, odds) that this report doesn’t cover." : "Once they finish a few public games, come back and the report will fill in."}
      </p>
      <div className="mt-8">
        <UserForm />
      </div>
    </section>
  );
}
