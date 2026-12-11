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
    onpointerdown: 'pointerdown', onpointermove: 'pointermove', onpointerup: 'pointerup' };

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

  function bind(el) {
    el.__bound = el.__bound || {};
    for (const type of Object.keys(el.__h)) {
      if (el.__bound[type]) continue;
      el.__bound[type] = true;
      el.addEventListener(type, (ev) => { const f = el.__h[type]; if (typeof f === 'function') f(ev); });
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
