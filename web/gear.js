'use strict';
// What every actor of an input wears, read from the engine's own log of that input (debug=1): real stats, weapon damage, effects and the
// set bonuses that are on, for copies and overridden slots too. data/items.json adds what the log leaves out: names, pictures and the words of the effects.
(function (root) {
  const SLOTS = ['head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'finger1', 'finger2', 'trinket1', 'trinket2', 'main_hand', 'off_hand'];
  const ORDER = ['head', 'neck', 'shoulders', 'shirt', 'chest', 'waist', 'legs', 'feet', 'wrists', 'hands', 'finger1', 'finger2', 'trinket1', 'trinket2', 'back', 'main_hand', 'off_hand', 'ranged', 'tabard'];
  const WHERE = { shoulders: 'Shoulder', wrists: 'Wrist', finger1: 'Finger', finger2: 'Finger', trinket1: 'Trinket', trinket2: 'Trinket', main_hand: 'Main Hand', off_hand: 'Off Hand' };
  const KIND = { neck: 'jewelry', finger1: 'jewelry', finger2: 'jewelry', trinket1: 'trinket', trinket2: 'trinket', main_hand: 'weapon', off_hand: 'weapon' };
  const QUAL = { poor: 0, common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, artifact: 6, heirloom: 7 };
  const STAT = [['Armor', 'Armor'], ['Agi', ''], ['Str', ''], ['Int', ''], ['AgiInt', ''], ['StrAgi', ''], ['StrInt', ''], ['StrAgiInt', ''], ['Sta', 'Stamina'], ['Crit', 'Critical Strike'], ['Haste', 'Haste'],
    ['Mastery', 'Mastery'], ['Vers', 'Versatility'], ['Leech', 'Leech'], ['Avoidance', 'Avoidance'], ['RunSpeed', 'Speed']];
  const MAIN = { Agi: 'Agility', Str: 'Strength', Int: 'Intellect' }, TIER_SLOTS = ['head', 'shoulders', 'chest', 'hands', 'legs'];
  const SMALL = new Set(['of', 'the', 'a', 'an', 'and', 'in', 'on']);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const pretty = (s) => String(s).split('_').filter(Boolean).map((w, i) => (i && SMALL.has(w) ? w : cap(w))).join(' ');

  // data/items.json, opened up: item id -> [picture, name, set].
  function openPool(raw) {
    const at = new Map(); let id = 0;
    raw.items.id.forEach((d, i) => { id += d; at.set(id, raw.icons[raw.items.ic[i]] || 0); });
    return Object.assign({}, raw, { at });
  }
  // A number that grows with item level (make_item_pool.py say).
  function grown(pool, f, kind, il) {
    if (f[0] === 'raw') return f[1][Math.max(0, Math.min(f[1].length - 1, il - pool.low))];
    const [name, m, how, dec, c] = f, cv = pool.curves[name === 'kind' ? kind : name], p = 10 ** dec, b = cv[Math.max(0, Math.min(cv.length - 1, il - pool.low))], fl = (x) => Math.floor(x + 1e-6);
    const v = how === 'x' ? fl(c * fl(m * b) * p + 0.5) / p : how === 'f' ? fl(m * b * p) / p : how === 'r' ? fl(m * b * p + 0.5) / p : fl(fl(m * b * 10 + 0.5) / 10 * p) / p;
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  // The words of an effect at an item level; '' when the table has none.
  function words(pool, spell, kind, il) {
    const x = pool.fx[spell]; if (!x) return '';
    const [text, nums] = typeof x[1] === 'string' ? [x[1], x[2]] : x[1][kind] || ['', []];
    return text.replace(/\{(\d+)\}/g, (_, n) => grown(pool, nums[n], kind, il));
  }
  const part = (line, k) => (line.match(new RegExp(' ' + k + '=\\{ (.*?) \\}')) || ['', ''])[1];

  // A set in this spec's own words.
  const setOf = (pool, id, spec) => { const x = pool.sets[id]; return x ? { n: x.n, b: (x.s && x.s[spec]) || x.b } : null; };
  // Who wears it: the primary stat, and for a spec other than the page's own its class's Season 2 and Season 3 set.
  function wearer(p, pool) {
    const at = (((p.collected_data || {}).buffed_stats || {}).attribute) || {}, spec = p.specialization || '', best = [['Agi', at.agility], ['Str', at.strength], ['Int', at.intellect]].sort((a, b) => (b[1] || 0) - (a[1] || 0))[0], out = { spec, main: best[1] ? best[0] : 'Agi' };
    if (spec && spec !== 'Enhancement Shaman') { out.sets = {}; for (const id of Object.keys(pool.season || {})) if (((pool.sets[id] || {}).s || {})[spec]) out.sets[pool.season[id]] = setOf(pool, id, spec); }
    return out;
  }

  function itemOf(line, encoded, four, pool, who) {
    const g = (k) => (line.match(new RegExp('\\b' + k + '=(\\S+)')) || ['', ''])[1], id = Number(g('id')), slot = g('slot'), il = Number(g('ilevel')), kind = KIND[slot] || 'armor', type = g('type').split('/').pop();
    const opt = {}; for (const x of String(encoded || '').split(',')) { const k = x.indexOf('='); if (k > 0) opt[x.slice(0, k)] = x.slice(k + 1); }
    const list = (k) => (opt[k] || '').split(/[/:]/).map(Number).filter(Boolean), bonus = list('bonus_id'), it = { id, n: pool.items.n[id] || pretty(g('name')), q: QUAL[g('quality')] ?? 4, il, slot: WHERE[slot] || cap(slot), ic: pool.at.get(id) || 0 };
    it.type = { mail: 'Mail', cloth: slot === 'back' ? '' : 'Cloth', leather: 'Leather', plate: 'Plate', misc: '' }[type] ?? type.replace('onehanded_', '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const st = {}; for (const m of part(line, 'stats').matchAll(/\+?(\d+) (\w+)/g)) st[m[2]] = Number(m[1]);
    it.st = STAT.filter(([k]) => k in st).map(([k, n]) => [n || (k.includes(who.main) ? MAIN[who.main] : MAIN[k.slice(0, 3)]), st[k]]);
    const dmg = line.match(/damage=\{ (\d+) - (\d+) \} speed=([\d.]+)/); if (dmg) it.dmg = [Number(dmg[1]), Number(dmg[2]), Number(dmg[3])];
    const mk = [], fx = [], says = (s) => (who.main === 'Agi' ? s : s.replace(/\bAgility\b/g, MAIN[who.main]));
    for (const [, how, sid] of line.matchAll(/proc=On(Use|Equip)\/(\d+)/g)) {
      const d = says(words(pool, sid, kind, il)), fab = pool.fabled[sid];
      if (fab) {
        mk.push('fabled'); it.fab = fab[0]; fx.push({ k: 'Fabled', n: fab[0], d });
        const more = says(words(pool, fab[2], kind, il) || pool.fabled2[fab[2]] || ''); if (more) fx.push({ k: 'Fabled', n: fab[1], d: more });
      } else if (d) {
        const cd = line.match(new RegExp('type=use source=item driver=' + sid + '\\b[^}]*? cd=([\\d.]+)')), n = pool.fx[sid][0];
        fx.push(Object.assign({ k: how, n: n !== it.n ? n : '', d }, cd ? { cd: Math.floor(Number(cd[1])) } : {}));
      }
    }
    if (fx.length) it.fx = fx;
    const own = pool.items.set[id] || 0, tags = bonus.filter((b) => b in pool.tagof).map((b) => pool.tags[pool.tagof[b]]);
    const season = (pool.season || {})[own] || 0;
    if (season || (four && TIER_SLOTS.includes(slot))) { mk.push('tier'); it.set = season || 3; if (!own) it.cat = 1; } else if (own) { it.pair = own; if (who.sets) it.words = setOf(pool, own, who.spec); }
    if (who.sets && TIER_SLOTS.includes(slot)) it.sets = who.sets;
    if (bonus.includes(9627) || tags.some((t) => t.includes('Crafted'))) mk.push('crafted');
    if (mk.length) it.mk = mk;
    if (tags.length) it.tag = tags;
    const gems = list('gem_id'); if (gems.length) it.g = gems.every((x) => pool.gems[x]) ? gems.map((x) => ({ n: pool.gems[x][0], t: pool.gems[x][2], ic: pool.gems[x][1] })) : [{ n: '', t: part(line, 'gems') || 'Gem', ic: 0 }];
    const e = Number(opt.enchant_id || 0), en = part(line, 'enchant');
    if (pool.ench[e]) it.e = { n: pool.ench[e][0], t: pool.ench[e][1] || '' }; else if (e && en) it.e = { n: pretty(en.replace(/^enchant_[a-z]+__/, '').replace(/_\d$/, '')), t: '' };
    return it;
  }

  // The actors of one run in the order simc lists them: what each wears and which tier bonuses are on ({ 2: pieces of Season 2, 3: pieces of Season 3 }).
  // The log names the actor above its set bonuses only. The items come later, one actor after the other in the same order and each in the engine's slot order,
  // so a step back in that order is the next actor. Items that are not the ones simc's own result names for the actor are never shown.
  function readGear(log, players, pool) {
    const sets = {}, blocks = [], id = (s, k) => (s.match(new RegExp('(?:^|[ ,])' + k + '=([^\\s,]+)')) || ['', ''])[1]; let name = '', last = 99;
    for (const l of String(log).split('\n')) {
      let m = l.match(/ Initializing items for Player '(.*)'\.\s*$/);
      if (m) { name = m[1]; (sets[name] = sets[name] || []).push({}); }
      else if (/^\d+\.\d+ name=\S+ id=\d+ slot=/.test(l)) { const k = ORDER.indexOf(id(l, 'slot')); if (k <= last) blocks.push({}); last = k; blocks[blocks.length - 1][ORDER[k]] = l; }
      else if (name && l.includes(' Initialized set bonus: ')) { const at = sets[name][sets[name].length - 1]; for (m of l.matchAll(/, midnight_season_([23]), [^,]*, (\d) piece bonus/g)) at[m[1]] = Math.max(at[m[1]] || 0, Number(m[2])); }
    }
    return players.map((p) => {
      const who = wearer(p, pool), gear = p.gear || {}, on = (sets[p.name] || []).shift() || {}, worn = Object.keys(gear), at = blocks[0], slots = {};
      if (at && worn.length && worn.every((s) => at[s] && id(at[s], 'id') === id(gear[s].encoded_item, 'id'))) {
        blocks.shift();
        // simc's result leaves out a piece without stats; the log has it.
        for (const s of SLOTS) if (at[s]) slots[s] = itemOf(at[s], (gear[s] || {}).encoded_item, on[3] === 4, pool, who);
      }
      const il = Object.values(slots).map((x) => x.il);
      return { name: p.name, il: il.length ? Math.round((il.reduce((a, b) => a + b, 0) / il.length) * 10) / 10 : 0, slots, sets: on };
    });
  }
  const api = { SLOTS, openPool, words, readGear, pretty };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SimcGear = api;
})(typeof window !== 'undefined' ? window : globalThis);
