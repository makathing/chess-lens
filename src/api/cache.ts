import { get, getMany, set } from "idb-keyval";
import type { RawGame } from "@/data/types";

/**
 * Past months never change, so they're kept in IndexedDB and never fetched twice.
 * The current month is always fetched fresh. Any storage error just means "no cache".
 */
const KEY = (url: string) => `month:v1:${url.toLowerCase()}`;

export function isClosedMonth(month: string, now = new Date()): boolean {
  const cur = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return month < cur;
}

export async function readMonth(url: string): Promise<RawGame[] | undefined> {
  try {
    return await get<RawGame[]>(KEY(url));
  } catch {
    return undefined;
  }
}
export async function writeMonth(url: string, games: RawGame[]): Promise<void> {
  try {
    await set(KEY(url), games);
  } catch {
    /* storage full or unavailable: fine, we just refetch next time */
  }
}

/**
 * Opponent countries: a player's country rarely changes, so each lookup is kept for good.
 * Value is an ISO2-style code from Chess.com ("US", "XE"), or "" when unknown or not found.
 */
const OPP_KEY = (name: string) => `opp:v1:${name.toLowerCase()}`;

export async function readOppCountries(names: string[]): Promise<(string | undefined)[]> {
  try {
    return await getMany<string>(names.map(OPP_KEY));
  } catch {
    return names.map(() => undefined);
  }
}
export async function writeOppCountry(name: string, code: string): Promise<void> {
  try {
    await set(OPP_KEY(name), code);
  } catch {
    /* no storage: we just look it up again next time */
  }
}
