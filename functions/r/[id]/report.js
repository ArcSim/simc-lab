// GET /r/<id>/report: the stored simc report. It was uploaded by a visitor, so it runs locked down: a sandboxed
// origin, no forms, no network except Wowhead's tooltips, and it cannot be framed by other sites.
import { REPORT_CSP, openRecord } from '../../../server/share.js';

export async function onRequestGet({ params, env }) {
  const rec = await openRecord(env, String(params.id));
  if (!rec || !(rec.meta.h > 0)) {
    if (rec) await rec.close();
    return new Response('This report has expired or was never stored.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return new Response(rec.report(), {
    encodeBody: 'manual',
    headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Content-Security-Policy': REPORT_CSP,
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'public, max-age=3600',
    },
  });
}
