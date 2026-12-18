import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { scaleLinear, scaleBand } from "d3-scale";
import { line as d3line, curveMonotoneX } from "d3-shape";

export const C = { win: "#2563eb", loss: "#ea580c", ink: "#11263c", ink2: "#4a5868", grid: "#e6e8eb", base: "#606b78" };

function useWidth(initial = 320) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Tip({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 70), w - 70);
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-ink bg-white px-2.5 py-1.5 text-xs text-ink shadow-[0_3px_0_#11263c]" style={{ left, top: y - 8 }}>
      {children}
    </div>
  );
}

export function TableView({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-xs text-ink-3">
      <summary className="cursor-pointer select-none hover:text-accent">Show as table</summary>
      <table className="mt-2 w-full border-collapse text-left tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>{head.map((h) => <th key={h} className="border-b border-line py-1 pr-3 font-semibold text-ink">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line py-1 pr-3">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Score (0–1) per category as columns, with a dashed reference line. */
export function ScoreBars({ data, baseline, baselineLabel, height = 220, label }: { data: { label: string; score: number; n: number }[]; baseline?: number; baselineLabel?: string; height?: number; label: string }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 30, r: 8, b: 34, l: 36 };
  const x = scaleBand<number>().domain(data.map((_, i) => i)).range([m.l, w - m.r]).padding(0.28);
  const y = scaleLinear().domain([0, 1]).range([height - m.b, m.t]);
  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={w} height={height} role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke={C.grid} />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={C.base}>{Math.round(t * 100)}%</text>
          </g>
        ))}
        {data.map((d, i) => {
          const bx = x(i)!, bw = x.bandwidth(), top = y(d.score);
          const weak = baseline !== undefined && d.score < baseline - 0.02;
          const strong = baseline === undefined || d.score > baseline + 0.02;
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)}>
              <rect x={bx - 4} y={m.t} width={bw + 8} height={height - m.t - m.b} fill="transparent" />
              <path d={`M${bx},${y(0)} V${top + 4} Q${bx},${top} ${bx + 4},${top} H${bx + bw - 4} Q${bx + bw},${top} ${bx + bw},${top + 4} V${y(0)} Z`} fill={weak ? C.loss : strong ? C.win : "#a3adb8"} opacity={hover === null || hover === i ? 1 : 0.45} style={{ transition: "opacity .15s" }} />
              <text x={bx + bw / 2} y={top - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill={C.ink}>{Math.round(d.score * 100)}%</text>
              <text x={bx + bw / 2} y={height - m.b + 16} textAnchor="middle" fontSize="11.5" fill={C.ink2}>{d.label}</text>
              <text x={bx + bw / 2} y={height - m.b + 29} textAnchor="middle" fontSize="10.5" fill={C.base}>{d.n.toLocaleString()}</text>
            </g>
          );
        })}
        {baseline !== undefined && (
          <g>
            <line x1={m.l} x2={w - m.r} y1={y(baseline)} y2={y(baseline)} stroke={C.ink} strokeDasharray="4 4" strokeWidth="1.5" />
            <text x={m.l + 4} y={y(baseline) - 5} textAnchor="start" fontSize="11" fontWeight="600" fill={C.ink}>{baselineLabel}</text>
          </g>
        )}
      </svg>
      {hover !== null && (
        <Tip x={x(hover)! + x.bandwidth() / 2} y={y(data[hover].score)} w={w}>
          <b>{data[hover].label}</b> · {Math.round(data[hover].score * 100)}% score · {data[hover].n.toLocaleString()} games
        </Tip>
      )}
    </div>
  );
}

export interface Series {
  name: string;
  color: string;
  values: (number | null)[]; // index = x
  dash?: string;
}

/** Lines over a shared x, with a crosshair tooltip. One y-axis only. */
export function Lines({
  series,
  height = 240,
  label,
  xLabel,
  yFormat = (v: number) => String(Math.round(v)),
  xFormat = (i: number) => String(i),
  zeroLine = false,
  cursor,
  onSeek,
  yDomain,
}: {
  series: Series[];
  height?: number;
  label: string;
  xLabel?: string;
  yFormat?: (v: number) => string;
  xFormat?: (i: number) => string;
  zeroLine?: boolean;
  cursor?: number;
  onSeek?: (i: number) => void;
  yDomain?: [number, number];
}) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 14, r: 64, b: xLabel ? 36 : 24, l: 44 };
  const len = Math.max(...series.map((s) => s.values.length));
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const [lo, hi] = yDomain ?? [Math.min(0, ...all), Math.max(...all)];
  const x = scaleLinear().domain([0, Math.max(1, len - 1)]).range([m.l, w - m.r]);
  const y = scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).nice().range([height - m.b, m.t]);
  const paths = useMemo(
    () =>
      series.map((s) =>
        d3line<number | null>()
          .defined((v) => v !== null)
          .x((_, i) => x(i))
          .y((v) => y(v as number))
          .curve(curveMonotoneX)(s.values) ?? "",
      ),
    [series, x, y],
  );
  const at = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(len - 1, Math.round(x.invert(clientX - r.left))));
  };
  const lastIdx = (s: Series) => {
    for (let i = s.values.length - 1; i >= 0; i--) if (s.values[i] !== null) return i;
    return -1;
  };
  const h = hover ?? null;
  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg
        width={w}
        height={height}
        role="img"
        aria-label={label}
        className={onSeek ? "cursor-pointer" : ""}
        onMouseMove={(e) => setHover(at(e.clientX, e.currentTarget))}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => onSeek?.(at(e.clientX, e.currentTarget))}
      >
        {y.ticks(4).map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke={zeroLine && t === 0 ? C.base : C.grid} />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={C.base}>{yFormat(t)}</text>
          </g>
        ))}
        {x.ticks(Math.min(6, len)).map((t) => (
          <text key={t} x={x(t)} y={height - m.b + 16} textAnchor="middle" fontSize="11" fill={C.base}>{xFormat(Math.round(t))}</text>
        ))}
        {xLabel && <text x={(m.l + w - m.r) / 2} y={height - 4} textAnchor="middle" fontSize="11" fill={C.ink2}>{xLabel}</text>}
        {series.map((s, k) => (
          <path key={s.name} d={paths[k]} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} strokeLinejoin="round" />
        ))}
        {/* direct labels at line ends */}
        {series.length > 1 &&
          series.map((s) => {
            const i = lastIdx(s);
            if (i < 0) return null;
            return (
              <text key={s.name} x={x(i) + 6} y={y(s.values[i] as number) + 4} fontSize="11.5" fontWeight="600" fill={C.ink}>
                {s.name}
              </text>
            );
          })}
        {cursor !== undefined && <line x1={x(cursor)} x2={x(cursor)} y1={m.t} y2={height - m.b} stroke={C.ink} strokeWidth="1.5" />}
        {h !== null && (
          <g>
            <line x1={x(h)} x2={x(h)} y1={m.t} y2={height - m.b} stroke={C.base} strokeDasharray="3 3" />
            {series.map((s) =>
              s.values[h] !== null && s.values[h] !== undefined ? <circle key={s.name} cx={x(h)} cy={y(s.values[h] as number)} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" /> : null,
            )}
          </g>
        )}
      </svg>
      {h !== null && (
        <Tip x={x(h)} y={m.t + 10} w={w}>
          <div className="font-semibold">{xFormat(h)}</div>
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.name}: <b>{s.values[h] === null || s.values[h] === undefined ? "–" : yFormat(s.values[h] as number)}</b>
            </div>
          ))}
        </Tip>
      )}
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-ink-2">
      {items.map((i) => (
        <span key={i.name} className="flex items-center gap-1.5">
          <svg width="18" height="6" aria-hidden="true"><line x1="0" x2="18" y1="3" y2="3" stroke={i.color} strokeWidth="2.5" strokeDasharray={i.dash ? "4 3" : undefined} /></svg>
          {i.name}
        </span>
      ))}
    </div>
  );
}

/** A single bar split into wins / draws / losses. */
export function WDL({ w, d, l }: { w: number; d: number; l: number }) {
  const n = Math.max(1, w + d + l);
  const seg = [
    { k: "Won", v: w, c: C.win },
    { k: "Drawn", v: d, c: "#a3adb8" },
    { k: "Lost", v: l, c: C.loss },
  ];
  return (
    <div>
      <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`Won ${w}, drawn ${d}, lost ${l}`}>
        {seg.map((s) => s.v > 0 && <div key={s.k} style={{ width: `${(s.v / n) * 100}%`, background: s.c }} title={`${s.k} ${s.v.toLocaleString()}`} />)}
      </div>
      <div className="mt-1.5 flex gap-3 text-xs text-ink-2 tabular-nums">
        {seg.map((s) => (
          <span key={s.k}>
            <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: s.c }} />
            {s.k} {s.v.toLocaleString()}
          </span>
        ))}
      </div>
    </div>
  );
}
