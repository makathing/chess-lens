import type { RawGame, RawProfile, RawStats } from "@/data/types";

const BASE = "https://api.chess.com/pub";

export class NotFoundError extends Error {
  constructor(public username: string) {
    super(`No Chess.com player called “${username}”`);
  }
}
export class RateLimitError extends Error {}

/**
 * Chess.com allows unlimited *serial* requests but may answer parallel ones with 429.
 * Every request goes through this one-at-a-time queue, with exponential backoff on 429.
 */
let chain: Promise<unknown> = Promise.resolve();
export let onRetry: ((attempt: number, waitMs: number) => void) | null = null;
export function setRetryListener(fn: typeof onRetry) {
  onRetry = fn;
}

function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = chain.then(job, job);
  chain = run.catch(() => undefined);
  return run;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function getJSON<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  return enqueue(async () => {
    for (let attempt = 0; attempt < 6; attempt++) {
      if (signal?.aborted) throw new DOMException("aborted", "AbortError");
      const res = await fetch(url, { signal });
      if (res.status === 429) {
        const wait = 1000 * 2 ** attempt;
        onRetry?.(attempt + 1, wait);
        await sleep(wait);
        continue;
      }
      if (res.status === 404) return null;
      if (res.status === 410) return null; // gone for good; never retry
      if (!res.ok) throw new Error(`Chess.com answered ${res.status} for ${url}`);
      return (await res.json()) as T;
    }
    throw new RateLimitError("Chess.com is busy right now. Try again in a minute.");
  });
}

const enc = (u: string) => encodeURIComponent(u.trim().toLowerCase());

export async function fetchProfile(username: string, signal?: AbortSignal): Promise<RawProfile> {
  const p = await getJSON<RawProfile>(`${BASE}/player/${enc(username)}`, signal);
  if (!p) throw new NotFoundError(username);
  return p;
}
export async function fetchStats(username: string, signal?: AbortSignal): Promise<RawStats> {
  return (await getJSON<RawStats>(`${BASE}/player/${enc(username)}/stats`, signal)) ?? {};
}
export async function fetchArchives(username: string, signal?: AbortSignal): Promise<string[]> {
  const r = await getJSON<{ archives: string[] }>(`${BASE}/player/${enc(username)}/games/archives`, signal);
  return r?.archives ?? [];
}
export async function fetchMonth(url: string, signal?: AbortSignal): Promise<RawGame[]> {
  const r = await getJSON<{ games: RawGame[] }>(url, signal);
  return r?.games ?? [];
}

/** "https://api.chess.com/pub/player/x/games/2022/11" → "2022-11" */
export function monthOf(archiveUrl: string): string {
  const m = archiveUrl.match(/(\d{4})\/(\d{2})$/);
  return m ? `${m[1]}-${m[2]}` : archiveUrl;
}
