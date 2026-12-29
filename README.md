# SimC Lab

Experimental SimulationCraft sims that run in your browser. Switch experimental changes on or off, sim your
character, and compare builds and changes side by side.

The experimental changes are not in SimulationCraft or on Raidbots. They follow 12.2 PTR testing and can change at
any time. For official numbers use SimulationCraft or Raidbots.

## What it runs

- The engine is SimulationCraft with the changes on the `arc-simc` branch of
  [ArcSim/simc](https://github.com/ArcSim/simc/tree/arc-simc), compiled to WebAssembly with Emscripten. It runs every spec on 12.2
  data, and Enhancement on live data.
- `web/data/fix_list.json` lists the spell fixes in it, spec by spec, with their commits. The page reads from it which specs have fixes.
- Many of those fixes are 12.2 numbers, so on live data every other spec runs on SimulationCraft's own version of the same day. The page
  loads that second engine with the first such sim.
- Two switches (Enhancement Shaman, 12.2 data): the 12.2 Doom Winds proc (off = `shaman.asc_dw_rise=0` and
  `shaman.asc_dw_proc_duration=10`) and the 12.2 Arc Discharge rework (off = `shaman.ad_122=0`).
- Build cards: SimulationCraft's own Stormbringer and Totemic profiles, plus 12.2 builds (Stormbringer single target,
  AoE and Hot Hand; Totemic single target and AoE), each with its own action list. A card's chips pick the set
  (Season 2 4pc, Season 3 4pc, or Season 2 2pc + Season 3 2pc). The page opens on the build and set with the best
  single-target result. An AoE build also sets 6 targets. On live data the page leaves out Season 2 / 3 `set_bonus`
  lines (live has no Season 3).
- For your own character, the 12.2 tier set card puts the Season 3 set in place of the Season 2 set: Season 3 2pc
  keeps Season 2 2pc (`set_bonus=midnight_season_2_4pc=0`, `set_bonus=midnight_season_3_2pc=1`), Season 3 4pc turns
  Season 2 off. Off by default.
- Quick Sim runs one sim with the switches you picked and shows the normal SimulationCraft report.
- Compare runs every actor as its own full actor in one sim (`single_actor_batch=1`). Each build card and set chip
  you pick is an actor. With your character pasted, each build runs on your gear (the build's talents and action list,
  the chip's set); otherwise on the build's own gear. Actors from older links keep their talent builds, picked on a
  talent tree that enforces the game's gates and point caps. Any actor can be renamed.
- Quick Sim, Compare and Advanced show what each actor wears (icon, item level, tooltip). The builds have a Season 2 and a
  Season 3 gear set. For a pasted input the engine itself reads the gear in a one-second run, so every actor of any class
  shows its own pieces.
- Copy share link stores the finished run (setup, result and the full report) and copies a short `/r/<id>` link.
  Opening it shows the same result without re-simming, and Full HTML report opens the stored report. Links last
  30 days. Where storing is not available, the link carries the setup and result in itself (`#s=`), and those links
  keep working.
- The Timeline tab on a result shows one fight second by second (presses, free casts, procs, Maelstrom Weapon, buffs), from one extra
  `iterations=1 log=1` run per actor with the same setup after each result (and for an opened link).
- The Rotation tab turns simc's action list for the loaded setup into a priority list with presses per 5 minutes, next
  to the full action list. Four builds have links (`#rotation-stormbringer-st`, `-stormbringer-aoe`, `-totemic-st`,
  `-totemic-aoe`); any other setup is measured in the page with a short run and links as `#rotation=`.

## Build

1. Install [Emscripten](https://emscripten.org/docs/getting_started/downloads.html).
2. Build the engine from a checkout of the `arc-simc` branch, at the commit `web/data/fix_list.json` names as `engine`:
   `sh build/build_wasm.sh <path to the simc checkout> build-wasm-pub`
   and the second one from a checkout of [simulationcraft/simc](https://github.com/simulationcraft/simc) at the commit it names as `simc`,
   with `build/rng_order.patch` applied (it fixes the order of two random rolls, so a browser sim equals a desktop one):
   `sh build/build_wasm.sh <path to that checkout> build-wasm-live`.
   Without `build-wasm-live`, `make_dist.mjs` makes a page where every sim runs on the first engine.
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
- `web/timeline.js`: the fight timeline (reads simc's combat log; `web/data/tl_icons.json` maps its buffs to icons).
- `web/rotation.js`: reads simc's report into the Rotation tab (`web/data/rotation.json`: presses of its four builds).
- `web/gear.js`: turns the engine's item log into the gear display. `web/data/items.json` holds item names, icons and effect
  texts, `web/data/gear.json` the gear sets, `web/data/worn.json` what the built-in builds wear.
- `web/guide.html`, `web/guide_page.js`, `web/guide.js`: the Enhancement Guide, a page of its own at `/guide`.
- `web/newbuild.js`: tells an open page that a newer build is out.
- `web/data/`: the Enhancement talent tree, the spell-to-icon map and the tooltip text, and `fixes.json` for the What's
  Fixed tab (each fix, what it is worth and its log evidence). `web/icons/`: the icons.
- `web/profiles/`: the default characters (`MID2_*`) and the 12.2 builds (`12.2_*`).
- `functions/`, `server/share.js`: the short share links (Cloudflare Pages Functions, stored in a KV namespace bound
  as `SHARES`, see `wrangler.jsonc`). Stored reports are served with a locked-down Content-Security-Policy.

## License

GPL-3.0, like SimulationCraft. See [LICENSE](LICENSE). Spell icons and spell text are from World of Warcraft,
© Blizzard Entertainment.
