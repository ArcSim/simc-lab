// GET /api/r/<id>: the stored summary, whether a report is stored, and when the link expires.
import { json, openRecord } from '../../../server/share.js';

export async function onRequestGet({ params, env }) {
  const rec = await openRecord(env, String(params.id));
  if (!rec) return json({ error: 'not found' }, 404);
  await rec.close();
  return new Response('{"p":' + rec.summary + ',"h":' + (rec.meta.h > 0) + ',"exp":' + (Number(rec.meta.e) || 0) + '}', {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}
