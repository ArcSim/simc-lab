// SimC Lab engine worker: one simc command line per message, in the pthreads WebAssembly build.
// ?wasm=<folder> is where simc.js and simc.wasm.gz live, relative to this script.
// Emscripten starts its pthread workers from this same script URL (name "em-pthread"); those only load simc.js.
const PARAMS = new URL(self.location.href).searchParams;
const WASM = PARAMS.get('wasm') || 'wasm';
// ?raw=1 (the dev page): load simc.wasm as built; hosting ships the gzipped copy, which make_dist keeps current.
const RAW = PARAMS.get('raw') === '1';
// ?v=<engine hash> (the hosted page): the engine files are cached for a day, so each engine gets its own URLs.
const V = PARAMS.get('v') ? '?v=' + encodeURIComponent(PARAMS.get('v')) : '';
if (self.name === 'em-pthread') importScripts(`${WASM}/simc.js${V}`);
else {
  importScripts(`${WASM}/simc.js${V}`);
  // Static hosts cap file size (Cloudflare Pages 25 MiB), so the 106 MiB wasm ships gzipped and is unpacked here.
  // A server that already decoded it (Content-Encoding) hands over plain wasm, which starts with "\0asm".
  async function wasmBytes() {
    if (RAW) return (await fetch(`${WASM}/simc.wasm`)).arrayBuffer();
    const buf = new Uint8Array(await (await fetch(`${WASM}/simc.wasm.gz${V}`)).arrayBuffer());
    if (buf[0] !== 0x1f || buf[1] !== 0x8b) return buf.buffer;
    return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  self.onmessage = async (ev) => {
    const { id, profileText, args, outputs } = ev.data;
    const errLines = [];
    let outBuf = '', errBuf = '';
    let lastKey = '', lastIt = -1;
    const post = (o) => {
      const key = o.kind + (o.name || '');
      if (key === lastKey && o.it - lastIt < o.its / 50) return;
      lastKey = key; lastIt = o.it;
      self.postMessage(o);
    };
    // simc redraws its progress line with \r, so stdout is read char by char to see each redraw.
    // "Generating Baseline: 1/6 [==>...] 224/1000 ..." and "Generating Profileset: name 3/6 [==>...] 101/10000 ..."
    const flushOut = (line) => {
      const p = line.match(/Generating Profileset: (\S+) (\d+)\/(\d+) .*?\]\s*(\d+)\/(\d+)/);
      if (p) { post({ id, type: 'progress', kind: 'profileset', name: p[1], set: +p[2], sets: +p[3], it: +p[4], its: +p[5] }); return; }
      // With single_actor_batch=1 simc names the actor first: "Generating Baseline: My Name 2/6 [==>...] 224/1000 ...".
      // The actor count is the last "2/6" before the bar, as a name can hold digits, slashes and brackets of its own.
      const b = line.match(/Generating Baseline:\s*(?:(?:.*\s)?(\d+)\/(\d+)\s+)?\[[^\]]*\]\s*(\d+)\/(\d+)/);
      if (b) post({ id, type: 'progress', kind: 'baseline', name: b[1] || '', set: +(b[1] || 1), sets: +(b[2] || 1), it: +b[3], its: +b[4] });
    };
    const out = (c) => {
      if (c === null) return;
      if (c === 10 || c === 13) { if (outBuf) flushOut(outBuf); outBuf = ''; } else outBuf += String.fromCharCode(c);
    };
    const err = (c) => {
      if (c === null) return;
      if (c === 10) { errLines.push(errBuf); errBuf = ''; } else if (c !== 13) errBuf += String.fromCharCode(c);
    };
    try {
      const mod = await self.createSimc({
        locateFile: (p) => `${WASM}/${p}`,
        instantiateWasm: (imports, ok) => {
          wasmBytes().then((bytes) => WebAssembly.instantiate(bytes, imports)).then(({ instance, module }) => ok(instance, module))
            .catch((e) => self.postMessage({ id, type: 'done', rc: 'engine load failed: ' + (e && e.message || e), files: {}, stderr: [] }));
          return {};
        },
        preRun: [(m) => m.FS.init(null, out, err)],
      });
      mod.FS.writeFile('/profile.simc', profileText);
      const full = args.map((a) => (a === '@profile' ? '/profile.simc' : a));
      let rc;
      try { rc = mod.callMain(full); } catch (e) { rc = e && e.status !== undefined ? e.status : String(e); }
      if (errBuf) errLines.push(errBuf);
      const files = {};
      for (const f of outputs || []) { try { files[f] = mod.FS.readFile(f, { encoding: 'utf8' }); } catch { files[f] = null; } }
      self.postMessage({ id, type: 'done', rc, files, stderr: errLines });
    } catch (e) {
      self.postMessage({ id, type: 'done', rc: String(e && e.message || e), files: {}, stderr: errLines });
    }
  };
}
