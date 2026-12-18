import { useMemo, useRef } from "react";
import { boardOf, type PieceCode } from "./positions";
import { sqIndex } from "@/chess/squares";
import { useReducedMotion } from "@/lib/hooks";

const urls = import.meta.glob("./pieces/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const PIECE: Record<string, string> = Object.fromEntries(Object.entries(urls).map(([k, v]) => [k.slice(9, 11), v]));
const NAME: Record<string, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };

interface Placed {
  id: number;
  code: PieceCode;
  sq: number;
}

/**
 * Gives each piece a stable id across positions, so a move animates as a slide instead of a redraw.
 * Pieces that stay put keep their id; the rest are matched to the nearest vanished piece of the same kind.
 */
function track(prev: Placed[], next: (PieceCode | null)[], nextId: { v: number }): Placed[] {
  const out: Placed[] = [];
  const used = new Set<number>();
  const pending: { code: PieceCode; sq: number }[] = [];
  next.forEach((code, sq) => {
    if (!code) return;
    const same = prev.find((p) => p.sq === sq && p.code === code && !used.has(p.id));
    if (same) {
      used.add(same.id);
      out.push(same);
    } else pending.push({ code, sq });
  });
  for (const n of pending) {
    const dist = (p: Placed) => Math.max(Math.abs((p.sq % 8) - (n.sq % 8)), Math.abs(Math.floor(p.sq / 8) - Math.floor(n.sq / 8)));
    // a promoted piece comes from a pawn of the same colour
    const cands = prev.filter((p) => !used.has(p.id) && (p.code === n.code || p.code === `${n.code[0]}P`));
    cands.sort((a, b) => Number(b.code === n.code) - Number(a.code === n.code) || dist(a) - dist(b));
    const from = cands[0];
    if (from) {
      used.add(from.id);
      out.push({ id: from.id, code: n.code, sq: n.sq });
    } else out.push({ id: nextId.v++, code: n.code, sq: n.sq });
  }
  return out;
}

export interface BoardProps {
  fen: string;
  /** Shown from Black's side when "b". Heatmaps are already folded to the player's side, so leave them "w". */
  orientation?: "w" | "b";
  /** Highlights the move's squares; a step from positions() also carries check and mate. */
  lastMove?: { from?: string; to?: string; check?: string; mate?: string };
  /** Arrow for the last move. */
  arrow?: boolean;
  /** 64 values, a8 first: drawn as a heat layer. */
  heat?: number[];
  heatRgb?: string; // "37,99,235"
  /** Show the count on each warm square. */
  counts?: boolean;
  /** When false the heat layer waits (for the scroll-in reveal). */
  reveal?: boolean;
  marks?: string[]; // ring these squares
  markColor?: string;
  coords?: boolean;
  hidePieces?: boolean;
  dim?: boolean; // fade pieces so a heat layer reads first
  label: string;
  className?: string;
  light?: string;
  dark?: string;
  speed?: number; // ms per slide
}

export function Board({
  fen,
  orientation = "w",
  lastMove,
  arrow = true,
  heat,
  heatRgb = "37,99,235",
  counts = false,
  reveal = true,
  marks = [],
  markColor = "#2563eb",
  coords = true,
  hidePieces = false,
  dim = false,
  label,
  className = "",
  light = "#eef1f4",
  dark = "#b9c6d4",
  speed = 420,
}: BoardProps) {
  const reduced = useReducedMotion();
  const ids = useRef({ v: 1 });
  const prev = useRef<Placed[]>([]);
  const pieces = useMemo(() => {
    const next = track(prev.current, boardOf(fen), ids.current);
    prev.current = next;
    return next;
  }, [fen]);

  const flip = orientation === "b";
  const view = (i: number) => (flip ? 63 - i : i); // board index → screen cell
  const max = heat ? Math.max(1, ...heat) : 1;
  const heatOrder = useMemo(() => {
    if (!heat) return [] as number[];
    const sorted = [...heat].map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    const order = Array<number>(64).fill(0);
    sorted.forEach(([, i], k) => (order[i] = k));
    return order;
  }, [heat]);
  const markIdx = new Set(marks.map(sqIndex));
  const checkIdx = lastMove?.check && !lastMove.mate ? sqIndex(lastMove.check) : -1;
  const mateIdx = lastMove?.mate ? sqIndex(lastMove.mate) : -1;
  const lm = lastMove?.from && lastMove?.to ? { from: sqIndex(lastMove.from), to: sqIndex(lastMove.to) } : null;
  const dur = reduced ? 0 : speed;

  const center = (i: number) => {
    const v = view(i);
    return { x: (v % 8) * 12.5 + 6.25, y: Math.floor(v / 8) * 12.5 + 6.25 };
  };

  return (
    <div role="img" aria-label={mateIdx >= 0 ? `${label} Checkmate.` : checkIdx >= 0 ? `${label} Check.` : label} className={`relative aspect-square w-full select-none overflow-hidden ${className}`}>
      {/* squares + heat */}
      <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
        {Array.from({ length: 64 }, (_, cell) => {
          const i = flip ? 63 - cell : cell;
          const isLight = (Math.floor(cell / 8) + (cell % 8)) % 2 === 0;
          const v = heat?.[i] ?? 0;
          const rel = v / max;
          const a = heat ? (rel < 0.03 ? 0 : 0.06 + 0.86 * Math.pow(rel, 0.75)) : 0;
          const hot = heat && v / max > 0.45;
          return (
            <div key={cell} className="relative" style={{ background: isLight ? light : dark }}>
              {lm && (i === lm.from || i === lm.to) && <div className="absolute inset-0" style={{ background: "rgba(250,204,21,.42)" }} />}
              {i === checkIdx && <div className="cl-check absolute inset-0" style={{ background: "radial-gradient(circle, rgba(220,38,38,.95) 0%, rgba(220,38,38,.6) 38%, rgba(220,38,38,0) 72%)" }} />}
              {i === mateIdx && (
                <div className="absolute inset-0" style={{ background: "rgba(220,38,38,.9)" }}>
                  <span className="absolute right-[6%] top-[2%] text-[clamp(8px,1.6vw,13px)] font-extrabold leading-none text-white">#</span>
                </div>
              )}
              {heat && (
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    background: `rgba(${heatRgb},${a})`,
                    opacity: reveal ? 1 : 0,
                    transition: reduced ? "none" : `opacity 420ms ease ${reveal ? 120 + heatOrder[i] * 9 : 0}ms`,
                  }}
                >
                  {counts && v > 0 && v / max > 0.3 && (
                    <span className={`font-mono text-[clamp(8px,2.2cqw,13px)] font-bold ${hot ? "text-white" : "text-ink"}`} style={{ fontSize: "min(13px, 2.6vw)" }}>
                      {v}
                    </span>
                  )}
                </div>
              )}
              {markIdx.has(i) && <div className="absolute inset-[6%] rounded-full" style={{ boxShadow: `inset 0 0 0 3px ${markColor}` }} />}
              {coords && cell % 8 === 0 && (
                <span className="absolute left-[3%] top-[2%] text-[9px] font-semibold" style={{ color: isLight ? dark : light }}>
                  {flip ? Math.floor(cell / 8) + 1 : 8 - Math.floor(cell / 8)}
                </span>
              )}
              {coords && cell >= 56 && (
                <span className="absolute bottom-[1%] right-[4%] text-[9px] font-semibold" style={{ color: isLight ? dark : light }}>
                  {"abcdefgh"[flip ? 7 - (cell % 8) : cell % 8]}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* pieces */}
      {!hidePieces &&
        pieces.map((p) => {
          const v = view(p.sq);
          return (
            <img
              key={p.id}
              src={PIECE[p.code]}
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-0 top-0 h-[12.5%] w-[12.5%]"
              style={{
                transform: `translate(${(v % 8) * 100}%, ${Math.floor(v / 8) * 100}%)`,
                transition: dur ? `transform ${dur}ms cubic-bezier(.33,.66,.2,1), opacity 240ms` : "none",
                opacity: dim ? 0.35 : 1,
                willChange: "transform",
              }}
              data-piece={`${p.code[0] === "w" ? "white" : "black"} ${NAME[p.code[1]]}`}
            />
          );
        })}

      {/* last-move arrow */}
      {arrow && lm && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <marker id="cl-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" fill="rgba(37,99,235,.85)" />
            </marker>
          </defs>
          {(() => {
            const a = center(lm.from), b = center(lm.to);
            const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
            const end = { x: b.x - (dx / len) * 3.5, y: b.y - (dy / len) * 3.5 };
            return (
              <line
                key={`${lm.from}-${lm.to}`}
                x1={a.x}
                y1={a.y}
                x2={end.x}
                y2={end.y}
                stroke="rgba(37,99,235,.85)"
                strokeWidth="1.9"
                strokeLinecap="round"
                markerEnd="url(#cl-ah)"
                className={reduced ? "" : "cl-arrow"}
                style={{ ["--len" as string]: len }}
              />
            );
          })()}
        </svg>
      )}
    </div>
  );
}
