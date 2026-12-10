// POST /api/share: stores a finished run (summary plus gzipped report) and returns its short id.
import { MAX_BODY, TTL, checkReport, checkSummary, json, newId, overDailyCap, packRecord, preview } from '../../server/share.js';

export async function onRequestPost({ request, env }) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (!len) return json({ error: 'length required' }, 411);
  if (len > MAX_BODY) return json({ error: 'too big' }, 413);
  let form;
  try { form = await request.formData(); } catch { return json({ error: 'bad request' }, 400); }
  const p = checkSummary(form.get('s'));
  if (!p) return json({ error: 'bad summary' }, 400);
  let report = new Uint8Array(0);
  const h = form.get('h');
  if (h != null) {
    if (typeof h === 'string') return json({ error: 'bad report' }, 400);
    report = new Uint8Array(await h.arrayBuffer());
    if (!(await checkReport(report))) return json({ error: 'bad report' }, 400);
  }
  if (await overDailyCap(env, request)) return json({ error: 'daily limit' }, 429);
  const id = newId(), now = Date.now(), exp = now + TTL * 1000;
  const meta = Object.assign({ t: now, e: exp, h: report.byteLength }, preview(p));
  try {
    await env.SHARES.put('r:' + id, packRecord(new TextEncoder().encode(JSON.stringify(p)), report), { expirationTtl: TTL, metadata: meta });
  } catch {
    return json({ error: 'storage unavailable' }, 503);
  }
  return json({ id, exp });
}
