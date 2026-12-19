import { useEffect, useState } from "react";
import type { RawProfile } from "@/data/types";
import { getJSON, RateLimitError } from "./chesscom";
import { readOppCountries, writeOppCountry } from "./cache";

export type OpponentCountries = {
  /** lowercase username → country code ("US", or a Chess.com region like "XE"). Unknowns are left out. */
  countries: Map<string, string>;
  /** names looked at so far (found, unknown or failed) */
  loaded: number;
  total: number;
  done: boolean;
};

/** ".../pub/country/US" → "US"; anything else → "". */
export function countryCode(url: string | undefined): string {
  const m = url?.match(/\/country\/([A-Za-z]{2})\/?$/);
  return m ? m[1].toUpperCase() : "";
}

const PUSH_EVERY = 10;

/**
 * Countries of the given opponents. Cached answers come first, in one read;
 * the rest are fetched one by one through the shared Chess.com queue, in the background.
 * Never throws: anything that fails is counted as unknown.
 */
export function useOpponentCountries(names: string[]): OpponentCountries {
  const key = names.map((n) => n.toLowerCase()).join("\n");
  const [state, setState] = useState<OpponentCountries>(() => ({ countries: new Map(), loaded: 0, total: names.length, done: names.length === 0 }));

  useEffect(() => {
    const list = key ? Array.from(new Set(key.split("\n"))) : [];
    const ctl = new AbortController();
    const countries = new Map<string, string>();
    let loaded = 0;
    const push = (done: boolean) => {
      if (!ctl.signal.aborted) setState({ countries: new Map(countries), loaded, total: list.length, done });
    };
    setState({ countries, loaded: 0, total: list.length, done: list.length === 0 });
    if (!list.length) return;

    (async () => {
      const cached = await readOppCountries(list);
      if (ctl.signal.aborted) return;
      const missing: string[] = [];
      list.forEach((name, i) => {
        const c = cached[i];
        if (c === undefined) return void missing.push(name);
        loaded++;
        if (c) countries.set(name, c);
      });
      push(missing.length === 0);

      let sincePush = 0;
      for (const name of missing) {
        if (ctl.signal.aborted) return;
        try {
          // One request at a time, so other Chess.com calls can slip in between.
          const p = await getJSON<RawProfile>(`https://api.chess.com/pub/player/${encodeURIComponent(name)}`, ctl.signal);
          const code = countryCode(p?.country);
          if (code) countries.set(name, code);
          await writeOppCountry(name, code);
        } catch (e) {
          if (ctl.signal.aborted) return;
          if (e instanceof RateLimitError) break; // Chess.com wants a rest: stop here, try the rest next visit
          // other failures: unknown for now, not cached, so they're retried next time
        }
        loaded++;
        if (++sincePush >= PUSH_EVERY) {
          sincePush = 0;
          push(false);
        }
      }
      push(true);
    })().catch(() => push(true));

    return () => ctl.abort();
  }, [key]);

  return state;
}
