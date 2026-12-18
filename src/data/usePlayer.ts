import { useEffect, useState } from "react";
import { loadPlayer, type Player } from "./load";
import { FactsClient } from "./facts-client";
import { NotFoundError, RateLimitError } from "@/api/chesscom";
import type { Game, GameX, LoadProgress } from "./types";

export type PlayerState =
  | { status: "loading"; progress: LoadProgress | null; analysed: number }
  | { status: "ready"; player: Player; games: GameX[] }
  | { status: "error"; kind: "notfound" | "ratelimit" | "network"; message: string };

/** Results are kept for the session, so moving between report and explorer never refetches. */
const memo = new Map<string, { player: Player; games: GameX[] }>();

export function usePlayer(username: string): PlayerState {
  const key = username.trim().toLowerCase();
  const [state, setState] = useState<PlayerState>(() => {
    const hit = memo.get(key);
    return hit ? { status: "ready", ...hit } : { status: "loading", progress: null, analysed: 0 };
  });

  useEffect(() => {
    const hit = memo.get(key);
    if (hit) {
      setState({ status: "ready", ...hit });
      return;
    }
    const ctrl = new AbortController();
    const facts = new FactsClient();
    let alive = true;
    setState({ status: "loading", progress: null, analysed: 0 });
    (async () => {
      try {
        const player = await loadPlayer(key, (p) => alive && setState((s) => ({ status: "loading", progress: p, analysed: s.status === "loading" ? s.analysed : 0 })), ctrl.signal);
        const out: GameX[] = [];
        const todo = player.games.filter((g) => g.standard && g.pgn);
        let analysed = 0;
        const chunks: Game[][] = [];
        for (let i = 0; i < todo.length; i += 150) chunks.push(todo.slice(i, i + 150));
        await Promise.all(
          chunks.map(async (chunk) => {
            const res = new Map(await facts.compute(chunk));
            for (const g of chunk) {
              const f = res.get(g.id);
              if (f) out.push({ ...g, f });
            }
            analysed += chunk.length;
            if (alive) setState((s) => (s.status === "loading" ? { ...s, analysed } : s));
          }),
        );
        if (!alive) return;
        out.sort((a, b) => a.end - b.end);
        memo.set(key, { player, games: out });
        if (alive) setState({ status: "ready", player, games: out });
      } catch (e) {
        if (!alive || (e instanceof DOMException && e.name === "AbortError")) return;
        if (e instanceof NotFoundError) setState({ status: "error", kind: "notfound", message: e.message });
        else if (e instanceof RateLimitError) setState({ status: "error", kind: "ratelimit", message: e.message });
        else setState({ status: "error", kind: "network", message: "Couldn’t reach Chess.com. Check your connection and try again." });
      } finally {
        facts.dispose();
      }
    })();
    return () => {
      alive = false;
      ctrl.abort();
      facts.dispose();
    };
  }, [key]);

  return state;
}
