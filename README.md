# SimC Lab

Experimental SimulationCraft sims that run in your browser. Switch experimental changes on or off, sim your
character, and compare builds and changes side by side.

The experimental changes are not in SimulationCraft or on Raidbots. They follow 12.2 PTR testing and can change at
any time. For official numbers use SimulationCraft or Raidbots.

## What it runs

- The engine is SimulationCraft with the changes on the `arc-dw-rise` branch of
  [ArcSim/simc](https://github.com/ArcSim/simc/tree/arc-dw-rise), compiled to WebAssembly with Emscripten.
- Two switches (Enhancement Shaman, 12.2 data): the 12.2 Doom Winds proc (off = `shaman.asc_dw_rise=0` and
  `shaman.asc_dw_proc_duration=10`) and the 12.2 Arc Discharge rework (off = `shaman.ad_122=0`).
- The 12.2 tier set card puts the Season 3 set in place of the Season 2 set: Season 3 2pc keeps Season 2 2pc
  (`set_bonus=midnight_season_2_4pc=0`, `set_bonus=midnight_season_3_2pc=1`), Season 3 4pc turns Season 2 off. Off by
  default; in Compare each actor has its own.
- Quick Sim runs one sim with the switches you picked and shows the normal SimulationCraft report.
- Compare runs every variant as its own full actor in one sim (`single_actor_batch=1`). Variants can have their own
  talent builds, picked on a talent tree that enforces the game's gates and point caps, and any variant can be renamed.
- Copy share link stores the finished run (setup, result and the full report) and copies a short `/r/<id>` link.
  Opening it shows the same result without re-simming, and Full HTML report opens the stored report. Links last
  30 days. Where storing is not available, the link carries the setup and result in itself (`#s=`), and those links
  keep working.

## Build

1. Install [Emscripten](https://emscripten.org/docs/getting_started/downloads.html).
2. Build the engine from a checkout of the `arc-dw-rise` branch:
   `sh build/build_wasm.sh <path to the simc checkout> build-wasm-pub`
3. `node serve.mjs` serves the page on http://127.0.0.1:8765/web/ with that engine (`PORT` changes the port).
4. `node make_dist.mjs` assembles the static site in `dist/`; `node serve.mjs dist` tests it as it will be hosted
   (without share storage). `npx wrangler pages dev dist --kv SHARES` runs it with the share links on local storage.

The page needs cross-origin isolation (it uses threads), so a host must send
`Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. `make_dist.mjs` writes
them in a `_headers` file for Cloudflare Pages. The engine is about 106 MiB, so it ships gzipped and the page unpacks it.

## Files

- `web/index.html`, `web/dc.js`, `web/board.js`, `web/lab2.js`: the page. `board.js` holds the page markup and its
  logic; `dc.js` renders it; `lab2.js` runs the sims and reads the results.
- `web/sim_worker.js`: runs the engine in a worker.
- `web/data/`: the Enhancement talent tree, the spell-to-icon map and the tooltip text. `web/icons/`: the icons.
- `web/profiles/`: the default characters.
- `functions/`, `server/share.js`: the short share links (Cloudflare Pages Functions, stored in a KV namespace bound
  as `SHARES`, see `wrangler.jsonc`). Stored reports are served with a locked-down Content-Security-Policy.

## License

GPL-3.0, like SimulationCraft. See [LICENSE](LICENSE). Spell icons and spell text are from World of Warcraft,
© Blizzard Entertainment.
