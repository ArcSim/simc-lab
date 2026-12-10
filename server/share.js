// Short share links: one KV record per link (key r:<id>) holding the result summary and, when the run made one,
// the gzipped simc HTML report. Record layout: "SL1\0", u32 LE summary length, summary JSON, report gzip bytes.
// The record's metadata carries the link-preview text, so a page view never reads the report.

export const ID_RE = /^[A-Za-z0-9]{8}$/;
export const TTL = 30 * 24 * 3600;
export const MAX_SUMMARY = 64 * 1024;
export const MAX_REPORT = 3 * 1024 * 1024;
export const MAX_BODY = MAX_SUMMARY + MAX_REPORT + 64 * 1024;
const MAGIC = [0x53, 0x4c, 0x31, 0x00];
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const MODES = new Set(['quick', 'advanced', 'compare']);

export const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra) });

// 62^8 ids; bytes >= 248 are dropped so every letter is equally likely.
export function newId() {
  let id = '';
  while (id.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && id.length < 8) id += ALPHA[b % 62];
  return id;
}

export function checkSummary(text) {
  if (typeof text !== 'string' || text.length > MAX_SUMMARY) return null;
  let p;
  try { p = JSON.parse(text); } catch { return null; }
  if (!p || typeof p !== 'object' || Array.isArray(p) || p.v !== 1 || !MODES.has(p.m) || !p.r || typeof p.r !== 'object') return null;
  if (p.m === 'compare') {
    if (!Array.isArray(p.a) || !Array.isArray(p.r.a) || !p.a.length || p.a.length > 12 || p.a.length !== p.r.a.length) return null;
    if (!p.a.every((a) => Array.isArray(a)) || !p.r.a.every((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1]))) return null;
  } else if (!Number.isFinite(p.r.dps)) return null;
  return p;
}

// Only the start is inflated: a simc report opens with its own doctype and title.
export async function checkReport(bytes) {
  if (!bytes.byteLength || bytes.byteLength > MAX_REPORT || bytes[0] !== 0x1f || bytes[1] !== 0x8b) return false;
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const dec = new TextDecoder();
  let head = '';
  try {
    while (head.length < 1024) {
      const { done, value } = await reader.read();
      if (done) break;
      head += dec.decode(value, { stream: true });
    }
  } catch { return false; } finally { await reader.cancel().catch(() => {}); }
  return /^<!DOCTYPE html>\s*<html>\s*<head>\s*<title>Simulationcraft Results<\/title>/i.test(head);
}

const WOWHEAD = 'https://*.wowhead.com https://*.zamimg.com';
// The stored report was uploaded by a visitor: a sandboxed origin, no forms, no network except Wowhead's tooltips.
export const REPORT_CSP = [
  'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox', "default-src 'none'", `script-src 'unsafe-inline' ${WOWHEAD}`,
  `style-src 'unsafe-inline' ${WOWHEAD}`, `img-src data: ${WOWHEAD}`, `font-src data: ${WOWHEAD}`, `connect-src ${WOWHEAD}`,
  "form-action 'none'", "frame-ancestors 'self'", "base-uri 'none'",
].join('; ');

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const clip = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
const DEFAULT_LABEL = { sb: 'Stormbringer', totemic: 'Totemic' };
const FIGHTS = { Patchwerk: 'Patchwerk', DungeonSlice: 'Dungeon slice', HecticAddCleanup: 'Hectic add cleanup' };

// KV metadata travels in an HTTP header, so the preview text is stored ASCII-only (non-ASCII and % as %XX) and
// clipped to fit the 1024-byte metadata limit once escaped.
const enc = (s) => s.replace(/[^\x20-\x24\x26-\x7e]/gu, (c) => { try { return encodeURIComponent(c); } catch { return '%EF%BF%BD'; } });
function fit(s, max) {
  let e = enc(s), n = s.length;
  while (e.length > max && n > 0) e = enc(s.slice(0, --n) + '…');
  return e;
}
export function preview(p) {
  const { ti, de } = previewText(p);
  return { ti: fit(ti, 160), de: fit(de, 640) };
}
export function readPreview(meta) {
  const dec = (s) => { try { return decodeURIComponent(String(s || '')); } catch { return String(s || ''); } };
  return { ti: dec(meta.ti), de: dec(meta.de) };
}

// Link-preview text (Discord and other embeds).
export function previewText(p) {
  const t = Number(p.t) || 1;
  const setup = [p.d === 'ptr' ? '12.2 PTR' : 'Live', FIGHTS[p.f] || 'Patchwerk', t + (t === 1 ? ' target' : ' targets')].join(' · ');
  if (p.m === 'compare') {
    const custom = new Map((Array.isArray(p.c) ? p.c : []).filter(Array.isArray).map((c) => [c[0], c[1]]));
    const names = p.n && typeof p.n === 'object' ? p.n : {};
    const rows = p.a.map((a, i) => ({ name: String(a[0] || names[a[1]] || custom.get(a[1]) || DEFAULT_LABEL[a[1]] || 'Actor ' + String.fromCharCode(65 + i)), dps: p.r.a[i][0] }))
      .sort((x, y) => y.dps - x.dps);
    const best = rows[0].dps;
    const desc = rows.slice(0, 4).map((r, i) => clip(r.name, 40) + ' ' + fmt(r.dps) + (i && best ? ' (' + ((100 * (r.dps - best)) / best).toFixed(1) + '%)' : '')).join(' · ');
    return { ti: 'SimC Lab · Compare · ' + rows.length + ' builds', de: clip(desc + ' · ' + setup, 300) };
  }
  return { ti: 'SimC Lab · ' + (p.m === 'advanced' ? 'Advanced' : 'Quick Sim') + ' · ' + fmt(p.r.dps) + ' DPS', de: clip(setup + ' · ' + fmt(Number(p.i) || 0) + ' iterations', 300) };
}

export function packRecord(summaryBytes, reportBytes) {
  const out = new Uint8Array(8 + summaryBytes.byteLength + reportBytes.byteLength);
  out.set(MAGIC, 0);
  new DataView(out.buffer).setUint32(4, summaryBytes.byteLength, true);
  out.set(summaryBytes, 8);
  out.set(reportBytes, 8 + summaryBytes.byteLength);
  return out;
}

// Reads a record as a stream: the summary from its head, then (when asked) the rest as the report body.
export async function openRecord(env, id) {
  if (!ID_RE.test(id)) return null;
  const { value, metadata } = await env.SHARES.getWithMetadata('r:' + id, { type: 'stream' });
  if (!value) return null;
  const reader = value.getReader();
  let buf = new Uint8Array(0);
  const need = async (n) => {
    while (buf.byteLength < n) {
      const { done, value: chunk } = await reader.read();
      if (done) return false;
      const next = new Uint8Array(buf.byteLength + chunk.byteLength);
      next.set(buf, 0); next.set(chunk, buf.byteLength); buf = next;
    }
    return true;
  };
  const close = () => reader.cancel().catch(() => {});
  if (!(await need(8)) || MAGIC.some((b, i) => buf[i] !== b)) { await close(); return null; }
  const len = new DataView(buf.buffer, buf.byteOffset, 8).getUint32(4, true);
  if (!(await need(8 + len))) { await close(); return null; }
  const summary = new TextDecoder().decode(buf.subarray(8, 8 + len));
  const rest = buf.slice(8 + len);
  const report = () => new ReadableStream({
    start(c) { if (rest.byteLength) c.enqueue(rest); },
    async pull(c) { const { done, value: chunk } = await reader.read(); if (done) c.close(); else c.enqueue(chunk); },
    cancel() { return reader.cancel(); },
  });
  return { summary, meta: metadata || {}, report, close };
}

// A soft per-visitor daily cap. The address is hashed, never stored.
export async function overDailyCap(env, request) {
  const cap = Number(env.SHARE_DAILY_CAP || 20);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('simc-lab:' + ip)));
  const key = 'n:' + Array.from(digest.subarray(0, 8), (b) => b.toString(16).padStart(2, '0')).join('') + ':' + new Date().toISOString().slice(0, 10);
  const n = Number(await env.SHARES.get(key)) || 0;
  if (n >= cap) return true;
  await env.SHARES.put(key, String(n + 1), { expirationTtl: 2 * 86400 });
  return false;
}
