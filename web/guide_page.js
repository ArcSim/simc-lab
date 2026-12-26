'use strict';
// The guide's own page: draws it, keeps the hero tree and the page in the address, and hands its builds over to SimC Lab.
(() => {
  const css = document.createElement('style');
  css.textContent = window.GUIDE.css;
  document.head.insertBefore(css, document.head.querySelector('style'));
  const TREE = { sb: 'stormbringer', tt: 'totemic' }, FIGHTS = ['talents', 'rotation'];
  // Load in Quick Sim and the full rotation are links into SimC Lab.
  const out = (tab, id) => { const [t, m] = id.split('_'); location.href = './#' + (tab === 'rotation' ? 'rotation-' : 'quick-') + TREE[t] + '-' + m; };
  const app = window.mountDC(document.getElementById('guide'), window.GUIDE.markup, window.GUIDE.make(), { out });
  window.__app = app;
  // #totemic, #totemic/rotation, #totemic/rotation/aoe
  const read = () => {
    const [tree, page, m] = decodeURIComponent(location.hash.slice(1)).split('/'), t = Object.keys(TREE).find((k) => TREE[k] === tree);
    if (!t) return;
    const known = app.pages(t).some((g) => g.pages.some((p) => p.k === page));
    app.setState({ t, page: known ? page : 'overview', m: m === 'aoe' ? 'aoe' : 'st', cls: false, menu: false, links: false, why: '', pin: false, tip: null, copied: '' });
  };
  const write = () => {
    const s = app.state, page = s.page || 'overview', plain = page === 'overview';
    const to = plain && s.t === 'sb' ? '' : '#' + TREE[s.t] + (plain ? '' : '/' + page) + (s.m === 'aoe' && FIGHTS.includes(page) ? '/aoe' : '');
    if (to !== location.hash) history.replaceState(null, '', to || location.pathname + location.search);
  };
  const set = app.setState;
  app.setState = function (patch) { set.call(app, patch); write(); };
  read();
  window.addEventListener('hashchange', () => { read(); window.scrollTo(0, 0); });
  let bar = null;
  window.NEWBUILD.watch(document.documentElement.dataset.build, './', () => { bar = window.NEWBUILD.bar('The guide was updated.', 'Reloads this page', () => location.reload(), () => bar.remove()); });
})();
