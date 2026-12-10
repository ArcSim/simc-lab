// GET /r/<id>: the page itself, with link-preview tags for embeds. The page then loads the result from /api/r/<id>.
import { ID_RE, readPreview } from '../../server/share.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function onRequestGet({ request, params, env }) {
  const page = await env.ASSETS.fetch(new URL('/', request.url));
  const headers = new Headers(page.headers);
  // Responses from Functions skip _headers, and threads need cross-origin isolation.
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('Cache-Control', 'no-store');
  const id = String(params.id);
  let meta = null;
  if (ID_RE.test(id)) {
    const { value, metadata } = await env.SHARES.getWithMetadata('r:' + id, { type: 'stream' });
    if (value) { await value.cancel().catch(() => {}); meta = metadata; }
  }
  const res = new Response(page.body, { status: page.status, headers });
  if (!meta || !meta.ti) return res;
  const { ti, de } = readPreview(meta);
  const tags = [['og:site_name', 'SimC Lab'], ['og:title', ti], ['og:description', de], ['og:url', new URL(request.url).origin + '/r/' + id]]
    .map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).join('') + '<meta name="theme-color" content="#5B9DF0">';
  return new HTMLRewriter().on('head', { element(el) { el.append(tags, { html: true }); } }).transform(res);
}
