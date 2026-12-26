'use strict';
// A newer deploy (version.json names another build) offers a reload: looked up every 5 minutes and when the tab is back.
window.NEWBUILD = {
  watch(build, home, found) {
    if (!build) return;
    let last = 0, done = false;
    const look = async () => {
      if (done || Date.now() - last < 60000) return;
      last = Date.now();
      try {
        const got = await fetch(home + 'version.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
        if (got && got.build && got.build !== build && !done) { done = true; found(); }
      } catch { /* offline: look again later */ }
    };
    setInterval(look, 300000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  },
  // The bar floats over the page, so nothing moves.
  bar(words, tip, reload, hide) {
    const el = document.createElement('div');
    el.id = 'newBuild';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:1000;display:flex;align-items:center;gap:14px;padding:8px 8px 8px 16px;'
      + 'background:#121A28;border:1px solid #5B9DF0;color:#E6EDF8;font-family:Barlow,sans-serif;font-size:15px;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.45)';
    const text = document.createElement('span');
    text.textContent = words;
    const go = document.createElement('button');
    go.textContent = 'Reload';
    go.title = tip;
    go.style.cssText = 'min-height:36px;padding:6px 18px;font-weight:600;background:#2F6FB8;border:1px solid #5B9DF0;color:#FFFFFF';
    go.onclick = reload;
    const no = document.createElement('button');
    no.textContent = '×';
    no.title = 'Not now';
    no.setAttribute('aria-label', 'Not now');
    no.style.cssText = 'min-height:36px;min-width:36px;padding:0;background:none;border:none;color:#A9B8CD;font-size:22px;line-height:1';
    no.onclick = hide;
    el.append(text, go, no);
    document.body.appendChild(el);
    return el;
  },
};
