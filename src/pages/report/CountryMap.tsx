import { fmt } from "@/lib/hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { scaleQuantize } from "d3-scale";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { COUNTRIES, countryName } from "@/data/countries";

type Row = { code: string; n: number; s: number };
type Props = { data: Row[]; loaded: number; total: number; done: boolean; found?: number };
type Shape = { key: string; d: string; cx: number; cy: number };
type Agg = { names: string[]; n: number; pts: number };

const W = 960;
const H = 470;
const EMPTY = "#eef1f4";
const RAMP = ["#dbeafe", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e3a8a"];
const pct = (s: number) => `${Math.round(s * 100)}%`;

/** Map key of a code: its numeric id in world-atlas (regions like XE share the UK's). */
const keyOf = (code: string) => COUNTRIES[code]?.num || (code === "XK" ? "n:Kosovo" : "");

/** Country shapes, projected once. Antarctica is left out: nobody plays from there, and it eats space. */
function useShapes(): Shape[] | null | "error" {
  const [shapes, setShapes] = useState<Shape[] | null | "error">(null);
  useEffect(() => {
    let live = true;
    Promise.all([import("world-atlas/countries-110m.json"), import("topojson-client")])
      .then(([atlas, topo]) => {
        const t = (atlas.default ?? atlas) as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
        const fc = topo.feature(t, t.objects.countries) as FeatureCollection<Geometry, { name: string }>;
        const feats = fc.features.filter((f) => f.id !== "010");
        const proj = geoEqualEarth().fitSize([W, H], { type: "FeatureCollection", features: feats });
        const path = geoPath(proj);
        const out: Shape[] = feats.map((f: Feature<Geometry, { name: string }>) => {
          const [cx, cy] = path.centroid(f);
          return { key: f.id != null ? String(f.id) : `n:${f.properties?.name ?? ""}`, d: path(f) ?? "", cx, cy };
        });
        if (live) setShapes(out);
      })
      .catch(() => live && setShapes("error"));
    return () => {
      live = false;
    };
  }, []);
  return shapes;
}

export function CountryMap({ data, loaded, total, done, found }: Props) {
  const shapes = useShapes();
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ key: string; x: number; y: number } | null>(null);

  const rows = useMemo(() => data.filter((r) => r.n > 0).sort((a, b) => b.n - a.n || a.code.localeCompare(b.code)), [data]);

  // Regions that share one map shape (England, Scotland… on the UK) are added up for the fill.
  const byKey = useMemo(() => {
    const m = new Map<string, Agg>();
    for (const r of rows) {
      const k = keyOf(r.code);
      if (!k) continue;
      const a = m.get(k) ?? { names: [], n: 0, pts: 0 };
      a.names.push(countryName(r.code));
      a.n += r.n;
      a.pts += r.s * r.n;
      m.set(k, a);
    }
    return m;
  }, [rows]);

  const ns = [...byKey.values()].map((a) => a.n);
  const min = ns.length ? Math.min(...ns) : 0;
  const max = ns.length ? Math.max(...ns) : 0;
  const color = useMemo(() => {
    const q = scaleQuantize<string>().domain([Math.log(Math.max(1, min)), Math.log(Math.max(1, max)) + 1e-9]).range(RAMP);
    return (n: number) => q(Math.log(n));
  }, [min, max]);

  const showTip = (key: string, x: number, y: number) => setTip({ key, x, y });
  const tipAgg = tip ? byKey.get(tip.key) : undefined;
  const pctDone = total ? Math.round((loaded / total) * 100) : 100;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5" aria-live="polite">
        <p className="text-[13px] text-ink-2">
          {done ? `${fmt(found ?? loaded)} of your last ${fmt(total)} opponents list a country` : `Looking up opponents’ countries · ${fmt(loaded)} of ${fmt(total)}`}
        </p>
        {!done && (
          <div className="h-1.5 w-full max-w-[280px] overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Countries looked up" aria-valuemin={0} aria-valuemax={total} aria-valuenow={loaded}>
            <div className="h-full rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${pctDone}%` }} />
          </div>
        )}
      </div>

      {done && rows.length === 0 ? (
        <p className="rounded-2xl border-[1.5px] border-dashed border-line px-4 py-6 text-center text-sm text-ink-2">
          No opponent countries to show yet. Chess.com didn’t list a country for the opponents we looked up.
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <figure className="flex min-w-0 flex-col gap-3">
            <div ref={box} className="relative" onMouseLeave={() => setTip(null)}>
              {shapes === "error" ? (
                <p className="rounded-2xl bg-canvas px-4 py-6 text-center text-sm text-ink-2">The map couldn’t load. The table has the same numbers.</p>
              ) : !shapes ? (
                <div className="aspect-[960/470] w-full rounded-2xl bg-canvas motion-safe:animate-pulse" aria-hidden="true" />
              ) : (
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block h-auto" role="img" aria-label="World map of your opponents’ countries; the table lists every country">
                  {shapes.map((sh) => {
                    const a = byKey.get(sh.key);
                    if (!a) return <path key={sh.key} d={sh.d} fill={EMPTY} stroke="#fff" strokeWidth={0.5} aria-hidden="true" />;
                    const on = tip?.key === sh.key;
                    return (
                      <path
                        key={sh.key}
                        d={sh.d}
                        fill={color(a.n)}
                        stroke={on ? "#11263c" : "#fff"}
                        strokeWidth={on ? 1.5 : 0.5}
                        aria-hidden="true"
                        className="cursor-default outline-none"
                        onMouseMove={(e) => {
                          const r = box.current?.getBoundingClientRect();
                          if (r) showTip(sh.key, e.clientX - r.left, e.clientY - r.top);
                        }}
                        onFocus={() => {
                          const r = box.current?.getBoundingClientRect();
                          if (r) showTip(sh.key, (sh.cx / W) * r.width, (sh.cy / H) * r.height);
                        }}
                        onBlur={() => setTip(null)}
                      />
                    );
                  })}
                </svg>
              )}
              {tip && tipAgg && (
                <div
                  className="pointer-events-none absolute z-10 w-max max-w-[220px] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-[13px] shadow-[0_3px_0_#11263c]"
                  style={{ left: tip.x, top: tip.y }}
                  aria-hidden="true"
                >
                  <div className="font-bold">{tipAgg.names.join(", ")}</div>
                  <div className="tabular-nums text-ink-2">
                    {tipAgg.n} {tipAgg.n === 1 ? "game" : "games"} · score {pct(tipAgg.pts / tipAgg.n)}
                  </div>
                </div>
              )}
            </div>
            {max > 0 && (
              <figcaption className="flex items-center gap-2 text-[12.5px] text-ink-2">
                <span>Games</span>
                <span className="tabular-nums">{min}</span>
                <span className="flex" aria-hidden="true">
                  {RAMP.map((c) => (
                    <span key={c} className="h-2.5 w-7 first:rounded-l-full last:rounded-r-full" style={{ background: c }} />
                  ))}
                </span>
                <span className="tabular-nums">{max}</span>
                <span className="sr-only">Darker blue means more games, from {min} to {max}.</span>
              </figcaption>
            )}
          </figure>

          {rows.length > 0 && (
            <div className="max-h-[360px] min-w-0 overflow-y-auto" tabIndex={0} aria-label="Countries table, scrollable">
              <table className="w-full text-[13.5px]">
                <caption className="pb-2 text-left text-sm font-bold">Countries, most games first</caption>
                <thead>
                  <tr className="border-b-[1.5px] border-ink text-left text-[12px] text-ink-3">
                    <th scope="col" className="py-1.5 font-semibold">Country</th>
                    <th scope="col" className="py-1.5 text-right font-semibold">Games</th>
                    <th scope="col" className="py-1.5 text-right font-semibold">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.code} className="border-b border-line">
                      <th scope="row" className="py-1.5 text-left font-medium">{countryName(r.code)}</th>
                      <td className="py-1.5 text-right font-mono tabular-nums">{r.n}</td>
                      <td className="py-1.5 text-right font-mono tabular-nums">{pct(r.s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
