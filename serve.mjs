// Local-only static server for the SimC Lab dev pages. Binds 127.0.0.1.
// Sends cross-origin isolation headers so a pthreads build can use SharedArrayBuffer.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// node serve.mjs [folder]: serve SimC_Lab (dev page at /web/) or a deploy copy such as dist.
const HERE = resolve(fileURLToPath(new URL('.', import.meta.url)));
const ROOT = process.argv[2] ? resolve(HERE, process.argv[2]) : HERE;
const HOME = process.argv[2] ? '/index.html' : null;
const PORT = Number(process.env.PORT || 8765);
const ISOLATE = process.env.NO_ISOLATE ? false : true;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.simc': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' && !HOME) { res.writeHead(302, { Location: '/web/' }).end(); return; }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = normalize(join(ROOT, rel));
  if (!file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
  let st;
  try { st = statSync(file); } catch { res.writeHead(404).end('not found'); return; }
  if (!st.isFile()) { res.writeHead(404).end('not found'); return; }
  const headers = { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' };
  if (ISOLATE) { headers['Cross-Origin-Opener-Policy'] = 'same-origin'; headers['Cross-Origin-Embedder-Policy'] = 'require-corp'; }
  res.writeHead(200, headers);
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`SimC Lab dev server on http://127.0.0.1:${PORT}/ (isolation ${ISOLATE ? 'on' : 'off'})`));
