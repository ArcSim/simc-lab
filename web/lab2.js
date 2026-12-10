'use strict';
// SimC Lab page: the board's own component (web/board.js, from Lab2.dc.html) fed by real simc runs.
// Quick Sim = one sim of the character with the switches on. Compare = every actor written out in full,
// single_actor_batch=1. Talent strings use simc's export format (every Shaman node sorted by id).
// Share links: the hosted site stores the run (summary plus gzipped report) and hands back /r/<id>; where that
// fails (the dev page, storage full), the link carries the setup and the result in the URL hash instead.

const WASM_DIR = document.documentElement.dataset.wasm || 'wasm';
const RAW = document.documentElement.dataset.raw === '1' ? '&raw=1' : '';
let SIMC = document.documentElement.dataset.simc || '';
const THREADS = Math.max(1, Math.min(navigator.hardwareConcurrency || 4, 36));
const DEFAULTS = { sb: 'profiles/MID2_Shaman_Enhancement.simc', totemic: 'profiles/MID2_Shaman_Enhancement_Totemic.simc' };
const DW_OFF = ['shaman.asc_dw_rise=0', 'shaman.asc_dw_proc_duration=10'], AD_OFF = ['shaman.ad_122=0'];
// 12.2 tier set: Season 3 pieces take the place of the Season 2 set (five tier slots, the two sets never stack).
// Season 3 2pc leaves room for Season 2 2pc; Season 3 4pc leaves none.
const TIER_LINES = { 2: ['set_bonus=midnight_season_2_4pc=0', 'set_bonus=midnight_season_3_2pc=1'],
  4: ['set_bonus=midnight_season_2_2pc=0', 'set_bonus=midnight_season_2_4pc=0', 'set_bonus=midnight_season_3_2pc=1', 'set_bonus=midnight_season_3_4pc=1'] };
const tierOf = (x) => (Number(x) === 2 || Number(x) === 4 ? Number(x) : 0);
const FIGHTS = { Patchwerk: 'Patchwerk', DungeonSlice: 'Dungeon slice', HecticAddCleanup: 'Hectic add cleanup' };
const SLOTS = [['head', 'Head'], ['neck', 'Neck'], ['shoulders', 'Shoulders'], ['back', 'Back'], ['chest', 'Chest'], ['wrists', 'Wrists'],
  ['hands', 'Hands'], ['waist', 'Waist'], ['legs', 'Legs'], ['feet', 'Feet'], ['finger1', 'Ring'], ['finger2', 'Ring'],
  ['trinket1', 'Trinket'], ['trinket2', 'Trinket'], ['main_hand', 'Main hand'], ['off_hand', 'Off hand']];
const SMALL = new Set(['of', 'the', 'a', 'an', 'and', 'in', 'on']);
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pretty = (s) => s.split('_').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const SEG_ON = 'background: #1A3253; border: 1px solid #5B9DF0; color: #E6EDF8; padding: 6px 12px; min-height: 36px';
const SEG_OFF = 'background: #1A2539; border: 1px solid #2D3D5C; color: #A9B8CD; padding: 6px 12px; min-height: 36px';

function runSim(profileText, args, outputs, onProgress) {
  return new Promise((resolve) => {
    const w = new Worker(`sim_worker.js?wasm=${encodeURIComponent(WASM_DIR)}${RAW}`);
    w.onmessage = (ev) => { const m = ev.data; if (m.type === 'progress') { if (onProgress) onProgress(m); return; } w.terminate(); resolve(m); };
    w.onerror = (e) => { w.terminate(); resolve({ rc: 'worker error: ' + (e.message || e), files: {}, stderr: [] }); };
    w.postMessage({ id: 1, profileText, args, outputs });
  });
}
const errorsOf = (r) => (r.stderr || []).filter((l) => /error|unknown option|could not|invalid/i.test(l) && !/^Trivial/.test(l));

function abilities(p, top = 8) {
  const MELEE_ROW = { main_hand: 'Melee (main hand)', off_hand: 'Melee (off hand)', offhand: 'Melee (off hand)' };
  const out = new Map(), ids = new Map();
  const add = (k, v, id) => { out.set(k, (out.get(k) || 0) + v); if (!ids.has(k)) ids.set(k, id); };
  // A parent action (Stormstrike, Thorim's Invocation) often deals nothing itself: its hits are child rows, grouped under it as in simc's own report.
  // A pet's portion_aps is per second of the pet's own uptime; its share of the owner's damage is portion_amount.
  const total = (p.collected_data && p.collected_data.dps && p.collected_data.dps.mean) || 0;
  const own = (s, pet) => (s.type !== 'damage' ? 0 : pet ? (s.portion_amount || 0) * total : s.portion_aps ? s.portion_aps.mean : 0);
  const dps = (s, pet) => own(s, pet) + (s.children || []).reduce((a, c) => a + dps(c, pet), 0);
  // simc names the shaman's auto attacks "Main Hand" and "Off-Hand" (main_hand, offhand); neither is a spell.
  for (const s of p.stats || []) { const v = dps(s); if (v > 0) add(s.spell_name || MELEE_ROW[s.name] || pretty(s.name), v, MELEE_ROW[s.name] ? 6603 : s.id); }
  for (const [pet, stats] of Object.entries(p.stats_pets || {})) {
    const dmg = stats.map((s) => [s, dps(s, true)]).filter(([, v]) => v > 0);
    const best = dmg.reduce((a, b) => (!a || b[1] > a[1] ? b : a), null);
    // A pet's own melee carries no spell id (0, 1, 2): a Feral Spirit wolf shows Feral Spirit, other pets Auto Attack.
    const pid = best && best[0].id;
    const id = pid > 2 ? pid : /wolf/.test(pet) ? 469314 : 6603;
    for (const [, v] of dmg) add(pretty(pet) + ' (pet)', v, id);
  }
  return [...out.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, v]) => [k, v, ids.get(k) || 0]);
}
const actorName = (s, fallback) => (String(s || '').replace(/["\r\n]/g, '').trim() || fallback);
const round1 = (x) => Math.round(x * 10) / 10;
// The character a profile's class line names: a link without the simmed name shows the one its Advanced input sets.
const CLASS_LINE = /^[ \t]*(?:warrior|paladin|hunter|rogue|priest|death_?knight|shaman|mage|warlock|monk|druid|demon_?hunter|evoker)[ \t]*=[ \t]*(?:"([^"\r\n]*)"|([^\s#]+))/m;
const nameIn = (text) => { const m = CLASS_LINE.exec(String(text || '')); return m ? (m[1] ?? m[2]).trim() : ''; };
// simc ignores comment lines; dropping them keeps a pasted /simc string (bag items are comments) short in a link.
const stripProfile = (t) => String(t || '').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')).join('\n');

async function pack(obj) {
  const z = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(z).arrayBuffer());
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpack(code) {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const z = new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(z).text());
}
async function gzip(text) {
  return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
}
// A stored link opens at <home>r/<id>; home is where the page itself lives.
const STORED = location.pathname.match(/^(.*\/)r\/([A-Za-z0-9]{8})\/?$/);
const HOME = STORED ? STORED[1] : location.pathname.replace(/[^/]*$/, '');
// Links come from other people: every field is coerced to what the page expects before it reaches the state.
function clean(p) {
  if (!p || typeof p !== 'object' || p.v !== 1 || !p.r || typeof p.r !== 'object') return null;
  const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  const str = (x, n) => String(x == null ? '' : x).slice(0, n);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const m = ['quick', 'advanced', 'compare'].includes(p.m) ? p.m : 'quick';
  const r = p.r;
  const out = { v: 1, m, d: p.d === 'ptr' ? 'ptr' : 'live', t: Math.min(20, Math.max(1, Math.round(num(p.t)) || 1)), i: num(p.i) === 1000 ? 1000 : 10000,
    f: FIGHTS[p.f] ? p.f : 'Patchwerk', dw: p.dw ? 1 : 0, ad: p.ad ? 1 : 0, p: str(p.p, 60000), x: p.x == null ? null : str(p.x, 60000), at: num(p.at), e: str(p.e, 80),
    a: arr(p.a).slice(0, 12).map((a) => [str(arr(a)[0], 60), str(arr(a)[1], 40), arr(a)[2] ? 1 : 0, arr(a)[3] ? 1 : 0, tierOf(arr(a)[4])]), tr: tierOf(p.tr),
    c: arr(p.c).slice(0, 12).map((c) => [str(arr(c)[0], 40), str(arr(c)[1], 80), str(arr(c)[2], 400)]),
    n: Object.fromEntries(Object.entries(p.n && typeof p.n === 'object' ? p.n : {}).slice(0, 24).map(([k, v]) => [str(k, 40), str(v, 80)])) };
  const base = { s: num(r.s), lv: num(r.lv), rc: str(r.rc, 30) };
  if (m === 'compare') out.r = Object.assign({ a: arr(r.a).slice(0, 12).map((x) => [num(arr(x)[0]), num(arr(x)[1])]), l: arr(r.l).slice(0, 8).map((l) => str(l, 300)) }, base);
  else out.r = Object.assign({ nm: str(r.nm, 60), dps: num(r.dps), err: num(r.err), ab: arr(r.ab).slice(0, 12).map((x) => [str(arr(x)[0], 80), num(arr(x)[1]), num(arr(x)[2])]) }, base);
  if (m === 'compare' && (!out.a.length || out.a.length !== out.r.a.length)) return null;
  return out;
}
// Starts the clipboard write inside the click, with the link still on its way (Safari and Firefox need that).
function copyWhenReady(urlP) {
  const plain = () => urlP.then((u) => navigator.clipboard.writeText(u));
  try {
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write)
      return navigator.clipboard.write([new ClipboardItem({ 'text/plain': urlP.then((u) => new Blob([u], { type: 'text/plain' })) })]).catch(plain).catch(() => {});
  } catch { /* fall through */ }
  return plain().catch(() => { /* the address bar holds the link too */ });
}

(async () => {
  // The dev page reads the engine commit next to the wasm; the deploy copy carries it on <html data-simc>.
  if (!SIMC) SIMC = await fetch(WASM_DIR + '/SIMC_COMMIT').then((r) => (r.ok ? r.text() : '')).then((t) => (t ? 'arc-dw-rise ' + t.trim().slice(0, 9) + ' (dev)' : 'dev build')).catch(() => 'dev build');
  const T = await (await fetch('data/enh_tree.json')).json();
  T.commit = SIMC.replace(/^arc-dw-rise /, '');
  const P = { char: {}, text: {} };
  // Real icons (extracted from the game install) and tooltips (resolved from simc's 12.2 data).
  const [icons, tips] = await Promise.all([fetch('data/icons.json').then((r) => r.json()), fetch('data/tooltips.json').then((r) => r.json())]);
  const files = {};
  for (const fd of new Set([...Object.values(icons.spell), ...Object.values(icons.entry)])) files[fd] = 'icons/' + fd + '.jpg';
  const lib = window.makeBoard(T, P, { files, spell: icons.spell, entry: icons.entry, tips });
  const { BY_ID, maxRank } = lib;

  function decode(str) {
    const bits = [];
    for (const ch of str.trim()) { const v = B64.indexOf(ch); if (v < 0) return null; for (let i = 0; i < 6; i++) bits.push((v >> i) & 1); }
    let pos = 0;
    const take = (n) => { let v = 0; for (let i = 0; i < n; i++) v |= (bits[pos + i] || 0) << i; pos += n; return v; };
    take(8); const spec = take(16); take(128);
    if (spec !== 263) return null;
    const out = {};
    for (const id of T.order) {
      if (pos >= bits.length) break;
      if (!take(1)) continue;
      if (!take(1)) { if (BY_ID[id]) out[id] = { rank: 1, choice: 0, granted: true }; continue; }
      const partial = take(1), rank = partial ? take(6) : null, choice = take(1) ? take(2) : 0;
      const n = BY_ID[id];
      if (n) out[id] = { rank: rank === null ? maxRank(n, choice) : rank, choice, granted: false };
    }
    return out;
  }

  class Page extends lib.Component {
    state = Object.assign({}, this.state, { profile: 'sb', profileText: '', advText: null, checking: false, charErr: '', iters: 10000, fight: 'Patchwerk',
      qres: null, cres: null, html: '', input: '', error: '', copied: false, pasteTalents: '', progress: 'Starting', importTalents: '', hero: '',
      shared: false, ranAt: 0, linkCopied: false, sharing: false, storedId: '', storedReport: false, tier: 0, tierPc: 4 });
    // The 12.2 tier set card (board M): off until the player turns it on; Compare actors start without it.
    tierStyle() { return 'switch'; }
    actors() { return this.state.actors || lib.DEFAULT_ACTORS.map((a) => Object.assign({ tier: 0 }, a)); }
    componentDidMount() {
      fetch(DEFAULTS.totemic).then((r) => r.text()).then((t) => { P.text.totemic = t.split('\n'); });
      const m = location.hash.match(/^#s=([\w-]+)$/);
      if (STORED) this.loadStored(STORED[2]);
      else if (m) this.loadShared(m[1]);
      else this.loadDefault('sb');
    }
    // A stored link: the result and, when there is one, the full report live on the site.
    async loadStored(id) {
      let got = null;
      try { got = await fetch(HOME + 'api/r/' + id).then((r) => (r.ok ? r.json() : null)); } catch { got = null; }
      const p = got && clean(got.p);
      if (!p) { await this.loadDefault('sb'); this.setState({ error: 'This share link has expired or does not exist.' }); return; }
      await this.showShared(p, { storedId: id, storedReport: !!got.h });
    }
    // A hash link carries the result itself (no full report: rerun for that).
    async loadShared(code) {
      let p = null;
      try { p = clean(await unpack(code)); } catch { p = null; }
      if (!p) { this.loadDefault('sb'); return; }
      await this.showShared(p, {});
    }
    // Restore the setup, read the profile, then show the result the link carries.
    async showShared(p, stored) {
      const custom = (p.c || []).map(([id, label, str]) => ({ id, label, taken: decode(str) })).filter((b) => b.taken);
      const actors = (p.a || []).map(([name, build, dw, ad, tier]) => ({ name, build, dw: !!dw, ad: !!ad, tier: tier || 0 }));
      this.setState({ mode: p.m, data: p.d, targets: p.t, iters: p.i, fight: p.f, dw: !!p.dw, ad: !!p.ad, tier: p.tr || 0, custom, names: p.n || {}, actors: actors.length ? actors : null });
      let text = String(p.p || '');
      if (DEFAULTS[p.p]) { text = await (await fetch(DEFAULTS[p.p])).text(); P.text[p.p] = text.split('\n'); }
      this.setState({ profile: DEFAULTS[p.p] ? p.p : 'paste', profileText: text, advText: p.x ?? null });
      await this.check(text);
      if (!p.r) return;
      const { ran, input } = this.buildRun();
      const r = p.r, base = { logs: r.l || [], seconds: r.s, iterations: p.i, level: r.lv, race: r.rc };
      const res = p.m === 'compare' ? { cres: Object.assign({ actors: r.a.map(([dps, err]) => ({ name: '', label: '', dps, err, sd: 0 })) }, base) }
        : { qres: Object.assign({ name: r.nm || (p.m === 'advanced' ? nameIn(p.x) : ''), dps: r.dps, err: r.err, abilities: r.ab || [] }, base) };
      this.setState(Object.assign({ screen: 'result', ran, html: '', input, shared: true, ranAt: p.at || 0, linkEngine: p.e || '', storedId: '', storedReport: false }, stored, res));
    }
    // Copy share link: store the run and copy /r/<id>; without the store (dev page, limit reached) copy a hash link.
    shareLink() {
      const s = this.state;
      if (!s.ran || !(s.qres || s.cres) || s.sharing) return;
      const urlP = this.makeLink();
      copyWhenReady(urlP);
      this.setState({ sharing: true });
      urlP.then((url) => {
        // A run started while the link was on its way: the link belongs to the old result, so leave the page alone.
        if (!this.sameResult(s)) { this.setState({ sharing: false }); return; }
        history.replaceState(null, '', url);
        this.setState({ sharing: false, linkCopied: true });
        setTimeout(() => this.setState({ linkCopied: false }), 1500);
      });
    }
    sameResult(s) { return this.state.screen === 'result' && this.state.qres === s.qres && this.state.cres === s.cres; }
    async makeLink() {
      const s = this.state, here = location.origin + HOME;
      if (s.storedId) return here + 'r/' + s.storedId;
      const p = this.payload();
      try {
        const fd = new FormData();
        fd.append('s', JSON.stringify(p));
        if (s.html) fd.append('h', await gzip(s.html), 'report.html.gz');
        const res = await fetch(HOME + 'api/share', { method: 'POST', body: fd });
        const got = res.ok ? await res.json() : null;
        if (got && /^[A-Za-z0-9]{8}$/.test(got.id)) {
          if (this.sameResult(s)) this.setState({ storedId: got.id, storedReport: !!s.html });
          return here + 'r/' + got.id;
        }
      } catch { /* fall back to a hash link */ }
      return here + '#s=' + (await pack(p));
    }
    payload() {
      const s = this.state, ran = s.ran;
      const ids = new Set(ran.actors.map((a) => a.build));
      const p = { v: 1, m: ran.mode, d: ran.data, t: ran.targets, i: ran.iters, f: ran.fight, dw: ran.dw ? 1 : 0, ad: ran.ad ? 1 : 0,
        p: DEFAULTS[s.profile] ? s.profile : stripProfile(s.profileText), at: s.ranAt || Date.now(), e: (s.shared && s.linkEngine) || SIMC };
      if (ran.mode === 'advanced' && s.advText != null) p.x = stripProfile(s.advText);
      if (ran.mode !== 'compare' && ran.tier) p.tr = ran.tier;
      if (ran.mode === 'compare') {
        p.a = ran.actors.map((a) => [a.name || '', a.build, a.dw ? 1 : 0, a.ad ? 1 : 0, a.tier || 0]);
        p.c = this.state.custom.filter((b) => ids.has(b.id)).map((b) => [b.id, b.label, lib.encode(b.taken)]);
        p.n = s.names || {};
        p.r = { a: s.cres.actors.map((a) => [round1(a.dps), round1(a.err)]), s: round1(s.cres.seconds), lv: s.cres.level, rc: s.cres.race,
          l: (s.cres.logs || []).slice(0, 8).map((l) => String(l).slice(0, 300)) };
      } else {
        const q = s.qres;
        p.r = { nm: String(q.name || '').slice(0, 60), dps: round1(q.dps), err: round1(q.err), ab: q.abilities.map(([n, d, id]) => [n, Math.round(d), id]), s: round1(q.seconds), lv: q.level, rc: q.race };
      }
      return p;
    }
    profileKey() { return 'cur'; }
    quickResult() { return this.state.qres; }
    compareResult() { return this.state.cres; }
    compareMatches() { return true; }
    builds() {
      const nm = this.state.names || {};
      const imp = this.state.importTalents && decode(this.state.importTalents);
      const list = [];
      if (imp) list.push({ id: 'sb', label: nm.sb || (this.state.hero || 'Your build') + ' (your import)', taken: imp });
      list.push({ id: 'totemic', label: nm.totemic || 'Totemic (default build)', taken: T.builds.totemic });
      if (!imp) list.unshift({ id: 'sb', label: nm.sb || 'Stormbringer (default build)', taken: T.builds.sb });
      return list.concat(this.state.custom.map((b) => Object.assign({}, b, { label: nm[b.id] || b.label })));
    }
    tree() { return this.state.tree || { taken: lib.cloneTaken(this.builds()[0].taken), start: 'sb', name: 'Copy of ' + this.builds()[0].label }; }
    async loadDefault(id) {
      const text = await (await fetch(DEFAULTS[id])).text();
      P.text[id] = text.split('\n');
      this.setState({ profile: id, profileText: text, advText: null });
      this.check(text);
    }
    edit(text) {
      this.setState({ profile: 'paste', profileText: text, advText: null });
      clearTimeout(this.checkTimer);
      this.checkTimer = setTimeout(() => this.check(text), 700);
    }
    async check(text) {
      const seq = (this.checkSeq = (this.checkSeq || 0) + 1);
      this.setState({ checking: true, charErr: '' });
      const args = [...(this.state.data === 'ptr' ? ['ptr=1'] : []), '@profile', 'iterations=1', 'threads=1', 'json2=/check.json'];
      const r = await runSim(text, args, ['/check.json']);
      if (seq !== this.checkSeq) return;
      try {
        const p = JSON.parse(r.files['/check.json']).sim.players[0];
        const gear = SLOTS.filter(([slot]) => p.gear && p.gear[slot]).map(([slot, label]) => ({ slot: label, name: pretty(p.gear[slot].name), ilvl: p.gear[slot].ilevel }));
        const names = new Set((p.stats || []).map((s) => s.name));
        const hero = names.has('tempest') ? 'Stormbringer' : names.has('surging_totem') ? 'Totemic' : '';
        const ch = { name: p.name, ilvl: gear.length ? (gear.reduce((a, g) => a + g.ilvl, 0) / gear.length).toFixed(1) : '', gear,
          line: [p.specialization, p.race.charAt(0).toUpperCase() + p.race.slice(1), 'Level ' + p.level, hero].filter(Boolean).join(' · '), level: p.level, race: p.race };
        P.char.cur = P.char.sb = ch;
        this.setState({ checking: false, charErr: '', importTalents: p.talents || '', hero });
      } catch (e) {
        P.char.cur = P.char.sb = { name: '', line: '', ilvl: '', gear: [] };
        this.setState({ checking: false, charErr: errorsOf(r).slice(-3).join(' ') || 'SimC could not read this profile.' });
      }
    }
    // One sim (Quick, Advanced) or one sim with every actor (Compare), built from the current setup.
    buildRun() {
      const s = this.state, mode = this.mode(), ptr = s.data === 'ptr';
      const actors = this.actors();
      const ran = { mode, profile: s.profile, data: s.data, targets: s.targets, dw: s.dw, ad: s.ad, tier: ptr ? tierOf(s.tier) : 0, actors, iters: s.iters, fight: s.fight };
      // The switches and the tier set exist on 12.2 data only (live simc rejects the Season 3 set_bonus lines).
      const off = (dw, ad, tier) => (ptr ? [...(dw ? [] : DW_OFF), ...(ad ? [] : AD_OFF), ...(TIER_LINES[tierOf(tier)] || [])] : []);
      let text;
      const common = [`iterations=${s.iters}`, `threads=${THREADS}`, 'deterministic=1', 'seed=41000', `desired_targets=${s.targets}`, `fight_style=${s.fight}`];
      if (mode === 'compare') {
        const builds = this.builds(), used = new Set();
        const block = (a, i, name) => {
          let n = actorName(name, 'Actor_' + String.fromCharCode(65 + i)), k = 2;
          while (used.has(n)) n = actorName(name) + ' ' + k++;
          used.add(n);
          const b = builds.find((x) => x.id === a.build) || builds[0];
          return s.profileText.replace(/^(\w+)="[^"]*"/m, `$1="${n}"`) + '\n' + [`talents=${lib.encode(b.taken)}`, ...off(a.dw, a.ad, a.tier)].join('\n');
        };
        text = actors.map((a, i) => block(a, i, a.name)).join('\n\n') + '\n';
        common.push('single_actor_batch=1');
      } else {
        text = (mode === 'advanced' ? (s.advText ?? s.profileText) : s.profileText).trimEnd() + '\n' + off(s.dw, s.ad, s.tier).join('\n') + '\n';
      }
      const args = [...(ptr ? ['ptr=1'] : []), '@profile', ...common, 'json2=/out.json', 'html=/report.html'];
      const input = (ptr ? 'ptr=1\n' : '') + text + '\n' + common.join('\n') + '\n';
      return { ran, text, args, input };
    }
    async run() {
      const s = this.state, mode = this.mode();
      if (!P.char.cur || !P.char.cur.name) return;
      const { ran, text, args, input } = this.buildRun();
      // A new run replaces whatever share link is in the address bar.
      if (location.hash || location.pathname !== HOME) history.replaceState(null, '', HOME + location.search);
      clearInterval(this.timer);
      this.setState({ screen: 'running', pct: 0, ran, error: '', qres: null, cres: null, shared: false, storedId: '', storedReport: false, progress: mode === 'compare' ? 'Simming ' + ran.actors.length + ' actors' : 'Simming your character' });
      const t0 = performance.now();
      let best = 0;
      const r = await runSim(text, args, ['/out.json', '/report.html'], (m) => {
        const pct = 100 * Math.min(1, ((m.set || 1) - 1 + m.it / m.its) / (m.sets || 1));
        if (pct > best) { best = pct; this.setState({ pct: Math.round(pct) }); }
      });
      const seconds = (performance.now() - t0) / 1000;
      let j;
      try { j = JSON.parse(r.files['/out.json']); } catch { j = null; }
      if (!j) { this.setState({ screen: 'setup', error: 'The sim did not finish: ' + (errorsOf(r).slice(-2).join(' ') || r.rc) }); return; }
      const ps = j.sim.players;
      const common2 = { logs: (j.logs || []).map((l) => l.message), seconds, iterations: s.iters, level: ps[0].level, race: ps[0].race.charAt(0).toUpperCase() + ps[0].race.slice(1) };
      if (mode === 'compare') {
        const cres = Object.assign({ actors: ps.map((p) => ({ name: p.name, label: p.name, dps: p.collected_data.dps.mean, err: p.collected_data.dps.mean_std_dev, sd: p.collected_data.dps.std_dev })) }, common2);
        this.setState({ screen: 'result', cres, html: r.files['/report.html'] || '', input, ranAt: Date.now() });
      } else {
        const d = ps[0].collected_data.dps;
        this.setState({ screen: 'result', qres: Object.assign({ name: ps[0].name, dps: d.mean, err: d.mean_std_dev, abilities: abilities(ps[0]) }, common2), html: r.files['/report.html'] || '', input, ranAt: Date.now() });
      }
    }
    renderVals() {
      const v = super.renderVals();
      const s = this.state, ran = s.ran || {}, mode = this.mode();
      const ptr = s.data === 'ptr';
      v.sourceHref = 'https://github.com/ArcSim/simc-lab'; v.engineHref = 'https://github.com/ArcSim/simc/tree/arc-dw-rise';
      v.discordHref = 'https://discord.gg/yMZmnFjUTd';
      v.importText = s.profileText;
      v.importReadOnly = false;
      v.importEdit = (ev) => this.edit(ev.target.value);
      v.profSeg = [['sb', 'Stormbringer'], ['totemic', 'Totemic']].map(([id, label]) => ({ label, on: s.profile === id, style: s.profile === id ? SEG_ON : SEG_OFF, pick: () => this.loadDefault(id) }));
      if (s.checking && !(P.char.cur && P.char.cur.name)) v.char = { name: 'Reading the profile...', line: '', ilvl: '', gear: [] };
      if (s.charErr) v.char = { name: 'SimC could not read this profile', line: s.charErr, ilvl: '', gear: [] };
      // The result names the character that was simmed (an Advanced input can rename it), not the profile's.
      if (s.screen === 'result' && s.qres && s.qres.name) v.char = Object.assign({}, v.char, { name: s.qres.name });
      v.editorEditable = true; v.editorStatic = false;
      v.editorText = s.advText ?? s.profileText;
      v.editorEdit = (ev) => this.setState({ advText: ev.target.value });
      v.fightStatic = false; v.fightPick = true; v.fight = s.fight;
      v.pickFight = (ev) => this.setState({ fight: ev.target.value });
      v.iterSeg = [[1000, '1,000'], [10000, '10,000']].map(([n, label]) => ({ label, on: s.iters === n, style: s.iters === n ? SEG_ON : SEG_OFF, pick: () => this.setState({ iters: n }) }));
      v.runDisabled = s.checking || !(P.char.cur && P.char.cur.name);
      if (s.error) v.simLine = s.error;
      v.progressText = s.progress; v.progressSub = fmt(s.iters) + ' iterations, all CPU cores';
      const engine = (s.shared && s.linkEngine) || SIMC;
      const meta = [ran.data === 'ptr' ? '12.2 PTR data' : 'Live data', FIGHTS[ran.fight] || 'Patchwerk', ran.targets + (ran.targets === 1 ? ' target' : ' targets'), fmt(ran.iters || s.iters) + ' iterations', 'simc ' + engine];
      v.resultMeta = meta.join(' · ');
      const res = s.qres || s.cres;
      const mins = (x) => Math.floor(x / 60) + ':' + String(Math.round(x % 60)).padStart(2, '0');
      v.details = [['Game data', ran.data === 'ptr' ? '12.2 PTR' : 'Live 12.1.7'], ['Fight style', FIGHTS[ran.fight] || 'Patchwerk'], ['Fight length', '5 min, varies 20%'],
        ['Targets', String(ran.targets)], ['Iterations', fmt(ran.iters || s.iters)], ['Processing time', res ? mins(res.seconds) : '-'], ['Engine', 'simc ' + engine]].map(([k, val]) => ({ k, v: val }));
      if (s.cres) {
        const c = s.cres.actors[0];
        v.fightLine = (ran.fight === 'Patchwerk' ? '5 minutes' : FIGHTS[ran.fight]) + ' · ' + (ran.targets === 1 ? '1 boss target' : ran.targets + ' targets');
        const when = s.shared && s.ranAt ? new Date(s.ranAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'just now';
        v.cmpDetails = [['Sim run', when], ['Margin of error', '~' + fmt(1.96 * c.err) + ' DPS (' + (196 * c.err / c.dps).toFixed(2) + '%)'], ['Iterations', fmt(ran.iters)],
          ['Processing time', mins(s.cres.seconds)], ['Game data', ran.data === 'ptr' ? '12.2 PTR' : 'Live 12.1.7'], ['Engine', 'simc ' + engine]].map(([k, val]) => ({ k, v: val }));
      }
      v.hasReport = !!s.html || s.storedReport;
      v.share = () => this.shareLink();
      v.shareLabel = s.sharing ? 'Making link...' : s.linkCopied ? 'Link copied' : 'Copy share link';
      v.openReport = (ev) => {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (s.html) window.open(URL.createObjectURL(new Blob([s.html], { type: 'text/html' })), '_blank');
        else if (s.storedId && s.storedReport) window.open(HOME + 'r/' + s.storedId + '/report', '_blank', 'noopener');
      };
      v.copyInput = () => { if (!s.input) return; navigator.clipboard.writeText(s.input); this.setState({ copied: true }); setTimeout(() => this.setState({ copied: false }), 1500); };
      v.copyLabel = s.copied ? 'Copied' : 'Copy SimC input';
      const builds = this.builds();
      const tr = this.tree();
      v.startSeg = builds.map((b) => ({ label: 'Copy of ' + b.label, on: tr.start === b.id, style: tr.start === b.id ? SEG_ON : SEG_OFF,
        pick: () => this.setState({ tree: { taken: lib.cloneTaken(b.taken), start: b.id, name: 'Copy of ' + b.label }, focus: null, msg: '' }) }))
        .concat([{ label: 'Blank', on: tr.start === 'blank', style: tr.start === 'blank' ? SEG_ON : SEG_OFF, pick: () => this.setState({ tree: { taken: lib.blankTaken(lib.heroSubOf(tr.taken) || 55), start: 'blank', name: 'New build' }, focus: null, msg: '' }) }]);
      v.pasteTalents = s.pasteTalents;
      v.pasteTalentsEdit = (ev) => {
        const str = ev.target.value, taken = decode(str);
        if (taken && lib.legal(taken)) this.setState({ pasteTalents: str, tree: { taken, start: 'paste', name: 'Pasted build' }, focus: null, msg: '' });
        else this.setState({ pasteTalents: str, msg: str.trim() ? 'That is not an Enhancement talent string this tree can read.' : '' });
      };
      v.copyTreeString = () => navigator.clipboard.writeText(v.treeString);
      if (!ptr && mode !== 'compare') v.stripHint = 'Both changes are 12.2: pick 12.2 PTR data to use them.';
      return v;
    }
  }
  window.__app = window.mountDC(document.getElementById('app'), window.BOARD_MARKUP, Page, { variant: 'quickCards' });
})();
