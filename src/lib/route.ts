import { useEffect, useState } from "react";

/** Hash routes, so GitHub Pages never needs a server rewrite: #/ · #/u/name · #/u/name/explore?c=w&line=e4+e5 */
export interface Route {
  page: "landing" | "report" | "explore";
  user: string;
  params: URLSearchParams;
}

export function parse(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#/, "").split("?");
  const parts = path.split("/").filter(Boolean);
  const params = new URLSearchParams(query);
  if (parts[0] === "u" && parts[1]) return { page: parts[2] === "explore" ? "explore" : "report", user: decodeURIComponent(parts[1]), params };
  return { page: "landing", user: "", params };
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
