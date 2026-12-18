import { useEffect } from "react";
import { useRoute } from "./lib/route";
import { Landing } from "./pages/Landing";
import { PlayerPage } from "./pages/PlayerPage";

export function App() {
  const route = useRoute();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.page, route.user]);
  if (route.page === "landing") return <Landing />;
  return <PlayerPage route={route} />;
}
