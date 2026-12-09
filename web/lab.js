'use strict';
// SimC Lab page logic: profile check, runs (profilesets with a canary), and the ranked report.

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const sign = (n) => (n >= 0 ? '+' : '-') + fmt(Math.abs(n));
const pct = (p) => (p >= 0 ? '+' : '-') + (Math.abs(p) < 0.1 && p !== 0 ? Math.abs(p).toFixed(2) : Math.abs(p).toFixed(1)) + '%';
const SEG_ON = 'background: #1A3253; border: 1px solid #5B9DF0; color: #E6EDF8; padding: 6px 12px; min-height: 36px';
const SEG_OFF = 'background: #1A2539; border: 1px solid #2D3D5C; color: #A9B8CD; padding: 6px 12px; min-height: 36px';
const BOX = (on, off) => 'flex: none; width: 22px; height: 22px; margin-top: 1px; padding: 0; display: flex; align-items: center; justify-content: center; ' + (off ? 'background: #121A28; border: 1px dashed #3A4C6E' : on ? 'background: #5B9DF0; border: 1px solid #5B9DF0' : 'background: #0C1320; border: 1px solid #3A4C6E');
const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0C1320" stroke-width="3.5" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg>';
const GREEN = '#6FCB7F', RED = '#F08A7E', AMBER = '#F2C14E', FAINT = '#7B8CA5';

// Where simc.js and simc.wasm.gz live, relative to sim_worker.js: set on <html data-wasm> (the deploy copy uses 'wasm').
const WASM_DIR = document.documentElement.dataset.wasm || 'wasm';
const THREADS = Math.max(1, Math.min(navigator.hardwareConcurrency || 4, 36));
const DEFAULTS = { sb: 'profiles/MID2_Shaman_Enhancement.simc', totemic: 'profiles/MID2_Shaman_Enhancement_Totemic.simc' };
const TODAY = ['shaman.asc_dw_rise=0', 'shaman.asc_dw_proc_duration=10', 'shaman.ad_122=0'];
const FIGHT_NAMES = { Patchwerk: 'Patchwerk', DungeonSlice: 'Dungeon slice', HecticAddCleanup: 'Hectic add cleanup' };
const SLOTS = [['head', 'Head'], ['neck', 'Neck'], ['shoulders', 'Shoulders'], ['back', 'Back'], ['chest', 'Chest'], ['wrists', 'Wrists'],
  ['hands', 'Hands'], ['waist', 'Waist'], ['legs', 'Legs'], ['feet', 'Feet'], ['finger1', 'Ring'], ['finger2', 'Ring'],
  ['trinket1', 'Trinket'], ['trinket2', 'Trinket'], ['main_hand', 'Main hand'], ['off_hand', 'Off hand']];
const SMALL = new Set(['of', 'the', 'a', 'an', 'and', 'in', 'on']);
const AD_DESC = 'Stormbringer: Tempest resets Lava Lash; a buffed Lava Lash hits 75% harder and casts Stormstrike. SimC today keeps the Chain Lightning version.';

const S = {
  mode: 'quick', screen: 'setup', profile: 'sb', profileText: '', advText: null, data: 'ptr', targets: 1, iters: 10000, fight: 'Patchwerk',
  rule: true, dur: true, ad: true, runWith: 'both', char: null, charErr: '', checking: false, totemicTalents: '', extraBuilds: [], totemicOn: true,
  report: null, sel: 0, details: {}, error: '',
};

function el(tag, style, text, attrs) {
  const e = document.createElement(tag);
  if (style) e.style.cssText = style;
  if (text !== undefined && text !== null) e.textContent = text;
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'onclick') e.addEventListener('click', v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  return e;
}
const pretty = (item) => item.split('_').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');

// ---- engine -------------------------------------------------------------------------------------------------
function runSim(profileText, args, outputs, onProgress) {
  return new Promise((resolve) => {
    const w = new Worker(`sim_worker.js?wasm=${encodeURIComponent(WASM_DIR)}`);
    w.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === 'progress') { if (onProgress) onProgress(m); return; }
      w.terminate();
      resolve(m);
    };
    w.onerror = (e) => { w.terminate(); resolve({ rc: 'worker error: ' + (e.message || e), files: {}, stderr: [] }); };
    w.postMessage({ id: 1, profileText, args, outputs });
  });
}
const errorsOf = (r) => r.stderr.filter((l) => /error|unknown option|could not|invalid/i.test(l) && !/^Trivial/.test(l));

// ---- character card -------------------------------------------------------------------------------------------
let checkSeq = 0;
async function checkProfile() {
  const seq = ++checkSeq;
  S.checking = true; renderChar();
  const args = [];
  if (S.data === 'ptr') args.push('ptr=1');
  args.push('@profile', 'iterations=1', 'threads=1', 'json2=/check.json');
  const r = await runSim(S.profileText, args, ['/check.json']);
  if (seq !== checkSeq) return;
  S.checking = false;
  try {
    const p = JSON.parse(r.files['/check.json']).sim.players[0];
    const gear = SLOTS.filter(([slot]) => p.gear && p.gear[slot]).map(([slot, label]) => ({ slot: label, name: pretty(p.gear[slot].name), ilvl: p.gear[slot].ilevel }));
    const names = new Set(p.stats.map((s) => s.name));
    const hero = names.has('tempest') ? 'Stormbringer' : names.has('surging_totem') ? 'Totemic' : '';
    S.char = { name: p.name, hero, talents: p.talents, gear, ilvl: gear.length ? (gear.reduce((a, g) => a + g.ilvl, 0) / gear.length).toFixed(1) : '',
      line: [p.specialization, p.race.charAt(0).toUpperCase() + p.race.slice(1), 'Level ' + p.level, hero].filter(Boolean).join(' · ') };
    S.charErr = '';
  } catch (e) {
    S.char = null;
    S.charErr = errorsOf(r).slice(-4).join('\n') || 'SimC could not read this profile.';
  }
  renderAll();
}
let checkTimer = 0;
function profileEdited() {
  S.profileText = $('imp').value; S.profile = null; S.advText = null;
  clearTimeout(checkTimer); checkTimer = setTimeout(checkProfile, 700);
  renderSegs();
}
async function loadDefault(id) {
  S.profile = id;
  S.profileText = await (await fetch(DEFAULTS[id])).text();
  S.advText = null;
  $('imp').value = S.profileText;
  renderSegs();
  checkProfile();
}

// ---- what a run is ------------------------------------------------------------------------------------------------
const adAvail = () => S.data === 'ptr';
function changeOpts() { return [`shaman.asc_dw_rise=${S.rule ? 1 : 0}`, `shaman.asc_dw_proc_duration=${S.dur ? 4 : 10}`, `shaman.ad_122=${S.ad && adAvail() ? 1 : 0}`]; }
const heroName = () => (S.char && S.char.hero) || 'Your build';
function builds() {
  const list = [{ id: 'base', label: heroName() + ' (from your import)', short: heroName(), tag: 'Base', talents: S.char ? S.char.talents : '', on: true, locked: true }];
  if (S.totemicTalents) list.push({ id: 'totemic', label: 'Totemic (default build)', short: 'Totemic talents', tag: '', talents: S.totemicTalents, on: S.totemicOn, locked: false });
  S.extraBuilds.forEach((b, i) => list.push({ id: 'x' + i, label: b.label, short: b.label, tag: '', talents: b.talents, on: b.on, locked: false, extra: i }));
  return list;
}
// Rows of a run: the base actor (SimC today), a canary copy, then profilesets.
function plan() {
  const mode = S.mode, rows = [{ id: 'base', name: heroName() + ', SimC today', tag: 'Base', opts: [] },
    { id: 'canary', name: heroName() + ', SimC today', tag: 'Canary', opts: ['shaman.asc_dw_rise=0'] }];
  if (mode === 'compare') {
    const bs = builds().filter((b) => b.on);
    bs.forEach((b, i) => {
      const t = b.id === 'base' ? [] : ['talents=' + b.talents];
      if (b.id !== 'base' && S.runWith !== 'changes') rows.push({ id: 'b' + i + 't', name: b.short + ', SimC today', opts: t });
      if (S.runWith !== 'today') rows.push({ id: 'b' + i + 'c', name: b.short + ', with changes', opts: [...t, ...changeOpts()] });
    });
  } else {
    rows.push({ id: 'changes', name: heroName() + ', with your changes', opts: changeOpts() });
  }
  return rows;
}
function inputText() { return S.mode === 'advanced' ? (S.advText ?? S.profileText) : S.profileText; }
function argsFor(rows, extra) {
  const a = [];
  if (S.data === 'ptr') a.push('ptr=1');
  a.push('@profile', ...TODAY, `iterations=${S.iters}`, `threads=${THREADS}`, 'deterministic=1', 'seed=41000', `desired_targets=${S.targets}`, `fight_style=${S.fight}`);
  for (const r of rows.slice(1)) for (const o of r.opts) a.push(`profileset.${r.id}+=${o}`);
  return a.concat(extra || []);
}
// The rows' sims plus one full sim of the best row for its ability breakdown.
function simCount() { return plan().length + 1; }

// ---- run ----------------------------------------------------------------------------------------------------------
async function run() {
  if (!S.char) return;
  const rows = plan();
  const total = rows.length + 1;
  const ran = { mode: S.mode, data: S.data, targets: S.targets, iters: S.iters, fight: S.fight, name: S.char.name };
  S.screen = 'running'; S.error = ''; renderAll();
  const t0 = performance.now();
  const showProgress = (simNo, frac) => {
    $('progressText').textContent = `Sim ${Math.min(simNo, total)} of ${total}`;
    $('progressBar').style.width = (100 * Math.min(1, (simNo - 1 + frac) / total)).toFixed(1) + '%';
  };
  $('progressSub').textContent = fmt(S.iters) + ' iterations per sim';
  showProgress(1, 0);
  const text = inputText();
  const args = argsFor(rows, ['json2=/out.json', 'html=/report.html']);
  const r = await runSim(text, args, ['/out.json', '/report.html'], (m) => {
    // simc numbers profilesets after the baseline: the first profileset is "2/N".
    if (m.kind === 'baseline') showProgress(1, m.it / m.its);
    else showProgress(m.set, m.it / m.its);
  });
  let json;
  try { json = JSON.parse(r.files['/out.json']); } catch { json = null; }
  if (!json || !json.sim.profilesets) {
    S.screen = 'setup'; S.error = 'The sim did not finish. ' + (errorsOf(r).slice(-3).join(' ') || String(r.rc)); renderAll(); return;
  }
  const base = json.sim.players[0];
  const ps = Object.fromEntries(json.sim.profilesets.results.map((x) => [x.name, x.mean]));
  rows[0].dps = base.collected_data.dps.mean;
  for (const row of rows.slice(1)) row.dps = ps[row.id];
  const best = rows.slice().sort((a, b) => b.dps - a.dps)[0];
  S.report = { ran, rows, text, args, html: r.files['/report.html'], baseStats: base, ms: 0 };
  S.details = {};
  S.sel = 0;
  // One full sim of the best row, so its ability breakdown can sit next to SimC today's (the base actor).
  if (best.id !== 'base' && best.id !== 'canary') {
    showProgress(total, 0);
    await simRowInFull(best, (m) => showProgress(total, m.it / m.its));
  }
  S.report.ms = performance.now() - t0;
  S.screen = 'report';
  renderAll();
}
async function simRowInFull(row, onProgress) {
  const a = [];
  if (S.report.ran.data === 'ptr') a.push('ptr=1');
  a.push('@profile', ...TODAY, ...row.opts, `iterations=${S.report.ran.iters}`, `threads=${THREADS}`, 'deterministic=1', 'seed=41000',
    `desired_targets=${S.report.ran.targets}`, `fight_style=${S.report.ran.fight}`, 'json2=/row.json');
  const r = await runSim(S.report.text, a, ['/row.json'], onProgress);
  try { S.details[row.id] = JSON.parse(r.files['/row.json']).sim.players[0]; } catch { S.details[row.id] = null; }
}

// ---- details --------------------------------------------------------------------------------------------------------
function abilityDps(p) {
  const out = new Map();
  const add = (k, v) => out.set(k, (out.get(k) || 0) + v);
  for (const s of p.stats) if (s.type === 'damage' && s.portion_aps) add(s.spell_name || ({ main_hand: 'Melee (main hand)', off_hand: 'Melee (off hand)' })[s.name] || pretty(s.name), s.portion_aps.mean);
  for (const [pet, stats] of Object.entries(p.stats_pets || {})) for (const s of stats) if (s.type === 'damage' && s.portion_aps) add(pretty(pet) + ' (pet)', s.portion_aps.mean);
  return out;
}
const buffOf = (p, name) => (p.buffs || []).find((b) => b.name === name);

// ---- render -------------------------------------------------------------------------------------------------------------
function seg(container, list, current, pick) {
  const c = $(container); c.replaceChildren();
  for (const [value, label] of list) c.append(el('button', current === value ? SEG_ON : SEG_OFF, label, { 'aria-pressed': String(current === value), onclick: () => pick(value) }));
}
function renderSegs() {
  seg('profSeg', [['sb', 'Stormbringer'], ['totemic', 'Totemic']], S.profile, (v) => loadDefault(v));
  seg('dataSeg', [['live', 'Live 12.1.7'], ['ptr', '12.2 PTR']], S.data, (v) => { S.data = v; renderAll(); });
  seg('tgtSeg', [[1, '1 target'], [6, '6 targets']], S.targets, (v) => { S.targets = v; renderAll(); });
  seg('iterSeg', [[1000, '1,000'], [10000, '10,000']], S.iters, (v) => { S.iters = v; renderAll(); });
  seg('runWithSeg', [['both', 'SimC today and with changes'], ['changes', 'With changes only'], ['today', 'SimC today only']], S.runWith, (v) => { S.runWith = v; renderAll(); });
}
function renderTabs() {
  const c = $('tabs'); c.replaceChildren();
  for (const [id, label] of [['quick', 'Quick Sim'], ['compare', 'Compare'], ['advanced', 'Advanced']]) {
    const on = S.mode === id;
    c.append(el('button', 'padding: 8px 18px; font-weight: 600; ' + (on ? 'background: #1A3253; border: 1px solid #3FC9F2; border-bottom: none; color: #E6EDF8' : 'background: #172133; border: 1px solid #2D3D5C; border-bottom: none; color: #A9B8CD'),
      label, { 'aria-pressed': String(on), onclick: () => { if (S.screen === 'running') return; S.mode = id; S.screen = 'setup'; renderAll(); } }));
  }
}
function renderChar() {
  const ch = S.char;
  $('chName').textContent = S.checking && !ch ? 'Reading the profile...' : ch ? ch.name : '';
  $('chLine').textContent = ch ? ch.line : '';
  $('chIlvl').textContent = ch ? ch.ilvl : '';
  const g = $('chGear'); g.replaceChildren();
  for (const it of ch ? ch.gear : []) {
    const row = el('div', 'display: flex; gap: 8px; min-width: 0');
    row.append(el('span', 'width: 62px; flex: none; color: #7B8CA5', it.slot), el('span', 'flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #C9D4E5', it.name), el('span', 'color: #A9B8CD', String(it.ilvl)));
    g.append(row);
  }
  $('chError').hidden = !S.charErr; $('chError').textContent = S.charErr;
}
function changeRow(c) {
  const row = el('div', 'display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-bottom: 1px solid #223049');
  const box = el('button', BOX(c.on, c.disabled), null, { 'aria-pressed': String(c.on), 'aria-label': c.name, disabled: c.disabled, onclick: c.toggle });
  if (c.on) box.innerHTML = CHECK_SVG;
  const body = el('div', 'flex: 1; min-width: 0');
  const head = el('div', 'display: flex; gap: 8px; align-items: center');
  head.append(el('span', c.disabled ? 'color: #A9B8CD; font-weight: 600' : 'color: #E6EDF8; font-weight: 600', c.name));
  if (c.tag) head.append(el('span', 'font-size: 12px; color: #A9B8CD; border: 1px solid #2D3D5C; padding: 0 6px', c.tag));
  body.append(head, el('div', 'color: #A9B8CD; font-size: 14px', c.desc));
  if (c.note) body.append(el('div', 'color: #E8C46A; font-size: 13px', c.note));
  row.append(box, body);
  return row;
}
function renderChanges() {
  const list = [
    { name: '12.2 Doom Winds proc rule', desc: 'Ascendance builds: each spender raises the proc chance until Doom Winds procs. SimC today uses a fixed deck.', on: S.rule, toggle: () => { S.rule = !S.rule; renderAll(); } },
    { name: '12.2 Doom Winds proc length', desc: 'Ascendance builds: a proc lasts 4 s instead of 10 s.', on: S.dur, toggle: () => { S.dur = !S.dur; renderAll(); } },
    adAvail()
      ? { name: '12.2 Arc Discharge rework', desc: AD_DESC, on: S.ad, toggle: () => { S.ad = !S.ad; renderAll(); } }
      : { name: '12.2 Arc Discharge rework', desc: AD_DESC, on: false, disabled: true, tag: '12.2 data only', toggle: () => {} },
  ];
  $('changes').replaceChildren(...list.map(changeRow));
}
function renderBuilds() {
  const c = $('builds'); c.replaceChildren();
  for (const b of builds()) {
    const row = el('div', 'display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 14px; border-bottom: 1px solid #223049');
    const box = el('button', BOX(b.on), null, { 'aria-pressed': String(b.on), 'aria-label': b.label, disabled: b.locked, onclick: () => {
      if (b.id === 'totemic') S.totemicOn = !S.totemicOn; else if (b.extra !== undefined) S.extraBuilds[b.extra].on = !S.extraBuilds[b.extra].on;
      renderAll();
    } });
    if (b.on) box.innerHTML = CHECK_SVG;
    const body = el('div', 'flex: 1 1 260px; min-width: 0');
    const head = el('div', 'display: flex; gap: 8px; align-items: center');
    head.append(el('span', 'color: #E6EDF8; font-weight: 600', b.label));
    if (b.tag) head.append(el('span', 'font-size: 12px; color: #A9B8CD; border: 1px solid #2D3D5C; padding: 0 6px', b.tag));
    body.append(head, el('div', 'font-family: Consolas, monospace; font-size: 12px; color: #7B8CA5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap', b.talents));
    row.append(box, body);
    c.append(row);
  }
}
function renderEditor() {
  const text = S.advText ?? S.profileText;
  if ($('editor').value !== text) $('editor').value = text;
  const n = text.split('\n').length;
  $('gutter').textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
  $('lineCount').textContent = n + ' lines';
}
function renderSetupFoot() {
  const n = simCount();
  $('simLine').textContent = S.error || `${n} sims, ${fmt(S.iters)} iterations each, on all CPU cores. Every comparison carries a canary.`;
  $('simLine').style.color = S.error ? RED : FAINT;
  $('run').textContent = S.mode === 'compare' ? 'Run Compare' : S.mode === 'advanced' ? 'Run Advanced Sim' : 'Run Quick Sim';
  $('run').disabled = !S.char;
}
function renderReport() {
  const R = S.report; if (!R) return;
  const base = R.rows[0].dps, canary = R.rows[1].dps;
  const noise = Math.max(1, Math.abs(canary - base));
  const sorted = R.rows.slice().sort((a, b) => b.dps - a.dps);
  const top = sorted[0], maxAbs = Math.max(1, ...R.rows.map((x) => Math.abs(x.dps - base)));
  $('reportKind').textContent = (R.ran.mode === 'compare' ? 'COMPARE' : R.ran.mode === 'advanced' ? 'ADVANCED SIM' : 'QUICK SIM') + ' RESULTS';
  $('reportName').textContent = R.ran.name;
  $('reportMeta').textContent = [R.ran.data === 'ptr' ? '12.2 PTR data' : 'Live data', FIGHT_NAMES[R.ran.fight] + ' 5 min', R.ran.targets + (R.ran.targets === 1 ? ' target' : ' targets'),
    fmt(R.ran.iters) + ' iterations per sim', 'ran in ' + (R.ms / 1000).toFixed(1) + ' s', 'simc ' + (document.documentElement.dataset.simc || 'dev build')].join(' · ');
  $('topDps').textContent = fmt(top.dps);
  $('topName').textContent = 'DPS, ' + top.name;
  const td = top.dps - base;
  $('topDelta').textContent = top.id !== 'base' ? sign(td) + ' vs base' : 'Base is best';
  $('topDelta').style.color = td >= 0 ? GREEN : RED;
  $('noiseLine').textContent = 'Noise ' + fmt(noise) + ' DPS (canary vs base). Real past about 3x the noise.';
  const rowsEl = $('rows'); rowsEl.replaceChildren();
  sorted.forEach((x, i) => {
    const d = x.dps - base, ratio = Math.abs(d) / noise, isBase = x.id === 'base', isCanary = x.id === 'canary';
    const verdict = isBase ? 'Base' : isCanary ? 'Noise ' + fmt(noise) : ratio > 3 ? (d >= 0 ? 'Real gain' : 'Real loss') : ratio > 1.5 ? 'Maybe' : 'Within noise';
    const vColor = isBase || isCanary ? FAINT : ratio > 3 ? (d >= 0 ? GREEN : RED) : AMBER;
    const b = el('button', 'display: grid; grid-template-columns: 44px minmax(0, 1fr) 110px 150px minmax(120px, 260px) 130px; gap: 12px; align-items: center; width: 100%; text-align: left; padding: 10px 16px; border: none; border-bottom: 1px solid #223049; color: inherit; background: ' + (S.sel === i ? '#1A3253' : isBase ? '#141E2F' : 'transparent'),
      null, { 'aria-pressed': String(S.sel === i), onclick: () => { S.sel = i; renderReport(); } });
    const name = el('span', 'display: flex; flex-wrap: wrap; gap: 8px; align-items: center; min-width: 0');
    name.append(el('span', 'color: #E6EDF8; font-weight: 600', x.name));
    if (x.tag) name.append(el('span', 'font-size: 12px; color: #A9B8CD; border: 1px solid #2D3D5C; padding: 0 6px', x.tag));
    const bar = el('span', 'display: flex; height: 14px; background: #0C1320');
    const left = el('span', 'flex: 1; display: flex; justify-content: flex-end'); left.append(el('span', `width: ${d < 0 ? (100 * -d / maxAbs).toFixed(1) : 0}%; background: #D9776B`));
    const right = el('span', 'flex: 1; display: flex'); right.append(el('span', `width: ${d > 0 ? (100 * d / maxAbs).toFixed(1) : 0}%; background: #5FBF72`));
    bar.append(left, el('span', 'width: 1px; background: #5C6F91'), right);
    b.append(el('span', 'color: #7B8CA5', String(i + 1)), name, el('span', 'text-align: right; color: #E6EDF8; font-variant-numeric: tabular-nums', fmt(x.dps)),
      el('span', 'text-align: right; font-variant-numeric: tabular-nums; color: ' + (d >= 0 ? GREEN : RED), isBase ? '' : sign(d) + ' (' + pct(100 * d / base) + ')'),
      bar, el('span', 'font-size: 13px; color: ' + vColor, verdict));
    rowsEl.append(b);
  });
  const sel = sorted[S.sel] || sorted[0];
  const det = S.details[sel.id];
  const canDetail = sel.id !== 'base' && sel.id !== 'canary';
  const short = R.rows[0].name.split(', ')[0];
  const tail = sel.name.startsWith(short + ', ') ? sel.name.slice(short.length + 2) : sel.name;
  $('detailTitle').textContent = det ? ('WHERE THE DIFFERENCE COMES FROM: ' + R.rows[0].name + ' vs ' + tail).toUpperCase() : 'DETAILS: ' + sel.name.toUpperCase();
  $('detailBody').hidden = !det; $('detailNone').hidden = !!det;
  $('detailNoneText').textContent = canDetail ? 'Ability details come from a full sim of the row.' : 'This row is SimC today. Pick another row to see where it differs.';
  $('simRow').hidden = !canDetail;
  if (det) {
    const a = abilityDps(R.baseStats), b = abilityDps(det);
    const keys = [...new Set([...a.keys(), ...b.keys()])].sort((x, y) => (b.get(y) || 0) - (b.get(x) || 0)).slice(0, 10);
    const head = el('div', 'display: grid; grid-template-columns: minmax(0, 1fr) 100px 100px 100px; gap: 12px; font-size: 12px; letter-spacing: 0.06em; color: #7B8CA5');
    head.append(el('span', null, 'ABILITY'), el('span', 'text-align: right', 'SIMC TODAY'), el('span', 'text-align: right', sel.id.endsWith('c') || sel.id === 'changes' ? 'CHANGES' : 'THIS ROW'), el('span', 'text-align: right', 'DIFF'));
    const list = [head];
    for (const k of keys) {
      const t = a.get(k) || 0, c = b.get(k) || 0;
      const r = el('div', 'display: grid; grid-template-columns: minmax(0, 1fr) 100px 100px 100px; gap: 12px');
      r.append(el('span', 'color: #C9D4E5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap', k), el('span', 'text-align: right; font-variant-numeric: tabular-nums', fmt(t)),
        el('span', 'text-align: right; font-variant-numeric: tabular-nums; color: #E6EDF8', fmt(c)), el('span', 'text-align: right; font-variant-numeric: tabular-nums; color: ' + (c >= t ? GREEN : RED), sign(c - t)));
      list.push(r);
    }
    $('abilities').replaceChildren(...list);
    const up = (p, n, f) => { const x = buffOf(p, n); return x ? f(x) : '-'; };
    const cards = [
      ['Doom Winds uptime', (p) => up(p, 'doom_winds', (x) => x.uptime.toFixed(1) + '%')],
      ['Doom Winds starts per fight', (p) => up(p, 'doom_winds', (x) => x.start_count.toFixed(1))],
      ['Ascendance uptime', (p) => up(p, 'ascendance', (x) => x.uptime.toFixed(1) + '%')],
    ];
    $('uptimes').replaceChildren(...cards.map(([label, f]) => {
      const card = el('div', 'background: #172133; border: 1px solid #2D3D5C; padding: 10px 12px');
      const line = el('div', 'display: flex; justify-content: space-between; align-items: baseline');
      line.append(el('span', 'color: #7B8CA5', 'SimC today ' + f(R.baseStats)), el('span', 'font-size: 18px; font-weight: 600; color: #E6EDF8', f(det)));
      card.append(el('div', 'color: #A9B8CD; font-size: 13px', label), line);
      return card;
    }));
  }
}
function renderAll() {
  const setup = S.screen === 'setup';
  renderTabs(); renderSegs(); renderChar();
  $('secImport').hidden = !(setup && S.mode !== 'advanced');
  $('secAdvanced').hidden = !(setup && S.mode === 'advanced');
  $('secBuilds').hidden = !(setup && S.mode === 'compare');
  $('secSetup').hidden = !setup;
  $('secRunning').hidden = S.screen !== 'running';
  $('secReport').hidden = S.screen !== 'report';
  $('editRerun').hidden = S.screen !== 'report';
  $('advExtra').hidden = S.mode !== 'advanced';
  $('runWithSeg').hidden = S.mode !== 'compare';
  $('changesTitle').textContent = S.mode === 'compare' ? 'RUN EACH BUILD WITH' : 'EXPERIMENTAL CHANGES';
  $('fs').value = S.fight;
  renderChanges();
  if (S.mode === 'compare') renderBuilds();
  if (S.mode === 'advanced') renderEditor();
  renderSetupFoot();
  if (S.screen === 'report') renderReport();
}

// ---- wire up ------------------------------------------------------------------------------------------------------------
$('imp').addEventListener('input', profileEdited);
$('editor').addEventListener('input', () => { S.advText = $('editor').value; renderEditor(); });
$('editor').addEventListener('scroll', () => { $('gutter').scrollTop = $('editor').scrollTop; });
$('fs').addEventListener('change', () => { S.fight = $('fs').value; });
$('run').addEventListener('click', run);
$('editRerun').addEventListener('click', () => { S.screen = 'setup'; renderAll(); });
$('addBuild').addEventListener('click', () => {
  const t = $('addBuildText').value.trim();
  if (!t) return;
  S.extraBuilds.push({ label: 'Build ' + (S.extraBuilds.length + 1), talents: t, on: true });
  $('addBuildText').value = ''; renderAll();
});
$('simRow').addEventListener('click', async () => {
  const sorted = S.report.rows.slice().sort((a, b) => b.dps - a.dps);
  const row = sorted[S.sel];
  $('simRow').disabled = true; $('detailNoneText').textContent = 'Simming ' + row.name + ' in full...';
  await simRowInFull(row);
  $('simRow').disabled = false; renderReport();
});
$('copyInput').addEventListener('click', () => {
  const R = S.report; if (!R) return;
  // ptr=1 has to come before the character or simc ignores it.
  const opts = R.args.filter((a) => a !== '@profile' && a !== 'ptr=1');
  navigator.clipboard.writeText((R.ran.data === 'ptr' ? 'ptr=1\n' : '') + R.text.trimEnd() + '\n\n' + opts.join('\n') + '\n');
  $('copyInput').textContent = 'Copied';
  setTimeout(() => { $('copyInput').textContent = 'Copy SimC input'; }, 1500);
});
$('fullReport').addEventListener('click', () => {
  if (!S.report || !S.report.html) return;
  window.open(URL.createObjectURL(new Blob([S.report.html], { type: 'text/html' })), '_blank');
});

(async () => {
  renderAll();
  const tot = await (await fetch(DEFAULTS.totemic)).text();
  S.totemicTalents = (tot.match(/^talents=(.+)$/m) || [])[1] || '';
  await loadDefault('sb');
})();
window.__lab = S;
