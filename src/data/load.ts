import { fetchArchives, fetchMonth, fetchProfile, fetchStats, monthOf } from "@/api/chesscom";
import { isClosedMonth, readMonth, writeMonth } from "@/api/cache";
import { normalize } from "./normalize";
import type { Game, LoadProgress, RawProfile, RawStats } from "./types";

export interface Player {
  profile: RawProfile;
  stats: RawStats;
  games: Game[];
  months: number;
}

/**
 * Loads a player's whole public history, newest month first, reporting progress after every month
 * so the page can render as games arrive.
 */
export async function loadPlayer(
  username: string,
  onProgress: (p: LoadProgress, gamesSoFar: Game[]) => void,
  signal?: AbortSignal,
): Promise<Player> {
  const profile = await fetchProfile(username, signal);
  const stats = await fetchStats(username, signal);
  const archives = (await fetchArchives(username, signal)).slice().reverse(); // newest first
  const monthCounts: LoadProgress["monthCounts"] = archives.map((a) => ({ month: monthOf(a), n: null })).reverse();
  const games: Game[] = [];
  const recentFens: string[] = [];
  const avatar = profile.avatar;
  onProgress({ monthsDone: 0, monthsTotal: archives.length, month: "", games: 0, recentFens, monthCounts, avatar }, games);

  for (let i = 0; i < archives.length; i++) {
    const url = archives[i];
    const month = monthOf(url);
    let raw = isClosedMonth(month) ? await readMonth(url) : undefined;
    if (!raw) {
      raw = await fetchMonth(url, signal);
      if (isClosedMonth(month)) void writeMonth(url, raw);
    }
    const mine = raw.map((r) => normalize(r, profile.username ?? username)).filter((g): g is Game => g !== null);
    games.push(...mine);
    const slot = monthCounts.find((m) => m.month === month);
    if (slot) slot.n = mine.length;
    for (const g of mine.slice(-2)) if (g.fen) recentFens.unshift(g.fen);
    recentFens.splice(6);
    onProgress({ monthsDone: i + 1, monthsTotal: archives.length, month, games: games.length, recentFens: [...recentFens], monthCounts: [...monthCounts], avatar }, games);
  }
  games.sort((a, b) => a.end - b.end);
  return { profile, stats, games, months: archives.length };
}
