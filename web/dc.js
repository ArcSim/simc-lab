'use strict';
// A small runtime for the SimC Lab page template (the same markup as the design boards): {{holes}} in text and
// attributes, <sc-for list as>, <sc-if value>, on* events, value/disabled/readOnly props, and in-place DOM patching so
// inputs keep focus while typing. The component is the board's own logic class (renderVals + setState).
(function () {
  const HOLE = /\{\{\s*([\w.$]+)\s*\}\}/g;
  const WHOLE = /^\s*\{\{\s*([\w.$]+)\s*\}\}\s*$/;
  const SKIP = new Set(['hint-placeholder-val', 'hint-placeholder-count', 'hint-size']);
  const BOOL = new Set(['disabled', 'readonly', 'checked', 'selected']);
  const EVENTS = { onclick: 'click', oncontextmenu: 'contextmenu', oninput: 'input', onchange: 'change', onmouseenter: 'mouseenter', onmouseleave: 'mouseleave',
    onpointerdown: 'pointerdown', onpointermove: 'pointermove', onpointerup: 'pointerup', onpointercancel: 'pointercancel' };

  function lookup(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    const parts = path.split('.');
    let v = Object.prototype.hasOwnProperty.call(scope.alias, parts[0]) ? scope.alias[parts[0]] : scope.vals[parts[0]];
    for (let i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  const text = (raw, scope) => raw.replace(HOLE, (_, p) => { const v = lookup(scope, p); return v == null ? '' : String(v); });
  const value = (raw, scope) => { const m = raw.match(WHOLE); return m ? lookup(scope, m[1]) : text(raw, scope); };

  // A finger has no hover: phones send a made-up mouseenter after a tap and no mouseleave until something else that
  // listens to a mouse is tapped, so a tooltip stays up. Under a finger: a tap does what the element does (or opens its
  // tooltip when it does nothing else), holding opens the tooltip, and any touch or scroll closes it.
  const HOLD_MS = 450, SLOP = 10;
  const comps = [];
  let touchAt = 0, byTouch = false, press = null, tipEl = null;
  const touched = () => Date.now() - touchAt < 800;
  const closeTips = () => { let n = 0; for (const c of comps) if (c.state.tip) { c.setState({ tip: null }); n++; } return n; };
  // A link inside something with a tooltip is its own: tapping or holding it is about the link.
  function hoverEl(t) { let e = t && t.nodeType === 1 ? t : t && t.parentElement; while (e && !(e.__h && typeof e.__h.mouseenter === 'function')) e = e.matches('a[href]') ? null : e.parentElement; return e || null; }
  function openTip(p) {
    if (!document.contains(p.el) || typeof p.el.__h.mouseenter !== 'function') return;
    tipEl = p.el;
    p.el.__h.mouseenter({ type: 'mouseenter', clientX: p.x, clientY: p.y, target: p.el, currentTarget: p.el, touch: true, preventDefault() {} }, true);
  }
  const drop = () => { if (press) clearTimeout(press.timer); press = null; };
  document.addEventListener('touchstart', (e) => {
    drop(); touchAt = Date.now(); byTouch = true;
    if (e.touches.length > 1) { closeTips(); tipEl = null; return; }
    const t = e.touches[0], box = document.querySelector('[role=tooltip]'), r = box && box.getBoundingClientRect();
    const onTip = !!r && t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom;
    const was = closeTips() ? tipEl : null, el = hoverEl(e.target);
    tipEl = null;
    press = { el, x: t.clientX, y: t.clientY, was, onTip, held: false, moved: false, timer: 0 };
    if (el && !onTip) { const p = press; p.timer = setTimeout(() => { if (press === p && !p.moved) { p.held = true; openTip(p); } }, HOLD_MS); }
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (press && !press.held && Math.hypot(t.clientX - press.x, t.clientY - press.y) > SLOP) { press.moved = true; clearTimeout(press.timer); }
  }, { capture: true, passive: true });
  document.addEventListener('touchend', (e) => {
    const p = press;
    drop(); touchAt = Date.now();
    if (!p) return;
    if (p.held || p.onTip) { if (e.cancelable) e.preventDefault(); return; }
    if (!p.moved && p.el && p.el !== p.was && !p.el.closest('button, a, input, select, textarea, label')) openTip(p);
  }, { capture: true, passive: false });
  document.addEventListener('touchcancel', () => { drop(); touchAt = Date.now(); }, true);
  // Holding also asks for the browser's own menu, which is the talent tree's "take a point back".
  document.addEventListener('contextmenu', (e) => { if ((press || touched()) && hoverEl(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !touched()) byTouch = false; }, true);
  document.addEventListener('scroll', () => { if (byTouch) closeTips(); }, { capture: true, passive: true });

  function bind(el) {
    el.__bound = el.__bound || {};
    for (const type of Object.keys(el.__h)) {
      if (el.__bound[type]) continue;
      el.__bound[type] = true;
      const hover = type === 'mouseenter' || type === 'mouseleave';
      el.addEventListener(type, (ev) => { const f = el.__h[type]; if (typeof f === 'function' && !(hover && touched())) f(ev, touched()); });
    }
  }

  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push(document.createTextNode(text(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    // sc-for / sc-if arrive as <template> (the parser drops unknown tags inside <select>, but keeps <template>).
    if (tag === 'template' && node.hasAttribute('data-scfor')) {
      const list = value(node.getAttribute('list'), scope) || [];
      const as = node.getAttribute('as');
      list.forEach((item, i) => {
        const s = { vals: scope.vals, alias: Object.assign({}, scope.alias, { [as]: item, $index: i }) };
        for (const c of node.content.childNodes) build(c, s, out);
      });
      return;
    }
    if (tag === 'template' && node.hasAttribute('data-scif')) {
      if (value(node.getAttribute('value'), scope)) for (const c of node.content.childNodes) build(c, scope, out);
      return;
    }
    const el = document.createElementNS(node.namespaceURI, tag);
    el.__h = {};
    el.__props = {};
    for (const a of node.attributes) {
      const name = a.name;
      if (SKIP.has(name)) continue;
      const v = value(a.value, scope);
      if (EVENTS[name]) {
        // React's onChange fires on every keystroke for text fields; select keeps change.
        const type = name === 'onchange' && tag !== 'select' ? 'input' : EVENTS[name];
        if (typeof v === 'function') el.__h[type] = v;
        continue;
      }
      if (name === 'value' && (tag === 'input' || tag === 'textarea' || tag === 'select')) { el.__props.value = v == null ? '' : String(v); continue; }
      if (BOOL.has(name)) { if (v !== false && v != null && v !== 'false') el.setAttribute(name, ''); continue; }
      if (v === false || v == null) continue;
      el.setAttribute(name, String(v));
    }
    const kids = [];
    for (const c of node.childNodes) build(c, scope, kids);
    for (const k of kids) el.appendChild(k);
    if ('value' in el.__props) el.value = el.__props.value;
    if (el.__h.mouseenter) el.setAttribute('data-tip', '');
    bind(el);
    out.push(el);
  }

  function patchEl(o, n) {
    for (const a of Array.from(o.attributes)) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
    for (const a of Array.from(n.attributes)) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
    if (o.localName === 'button' || o.localName === 'input' || o.localName === 'select' || o.localName === 'textarea') o.disabled = n.hasAttribute('disabled');
    o.__h = n.__h;
    bind(o);
    // data-keep: another component renders inside (the fight timeline); leave its children alone.
    if (!o.hasAttribute('data-keep')) patchChildren(o, Array.from(n.childNodes));
    if ('value' in n.__props && o.value !== n.__props.value) o.value = n.__props.value;
  }
  function patchChildren(parent, fresh) {
    const old = Array.from(parent.childNodes);
    for (let i = 0; i < fresh.length; i++) {
      const n = fresh[i], o = old[i];
      if (!o) { parent.appendChild(n); continue; }
      const same = o.nodeType === n.nodeType && (o.nodeType === 3 || (o.localName === n.localName && o.namespaceURI === n.namespaceURI));
      if (!same) { parent.replaceChild(n, o); continue; }
      if (o.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; } else patchEl(o, n);
    }
    for (let i = old.length - 1; i >= fresh.length; i--) parent.removeChild(old[i]);
  }

  window.DCLogic = class DCLogic { constructor() { this.state = {}; } };
  window.mountDC = function (root, markup, Component, props) {
    const html = markup.replace(/<sc-for\b/g, '<template data-scfor').replace(/<\/sc-for>/g, '</template>')
      .replace(/<sc-if\b/g, '<template data-scif').replace(/<\/sc-if>/g, '</template>');
    const doc = new DOMParser().parseFromString('<!doctype html><html><body>' + html + '</body></html>', 'text/html');
    const tpl = doc.body;
    const comp = new Component();
    comp.props = props || {};
    comps.push(comp);
    let queued = false;
    const render = () => {
      queued = false;
      const out = [];
      const vals = comp.renderVals();
      for (const c of tpl.childNodes) build(c, { vals, alias: {} }, out);
      patchChildren(root, out);
    };
    const schedule = () => { if (!queued) { queued = true; queueMicrotask(render); } };
    comp.setState = function (patch) { this.state = Object.assign({}, this.state, typeof patch === 'function' ? patch(this.state) : patch); schedule(); };
    comp.forceUpdate = schedule;
    render();
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
    return comp;
  };
})();
