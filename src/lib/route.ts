import { useEffect, useState } from "react";

/** Report pages, in reading order. #/u/name is the overview; #/u/name/<section> the rest. */
export const SECTION_IDS = ["overview", "you", "form", "leaks", "decided", "opponents", "openings", "games", "plan"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** Hash routes, so GitHub Pages never needs a server rewrite: #/ · #/u/name · #/u/name/leaks?tc=blitz · #/u/name/explore?c=w&line=e4+e5 */
export interface Route {
  page: "landing" | "report" | "explore";
  user: string;
  params: URLSearchParams;
  /** Report page shown; "overview" when the path has none or an unknown one. */
  section: SectionId;
}

const isSection = (s: string | undefined): s is SectionId => !!s && (SECTION_IDS as readonly string[]).includes(s);

export function parse(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#/, "").split("?");
  const parts = path.split("/").filter(Boolean);
  const params = new URLSearchParams(query);
  if (parts[0] === "u" && parts[1]) {
    const user = decodeURIComponent(parts[1]);
    if (parts[2] === "explore") return { page: "explore", user, params, section: "overview" };
    return { page: "report", user, params, section: isSection(parts[2]) ? parts[2] : "overview" };
  }
  return { page: "landing", user: "", params, section: "overview" };
}

/** Link to a report page. base is "/u/<name>"; tc "all" is the default, so it is left out of the URL. */
export function sectionHref(base: string, section: SectionId, tc: string): string {
  const path = section === "overview" ? base : `${base}/${section}`;
  return `#${path}${tc && tc !== "all" ? `?tc=${tc}` : ""}`;
}

export function go(path: string) {
  window.location.hash = path;
}

export function useRoute(): Route {
  const [r, setR] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const on = () => {
      setR(parse(window.location.hash));
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}
