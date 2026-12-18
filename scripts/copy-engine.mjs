// Copies the lite single-threaded Stockfish build into public/engine so Vite serves it as a static file.
// Single-threaded because GitHub Pages cannot send the COOP/COEP headers that threads need.
import { mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve("stockfish/package.json"));
const out = join(process.cwd(), "public", "engine");
mkdirSync(out, { recursive: true });
for (const f of ["stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"]) {
  copyFileSync(join(pkgDir, "bin", f), join(out, f));
}
console.log("engine copied to public/engine");
