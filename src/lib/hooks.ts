import { useEffect, useRef, useState } from "react";

/** True when the user has asked the OS for less motion. */
export function useReducedMotion(): boolean {
  const q = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const [reduced, setReduced] = useState(q?.matches ?? false);
  useEffect(() => {
    if (!q) return;
    const on = () => setReduced(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, [q]);
  return reduced;
}

/** Becomes true once the element has scrolled into view, and stays true. */
export function useInView<T extends Element>(margin = "0px 0px -15% 0px") {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (!("IntersectionObserver" in window)) return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}

export const fmt = (n: number) => n.toLocaleString("en-US");
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const monthYear = (unix: number) => new Date(unix * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" });
export const clockText = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
};
