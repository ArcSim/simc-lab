'use strict';
// The guide's own page: draws it, keeps the hero tree and the page in the address, and hands its builds over to SimC Lab.
(() => {
  const css = document.createElement('style');
  css.textContent = window.GUIDE.css;
  document.head.insertBefore(css, document.head.querySelector('style'));
  const TREE = { sb: 'stormbringer', tt: 'totemic' };
  // A page that is part of another one now: its old links open that one.
  const MOVED = { fights: 'fabled' };
  // Each hero tree has its own page for the Doom Winds proc.
  const own = (t, page) => (t === 'tt' && /^(dw|ad)$/.test(page) ? 'totem' : t === 'sb' && page === 'totem' ? 'dw' : page);
  // The other sides of a page's corner switch, as they stand in the address.
  const SIDES = {
    talents: { aoe: { m: 'aoe' }, class: { cls: true } }, rotation: { aoe: { m: 'aoe' } }, gear: { trinkets: { part: 'trinkets' }, 'trinkets-aoe': { part: 'trinkets', m: 'aoe' }, gems: { part: 'gems' } },
    dw: { play: { half: 2 } }, ad: { play: { half: 2 } }, keys: { dungeons: { half: 2 } },
  };
  // A box is named by its title: "Why this order" is why-this-order.
  const slug = (title) => title.textContent.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let here = { base: '', box: '' };
  // Load in Quick Sim and the full rotation are links into SimC Lab.
  const out = (tab, id) => { const [t, m] = id.split('_'); location.href = './#' + (tab === 'rotation' ? 'rotation-' : 'quick-') + TREE[t] + '-' + m; };
  const app = window.mountDC(document.getElementById('guide'), window.GUIDE.markup, window.GUIDE.make(), { out, link: (title) => { here = { base: base(), box: slug(title) }; write(); return location.href; } });
  window.__app = app;
  // #totemic, #totemic/rotation, #totemic/rotation/aoe, #totemic/fabled/why-this-order
  const read = () => {
    const [tree, name, ...rest] = decodeURIComponent(location.hash.slice(1)).split('/'), t = Object.keys(TREE).find((k) => TREE[k] === tree), page = own(t, MOVED[name] || name);
    if (!t) return;
    const known = app.pages(t).some((g) => g.pages.some((p) => p.k === page)), side = known && SIDES[page] && SIDES[page][rest[0]];
    if (side) rest.shift();
    app.setState(Object.assign({ t, page: known ? page : 'overview', m: 'st', half: 1, part: 'best', cls: false, menu: false, links: false, why: '', pin: false, tip: null, copied: '' }, side));
    if (known && rest[0]) show(rest[0]);
  };
  // A link to a box opens it, puts it at the top and marks it for a moment.
  const show = async (box) => {
    await null;   // the page draws itself first
    const title = [...document.querySelectorAll('.gpage h2, .gpage .gdft h3')].find((x) => slug(x) === box);
    if (!title) return;
    here = { base: base(), box }; write();
    const part = title.closest('.gdfight') || title.closest('.gdc'), bar = document.querySelector('.gbarw');
    if (part.dataset.open === 'false') { part.firstElementChild.click(); await null; }
    const put = () => window.scrollTo(0, window.scrollY + part.getBoundingClientRect().top - (getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0) - 10);
    put();
    const y = window.scrollY;
    document.fonts.ready.then(() => { if (Math.abs(window.scrollY - y) < 2) put(); });
    part.animate([{ boxShadow: '0 0 0 2px #3FC9F2' }, { boxShadow: '0 0 0 2px #3FC9F2', offset: 0.6 }, { boxShadow: '0 0 0 2px transparent' }], { duration: 2000 });
  };
  const base = () => {
    const s = app.state, page = own(s.t, s.page || 'overview'), side = Object.entries(SIDES[page] || {}).filter(([, v]) => Object.keys(v).every((k) => s[k] === v[k])).pop();
    return '#' + TREE[s.t] + '/' + page + (side ? '/' + side[0] : '');
  };
  // The box stays in the address until another page or side is opened.
  const write = () => {
    const b = base();
    if (b !== here.base) here = { base: b, box: '' };
    const to = here.box ? b + '/' + here.box : b === '#stormbringer/overview' ? '' : b.replace('/overview', '');
    if (to !== location.hash) history.replaceState(null, '', to || location.pathname + location.search);
  };
  const set = app.setState;
  app.setState = function (patch) { set.call(app, patch); write(); };
  read();
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); read(); });
  let bar = null;
  window.NEWBUILD.watch(document.documentElement.dataset.build, './', () => { bar = window.NEWBUILD.bar('The guide was updated.', 'Reloads this page', () => location.reload(), () => bar.remove()); });
})();
