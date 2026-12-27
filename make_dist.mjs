// Builds dist/: the SimC Lab page as a static site (Cloudflare Pages layout). Publishes nothing.
// node make_dist.mjs   then test with: node serve.mjs dist
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const HERE = resolve(fileURLToPath(new URL('.', import.meta.url)));
// The deploy copy uses build-wasm-pub: an engine build from one exact commit, with that commit in SIMC_COMMIT.
const WEB = join(HERE, 'web'), MT = resolve(HERE, process.env.WASM_DIR || 'build-wasm-pub'), DIST = process.argv[2] ? resolve(process.argv[2]) : join(HERE, 'dist'); // another folder: a try-out that leaves dist alone
const COMMIT = readFileSync(join(MT, 'SIMC_COMMIT'), 'utf8').trim();
// The wasm must be newer than the export it claims to be built from (simc-src/SIMC_COMMIT is written at export).
const EXPORTED = join(HERE, 'simc-src', 'SIMC_COMMIT');
if (existsSync(EXPORTED) && readFileSync(EXPORTED, 'utf8').trim() === COMMIT && statSync(join(MT, 'simc.wasm')).mtimeMs < statSync(EXPORTED).mtimeMs)
  throw new Error('build-wasm-pub/simc.wasm is older than the simc-src export of ' + COMMIT.slice(0, 9) + ': rebuild it first');
const CAP = 25 * 1024 * 1024; // Cloudflare Pages per-file limit

const wasm = join(MT, 'simc.wasm'), gz = join(MT, 'simc.wasm.gz');
if (!existsSync(gz) || statSync(gz).mtimeMs < statSync(wasm).mtimeMs) {
  writeFileSync(gz, gzipSync(readFileSync(wasm), { level: 9 }));
  console.log('simc.wasm.gz rebuilt from the current simc.wasm');
}

if (existsSync(DIST) && readdirSync(DIST).length && !existsSync(join(DIST, 'version.json'))) throw new Error('not a site copy, left alone: ' + DIST);
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'wasm'), { recursive: true });
mkdirSync(join(DIST, 'profiles'), { recursive: true });
mkdirSync(join(DIST, 'data'), { recursive: true });
const html = readFileSync(join(WEB, 'index.html'), 'utf8');
const DEV = 'data-wasm="../build-wasm-pub" data-raw="1"';
if (!html.includes(DEV)) throw new Error('index.html: dev data-wasm/data-raw marker not found');
// The hosted copy loads the gzipped engine (file size caps) and names the engine commit itself. The base keeps
// relative paths working on stored share links (/r/<id>), which the function in functions/r serves.
if (!html.includes('<head>\n')) throw new Error('index.html: <head> line not found');
for (const f of ['dc.js', 'board.js', 'timeline.js', 'rotation.js', 'gear.js', 'newbuild.js', 'guide.js', 'guide_page.js', 'guide.html', 'lab2.js', 'sim_worker.js']) cpSync(join(WEB, f), join(DIST, f));
for (const f of ['enh_tree.json', 'icons.json', 'tooltips.json', 'tl_icons.json', 'builds.json', 'gear.json', 'worn.json', 'items.json', 'fixes.json', 'ptr.json', 'rotation.json']) cpSync(join(WEB, 'data', f), join(DIST, 'data', f));
cpSync(join(WEB, 'icons'), join(DIST, 'icons'), { recursive: true });
for (const f of readdirSync(join(WEB, 'profiles'))) if (f.endsWith('.simc')) cpSync(join(WEB, 'profiles', f), join(DIST, 'profiles', f));
cpSync(join(MT, 'simc.js'), join(DIST, 'wasm', 'simc.js'));
cpSync(gz, join(DIST, 'wasm', 'simc.wasm.gz'));
// Threads need SharedArrayBuffer, which needs cross-origin isolation on every page and worker.
writeFileSync(join(DIST, '_headers'), [
  '/*', '  Cross-Origin-Opener-Policy: same-origin', '  Cross-Origin-Embedder-Policy: require-corp', '  Cross-Origin-Resource-Policy: same-origin',
  '/wasm/*', '  Cache-Control: public, max-age=86400', '/version.json', '  Cache-Control: no-store', '',
].join('\n'));
// The engine files keep a day-long cache, so their URLs carry the engine's own hash (data-wv). The build hash covers
// every file the page loads: an open page compares it with version.json and offers a reload after a deploy.
const hashFiles = (files) => {
  const h = createHash('sha256');
  for (const f of files) h.update(relative(DIST, f).replace(/\\/g, '/') + '\n').update(readFileSync(f));
  return h.digest('hex').slice(0, 12);
};
const WV = hashFiles([join(DIST, 'wasm', 'simc.js'), join(DIST, 'wasm', 'simc.wasm.gz')]);
const page = html.replace(DEV, `data-wasm="wasm" data-simc="arc-dw-rise ${COMMIT.slice(0, 9)}" data-wv="${WV}"`).replace('<head>\n', '<head>\n<base href="/">\n');
const files = readdirSync(DIST, { recursive: true }).map((f) => join(DIST, f)).filter((p) => statSync(p).isFile()).sort();
const BUILD = createHash('sha256').update(page).update(hashFiles(files)).digest('hex').slice(0, 12);
writeFileSync(join(DIST, 'index.html'), page.replace(' data-wv="', ` data-build="${BUILD}" data-wv="`));
// The guide is served as /guide; it asks for a reload after a deploy too.
const guide = readFileSync(join(DIST, 'guide.html'), 'utf8');
if (!guide.includes('<html lang="en">')) throw new Error('guide.html: <html> line not found');
writeFileSync(join(DIST, 'guide.html'), guide.replace('<html lang="en">', `<html lang="en" data-build="${BUILD}">`));
writeFileSync(join(DIST, 'version.json'), JSON.stringify({ build: BUILD }) + '\n');
console.log('build', BUILD, 'engine files', WV);

let total = 0, bad = 0;
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f), st = statSync(p);
    if (st.isDirectory()) { walk(p); continue; }
    total += st.size;
    const rel = p.slice(DIST.length + 1).replace(/\\/g, '/');
    if (st.size > CAP) { bad++; console.log('TOO BIG', rel); }
    console.log((st.size / 1048576).toFixed(2).padStart(7), 'MiB ', rel);
  }
};
walk(DIST);
console.log((total / 1048576).toFixed(1), 'MiB in all', bad ? `, ${bad} over the 25 MiB cap` : ', every file under the 25 MiB cap');
process.exit(bad ? 1 : 0);
