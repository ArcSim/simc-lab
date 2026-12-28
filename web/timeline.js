'use strict';
// SimC Lab timeline: one fight of the simmed setup, from a one-iteration simc run with log=1 and json2.
// Presses come from json2's action_sequence (the rotation's own casts, with the buffs up at each press);
// buff spans and stack changes come from the log's gains / decrements / loses lines, to the millisecond.
// Free casts and hits come from the log's performs / hits / ticks lines.
(function (root) {
  const SMALL = new Set(['of', 'the', 'a', 'an', 'and', 'in', 'on']);
  const pretty = (s) => String(s).split('_').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Abilities with a row of their own: cast without a press they are free casts, everything else that deals damage is a hit.
  // Stormstrike, Windstrike, Lava Lash, Lightning Bolt, Chain Lightning, Tempest, Crash Lightning, Sundering, Doom Winds,
  // Ascendance, Primordial Storm, Elemental Blast, Voltaic Blaze.
  const CASTS = new Set([17364, 115356, 60103, 188196, 188443, 452201, 187874, 197214, 384352, 114051, 1218090, 117014, 470057]);
  // simc names a free cast after what sent it. A Lava Lash that was not pressed is the Primal Catalyst echo.
  const SENT = [[/_ti$/, "Thorim's Invocation"], [/_(arc_discharge|ad)$/, 'Arc Discharge'], [/_ps$/, 'Primordial Storm'], [/_asc$/, 'Ascendance'],
    [/_dre$/, 'Deeply Rooted Elements'], [/^lava_lash$/, 'Primal Catalyst']];
  const sentBy = (act) => (SENT.find(([re]) => re.test(act)) || ['', ''])[1];
  // Casts whose damage is logged under other names.
  const PART_OF = { voltaic_blaze_damage: ['voltaic_blaze'], ascendance_damage: ['ascendance', 'ascendance_dre'],
    primordial_fire: ['primordial_storm'], primordial_frost: ['primordial_storm'], primordial_lightning: ['primordial_storm'] };
  for (const s of ['stormstrike', 'windstrike']) for (const h of ['mh', 'offhand']) { PART_OF[s + '_' + h] = [s]; PART_OF[s + '_' + h + '_ad'] = [s + '_arc_discharge']; }
  // Hit rows: [action, name ('' = the spell's own), icon's spell (0 = its own), a key proc]. The rest get a row per spell.
  const HITS = [[/^stormflurry$/, 'Stormflurry', 344357, 1], [/^chain_lightning_.*rtl/, 'Ride the Lightning', 289874, 1], [/^crash_lightning_proc$/, 'Crash Lightning proc', 187874, 1],
    [/^crash_lightning_unleashed$/, '', 187874, 1], [/^stormblast_/, 'Stormblast', 319930, 1], [/^doom_winds_damage$/, 'Doom Winds hit', 384352, 1],
    [/^fire_nova/, '', 1260666, 1], [/^lightning_rod$/, '', 0, 1], [/^void_flames$/, '', 0, 1], [/^surging_bolt$/, '', 0, 1], [/^sundering_splitstream$/, 'Splitstream', 445035, 1],
    [/^tremor/, 'Tremor', 455622, 1], [/^searing_volley$/, '', 0, 1], [/^searing_bolt$/, '', 0, 1],
    [/^(main_hand|off_?hand)$/, 'Auto attacks', 6603, 0], [/^windlash/, 'Windlash', 114089, 0], [/^flametongue_attack/, 'Flametongue Attack', 0, 0], [/^venomfang/, 'Venomfang', 1306635, 0],
    [/^rune_of_unleashed_fire/, 'Rune of Unleashed Fire', 1286970, 0]];

  // log: simc's text log of one iteration; json: that run's json2; actor: the player's name in simc.
  function parseTimeline(log, json, actor) {
    const p = (json.sim.players || []).find((x) => x.name === actor) || json.sim.players[0];
    const cd = p.collected_data;
    const len = cd.fight_length.mean;
    const me = new RegExp('^(\\d+\\.\\d+) Player \'' + esc(p.name) + '\' (performs Action|schedules execute for Action|schedules travel|gains Buff|decrements Buff|loses Buff|summons|dismisses) (.*)$');
    const steps = new Map(), ids = new Map(), drops = new Map();
    // What took stacks away is the last action the player performed in that same millisecond (none: they ran out).
    // A drop is [time, from, to, action, action id, back]: back counts stacks gained again in that same millisecond
    // before the player performs anything else (a refund).
    let last = null, acts = 0;
    // Every change is kept, also two at the same millisecond: a buff consumed and gained again by one hit is two spans.
    const step = (k, t, n) => {
      if (!steps.has(k)) { steps.set(k, []); drops.set(k, []); }
      const s = steps.get(k), prev = s.length ? s[s.length - 1][1] : 0, d = drops.get(k), dl = d[d.length - 1];
      if (n < prev) d.push([t, prev, n, last && last.t === t ? last.name : '', last && last.t === t ? last.id : 0, 0, acts]);
      else if (n > prev && dl && dl[0] === t && dl[6] === acts) dl[5] = n - dl[2];
      s.push([t, n]);
    };
    const pets = new Map();
    // Whose hits count: the player, and each pet by the name simc gives it.
    const who = new Map([[p.name, '']]);
    for (const k of Object.keys(p.stats_pets || {})) who.set(p.name + '_' + k, k);
    const HIT = /^(\d+\.\d+) Player '([^']+)' Action '([^']+)' \((\d+)\) (?:hits|ticks \(\d+ of \d+\) on) Enemy '[^']*' for (\d+(?:\.\d+)?) [\w ]*damage \((\w+)\)/;
    const pressed = new Map();
    for (const e of cd.action_sequence || []) if (e.name && e.name !== 'auto_attack') { if (!pressed.has(e.name)) pressed.set(e.name, []); pressed.get(e.name).push({ d: [0, 0, 0] }); }
    const perName = new Map([...pressed].map(([k, l]) => [k, l.slice()]));
    // set: names with an execute on its way (a press); cur: the latest cast of each name, which its hits belong to.
    const set = new Set(), cur = new Map(), free = [], hitRows = new Map();
    let castNo = 0;
    // Hits still on their way (a Windstrike lands 0.1 s after the press): each belongs to the cast that sent it.
    const flying = new Map();
    const latest = (name) => { let own = null; for (const k of PART_OF[name] || [name]) { const c = cur.get(k); if (c && (!own || c.no > own.no)) own = c; } return own; };
    const cast = (t, name, id) => {
      const wasPress = set.delete(name) && perName.get(name).length > 0;
      let c = null;
      if (wasPress) c = perName.get(name).shift();
      else if (CASTS.has(id)) { c = { t, k: name, id, d: [0, 0, 0] }; free.push(c); }
      if (c) { c.no = ++castNo; c.at = t; c.landed = false; cur.set(name, c); }
    };
    const add = (d, dmg, crit) => { d[0] += dmg; d[1]++; if (crit) d[2]++; };
    // The moment t in the row an action's hits go to.
    const rowOf = (name, id, pet, t) => {
      const def = HITS.find(([re]) => re.test(name)), wolf = /wolf$/.test(pet) && id <= 2;
      const k = def ? String(def[0]) : wolf ? 'wolf' : id > 2 ? 'id:' + id : pet + ':' + name;
      if (!hitRows.has(k)) hitRows.set(k, { act: name, id, pet, name: def ? def[1] : wolf ? 'Feral Spirit' : '', icon: (def && def[2]) || (wolf ? 469314 : id > 2 ? id : 6603), key: !!(def && def[3]), ev: [] });
      const ev = hitRows.get(k).ev;
      if (!ev.length || ev[ev.length - 1].t !== t) ev.push({ t, d: [0, 0, 0] });
      return ev[ev.length - 1];
    };
    const hit = (t, name, id, pet, dmg, crit) => {
      // The strike itself lands for nothing, its two weapon hits follow. One that lands without its own cast is a Stormflurry repeat.
      if (!pet && (name === 'stormstrike' || name === 'windstrike')) {
        const c = cur.get(name);
        if (c && !c.landed && c.at === t) c.landed = true;
        else cur.set(name, { d: rowOf('stormflurry', 344357, '', t).d, landed: true, no: ++castNo });
        return;
      }
      if (!(dmg > 0)) return;
      const air = (!pet && flying.get(name)) || [];
      while (air.length && air[0].land < t - 0.0015) air.shift();
      const own = pet || name === 'flame_shock' ? null : air.length ? air.shift().own : latest(name);
      add(own ? own.d : rowOf(name, id, pet, t).d, dmg, crit);
    };
    for (const line of log.split('\n')) {
      if (line.includes("' Action '")) {
        const h = HIT.exec(line);
        if (h && who.has(h[2])) hit(+h[1], h[3], +h[4], who.get(h[2]), +h[5], /crit/.test(h[6]));
        continue;
      }
      const m = me.exec(line);
      if (!m) continue;
      const t = +m[1], verb = m[2], rest = m[3];
      let g;
      if (verb === 'performs Action' && (g = /^'([^']+)' \((\d+)\)/.exec(rest))) { last = { t, name: g[1], id: +g[2] }; acts++; cast(t, g[1], +g[2]); }
      else if (verb === 'schedules travel') {
        if (!(g = /^\((\d+\.\d+)\) for Action '([^']+)'/.exec(rest)) || !latest(g[2])) continue;
        if (!flying.has(g[2])) flying.set(g[2], []);
        flying.get(g[2]).push({ land: t + +g[1], own: latest(g[2]) });
      }
      else if (verb === 'schedules execute for Action') { if ((g = /^'([^']+)'/.exec(rest)) && pressed.has(g[1])) set.add(g[1]); }
      else if (verb === 'gains Buff' && (g = /^'([^']+)' \((\d+)\) \(stacks=(\d+)\)/.exec(rest))) { ids.set(g[1], +g[2]); step(g[1], t, +g[3]); }
      else if (verb === 'decrements Buff' && (g = /^'([^']+)' \(\d+\) by \d+ to (\d+) stacks/.exec(rest))) step(g[1], t, +g[2]);
      else if (verb === 'loses Buff' && (g = /^'([^']+)'/.exec(rest))) step(g[1], t, 0);
      // Pets (Feral Spirit wolves, totems) are not buffs: count how many are out at a time.
      else if (verb === 'summons' && (g = /^(\S+) for/.exec(rest))) { const c = (pets.get(g[1]) || 0) + 1; pets.set(g[1], c); step('pet:' + g[1], t, c); }
      else if (verb === 'dismisses' && (g = /^(\S+)/.exec(rest))) { const c = Math.max(0, (pets.get(g[1]) || 0) - 1); pets.set(g[1], c); step('pet:' + g[1], t, c); }
    }
    const buffs = [];
    for (const [k, s] of steps) {
      const spans = [];
      let open = null, max = 0, n = 0;
      for (const [t, v] of s) {
        max = Math.max(max, v);
        if (v > 0 && open === null) { open = t; n++; }
        else if (v === 0 && open !== null) { spans.push([open, t]); open = null; }
      }
      if (open !== null) spans.push([open, len]);
      const up = spans.reduce((a, [x, y]) => a + Math.min(y, len) - Math.max(0, x), 0) / len;
      const pet = k.startsWith('pet:');
      buffs.push({ k, id: pet ? 0 : ids.get(k) || 0, name: pretty(pet ? k.slice(4) : k), pet, spans, steps: max > 1 ? s.filter(([t]) => t <= len) : null, drops: drops.get(k).map((x) => x.slice(0, 6)), max, n, up,
        // Up from the pull to the end with one application: a flask, a weapon imbue, a raid buff.
        always: n === 1 && spans[0][0] === 0 && spans[0][1] >= len - 1e-6 });
    }
    // Buffs that share a spell (a potion's two halves) and spans are one row.
    const seen = new Map();
    const rows = buffs.filter((b) => { const key = b.id + ':' + JSON.stringify(b.spans); if (b.id && seen.has(key)) return false; seen.set(key, 1); return true; });
    const abilities = [], byName = new Map(), casts = [], waits = [], nth = new Map();
    for (const e of cd.action_sequence || []) {
      if (e.wait !== undefined) { waits.push([e.time, e.wait]); continue; }
      if (e.name === 'auto_attack') continue;
      if (!byName.has(e.name)) { byName.set(e.name, abilities.length); abilities.push({ k: e.name, name: e.spell_name || pretty(e.name), id: e.id, n: 0 }); }
      const a = byName.get(e.name);
      abilities[a].n++;
      const mw = (e.buffs || []).find((b) => b.name === 'maelstrom_weapon');
      nth.set(e.name, (nth.get(e.name) || 0) + 1);
      casts.push({ t: e.time, a, mw: mw ? mw.stacks : 0, up: (e.buffs || []).map((b) => [b.name, b.stacks]), d: pressed.get(e.name)[nth.get(e.name) - 1].d });
    }
    return { actor: p.name, len, dps: cd.dps.mean, casts, abilities, buffs: rows, waits, free, hits: [...hitRows.values()] };
  }

  // Spell names by id from that run's json2: buffs, every stats row and its children, and the presses.
  function namesFromJson(json, actor) {
    const p = (json.sim.players || []).find((x) => x.name === actor) || json.sim.players[0];
    const out = {};
    for (const b of p.buffs || []) if (b.spell && b.spell_name) out[b.spell] = b.spell_name;
    const walk = (s) => { if (s.id && s.spell_name && !out[s.id]) out[s.id] = s.spell_name; (s.children || []).forEach(walk); };
    (p.stats || []).forEach(walk);
    Object.values(p.stats_pets || {}).forEach((list) => list.forEach(walk));
    for (const e of p.collected_data.action_sequence || []) if (e.id && e.spell_name && !out[e.id]) out[e.id] = e.spell_name;
    return out;
  }

  // Key buffs, in this order; the rest show under All buffs, longest uptime first.
  const KEY = ['ascendance', 'doom_winds', 'surging_totem', 'stormsurge', 'tempest', 'arc_discharge', 'hot_hand', 'primordial_storm', 'static_accumulation',
    'converging_storms', 'pet:lightning_wolf', 'pet:searing_totem', 'bloodlust', 'potion', 'liquid_luster', 'lights_potential', 'draught_of_rampant_abandon'];
  const COOLDOWN = new Set(['ascendance', 'doom_winds', 'surging_totem', 'bloodlust', 'potion', 'liquid_luster', 'lights_potential', 'draught_of_rampant_abandon', 'berserking', 'voracious_heart_of_ulatek']);
  // Lightning Bolt, Chain Lightning, Tempest, Primordial Storm, Elemental Blast.
  const MW_SPENDERS = new Set([188196, 188443, 452201, 1218090, 117014]);
  // Pets carry no spell: Feral Spirit for wolves, the totems' own spells.
  const PET_ICON = { lightning_wolf: 469314, fiery_wolf: 469314, frost_wolf: 469314, searing_totem: 3599, surging_totem: 444995 };
  const keyOf = (k) => (k.startsWith('potion_of_') ? 'potion' : k);
  const r3 = (x) => Math.round(x * 1000) / 1000;
  function union(spans) {
    const s = spans.slice().sort((a, b) => a[0] - b[0]), out = [];
    for (const [a, b] of s) { if (out.length && a <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b); else out.push([a, b]); }
    return out;
  }

  // The drawing data: presses by ability (most pressed first), buff rows (key buffs first), Maelstrom Weapon steps
  // and spends. names: spell id -> name; iconOf: spell id -> image url ('' when there is none).
  // itemIcon: an item's name as simc writes it -> its picture, for a trinket whose use has no spell of its own.
  function compactTimeline(tl, names, iconOf, itemIcon) {
    const rows = new Map();
    // A pet without a picture of its own takes the one of the spell it hits hardest with.
    const petSpell = (pet) => { const own = tl.hits.filter((h) => h.pet === pet && h.id > 2).map((h) => [h.icon, h.ev.reduce((a, e) => a + e.d[0], 0)]).sort((a, b) => b[1] - a[1])[0]; return own ? own[0] : 6603; };
    // A buff without a spell is simc's own bookkeeping (a cast bar, a pet on its way, a counter), so not a row. Running is one.
    for (const b of tl.buffs) {
      if (b.always || b.k === 'maelstrom_weapon' || b.k === 'pet:surging_totem' || (!b.pet && !b.id && b.k !== 'movement')) continue;
      const k = keyOf(b.k);
      const pet = b.pet ? b.k.slice(4) : '';
      const name = pet ? pretty(pet) + ' (pet)' : names[b.id] || pretty(b.k);
      const grp = pet ? 'pet' : COOLDOWN.has(k) ? 'cd' : KEY.includes(k) ? 'proc' : 'other';
      const icon = pet ? iconOf(PET_ICON[pet] || petSpell(pet)) : iconOf(b.id);
      if (rows.has(k)) { const r = rows.get(k); r.spans = union(r.spans.concat(b.spans)); r.steps = null; r.max = 1; continue; }
      rows.set(k, { k, name, icon, grp, spans: b.spans, steps: b.steps, max: b.max });
    }
    for (const r of rows.values()) { r.n = r.spans.length; r.up = r.spans.reduce((a, [x, y]) => a + y - x, 0) / tl.len; }
    const keys = KEY.filter((k) => rows.has(k)).map((k) => rows.get(k));
    const rest = [...rows.values()].filter((r) => !KEY.includes(r.k)).sort((a, b) => b.up - a.up);
    const list = keys.concat(rest);
    const idx = new Map(list.map((r, i) => [r.k, i]));
    // A use-item press is named and iconed by its item's buff.
    const ab = tl.abilities.map((a, i) => {
      // A press that takes whatever trinket is ready is named by the worn item whose buff starts with it.
      const at = a.k === 'use_items' && itemIcon ? tl.casts.filter((c) => c.a === i).map((c) => c.t) : [], took = at.length && tl.buffs.find((b) => itemIcon(b.k) && at.some((t) => b.spans.some(([x]) => Math.abs(x - t) < 0.002)));
      const item = a.k.startsWith('use_item_') ? a.k.slice(9) : took ? took.k : '';
      const buff = item && tl.buffs.find((b) => b.k === item);
      return { i, name: item ? (buff && names[buff.id]) || pretty(item) : a.name, icon: iconOf(a.id || (buff && buff.id)) || (item && itemIcon ? itemIcon(item) : ''), n: a.n, first: tl.casts.find((c) => c.a === i).t };
    });
    const order = ab.slice().sort((a, b) => b.n - a.n || a.first - b.first);
    const pos = new Map(order.map((a, j) => [a.i, j]));
    const mw = tl.buffs.find((b) => b.k === 'maelstrom_weapon');
    const dmgOf = (d) => [Math.round(d[0]), d[1], d[2]];
    // Free casts by ability: [name, icon, row of the pressed ability or -1, [[time, sent by, damage]]].
    const freeRows = new Map();
    for (const f of tl.free) {
      if (!freeRows.has(f.id)) {
        const i = tl.abilities.findIndex((a) => a.id === f.id);
        freeRows.set(f.id, [i < 0 ? names[f.id] || pretty(f.k) : order[pos.get(i)].name, iconOf(f.id), i < 0 ? -1 : pos.get(i), []]);
      }
      freeRows.get(f.id)[3].push([r3(f.t), sentBy(f.k), dmgOf(f.d)]);
    }
    // Hit rows, key procs first, the most damage on top: [name, icon, kind, hits, share of the damage, [[time, damage]]].
    const sum = (h, i) => h.ev.reduce((a, e) => a + e.d[i], 0);
    const hitList = tl.hits.map((h) => ({ h, dmg: sum(h, 0) })).sort((a, b) => b.h.key - a.h.key || b.dmg - a.dmg);
    return {
      len: tl.len, dps: Math.round(tl.dps),
      ab: order.map((a) => [a.name, a.icon, a.n]),
      // Each press carries json2's own snapshot: Maelstrom Weapon, then [row, stacks] for every buff row up at the press.
      c: tl.casts.map((c) => {
        const ups = new Map();
        for (const [k, n] of c.up) { const i = idx.get(keyOf(k)); if (i !== undefined) ups.set(i, Math.max(ups.get(i) || 0, n)); }
        return [r3(c.t), pos.get(c.a), c.mw, [...ups].sort((a, b) => a[0] - b[0]), dmgOf(c.d)];
      }),
      f: [...freeRows.values()].sort((a, b) => b[3].length - a[3].length),
      h: hitList.map(({ h, dmg }) => [h.name || names[h.id] || pretty(h.act), iconOf(h.icon), h.pet ? 'pet' : h.key ? 'proc' : 'other', sum(h, 1), Math.round(1000 * dmg / (tl.dps * tl.len)) / 10, h.ev.map((e) => [r3(e.t), dmgOf(e.d)])]),
      nh: hitList.filter(({ h }) => h.key).length,
      // Maelstrom Weapon spends: [time, from, to, spender, spender icon, stacks back in the same moment]. The spender is
      // the action simc performed in that millisecond, named only when it is a Maelstrom Weapon spender.
      mwSp: mw ? mw.drops.map(([t, from, to, act, id, back]) => [r3(t), from, to, MW_SPENDERS.has(id) ? (names[id] || pretty(act)) + (/_ti$/.test(act) ? " (Thorim's Invocation)" : '') : '', MW_SPENDERS.has(id) ? iconOf(id) : '', back]) : [],
      b: list.map((r) => [r.name, r.icon, r.grp, Math.round(r.up * 1000) / 10, r.n, r.max, r.spans.map(([x, y]) => [r3(x), r3(y)]), r.max > 1 && r.steps ? r.steps.map(([t, v]) => [r3(t), v]) : 0]),
      nk: keys.length,
      mw: mw ? mw.steps.map(([t, v]) => [r3(t), v]) : [],
    };
  }

  const api = { parseTimeline, namesFromJson, compactTimeline, pretty };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.SimcTimeline = api;
  if (!root.document || !root.mountDC) return;

  // ---------- The view (boards T1 with S1 for Quick, T3 for Compare) ----------
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const SEG_ON = 'background: #1A3253; border: 1px solid #5B9DF0; color: #E6EDF8; padding: 6px 12px; min-height: 36px';
  const SEG_OFF = 'background: #1A2539; border: 1px solid #2D3D5C; color: #A9B8CD; padding: 6px 12px; min-height: 36px';
  const COL = { cd: '#E8C46A', proc: '#3FC9F2', pet: '#6FCB7F', other: '#7B95BD', mw: '#5B9DF0' };
  const VAL_DIM = 'font-size: 12px; color: #7B8CA5; font-variant-numeric: tabular-nums';
  // A narrow host (a phone) keeps the icon and the number of each row and gives the rest of the width to the chart.
  const NARROW = 640;
  const LAY = { wide: { label: 260, side: 16 }, small: { label: 54, side: 10 } };
  const SMALL_VARS = '--tl-label: ' + LAY.small.label + 'px; --tl-side: ' + LAY.small.side + 'px; --tl-gap: 5px; --tl-pad: 6px; --tl-caps: 0.03em; --tl-head: ' + LAY.small.side + 'px; ';
  const mmss = (t, dec) => { const m = Math.floor(t / 60), x = t - 60 * m; return m + ':' + (dec ? x.toFixed(1).padStart(4, '0') : String(Math.floor(x)).padStart(2, '0')); };
  const mix = (hex, k) => { const a = [0x1A, 0x25, 0x39], h = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 'rgb(' + h.map((v, i) => Math.round(a[i] + (v - a[i]) * k)).join(', ') + ')'; };
  // Height of a Maelstrom Weapon piece: 1 stack 11 px up to 10 stacks 36 px, on a 2 px floor of the 40 px row.
  const tallH = (v, max, H) => 11 + Math.round((H - 15) * (v - 1) / (max - 1));
  const valueAt = (steps, t) => { let v = 0; for (const [x, n] of steps) { if (x <= t) v = n; else break; } return v; };
  function stepPts(steps, v0, v1, H, max) {
    const y = (v) => (H - 2 - (v / max) * (H - 6)).toFixed(1);
    let cur = valueAt(steps, v0);
    const pts = ['0,' + y(cur)];
    for (const [t, v] of steps) {
      if (t <= v0) continue;
      if (t >= v1) break;
      const x = ((t - v0) / (v1 - v0) * 1000).toFixed(1);
      pts.push(x + ',' + y(cur), x + ',' + y(v));
      cur = v;
    }
    pts.push('1000,' + y(cur));
    return pts.join(' ');
  }
  const ARROW = 'width: 32px; height: 32px; background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 0; font-size: 18px; line-height: 1';
  const ROW = 'display: grid; grid-template-columns: var(--tl-label, 260px) minmax(0, 1fr)';
  const LABEL = 'display: flex; align-items: center; justify-content: space-between; gap: var(--tl-gap, 8px); min-width: 0; padding-right: var(--tl-pad, 10px)';
  const PULL = 'touch-action: pan-y; user-select: none; -webkit-user-select: none; cursor: {{t.hand}}" onPointerDown="{{t.swDown}}" onPointerMove="{{t.swMove}}" onPointerUp="{{t.swUp}}" onPointerCancel="{{t.swStop}}"';
  const BLOCK = `<sc-if value="{{busy}}" hint-placeholder-val="{{ false }}"><div style="min-height: 160px; display: flex; align-items: center; justify-content: center; color: #A9B8CD; font-size: 14px">{{status}}</div></sc-if>
<sc-if value="{{ready}}" hint-placeholder-val="{{ true }}">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px">
<span style="color: #A9B8CD; font-size: 14px">{{t.info}}</span>
<span style="flex: 1"></span>
<div style="display: flex; gap: 4px; align-items: center"><span style="color: #7B8CA5; font-size: 13px; margin-right: 4px">View</span><sc-for list="{{t.viewSeg}}" as="s"><button style="{{s.style}}" onClick="{{s.pick}}" aria-pressed="{{s.on}}">{{s.label}}</button></sc-for></div>
<div style="display: flex; gap: 4px; align-items: center"><sc-for list="{{t.procSeg}}" as="s"><button style="{{s.style}}" onClick="{{s.pick}}" aria-pressed="{{s.on}}">{{s.label}}</button></sc-for></div>
<div style="display: flex; gap: 4px; align-items: center"><sc-for list="{{t.buffSeg}}" as="s"><button style="{{s.style}}" onClick="{{s.pick}}" aria-pressed="{{s.on}}">{{s.label}}</button></sc-for></div>
</div>
<div style="{{navRow}}">
<div style="display: flex; align-items: center; gap: 6px">
<button aria-label="Earlier" style="${ARROW}" onClick="{{t.panPrev}}">‹</button>
<button aria-label="Later" style="${ARROW}" onClick="{{t.panNext}}">›</button>
<span style="margin-left: 4px; font-size: 13px; color: #A9B8CD; font-variant-numeric: tabular-nums">{{t.range}}</span>
</div>
<div style="position: relative; height: 34px; background: #0C1320; border: 1px solid #2D3D5C; cursor: grab; touch-action: none; user-select: none" onPointerDown="{{t.ovDown}}" onPointerMove="{{t.ovMove}}" onPointerUp="{{t.ovUp}}">
<svg viewBox="0 0 1000 32" preserveAspectRatio="none" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none" aria-hidden="true"><polyline points="{{t.ovLine}}" fill="none" stroke="#2F5D8F" stroke-width="1" vector-effect="non-scaling-stroke"></polyline></svg>
<sc-for list="{{t.ovMarks}}" as="m"><div style="{{m.style}}"></div></sc-for>
<div style="{{t.ovWin}}"></div>
</div>
</div>
<div style="${ROW}; align-items: end; ${PULL}><div style="min-height: 18px"></div><div style="position: relative; height: 18px"><sc-for list="{{t.ticks}}" as="k"><span style="{{k.style}}">{{k.label}}</span></sc-for></div></div>
<div style="position: relative; ${PULL}>
<div style="position: absolute; top: 0; bottom: 0; left: var(--tl-label, 260px); right: 0; pointer-events: none"><sc-for list="{{t.ticks}}" as="k"><div style="{{k.line}}"></div></sc-for></div>
<sc-if value="{{t.hasMw}}"><div style="${ROW}; align-items: center">
<div style="${LABEL}" onMouseEnter="{{t.mwTip}}" onMouseLeave="{{unhover}}"><img src="{{t.mwIcon}}" alt="" draggable="false" style="width: 20px; height: 20px; border: 1px solid #2D3D5C; flex: none"><sc-if value="{{wide}}"><span style="flex: 1; min-width: 0; white-space: nowrap; font-size: 14px; color: #E6EDF8">Maelstrom Weapon</span></sc-if></div>
<div style="{{t.mwRowBox}}"><sc-for list="{{t.mwCells}}" as="g"><div style="{{g.style}}" onMouseEnter="{{g.enter}}" onMouseLeave="{{unhover}}">{{g.label}}</div></sc-for></div>
</div>
<div style="${ROW}; align-items: center; border-bottom: 1px solid #1A2539">
<div style="padding-right: var(--tl-pad, 10px); text-align: right; font-size: 12px; color: #7B8CA5">Spent</div>
<div style="position: relative; height: 30px; overflow: hidden"><sc-for list="{{t.mwSpends}}" as="g"><span style="{{g.style}}" onMouseEnter="{{g.enter}}" onMouseLeave="{{unhover}}">{{g.label}}</span></sc-for></div>
</div></sc-if>
<div style="${ROW}; padding: 6px 0 2px"><div style="display: flex; justify-content: space-between; padding-right: var(--tl-pad, 10px); white-space: nowrap; font-size: 12px; font-weight: 600; letter-spacing: var(--tl-caps, 0.08em); color: #7B8CA5"><span>PRESSES</span><sc-if value="{{wide}}"><span style="display: flex; gap: 8px"><sc-if value="{{t.procs}}"><span style="color: #3FC9F2">FREE</span></sc-if><span>COUNT</span></span></sc-if></div><sc-if value="{{t.procs}}"><div style="display: flex; align-items: center; gap: 6px; padding-left: 6px; font-size: 12px; line-height: 14px; color: #7B8CA5; white-space: nowrap"><span style="width: 12px; height: 12px; box-sizing: border-box; border: 1px solid #3FC9F2; background: #172133"></span>Free cast</div></sc-if></div>
<sc-for list="{{t.rows}}" as="r">
<div style="${ROW}; align-items: center; height: 24px; border-bottom: 1px solid #141E2E">
<div style="${LABEL}" onMouseEnter="{{r.tip}}" onMouseLeave="{{unhover}}"><sc-if value="{{r.icon}}"><img src="{{r.icon}}" alt="" draggable="false" style="width: 20px; height: 20px; border: 1px solid #2D3D5C; flex: none"></sc-if><sc-if value="{{r.noIcon}}"><span style="width: 20px; height: 20px; border: 1px solid #2D3D5C; background: #172133; flex: none; box-sizing: border-box"></span></sc-if><sc-if value="{{wide}}"><span style="flex: 1; min-width: 0; white-space: nowrap; font-size: 14px">{{r.name}}</span></sc-if><span style="{{t.nBox}}"><sc-if value="{{r.free}}"><span style="color: #3FC9F2">{{r.free}}</span></sc-if><span style="{{t.nStyle}}">{{r.n}}</span></span></div>
<div style="position: relative; height: 24px; overflow: hidden"><sc-for list="{{r.marks}}" as="m"><sc-if value="{{m.isIcon}}"><img src="{{m.icon}}" alt="" draggable="false" style="{{m.style}}" onMouseEnter="{{m.enter}}" onMouseLeave="{{unhover}}"></sc-if><sc-if value="{{m.isTick}}"><span style="{{m.style}}" onMouseEnter="{{m.enter}}" onMouseLeave="{{unhover}}"></span></sc-if></sc-for></div>
</div>
</sc-for>
<sc-if value="{{t.hasHits}}"><div style="${ROW}; padding: 8px 0 2px"><div style="display: flex; justify-content: space-between; padding-right: var(--tl-pad, 10px); white-space: nowrap; font-size: 12px; font-weight: 600; letter-spacing: var(--tl-caps, 0.08em); color: #7B8CA5"><span>PROCS</span><sc-if value="{{wide}}"><span>HITS</span></sc-if></div></div></sc-if>
<sc-for list="{{t.hits}}" as="h">
<div style="${ROW}; align-items: center; height: 18px">
<div style="${LABEL}" onMouseEnter="{{h.tip}}" onMouseLeave="{{unhover}}"><sc-if value="{{h.icon}}"><img src="{{h.icon}}" alt="" draggable="false" style="width: 16px; height: 16px; flex: none"></sc-if><sc-if value="{{h.noIcon}}"><span style="width: 16px; height: 16px; border: 1px solid #2D3D5C; background: #172133; flex: none; box-sizing: border-box"></span></sc-if><sc-if value="{{wide}}"><span style="flex: 1; min-width: 0; white-space: nowrap; font-size: 13px">{{h.name}}</span></sc-if><span style="${VAL_DIM}">{{h.n}}</span></div>
<div style="position: relative; height: 18px; overflow: hidden"><sc-for list="{{h.marks}}" as="g"><span style="{{g.style}}" onMouseEnter="{{g.enter}}" onMouseLeave="{{unhover}}"></span></sc-for></div>
</div>
</sc-for>
<div style="${ROW}; padding: 8px 0 2px"><div style="display: flex; justify-content: space-between; padding-right: var(--tl-pad, 10px); white-space: nowrap; font-size: 12px; font-weight: 600; letter-spacing: var(--tl-caps, 0.08em); color: #7B8CA5"><span>BUFFS</span><sc-if value="{{wide}}"><span>UPTIME</span></sc-if></div></div>
<sc-for list="{{t.buffs}}" as="b">
<div style="${ROW}; align-items: center; height: 18px">
<div style="${LABEL}" onMouseEnter="{{b.tip}}" onMouseLeave="{{unhover}}"><sc-if value="{{b.icon}}"><img src="{{b.icon}}" alt="" draggable="false" style="width: 16px; height: 16px; flex: none"></sc-if><sc-if value="{{b.noIcon}}"><span style="width: 16px; height: 16px; border: 1px solid #2D3D5C; background: #172133; flex: none; box-sizing: border-box"></span></sc-if><sc-if value="{{wide}}"><span style="flex: 1; min-width: 0; white-space: nowrap; font-size: 13px">{{b.name}}</span></sc-if><span style="${VAL_DIM}">{{b.up}}</span></div>
<div style="position: relative; height: 18px; overflow: hidden"><sc-for list="{{b.segs}}" as="g"><div style="{{g.style}}" onMouseEnter="{{g.enter}}" onMouseLeave="{{unhover}}">{{g.label}}</div></sc-for></div>
</div>
</sc-for>
</div>
</sc-if>`;
  const MARKUP = `<sc-if value="{{isQuick}}"><div style="{{vars}}padding: 12px var(--tl-side, 16px) 16px; display: flex; flex-direction: column; gap: 8px">${BLOCK}</div></sc-if>
<sc-if value="{{isCompare}}"><section style="{{vars}}background: #121A28; border: 1px solid #2D3D5C">
<div style="padding: 9px var(--tl-head, 14px); background: #1A2539; border-bottom: 1px solid #2D3D5C; color: #C9D4E5">Timeline</div>
<div style="padding: 12px var(--tl-side, 16px) 16px; display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding-bottom: 4px"><sc-for list="{{actorSeg}}" as="s"><button style="{{s.style}}" onClick="{{s.pick}}" aria-pressed="{{s.on}}"><span style="color: #7B8CA5; margin-right: 6px">{{s.letter}}</span>{{s.label}}</button></sc-for></div>
${BLOCK}
</div></section></sc-if>
<sc-if value="{{tip.show}}"><div style="{{tip.style}}"><div style="display: flex; align-items: center; gap: 8px"><sc-if value="{{tip.icon}}"><img src="{{tip.icon}}" alt="" style="width: 22px; height: 22px; border: 1px solid #2D3D5C"></sc-if><span style="color: #E6EDF8; font-weight: 600">{{tip.title}}</span></div><div style="color: #7FC4F5; font-size: 13px">{{tip.sub}}</div><sc-for list="{{tip.lines}}" as="l"><div style="color: #C9D4E5; font-size: 13px">{{l.text}}</div></sc-for></div></sc-if>`;

  class TimelineView extends root.DCLogic {
    constructor() { super(); this.state = { span: null, v0: 0, procs: 1, allBuffs: false, tip: null, actor: null }; this.chartPx = 900; this.small = false; }
    // Until a view is picked: 30 s, and 15 s on a phone, where 30 s has no room for the icons.
    span() { return this.state.span === null ? (this.small ? 15 : 30) : this.state.span; }
    tipAt(ev, t) {
      const W = root.innerWidth || 1440, H = root.innerHeight || 900;
      const x = ev.clientX + 290 > W ? ev.clientX - 284 : ev.clientX + 14, y = ev.clientY + 150 > H ? ev.clientY - 140 : ev.clientY + 16;
      // On a phone neither side has room for the box: it goes above the finger, inside the screen.
      if (this.small) { const up = ev.clientY > 190; this.setState({ tip: Object.assign({ x: Math.max(8, Math.min(W - 278, ev.clientX - 135)), y: up ? null : ev.clientY + 28, up: up ? H - ev.clientY + 22 : null }, t) }); return; }
      this.setState({ tip: Object.assign({ x, y }, t) });
    }
    // One drawing per frame, however many moves arrive in it.
    show(v0) {
      this.next = v0;
      if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.setState({ v0: this.next, tip: null }); });
    }
    halt() { this.speed = 0; }
    glide(speed, clamp) {
      let last = performance.now(), at = this.next;
      this.speed = speed;
      const step = (now) => {
        if (!this.speed) return;
        const dt = Math.min(50, Math.max(0, now - last)), to = clamp(at + this.speed * dt);
        last = now;
        if (dt && to === at) { this.speed = 0; return; }
        at = to;
        this.setState({ v0: at });
        this.speed *= Math.exp(-dt / 320);
        if (Math.abs(this.speed) < Math.abs(speed) / 40) this.speed = 0; else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    win(len) {
      const pick = this.span(), span = pick === 'all' ? len : Math.min(pick, len);
      const v0 = Math.max(0, Math.min(len - span, this.state.v0));
      return { span, v0, v1: v0 + span };
    }
    frame(len, w) {
      const { span, v0, v1 } = w;
      const clamp = (x) => Math.max(0, Math.min(len - span, x));
      const px1 = this.chartPx / span, on = this.span();
      const step = this.small ? [2, 5, 10, 15, 30, 60].find((s) => s * px1 >= 42) || 60 : span <= 15 ? 2 : span <= 30 ? 5 : span <= 60 ? 10 : 30;
      const ticks = [];
      for (let t = Math.ceil(v0 / step) * step; t <= v1 + 1e-6; t += step) {
        const x = (t - v0) / span * 100, px = (t - v0) * px1, edge = this.small ? 14 : 0;
        ticks.push({ label: mmss(t), style: 'position: absolute; left: ' + x + '%; transform: translateX(' + (x < 2 || px < edge ? '0' : x > 98 || px > this.chartPx - edge ? '-100%' : '-50%') + '); font-size: 12px; color: #7B8CA5; white-space: nowrap; font-variant-numeric: tabular-nums',
          line: 'position: absolute; top: 0; bottom: 0; left: ' + x + '%; width: 1px; background: #18233A' });
      }
      const pick = (ns) => { const n = ns === 'all' ? len : ns, c = v0 + span / 2; this.halt(); this.setState({ span: ns, v0: Math.max(0, Math.min(len - n, c - n / 2)), tip: null }); };
      return {
        ticks, range: mmss(v0) + ' to ' + mmss(v1),
        viewSeg: [['all', 'Whole fight'], [60, '1 min'], [30, '30 s'], [15, '15 s']].map(([id, label]) => ({ label, on: on === id, style: on === id ? SEG_ON : SEG_OFF, pick: () => pick(id) })),
        procSeg: [[0, 'Presses only'], [1, 'Key procs'], [2, 'All procs']].map(([id, label]) => ({ label, on: this.state.procs === id, style: this.state.procs === id ? SEG_ON : SEG_OFF, pick: () => this.setState({ procs: id, tip: null }) })),
        buffSeg: [[false, 'Key buffs'], [true, 'All buffs']].map(([id, label]) => ({ label, on: this.state.allBuffs === id, style: this.state.allBuffs === id ? SEG_ON : SEG_OFF, pick: () => this.setState({ allBuffs: id, tip: null }) })),
        panPrev: () => { this.halt(); this.setState({ v0: clamp(v0 - span / 2) }); }, panNext: () => { this.halt(); this.setState({ v0: clamp(v0 + span / 2) }); },
        ovWin: 'position: absolute; top: -1px; bottom: -1px; left: ' + (v0 / len * 100) + '%; width: ' + (span / len * 100) + '%; border: 1px solid #3FC9F2; background: rgba(63, 201, 242, 0.12); box-sizing: border-box; pointer-events: none',
        ovDown: (ev) => {
          this.halt();
          const r = ev.currentTarget.getBoundingClientRect(), t = (ev.clientX - r.left) / r.width * len;
          const off = t >= v0 && t <= v1 ? t - v0 : span / 2;
          if (ev.currentTarget.setPointerCapture) ev.currentTarget.setPointerCapture(ev.pointerId);
          this.drag = { r, off };
          this.setState({ v0: clamp(t - off), tip: null });
        },
        ovMove: (ev) => { if (!this.drag) return; const t = (ev.clientX - this.drag.r.left) / this.drag.r.width * len; this.setState({ v0: clamp(t - this.drag.off) }); },
        ovUp: () => { this.drag = null; },
        // The chart is pulled sideways by a finger or the mouse and glides on after a flick; up and down still scrolls the
        // page (touch-action: pan-y).
        hand: this.swipe && this.swipe.on ? 'grabbing' : 'grab',
        swDown: (ev) => {
          this.halt();
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          this.swipe = { x: ev.clientX, v0, on: false, lx: ev.clientX, lt: ev.timeStamp, v: 0 };
        },
        swMove: (ev) => {
          const w = this.swipe;
          if (!w) return;
          if (ev.pointerType === 'mouse' && !(ev.buttons & 1)) { this.swipe = null; this.forceUpdate(); return; }
          if (!w.on) {
            if (Math.abs(ev.clientX - w.x) < (ev.pointerType === 'mouse' ? 4 : 8)) return;
            w.on = true; w.x = w.lx = ev.clientX; w.lt = ev.timeStamp;
            if (ev.currentTarget.setPointerCapture) ev.currentTarget.setPointerCapture(ev.pointerId);
          }
          const dt = ev.timeStamp - w.lt;
          if (dt > 0) { w.v = 0.6 * (ev.clientX - w.lx) / dt + 0.4 * w.v; w.lx = ev.clientX; w.lt = ev.timeStamp; }
          this.show(clamp(w.v0 - (ev.clientX - w.x) / px1));
        },
        swUp: (ev) => {
          const w = this.swipe;
          this.swipe = null;
          if (!w || !w.on) return;
          this.forceUpdate();
          if (ev.timeStamp - w.lt < 80 && Math.abs(w.v) > 0.15) this.glide(-w.v / px1, clamp);
        },
        swStop: () => { this.swipe = null; },
      };
    }
    hitText([dmg, n, crits]) {
      if (!n) return [];
      return [{ text: n === 1 ? 'Hit for ' + fmt(dmg) + (crits ? ' (crit)' : '') : n + ' hits for ' + fmt(dmg) + (crits ? ', ' + crits + (crits === 1 ? ' crit' : ' crits') : '') }];
    }
    freeTip(run, row, k) {
      const [t, by, d] = row[3][k], sp = run.mwSp.find((x) => x[0] === t && x[3]);
      const lines = by ? [{ text: 'From ' + by }] : [];
      // Its own spend is said plainly; on a strike the line names the bolt the strike sent.
      if (sp) lines.push({ text: (sp[3].startsWith(row[0]) ? 'Spent ' + (sp[1] - sp[2]) + ' Maelstrom Weapon' : sp[3] + ' spent ' + (sp[1] - sp[2])) + (sp[5] ? ', ' + sp[5] + ' came back' : '') });
      return { icon: row[1], title: row[0] + ' (free)', sub: mmss(t, true) + ' · free cast ' + (k + 1) + ' of ' + row[3].length, lines: lines.concat(this.hitText(d)) };
    }
    // One mark per moment a proc lands; marks that would touch become one block that says how many hits it holds.
    hitRows(run, w, rows) {
      const { span, v0, v1 } = w, px1 = this.chartPx / span;
      return rows.map(([name, icon, grp, n, share, ev]) => {
        const blocks = [];
        for (const [t, d] of ev) {
          if (t < v0 - 0.5 || t > v1 + 0.5) continue;
          const b = blocks[blocks.length - 1];
          if (b && (t - b.t1) * px1 < 3) { b.t1 = t; b.d = b.d.map((x, i) => x + d[i]); } else blocks.push({ t0: t, t1: t, d });
        }
        const of = share + '% of the damage this fight';
        return { name, icon, noIcon: !icon, n: this.small && n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n),
          marks: blocks.map((b) => ({ style: 'position: absolute; left: calc(' + ((b.t0 - v0) / span * 100) + '% - 2px); width: ' + (6 + (b.t1 - b.t0) * px1) + 'px; box-sizing: border-box; padding: 0 2px; background: ' + COL[grp] + ' content-box; bottom: 4px; height: 10px',
            enter: (ev2) => this.tipAt(ev2, { icon, title: name, sub: mmss(b.t0, true) + (b.t1 - b.t0 >= 0.05 ? ' to ' + mmss(b.t1, true) : ''), lines: this.hitText(b.d).concat({ text: of }) }) })),
          tip: this.small ? (ev2) => this.tipAt(ev2, { icon, title: name, sub: n + (n === 1 ? ' hit' : ' hits') + ' this fight', lines: [{ text: of }] }) : null };
      });
    }
    pressTip(run, ci) {
      const [t, a, mw, ups, d] = run.c[ci], ab = run.ab[a];
      let k = 0;
      for (let i = 0; i <= ci; i++) if (run.c[i][1] === a) k++;
      const keys = ups.filter(([ri]) => ri < run.nk).map(([ri, n]) => run.b[ri][0] + (run.b[ri][5] > 1 ? ' ' + n : ''));
      const sp = run.mwSp.find((x) => x[0] === t && x[3]);
      const lines = run.mw.length ? [{ text: 'Maelstrom Weapon at the press: ' + mw }] : [];
      if (sp) lines.push({ text: sp[3] + ' spent ' + (sp[1] - sp[2]) + (sp[5] ? ', ' + sp[5] + ' came back' : '') });
      lines.push(...this.hitText(d), { text: keys.length ? 'Up: ' + keys.join(', ') : 'No key buff up' });
      return { icon: ab[1], title: ab[0], sub: mmss(t, true) + ' · press ' + k + ' of ' + ab[2], lines };
    }
    // One piece per stretch of constant stacks, its count printed in it when it fits, brighter for more stacks.
    // tall (Maelstrom Weapon): the piece also rises with its stacks, so a sliver still shows its level.
    stackPieces(steps, len, w, color, max, H, name, icon, note, tall) {
      const { span, v0, v1 } = w, out = [], px1 = this.chartPx / span;
      for (let i = 0; i < steps.length; i++) {
        const [t, v] = steps[i], tn = i + 1 < steps.length ? steps[i + 1][0] : len;
        if (v <= 0 || tn <= t || tn <= v0 || t >= v1) continue;
        const x0 = Math.max(t, v0), x1 = Math.min(tn, v1), px = (x1 - x0) * px1, k = 0.3 + 0.7 * v / max, h = tall ? tallH(v, max, H) : 0;
        const pos = 'position: absolute; left: ' + ((x0 - v0) / span * 100) + '%; width: ' + ((x1 - x0) / span * 100) + '%; min-width: 1px; box-sizing: border-box; ' + (this.small && px < 3 ? '' : 'box-shadow: inset 1px 0 0 #121A28; ');
        const ink = 'background: ' + mix(color, k) + '; color: ' + (k > 0.6 ? '#0C1320' : '#E6EDF8') + '; font-size: 11px; font-weight: 600; text-align: center; overflow: hidden; white-space: nowrap; font-variant-numeric: tabular-nums; ';
        out.push({ label: px >= (v >= 10 ? 15 : 9) ? String(v) : '',
          style: tall ? pos + ink + 'bottom: 2px; height: ' + h + 'px; line-height: ' + Math.min(h, 16) + 'px' : pos + ink + 'top: 2px; bottom: 2px; line-height: ' + (H - 4) + 'px',
          enter: (ev) => this.tipAt(ev, { icon, title: name + ': ' + v + (v === 1 ? ' stack' : ' stacks'), sub: mmss(t, true) + ' to ' + mmss(tn, true) + ' (' + (tn - t).toFixed(1) + ' s)', lines: note ? [{ text: note }] : [] }) });
      }
      return out;
    }
    buffRows(run, w, rows) {
      const { span, v0, v1 } = w;
      return rows.map(([name, icon, grp, up, n, max, spans, steps]) => {
        const note = 'This fight: ' + up + '% uptime, ' + n + (n === 1 ? ' time' : ' times');
        let segs = [];
        if (steps) segs = this.stackPieces(steps, run.len, w, COL[grp], max, 18, name, icon, note, false);
        else for (const sp of spans) {
          if (sp[1] <= v0 || sp[0] >= v1) continue;
          const x0 = Math.max(sp[0], v0), x1 = Math.min(sp[1], v1);
          segs.push({ label: '', style: 'position: absolute; left: ' + ((x0 - v0) / span * 100) + '%; width: ' + ((x1 - x0) / span * 100) + '%; min-width: 2px; bottom: 4px; height: 10px; box-shadow: inset 1px 0 0 #121A28; background: ' + COL[grp],
            enter: (ev) => this.tipAt(ev, { icon, title: name, sub: mmss(sp[0], true) + ' to ' + mmss(sp[1], true) + ' (' + (sp[1] - sp[0]).toFixed(1) + ' s)', lines: [{ text: note }] }) });
        }
        return { name, icon, noIcon: !icon, segs, up: !this.small ? up.toFixed(1) + '%' : up > 0 && up < 0.5 ? '<1%' : Math.round(up) + '%',
          tip: this.small ? (ev) => this.tipAt(ev, { icon, title: name, sub: up.toFixed(1) + '% uptime', lines: [{ text: n + (n === 1 ? ' time' : ' times') + ' this fight' }] }) : null };
      });
    }
    single(run, mwIcon) {
      const w = this.win(run.len), f = this.frame(run.len, w);
      const { span, v0, v1 } = w, px1 = this.chartPx / span;
      const first = run.b[0];
      const ends = [-1e9, -1e9], inView = (st) => st >= v0 - 1 && st <= v1 + 1;
      // Pixels a second needs before presses get icons and spends get numbers on a phone.
      const ICON_PX = 11;
      const t = Object.assign(f, {
        info: 'One ' + mmss(run.len) + ' fight · ' + fmt(run.dps) + ' DPS · ' + run.c.length + ' presses', mwIcon, hasMw: run.mw.length > 0,
        ovLine: stepPts(run.mw, 0, run.len, 32, 10),
        ovMarks: first ? first[6].map(([a, b]) => ({ style: 'position: absolute; bottom: 1px; height: 5px; left: ' + (a / run.len * 100) + '%; width: ' + ((b - a) / run.len * 100) + '%; background: ' + COL[first[2]] + '; pointer-events: none' })) : [],
        buffs: this.buffRows(run, w, this.state.allBuffs ? run.b : run.b.slice(0, run.nk)),
        mwCells: this.stackPieces(run.mw, run.len, w, COL.mw, 10, 40, 'Maelstrom Weapon', mwIcon, '', true),
        // Faint guides at the 10 and 5 stack heights.
        mwRowBox: 'position: relative; height: 40px; overflow: hidden; background: linear-gradient(#2D3D5C, #2D3D5C) 0 ' + (38 - tallH(10, 10, 40)) + 'px / 100% 1px no-repeat, linear-gradient(#223049, #223049) 0 ' + (38 - tallH(5, 10, 40)) + 'px / 100% 1px no-repeat',
        // Spend labels take the upper line unless the one before would touch them, then the lower line; with neither quite free, the freer one.
        // On a phone the lines are dealt out over the whole fight, so a label keeps its line while the chart is pulled.
        mwSpends: run.mwSp.filter((sp) => this.small || inView(sp[0])).map(([st, from, to, by, icon, back]) => {
          const x = (st - v0) / span * 100, text = '−' + (from - to), half = (text.length * 7 + 2) / 2, xp = (st - v0) * px1;
          let lane = 0, label = span <= 60 && (!this.small || (px1 >= ICON_PX && Math.min(ends[0], ends[1]) + 1 <= xp - half));
          if (label) { lane = ends[0] + 3 <= xp - half ? 0 : ends[1] + 3 <= xp - half ? 1 : ends[0] <= ends[1] ? 0 : 1; ends[lane] = xp + half; }
          return { st, label: label ? text : '',
            style: label ? 'position: absolute; left: ' + x + '%; top: ' + (lane * 14) + 'px; transform: translateX(-50%); font-size: 11px; font-weight: 600; color: #F2A65A; white-space: nowrap; line-height: 16px; cursor: default; font-variant-numeric: tabular-nums'
              : 'position: absolute; left: ' + x + '%; top: 3px; width: 2px; height: 10px; background: #F2A65A',
            enter: (ev) => this.tipAt(ev, { icon: icon || mwIcon, title: (by || 'Maelstrom Weapon') + ' spent ' + (from - to), sub: mmss(st, true),
              lines: [{ text: 'Maelstrom Weapon ' + from + ' to ' + to }].concat(back ? [{ text: back + ' came back in the same moment' }] : []) }) };
        }).filter((g) => inView(g.st)),
      });
      t.buffSeg[1].label = 'All buffs (' + run.b.length + ')';
      t.procSeg[2].label = 'All procs (' + run.h.length + ')';
      t.procs = this.state.procs > 0;
      t.hits = t.procs ? this.hitRows(run, w, this.state.procs === 2 ? run.h : run.h.slice(0, run.nh)) : [];
      t.hasHits = t.hits.length > 0;
      // Presses keep their column; the free casts stand before it, on a phone above it.
      t.nBox = this.small ? 'display: flex; flex-direction: column; align-items: flex-end; font-size: ' + (t.procs ? '11px; line-height: 11px' : '13px') + '; color: #7B8CA5; font-variant-numeric: tabular-nums' : 'display: flex; font-size: 13px; color: #7B8CA5; font-variant-numeric: tabular-nums';
      t.nStyle = this.small ? '' : 'min-width: ' + (t.procs ? 50 : 0) + 'px; text-align: right';
      const iconMode = span <= 60 && (!this.small || px1 >= ICON_PX), size = this.small ? (px1 >= 22 ? 20 : 16) : span <= 30 ? 20 : 14;
      if (this.small) t.mwTip = (ev) => this.tipAt(ev, { icon: mwIcon, title: 'Maelstrom Weapon', sub: 'Stacks over the fight', lines: [] });
      const freeSize = size - 4;
      const freeMarks = (fr) => fr[3].flatMap(([ft], k) => {
        if (ft < v0 - 2 || ft > v1 + 2) return [];
        const x = (ft - v0) / span * 100, enter = (ev) => this.tipAt(ev, this.freeTip(run, fr, k));
        return [iconMode && fr[1]
          ? { isIcon: true, isTick: false, icon: fr[1], enter, style: 'position: absolute; left: calc(' + x + '% - ' + freeSize / 2 + 'px); top: ' + (24 - freeSize) / 2 + 'px; width: ' + freeSize + 'px; height: ' + freeSize + 'px; border: 1px solid #3FC9F2; box-sizing: border-box' }
          : { isIcon: false, isTick: true, enter, style: 'position: absolute; left: ' + x + '%; top: 11px; width: 2px; height: 8px; background: #3FC9F2' }];
      });
      const row = (name, icon, n, marks, fr) => {
        const f = fr ? fr[3].length : 0, sub = [n || !f ? n + (n === 1 ? ' press' : ' presses') : '', f ? f + (f === 1 ? ' free cast' : ' free casts') : ''].filter(Boolean).join(', ');
        return { name, icon, noIcon: !icon, n: n || !f ? String(n) : this.small ? '' : '0', free: f ? String(f) : '', marks, tip: this.small ? (ev) => this.tipAt(ev, { icon, title: name, sub: sub + ' this fight', lines: [] }) : null };
      };
      t.rows = run.ab.map(([name, icon, n], ai) => {
        const marks = [];
        run.c.forEach((c, ci) => {
          if (c[1] !== ai || c[0] < v0 - 2 || c[0] > v1 + 2) return;
          const x = (c[0] - v0) / span * 100;
          marks.push(iconMode && icon
            ? { isIcon: true, isTick: false, icon, style: 'position: absolute; left: calc(' + x + '% - ' + size / 2 + 'px); top: ' + (24 - size) / 2 + 'px; width: ' + size + 'px; height: ' + size + 'px; border: 1px solid #0C1320; box-sizing: border-box', enter: (ev) => this.tipAt(ev, this.pressTip(run, ci)) }
            : { isIcon: false, isTick: true, style: 'position: absolute; left: ' + x + '%; top: 5px; width: 2px; height: 14px; background: #7FB1F5', enter: (ev) => this.tipAt(ev, this.pressTip(run, ci)) });
        });
        const fr = t.procs && run.f.find((x) => x[2] === ai);
        return row(name, icon, n, fr ? marks.concat(freeMarks(fr)) : marks, fr);
      });
      if (t.procs) for (const fr of run.f) if (fr[2] < 0) t.rows.push(row(fr[0], fr[1], 0, freeMarks(fr), fr));
      return t;
    }
    renderVals() {
      const p = this.props, s = this.state, runs = p.runs || [];
      // Compare opens on the top result, as the board does.
      const best = runs.reduce((bi, r, i) => (r.dps10k > (runs[bi] ? runs[bi].dps10k : -1) ? i : bi), 0);
      const ai = s.actor !== null && s.actor < runs.length ? s.actor : best;
      const shown = runs[ai];
      const ready = !!(shown && shown.run);
      const tip = s.tip;
      return {
        wide: !this.small, vars: this.small ? SMALL_VARS : '',
        navRow: this.small ? 'display: flex; flex-direction: column; gap: 8px' : ROW + '; align-items: center',
        isQuick: p.kind !== 'compare', isCompare: p.kind === 'compare', ready, busy: !ready, status: (shown && shown.status) || p.status || 'Simming one fight for the timeline...',
        t: ready ? this.single(shown.run, p.mwIcon || '') : {},
        actorSeg: runs.map((r, i) => ({ letter: r.letter, label: r.name, on: i === ai, style: i === ai ? SEG_ON : SEG_OFF, pick: () => this.setState({ actor: i, tip: null }) })),
        tip: tip ? { show: true, icon: tip.icon, title: tip.title, sub: tip.sub, lines: tip.lines,
          style: 'position: fixed; z-index: 50; left: ' + tip.x + 'px; ' + (tip.up ? 'bottom: ' + tip.up : 'top: ' + tip.y) + 'px; width: 270px; box-sizing: border-box; padding: 9px 11px; display: flex; flex-direction: column; gap: 3px; background: #0C1320; border: 1px solid #3E6E9A; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5); pointer-events: none' }
          : { show: false },
        unhover: () => this.setState({ tip: null }),
      };
    }
  }

  // Mounts (or updates) the timeline in a host the page leaves alone (data-keep). props: { kind: 'quick' | 'compare',
  // mwIcon, status, runs: [{ letter, name, dps10k, run (compactTimeline output) or null, status }] }.
  api.mount = function (host, props) {
    // A host hidden behind another tab has no width: measure again on every mount call (the page calls it on show).
    if (host.__tl) { host.__tl.props = props; host.__tl.measure(); host.__tl.forceUpdate(); return host.__tl; }
    const comp = root.mountDC(host, MARKUP, TimelineView, props);
    // Chart width: the host less the padding (and the Compare section's border) and the label column. A hidden host has
    // no width: the window says whether this is a phone until the page shows it.
    const measure = () => {
      const W = host.getBoundingClientRect().width || root.innerWidth || 1440;
      comp.small = W < NARROW;
      const lay = comp.small ? LAY.small : LAY.wide;
      comp.chartPx = Math.max(50, W - (comp.props.kind === 'compare' ? 2 : 0) - 2 * lay.side - lay.label);
    };
    comp.measure = measure;
    measure();
    root.addEventListener('resize', () => { if (host.isConnected) { measure(); comp.forceUpdate(); } });
    host.__tl = comp;
    comp.forceUpdate();
    return comp;
  };
})(typeof self !== 'undefined' ? self : this);
