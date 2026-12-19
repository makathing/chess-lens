import type { ReactNode } from "react";
import type { SectionId } from "@/lib/route";

/** Original line icons on a 24×24 grid, drawn in currentColor. All decorative: put a text label beside them. */
function Svg({ size = 18, className = "", children, fill = false }: { size?: number; className?: string; children: ReactNode; fill?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? "currentColor" : "none"}
      stroke={fill ? "none" : "currentColor"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

type IconProps = { size?: number; className?: string };

/** Time-control marks: all (four squares), bullet, blitz (bolt), rapid (stopwatch), daily (sun). */
export function TcIcon({ tc, ...p }: { tc: string } & IconProps) {
  switch (tc) {
    case "bullet":
      return (
        <Svg {...p} fill>
          {/* a bullet lying on its side, nose to the right */}
          <path d="M4 8.5h9.5c3.6 0 6.5 1.6 6.5 3.5s-2.9 3.5-6.5 3.5H4z" />
          <rect x="2" y="7.5" width="1.6" height="9" rx=".6" />
        </Svg>
      );
    case "blitz":
      return (
        <Svg {...p} fill>
          <path d="M13.6 2 4.8 13.4h6.1L9.6 22l9.6-12.2h-6.3z" />
        </Svg>
      );
    case "rapid":
      return (
        <Svg {...p}>
          <circle cx="12" cy="13.5" r="7.5" />
          <path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5" />
        </Svg>
      );
    case "daily":
      return (
        <Svg {...p}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </Svg>
      );
    default:
      return (
        <Svg {...p} fill>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <rect x="13" y="13" width="8" height="8" rx="2" />
        </Svg>
      );
  }
}

const SECTION_PATHS: Record<SectionId, ReactNode> = {
  // house
  overview: <path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h5v-5.5h3V20h5V9.5" />,
  // person
  you: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5" />
    </>
  ),
  // rising trend line on axes
  form: <path d="M3.5 3.5v17h17M7 15.5l4-4.5 3 3 6-7M16 7h4v4" />,
  // droplet
  leaks: <path d="M12 3.5s6.5 7 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 10.5 12 3.5 12 3.5z" />,
  // signpost
  decided: <path d="M12 2.5v19M12 5h6.5l2.5 2.5-2.5 2.5H12M12 12.5H5.5L3 15l2.5 2.5H12M8.5 21.5h7" />,
  // two crossed swords
  opponents: <path d="M4 4l10.5 10.5M12.5 16.5l4-4M16 16l4 4M20 4 9.5 14.5M7.5 12.5l4 4M8 16l-4 4" />,
  // open book
  openings: <path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14" />,
  // star
  games: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  // flag
  plan: <path d="M5 21.5V3.5M5 4h12.5l-2.5 4 2.5 4H5" />,
};

export function SectionIcon({ id, ...p }: { id: SectionId } & IconProps) {
  return <Svg {...p}>{SECTION_PATHS[id]}</Svg>;
}

/** Header link: the report (a page with a small bar chart). */
export function ReportIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M6 2.5h8.5L19 7v14.5H6z" />
      <path d="M14 2.5V7h5M9.5 18v-3M12.5 18v-6M15.5 18v-4" />
    </Svg>
  );
}

/** Header link: the explorer (a branching move tree). */
export function ExplorerIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="6" cy="5" r="2" />
      <circle cx="18" cy="12" r="2" />
      <circle cx="6" cy="19" r="2" />
      <path d="M6 7v10M6 9c0 2.5 3 3 10 3" />
    </Svg>
  );
}
