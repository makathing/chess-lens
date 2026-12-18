# Chess Lens

Type a Chess.com username and get every public game read back to you: what costs you the most points, ranked, with the chess behind each finding and boards that replay the moments that prove it.

**Live:** https://makathing.github.io/chess-lens/

## What it shows

- **The verdict and the top three findings.** Every finding is scored by how big it is, how many of your games it touches, and how sure we can be (a 95% Wilson interval; anything under 30 games is hidden). The top three get a card each with the number against your own baseline, what it means at the board, one thing to try, and a replay of a real game of yours that shows it.
- **Chapters, most important first:** king safety (heatmaps of where you get mated and where you mate), the clock (score by how low your clock fell, losses on time), openings (your tree, scored against your average with that colour), material & pieces, and habits (castling, promotion, sessions).
- **Explorer:** walk your opening tree move by move on an animated board, open any game, replay it with both clocks, and review it with Stockfish in your browser.

Everything runs client-side. Games come straight from the [Chess.com Published-Data API](https://www.chess.com/news/view/published-data-api), one request at a time; finished months are cached in IndexedDB so a second visit is quick. Games are replayed with chess.js in a pool of Web Workers.

## Develop

```sh
npm install
npm run dev     # http://localhost:5173/chess-lens/
npm test        # unit tests on a 60-game fixture
npm run build   # type-check + production build into dist/
```

`CHESS_LENS_FULL=/path/to/history.json npm test` also checks the analysis against a full saved history.

Pushes to `main` build and deploy to GitHub Pages through `.github/workflows/pages.yml`.

## Layout

| Path | What's there |
|---|---|
| `src/api` | Chess.com client (serial queue, 429 backoff) and the month cache |
| `src/data` | Normalising games, replaying them into per-game facts, the worker pool |
| `src/analysis` | The report (one pass over the games) and the ranked insights |
| `src/chess` | Squares, opening names, and the glossary and advice the report uses |
| `src/board` | The board: SVG pieces that slide between positions, heat layer, arrows |
| `src/charts` | Small SVG charts with tooltips and table views |
| `src/engine` | Stockfish (lite, single-threaded WASM) in a Worker |
| `src/pages` | Landing, loading, report and explorer |

## Credits and licence

Chess Lens is free software under the GNU GPL v3 (see `LICENSE`).

- Pieces: the cburnett set by Colin M.L. Burnett, GPLv2+, as used by Lichess.
- Engine: [Stockfish](https://stockfishchess.org/) via [stockfish.js](https://github.com/nmrugg/stockfish.js), GPLv3.
- Move logic: [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause.

Not affiliated with Chess.com. Built by [Nick Makarov](https://nickmakarov.com).
