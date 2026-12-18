import { useCallback, useEffect, useMemo, useState } from "react";
import { positions, type Step } from "./positions";
import { useReducedMotion } from "@/lib/hooks";

export interface ReplayOptions {
  /** Begin at this ply (0 = start position). Negative counts from the end. */
  from?: number;
  autoplay?: boolean;
  loop?: boolean;
  /** Pause on the final position before looping, ms. */
  hold?: number;
  interval?: number;
}

/** Steps through a game. With reduced motion it never autoplays and lands on the final position. */
export function useReplay(sans: string[], opts: ReplayOptions = {}) {
  const { from = 0, autoplay = false, loop = false, hold = 3200, interval = 1400 } = opts;
  const reduced = useReducedMotion();
  const steps: Step[] = useMemo(() => positions(sans), [sans]);
  const last = steps.length - 1;
  const start = Math.max(0, Math.min(last, from < 0 ? last + from : from));
  const [ply, setPly] = useState(reduced ? last : start);
  const [playing, setPlaying] = useState(autoplay && !reduced);

  useEffect(() => {
    setPly(reduced && autoplay ? last : start);
    setPlaying(autoplay && !reduced);
  }, [steps, start, last, autoplay, reduced]);

  useEffect(() => {
    if (!playing) return;
    const atEnd = ply >= last;
    if (atEnd && !loop) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setPly((p) => (p >= last ? start : p + 1)), atEnd ? hold : ply === start && loop ? 900 : steps[ply]?.check ? interval + 600 : interval);
    return () => clearTimeout(t);
  }, [playing, ply, last, loop, start, hold, interval, steps]);

  const seek = useCallback((p: number) => setPly(Math.max(0, Math.min(last, p))), [last]);
  const toggle = useCallback(() => {
    setPlaying((on) => {
      if (!on && ply >= last) setPly(start);
      return !on;
    });
  }, [ply, last, start]);

  const step = steps[ply] ?? steps[0];
  return { step, ply, last, playing, seek, toggle, setPlaying, steps };
}
