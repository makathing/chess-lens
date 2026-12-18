import { get, set } from "idb-keyval";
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
