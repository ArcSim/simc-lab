# SimC Lab

Experimental SimulationCraft sims that run in your browser. Switch experimental changes on or off, sim your
character, and compare the result with SimulationCraft as it is today, with a canary in every comparison.

The experimental changes are not in SimulationCraft or on Raidbots. They follow 12.2 PTR testing and can change at
any time. For official numbers use SimulationCraft or Raidbots.

## What it runs

- The engine is SimulationCraft with the changes on the `arc-dw-rise` branch of
  [ArcSim/simc](https://github.com/ArcSim/simc/tree/arc-dw-rise), compiled to WebAssembly with Emscripten.
- Current switches (Enhancement Shaman): the 12.2 Doom Winds proc rule (`shaman.asc_dw_rise`), the 12.2 Doom Winds
  proc length (`shaman.asc_dw_proc_duration`), and the 12.2 Arc Discharge rework (`shaman.ad_122`).
- Every run sims SimC today (the switches off), a canary copy of it, and each row with the changes, as profilesets on
  the same fights. How far the canary lands from SimC today is the noise.

## Build

1. Install [Emscripten](https://emscripten.org/docs/getting_started/downloads.html).
2. Build the engine from a checkout of the `arc-dw-rise` branch:
   `sh build/build_wasm.sh <path to the simc checkout> build-wasm-pub`
3. `node make_dist.mjs` assembles the static site in `dist/`.
4. `node serve.mjs dist` serves it on http://127.0.0.1:8765 for a local test (`PORT` changes the port).

The page needs cross-origin isolation (it uses threads), so a host must send
`Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. `make_dist.mjs` writes
them in a `_headers` file for Cloudflare Pages. The engine is about 106 MiB, so it ships gzipped and the page unpacks it.

## License

GPL-3.0, like SimulationCraft. See [LICENSE](LICENSE).
