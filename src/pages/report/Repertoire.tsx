import { score, type Report, type TreeNode } from "@/analysis/report";
import { numbered, openingName } from "@/chess/openings";
import type { Color } from "@/data/types";
import { fmt, pct } from "@/lib/hooks";
import { Formula, Term } from "@/ui/kit";
import { Panel, Section } from "./shared";

type Verdict = "Keep" | "Watch" | "Fix";
interface Line {
  node: TreeNode;
  color: Color;
  s: number;
  diff: number;
  verdict: Verdict;
  name: string;
}

/** The lines you actually reach most, without a child that just repeats its parent. */
export function repertoire(r: Report): Line[] {
  const out: Line[] = [];
  for (const color of ["w", "b"] as Color[]) {
    const base = score(r.colour[color]);
    const minN = Math.max(30, Math.round(r.colour[color].n * 0.04));
    const nodes = [...r.tree[color].values()].filter((t) => t.depth >= 2 && t.depth <= 5 && t.n >= minN).sort((a, b) => b.n - a.n);
    const picked: TreeNode[] = [];
    for (const t of nodes) {
      const parentKey = t.key.split(" ").slice(0, -1).join(" ");
      const parent = picked.find((p) => p.key === parentKey);
      if (parent && t.n >= parent.n * 0.85) {
        picked[picked.indexOf(parent)] = t; // the deeper line says more for the same games
        continue;
      }
      const s = openingName(t.key.split(" "));
      if (s && picked.some((p) => openingName(p.key.split(" ")) === s)) continue; // same named line, already listed
      if (picked.length < 5) picked.push(t);
    }
    for (const node of picked) {
      const s = score(node);
      const diff = (s - base) * 100;
      const sans = node.key.split(" ");
      out.push({ node, color, s, diff, verdict: diff >= 5 ? "Keep" : diff <= -5 ? "Fix" : "Watch", name: openingName(sans) });
    }
  }
  return out;
}

const CHIP: Record<Verdict, string> = { Keep: "text-accent", Watch: "text-ink-2", Fix: "text-loss-ink" };

export function RepertoireSection({ r, n, explore }: { r: Report; n: number; explore: (q: string) => string }) {
  const lines = repertoire(r);
  if (!lines.length) return null;
  const keep = lines.filter((l) => l.verdict === "Keep").sort((a, b) => b.diff * Math.sqrt(b.node.n) - a.diff * Math.sqrt(a.node.n))[0];
  const fix = lines.filter((l) => l.verdict === "Fix").sort((a, b) => a.diff * Math.sqrt(a.node.n) - b.diff * Math.sqrt(b.node.n))[0];
  const short = (l: Line) => (l.name ? `the ${l.name}` : numbered(l.node.key.split(" ")));
  const title = keep && fix ? `Keep ${short(keep)}. ${fix.color === "w" ? `Rethink ${short(fix)} as White` : `Rethink how you meet ${short(fix)}`}.` : keep ? `${cap(short(keep))} is working: build around it.` : fix ? `${cap(short(fix))} is costing you ${fix.color === "w" ? "as White" : "as Black"}.` : "Your main lines all score close to your average.";
  return (
    <Section
      id="openings"
      n={n}
      kicker="Your openings"
      title={title}
      info={
        <>
          <p>
            Every game is followed through the <Term t="opening tree" /> move by move. These are the branches you reach most, compared with your overall score with the same colour.
          </p>
          <Formula>Keep: 5+ points above · Watch: within 5 · Fix: 5+ points below</Formula>
          <p>Only lines reached in at least 4% of your games with that colour (and 30 games) are listed. Click any line to open it in the explorer.</p>
        </>
      }
    >
      <Panel className="overflow-x-auto px-2 py-1">
        <table className="w-full min-w-[600px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-left">
              <th scope="col" className="w-[12%] border-b-[1.5px] border-ink px-3 py-3">Verdict</th>
              <th scope="col" className="w-[10%] border-b-[1.5px] border-ink px-3 py-3">As</th>
              <th scope="col" className="w-[48%] border-b-[1.5px] border-ink px-3 py-3">Line</th>
              <th scope="col" className="w-[12%] border-b-[1.5px] border-ink px-3 py-3 text-right">Games</th>
              <th scope="col" className="w-[18%] border-b-[1.5px] border-ink px-3 py-3 text-right">Score</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.color + l.node.key} className="[&:last-child>*]:border-b-0">
                <td className={`border-b border-line px-3 py-3 font-bold ${CHIP[l.verdict]}`}>{l.verdict}</td>
                <td className="border-b border-line px-3 py-3">{l.color === "w" ? "White" : "Black"}</td>
                <th scope="row" className="border-b border-line px-3 py-3 text-left font-normal">
                  <a href={explore(`c=${l.color}&line=${encodeURIComponent(l.node.key)}`)} className="hover:text-accent">
                    <span className="font-mono text-[13px] font-semibold">{numbered(l.node.key.split(" "))}</span>
                    {l.name && <span className="text-ink-2"> · {l.name}</span>}
                  </a>
                </th>
                <td className="border-b border-line px-3 py-3 text-right font-mono tabular-nums">{fmt(l.node.n)}</td>
                <td className="border-b border-line px-3 py-3 text-right font-mono tabular-nums">
                  <b>{pct(l.s)}</b>{" "}
                  <span className={`text-xs ${CHIP[l.verdict]}`}>
                    ({Math.round(l.diff) === 0 ? "±0" : `${l.diff > 0 ? "+" : "−"}${Math.abs(Math.round(l.diff))}`})
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div className="flex flex-wrap gap-3">
        <a href={explore("c=w")} className="rounded-lg border-[1.5px] border-ink px-3 py-1.5 text-sm font-bold hover:bg-ink hover:text-white">
          Explore your White tree →
        </a>
        <a href={explore("c=b")} className="rounded-lg border-[1.5px] border-ink px-3 py-1.5 text-sm font-bold hover:bg-ink hover:text-white">
          Explore your Black tree →
        </a>
      </div>
    </Section>
  );
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
