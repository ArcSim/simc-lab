'use strict';
// SimC Lab rotation reader: turns the rotation a sim really ran into a short priority list in player words.
// Input: simc's own report (every rotation line with how often it was pressed) and the setup (talents, set, targets).
// Nothing here is written per build, so a changed rotation changes the list by itself.
(function (root) {
  const pretty = (s) => String(s).split('_').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
  // simc name: [name, spell id for the tooltip, icon file].
  const SPELL = { lightning_bolt: ['Lightning Bolt', 188196, 136048], tempest: ['Tempest', 452201, 5927653], chain_lightning: ['Chain Lightning', 188443, 136015],
    crash_lightning: ['Crash Lightning', 187874, 1370984], lava_lash: ['Lava Lash', 60103, 236289], stormstrike: ['Stormstrike', 17364, 132314], windstrike: ['Windstrike', 115356, 1029585],
    ascendance: ['Ascendance', 114051, 8026696], voltaic_blaze: ['Voltaic Blaze', 470057, 4638593], surging_totem: ['Surging Totem', 444995, 5927655], sundering: ['Sundering', 197214, 524794],
    primordial_storm: ['Primordial Storm', 1218090, 643246], flame_shock: ['Flame Shock', 188389, 135813], doom_winds: ['Doom Winds', 384352, 1035054], feral_spirit: ['Feral Spirit', 469314, 237577] };
  const BUFF = { maelstrom_weapon: ['Maelstrom Weapon', 237584], ascendance: ['Ascendance', 8026696], doom_winds: ['Doom Winds', 1035054], arc_discharge: ['Arc Discharge', 839974], hot_hand: ['Hot Hand', 135823], 
    whirling_fire: ['Whirling Fire', 4554438], whirling_air: ['Whirling Air', 4554434], whirling_earth: ['Whirling Earth', 4554437], converging_storms: ['Converging Storms', 613535] };
  // Lines of the full view that are no rotation button but have an icon in the game: [name, spell id, icon file].
  const OTHER = { bloodlust: ['Bloodlust', 2825, 136012], auto_attack: ['Auto Attack', 6603, 135274], berserking: ['Berserking', 26297, 135727],
    windfury_weapon: ['Windfury Weapon', 33757, 462329], flametongue_weapon: ['Flametongue Weapon', 318038, 135814], lightning_shield: ['Lightning Shield', 192106, 136051], wind_shear: ['Wind Shear', 57994, 136018] };
  // By simc name without its rank.
  const POTION = { potion_of_recklessness: ['Potion of Recklessness', 1236994, 7548916], liquid_luster: ['Liquid Luster', 1295132, 7816859], lights_potential: ["Light's Potential", 1236616, 7548911],
    draught_of_rampant_abandon: ['Draught of Rampant Abandon', 1236998, 7548915], potion_of_zealotry: ['Potion of Zealotry', 1238443, 7548908] };
  // Not a rotation button of its own: helpers, and what goes in the cooldown line under the opener.
  const HELPER = new Set(['variable', 'auto_attack', 'bloodlust', 'heroism', 'snapshot_stats', 'call_action_list', 'run_action_list', 'swap_action_list', 'invoke_external_buff', 'cancel_buff',
    'cancel_action', 'wait', 'pool_resource', 'windfury_weapon', 'flametongue_weapon', 'lightning_shield', 'flask', 'food', 'augmentation', 'wind_shear']);
  const RACIAL = new Set(['blood_fury', 'berserking', 'fireblood', 'ancestral_call', 'bag_of_tricks', 'arcane_torrent', 'lights_judgment']);
  const READY = 'Every time it is ready', FILL = 'When nothing above is ready';

  // ---- the lines ----
  const unhtml = (s) => s.replace(/<[^>]+>/g, '').replace(/&#160;|&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  // Every list of the report's first actor, in its order: [{ name, lines: [{ n, line }] }]. The default list is ''.
  function parseReport(html) {
    const from = html.indexOf('Action Priority List</h3>');
    if (from < 0) return [];
    let to = html.indexOf('<h3', from + 10);
    if (to < 0) to = html.length;
    const lists = [], re = /<th class="left">(Default action list|actions\.\w+)|<td class="right">[^<]*<\/td>\s*<td class="left">([^<]*)<\/td>\s*<td class="left">([\s\S]*?)<\/td>/g;
    const seg = html.slice(from, to);
    for (let m; (m = re.exec(seg));) {
      if (m[1]) { lists.push({ name: m[1].startsWith('actions.') ? m[1].slice(8) : '', lines: [] }); continue; }
      if (lists.length) lists[lists.length - 1].lines.push({ n: Number(m[2]) || 0, line: unhtml(m[3]).trim() });
    }
    return lists;
  }
  // The rotation written in a profile, every list whether it runs or not. None: the profile uses simc's built-in one.
  function parseProfile(text) {
    const lists = new Map();
    for (const l of String(text || '').split('\n')) {
      const m = l.match(/^[ \t]*actions(?:\.(\w+))?(\+?)=(.*?)[ \t\r]*$/);
      if (!m) continue;
      const k = m[1] || '';
      if (!m[2] || !lists.has(k)) lists.set(k, []);
      lists.get(k).push(...m[3].split('/').filter(Boolean));
    }
    return [...lists].map(([name, lines]) => ({ name, lines: lines.map((line) => ({ n: 0, line })) }));
  }
  // The potion a profile names ('' when it names none), and the one a rotation line drinks: its own name= wins.
  const bare = (s) => String(s || '').replace(/_\d$/, '');
  const potionIn = (text) => bare((String(text || '').match(/^[ \t]*potion=(\w+)/gm) || []).map((l) => l.split('=')[1]).pop());
  const potionOf = (line, potion) => bare((String(line).match(/,name=(\w+)/) || [])[1]) || potion || '';
  // The whole rotation with its press counts: the profile's own text where it has one, else what the report lists.
  function fullApl(text, report) {
    const own = parseProfile(text), by = new Map(report.map((l) => [l.name, l]));
    if (!own.length) return report.map((l) => ({ name: l.name, lines: l.lines, runs: true }));
    return own.map((l) => {
      const r = by.get(l.name);
      // The report leaves out lines it can never press (an item that is not worn), so counts are matched by text, in order.
      let at = 0;
      return { name: l.name, runs: !!r, lines: l.lines.map(({ line }) => {
        const k = r ? r.lines.findIndex((x, i) => i >= at && x.line === line) : -1;
        if (k >= 0) at = k + 1;
        return { line, n: k >= 0 ? r.lines[k].n : 0 };
      }) };
    });
  }
  // Recorded presses, one number per line of each list that runs, put back on the profile's own lines.
  const withCounts = (text, counts) => parseProfile(text).map((l) => ({ name: l.name, runs: l.name in counts, lines: l.lines.map((x, i) => ({ line: x.line, n: (counts[l.name] || [])[i] || 0 })) }));
  // Marks which rotation and talents recorded presses belong to.
  const stamp = (text) => { let h = 5381; for (const l of String(text || '').split('\n')) if (/^[ \t]*(actions|talents)/.test(l)) for (const c of l.trim()) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const aplText = (lists) => lists.map((l) => l.lines.map((x, i) => 'actions' + (l.name ? '.' + l.name : '') + (i ? '+=/' : '=') + x.line).join('\n')).join('\n') + '\n';

  // ---- conditions: parse, fill in what the setup decides, simplify ----
  const PREC = { '|': 1, '^': 2, '&': 3, '=': 4, '!=': 4, '<': 4, '<=': 4, '>': 4, '>=': 4, '<?': 5, '>?': 5, '+': 6, '-': 6, '*': 7, '%': 7, '%%': 7 };
  function parseExpr(src) {
    const tok = String(src).match(/<\?|>\?|%%|!=|<=|>=|[|&^=<>+\-*%!()@]|[A-Za-z_][\w.]*|\d+(?:\.\d+)?|\S/g) || [];
    let i = 0;
    const unary = () => {
      const t = tok[i++];
      if (t === '!') return { t: 'not', a: unary() };
      if (t === '-') return { t: 'op', o: '-', a: { t: 'num', v: 0 }, b: unary() };
      if (t === '+' || t === '@') return unary();
      if (t === '(') { const e = bin(1); i++; return e; }
      if (t == null) return { t: 'num', v: 1 };
      return /^\d/.test(t) ? { t: 'num', v: Number(t) } : { t: 'id', s: t };
    };
    const bin = (min) => {
      let a = unary();
      while (tok[i] in PREC && PREC[tok[i]] >= min) { const o = tok[i++]; a = { t: 'op', o, a, b: bin(PREC[o] + 1) }; }
      return a;
    };
    return bin(1);
  }
  const num = (v) => ({ t: 'num', v: Number(v) }), isNum = (e) => e.t === 'num';
  const ser = (e) => (e.t === 'num' ? String(e.v) : e.t === 'id' ? e.s : e.t === 'not' ? '!(' + ser(e.a) + ')' : e.t === 'and' || e.t === 'or' ? '(' + e.l.map(ser).sort().join(e.t === 'and' ? '&' : '|') + ')' : '(' + ser(e.a) + e.o + ser(e.b) + ')');
  // ctx: talents (Set of simc names, null when unknown), sets ({ name: 0 or 1 }), targets, potion (potionIn, '' when unknown), vars (name: expression).
  function known(s, ctx, act) {
    let m;
    if ((m = s.match(/^talent\.(\w+)(?:\.(enabled|rank|ok))?$/)) && ctx.talents) return num(ctx.talents.has(m[1]) ? (m[2] === 'rank' ? ctx.talents.get(m[1]) : 1) : 0);
    if ((m = s.match(/^set_bonus\.(\w+)$/)) && ctx.sets && m[1] in ctx.sets) return num(ctx.sets[m[1]]);
    if ((m = s.match(/^potion\.(\w+)$/)) && ctx.potion) return num(ctx.potion === m[1]);
    if (s === 'active_enemies' || /^spell_targets(\.|$)/.test(s)) return num(ctx.targets);
    // One steady fight: no adds and no movement are coming.
    if (/^raid_event\.\w+\.in$/.test(s)) return num(1e9);
    if (/^raid_event\./.test(s) || /^debuff\.(chaos_brand|hunters_mark)\./.test(s)) return num(0);
    if ((m = s.match(/^variable\.(\w+)$/)) && ctx.vars && ctx.vars[m[1]]) return fold(ctx.vars[m[1]], ctx, act);
    // The same thing said in several ways becomes one form.
    if ((m = s.match(/^(buff|debuff|dot)\.(\w+)\.(?:react|ticking)$/))) return { t: 'id', s: `${m[1]}.${m[2]}.up` };
    if ((m = s.match(/^(buff|debuff|dot)\.(\w+)\.down$/))) return { t: 'not', a: { t: 'id', s: `${m[1]}.${m[2]}.up` } };
    if (s === 'ticking') return { t: 'id', s: `dot.${act}.up` };
    if (s === 'charges_fractional' || s === 'charges') return { t: 'id', s: `cooldown.${act}.${s}` };
    if ((m = s.match(/^action\.(\w+)\.(ready|charges|charges_fractional)$/))) return { t: 'id', s: `cooldown.${m[1]}.${m[2]}` };
    return { t: 'id', s };
  }
  const OPP = { '=': '!=', '!=': '=', '<': '>=', '>=': '<', '>': '<=', '<=': '>' };
  function fold(e, ctx, act) {
    if (e.t === 'num') return e;
    if (e.t === 'id') return known(e.s, ctx, act);
    if (e.t === 'not') { const a = fold(e.a, ctx, act); return negate(a); }
    const a = fold(e.a, ctx, act), b = fold(e.b, ctx, act), o = e.o;
    if (o === '&' || o === '|') return join(o === '&' ? 'and' : 'or', [a, b]);
    if (isNum(a) && isNum(b)) {
      const x = a.v, y = b.v;
      return num(o === '+' ? x + y : o === '-' ? x - y : o === '*' ? x * y : o === '%' ? x / y : o === '%%' ? x % y : o === '=' ? x === y : o === '!=' ? x !== y : o === '<' ? x < y : o === '<=' ? x <= y
        : o === '>' ? x > y : o === '>=' ? x >= y : o === '<?' ? Math.max(x, y) : o === '>?' ? Math.min(x, y) : Number(!!x !== !!y));
    }
    if (o === '*' && ((isNum(a) && a.v === 0) || (isNum(b) && b.v === 0))) return num(0);
    if (o === '+' || o === '-') { if (isNum(b) && b.v === 0) return a; if (o === '+' && isNum(a) && a.v === 0) return b; }
    // "stack > 0" and "remains = 0" ask whether the buff is up at all.
    const up = a.t === 'id' && isNum(b) && a.s.match(/^((?:buff|debuff|dot)\.\w+)\.(?:stack|remains)$/);
    if (up && ((o === '>' && b.v === 0) || (o === '>=' && b.v > 0 && b.v <= 1 && /stack$/.test(a.s)) || (o === '!=' && b.v === 0))) return { t: 'id', s: up[1] + '.up' };
    if (up && ((o === '=' && b.v === 0) || (o === '<=' && b.v === 0) || (o === '<' && b.v === 1 && /stack$/.test(a.s)))) return { t: 'not', a: { t: 'id', s: up[1] + '.up' } };
    return { t: 'op', o, a, b };
  }
  function negate(a) {
    if (isNum(a)) return num(!a.v);
    if (a.t === 'not') return a.a;
    if (a.t === 'and' || a.t === 'or') return join(a.t === 'and' ? 'or' : 'and', a.l.map(negate));
    if (a.t === 'op' && OPP[a.o]) return { t: 'op', o: OPP[a.o], a: a.a, b: a.b };
    return { t: 'not', a };
  }
  function join(t, list) {
    const out = [], seen = new Set(), stop = t === 'and' ? 0 : 1;
    for (const x of list) for (const y of x.t === t ? x.l : [x]) {
      if (isNum(y)) { if (Number(!!y.v) === stop) return num(stop); continue; }
      const k = ser(y);
      if (!seen.has(k)) { seen.add(k); out.push(y); }
    }
    return !out.length ? num(1 - stop) : out.length === 1 ? out[0] : { t, l: out };
  }
  // The same spell higher up would have been pressed if its condition held, so further down that condition is false.
  function given(e, dead) {
    const k = ser(e);
    if (dead.has(k)) return num(0);
    if (e.t === 'not') return negate(given(e.a, dead));
    if (e.t === 'and' || e.t === 'or') return join(e.t, e.l.map((x) => given(x, dead)));
    if (e.t === 'op' && e.a.t === 'id') {
      const m = e.a.s.match(/^((?:buff|debuff|dot)\.\w+)\.(stack|remains)$/);
      if (m && dead.has(m[1] + '.up')) return isNum(e.b) ? fold({ t: 'op', o: e.o, a: num(0), b: e.b }, {}, '') : e;
      // At N+ is already ruled out: so is every higher number.
      if (/\.stack$/.test(e.a.s) && isNum(e.b) && (e.o === '=' || e.o === '>=')) for (let v = e.b.v; v > 0; v--) if (dead.has(`(${e.a.s}>=${v})`)) return num(0);
    }
    return e;
  }
  const kill = (e, dead) => { if (e.t === 'or') e.l.forEach((x) => kill(x, dead)); dead.add(ser(e)); };

  // ---- conditions in words ----
  const nm = (k) => (SPELL[k] || BUFF[k] || [pretty(k)])[0], bn = (k) => (BUFF[k] || SPELL[k] || [pretty(k)])[0];
  const orList = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1]);
  const cap = (s) => s && s[0].toUpperCase() + s.slice(1), low = (s) => s && s[0].toLowerCase() + s.slice(1);
  const WINDOWS = ['ascendance', 'doom_winds'];
  const n1 = (v) => String(Math.round(v * 10) / 10);
  // One condition as { kind, text, icons }. kind: mw, win, nowin, buff, nobuff, say (a phrase of its own), raw (no words for it).
  function atom(e, act) {
    const say = (text, ...ic) => ({ kind: 'say', text, icons: ic }), raw = () => ({ kind: 'raw', text: plain(e), icons: [] });
    const neg = e.t === 'not', x = neg ? e.a : e;
    let m;
    if (x.t === 'id') {
      const s = x.s;
      if ((m = s.match(/^buff\.(\w+)\.up$/))) {
        const b = m[1];
        if (b === act) return neg ? say('when its buff is down') : say('while its buff is up');
        if (WINDOWS.includes(b)) return { kind: neg ? 'nowin' : 'win', list: [b], icons: neg ? [] : [b] };
        if (b === 'maelstrom_weapon') return neg ? say('at 0 Maelstrom Weapon stacks') : { kind: 'mw', min: 1, icons: [b] };
        return { kind: neg ? 'nobuff' : 'buff', list: [b], icons: neg ? [] : [b] };
      }
      if ((m = s.match(/^(?:dot|debuff)\.(\w+)\.up$/))) return say(neg ? `when ${nm(m[1])} is missing` : `while ${nm(m[1])} is on the target`);
      if ((m = s.match(/^ti_(\w+)$/))) return say(`${neg ? 'not ' : ''}after a ${nm(m[1])}`);
      if ((m = s.match(/^prev(?:_gcd\.1)?\.(\w+)$/))) return say(`${neg ? 'not ' : ''}right after ${nm(m[1])}`);
      if ((m = s.match(/^pet\.(\w+)\.active$/))) return say(neg ? `once ${nm(m[1])} is gone` : `while ${nm(m[1])} is out`);
      if ((m = s.match(/^cooldown\.(\w+)\.(?:ready|up)$/))) return say(`${nm(m[1])} is ${neg ? 'not ' : ''}ready`);
      if ((m = s.match(/^set_bonus\.midnight_season_(\d)_(\d)pc$/))) return say(`${neg ? 'without' : 'with'} the Season ${m[1]} ${m[2]}-set`);
      if ((m = s.match(/^talent\.(\w+)/))) return say(`${neg ? 'without' : 'with'} the ${pretty(m[1])} talent`);
      return raw();
    }
    if (x.t !== 'op' || neg) return raw();
    const L = x.a.t === 'id' ? x.a.s : '', v = isNum(x.b) ? x.b.v : null, more = x.o === '>=' || x.o === '>', less = x.o === '<=' || x.o === '<';
    if (L === 'buff.maelstrom_weapon.stack' && v != null) {
      if (x.o === '=') return { kind: 'mw', min: v, max: v, icons: ['maelstrom_weapon'] };
      if (more) return { kind: 'mw', min: x.o === '>' ? v + 1 : v, icons: ['maelstrom_weapon'] };
      if (less) return { kind: 'mw', max: x.o === '<' ? v - 1 : v, icons: ['maelstrom_weapon'] };
      if (x.o === '!=') return v >= 10 ? { kind: 'mw', max: v - 1, icons: ['maelstrom_weapon'] } : say(`not at ${v} Maelstrom Weapon stacks`);
    }
    if ((m = L.match(/^buff\.(\w+)\.stack$/))) {
      if (ser(x.b) === `buff.${m[1]}.max_stack`) return say(`at full ${bn(m[1])}`, m[1]);
      if (v != null) return say(x.o === '=' ? `at ${v} ${bn(m[1])}` : more ? `at ${x.o === '>' ? v + 1 : v}+ ${bn(m[1])}` : less ? `below ${x.o === '<' ? v : v + 1} ${bn(m[1])}` : `not at ${v} ${bn(m[1])}`, m[1]);
    }
    if ((m = L.match(/^(?:buff|dot|debuff)\.(\w+)\.remains$/)) && (v != null || /gcd/.test(ser(x.b)))) {
      const it = m[1] === act ? 'it' : bn(m[1]);
      if (less) return say(`before ${it} runs out`, ...(m[1] === act ? [] : [m[1]]));
      if (more) return say(`with time left on ${it}`, ...(m[1] === act ? [] : [m[1]]));
    }
    if ((m = L.match(/^cooldown\.(\w+)\.charges(_fractional)?$/)) && v != null && more) return say(m[2] && v % 1 ? `at ${Math.ceil(v)} charges, or just before` : `at ${v} charge${v === 1 ? '' : 's'}`);
    if ((m = L.match(/^cooldown\.(\w+)\.remains$/))) {
      const to = ser(x.b);
      if (/^(\(?[\d.]+\*)?gcd(\.max)?\)?$/.test(to) || (v != null && v <= 2)) return less ? { kind: 'soon', list: [m[1]], icons: [] } : more ? { kind: 'say', text: `when ${nm(m[1])} is not ready yet`, icons: [], wait: m[1] } : raw();
      // Its minute starts when it is placed, so far from ready means freshly placed.
      if (more && m[1] === 'surging_totem' && v != null && v < 60) return say(`in the first ${n1(60 - v)} sec of Surging Totem`);
      if (v != null) return less ? say(`when ${nm(m[1])} is ready within ${n1(v)} sec`) : more ? say(`when ${nm(m[1])} is more than ${n1(v)} sec away`) : raw();
      if (/maelstrom_weapon/.test(to) && less) return { kind: 'say', text: `before the next ${nm(m[1])}`, icons: [], next: m[1] };
    }
    if (L === 'time' && v != null) return less ? say(`in the first ${n1(v)} sec`) : more ? say(`after the first ${n1(v)} sec`) : raw();
    if (/^(fight_remains|target\.time_to_die)$/.test(L) && v != null) return less ? say(`in the last ${n1(v)} sec of the fight`) : more ? say(`until the last ${n1(v)} sec of the fight`) : raw();
    if ((m = ser(x).match(/^\(\(time-action\.(\w+)\.last_used\)>=?([\d.]+)\)$/))) return say(`${m[2]} sec after the last ${nm(m[1])}`);
    if ((m = L.match(/^active_dot\.(\w+)$/)) && less) return say(`when a target misses ${nm(m[1])}`);
    return raw();
  }
  const plain = (e) => ser(e).replace(/^\((.*)\)$/, (all, x) => { let d = 0; for (const c of x) { if (c === '(') d++; if (c === ')' && --d < 0) return all; } return x; });
  const AD2 = /^\(\(buff\.arc_discharge\.remains<=?[\d.]+\)&buff\.arc_discharge\.up\)$/;
  // "One stack with time left" is the wait for the second one; its opposite is 2 stacks, or one about to run out.
  function special(e) {
    if (e.t !== 'or' || e.l.length !== 2) return null;
    const k = e.l.map(ser), has = (x) => k.includes(x);
    if (has('(buff.arc_discharge.stack=2)') && k.some((x) => AD2.test(x))) return { kind: 'say', text: 'at 2 Arc Discharge, or before it runs out', icons: ['arc_discharge'] };
    if (has('(buff.arc_discharge.stack!=1)') && k.some((x) => /^\(buff\.arc_discharge\.remains<=?[\d.]+\)$/.test(x))) return { kind: 'hold', text: 'not at 1 Arc Discharge', icons: [] };
    return null;
  }
  const merged = (t, l) => (t === 'or' && l.every((a) => a.kind === l[0].kind && ['win', 'buff', 'soon'].includes(a.kind)) ? { kind: l[0].kind, list: [...new Set(l.flatMap((a) => a.list))], icons: [...new Set(l.flatMap((a) => a.icons))] } : null);
  function part(e, act) {
    const sp = special(e);
    if (sp) return sp;
    if (e.t === 'or') {
      const l = e.l.map((x) => part(x, act)), one = merged('or', l);
      if (one) return one;
      if (l.every((a) => a.kind === 'nowin') && new Set(l.flatMap((a) => a.list)).size === WINDOWS.length) return { kind: 'notboth', text: `not while ${WINDOWS.map(bn).join(' and ')} are both up`, icons: [] };
      // Buffs of one kind read together: "during A or B", then the other cases.
      const kinds = ['win', 'buff', 'soon'].map((k) => e.l.filter((x, i) => l[i].kind === k)), alone = e.l.filter((x, i) => !['win', 'buff', 'soon'].includes(l[i].kind));
      const w = kinds.filter((g) => g.length).map((g) => join('or', g)).concat(alone).map((x) => words(x, act)).sort((a, b) => Number(/its buff is down/.test(a.rule)) - Number(/its buff is down/.test(b.rule)));
      return { kind: w.some((x) => x.raw) ? 'raw' : 'say', text: w.some((x) => x.raw) ? plain(e) : w.map((x) => low(x.rule).replace(/^when ready, not while (.*) is up$/, 'outside $1')).join(', or '), icons: [...new Set(w.flatMap((x) => x.icons))] };
    }
    if (e.t === 'and') { const w = words(e, act); return { kind: w.raw ? 'raw' : 'say', text: w.raw ? plain(e) : low(w.rule), icons: w.icons }; }
    return atom(e, act);
  }
  const ORDER = Object.keys(BUFF), byOrder = (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b);
  const names = (l) => orList([...l].sort(byOrder).map(bn));
  // A whole condition: { rule, icons, raw }. raw holds what there are no words for, as simc writes it.
  function words(e, act) {
    if (isNum(e)) return { rule: '', icons: [], raw: '' };
    const ps = (e.t === 'and' ? e.l : [e]).map((x) => part(x, act)), of = (k) => ps.filter((p) => p.kind === k);
    const mw = of('mw'), min = Math.max(0, ...mw.map((p) => p.min || 0)), max = Math.min(99, ...mw.map((p) => (p.max == null ? 99 : p.max)));
    const win = of('win'), nowin = [...new Set(of('nowin').flatMap((p) => p.list))], buffs = of('buff'), nobuffs = [...new Set(of('nobuff').flatMap((p) => p.list))], soon = of('soon'), hold = of('hold').concat(of('notboth')), raw = of('raw');
    const next = new Set(of('say').map((p) => p.next)), say = of('say').filter((p) => !(p.wait && next.has(p.wait)));
    const head = [], tail = [];
    if (mw.length && (min > 1 || max < 99)) head.push((min >= 10 || min === max ? `at ${min}` : min > 1 && max < 99 ? `at ${min} to ${max}` : min > 1 ? `at ${min}+` : `below ${max + 1}`) + ' Maelstrom Weapon stacks');
    say.forEach((p) => { if (head.length && /^before it runs out$/.test(p.text)) head.push(head.pop() + ' ' + p.text); else head.push(p.text); });
    soon.forEach((p) => head.push(`when ${orList(p.list.map(nm))} is almost ready`));
    const during = win.length ? 'during ' + (win.length > 1 ? win.map((p) => names(p.list)).join(' with ') : names(win[0].list)) : '';
    if (buffs.length) {
      const b = buffs.map((p) => names(p.list)).join(' and ');
      if (head.length) tail.push('with ' + b); else if (during) head.push(b + ' up'); else head.push(`while ${b} ${buffs.length > 1 ? 'are' : 'is'} up`);
    }
    if (during) (head.length ? tail : head).push(during);
    if (nobuffs.length) tail.push('without ' + names(nobuffs));
    if (nowin.length) tail.push(nowin.length > 1 ? 'not during ' + names(nowin) : `not while ${bn(nowin[0])} is up`);
    hold.forEach((p) => tail.push(p.text));
    if (!head.length && tail.length) head.push('when ready');
    const own = [...new Set([...mw.filter(() => min > 1 || max < 99), ...say, ...buffs].flatMap((p) => p.icons))];
    return { rule: cap(head.concat(tail).join(', ')), icons: (own.length ? own : [...new Set(win.flatMap((p) => p.icons))]).sort(byOrder), raw: raw.map((p) => p.text).join(' & ') };
  }

  // ---- the list ----
  const lineOf = (line) => { const act = line.split(',')[0], m = line.match(/(?:^|,)if=([^,]*)/); return { act, cond: m ? m[1] : '', opt: line }; };
  // Every line in the order simc asks them: a called list stands where it is called, under the caller's condition.
  function flat(lists, ctx) {
    const by = new Map(lists.map((l) => [l.name, l])), out = [], seen = new Set();
    const walk = (name, under, depth) => {
      const l = by.get(name);
      if (!l || depth > 6) return false;
      const first = !seen.has(name); seen.add(name);
      for (const { n, line } of l.lines) {
        const { act, cond } = lineOf(line), e = join('and', [under, cond ? fold(parseExpr(cond), ctx, act) : num(1)]);
        if (/^(call|run)_action_list$/.test(act)) {
          if (isNum(e) && !e.v) continue;
          const to = (line.match(/name=(\w+)/) || [])[1];
          if (to) walk(to, e, depth + 1);
          if (act === 'run_action_list' && isNum(e)) return true;
          continue;
        }
        out.push({ act, e, n: first ? n : 0, line, list: name });
      }
      return true;
    };
    walk('', num(1), 0);
    return out;
  }
  const varsOf = (lists) => {
    const v = {}, twice = new Set();
    for (const l of lists) for (const { line } of l.lines) {
      const m = line.match(/^variable,name=(\w+),(?:default=[^,]*,)?value=([^,]*)$/);
      const any = line.match(/^variable,name=(\w+)/);
      if (any && any[1] in v) twice.add(any[1]);
      if (m) v[m[1]] = parseExpr(m[2]);
    }
    twice.forEach((k) => delete v[k]);
    return v;
  };
  const tops = (e) => (e.t === 'and' ? e.l : [e]);
  const isUncond = (e) => isNum(e) && !!e.v;
  const SMALL = 0.065, FEW = 3, HIDE = 1, SPECK = 0.5;
  // ctx: { talents, sets, targets }. Returns { rows, cds, total, opener, rest }: presses in the rows, the opener and the
  // rare leftovers add up to every rotation press of the fight.
  function priority(lists, ctx) {
    const cx = Object.assign({}, ctx, { vars: varsOf(lists) }), all = flat(lists, cx), dead = new Map(), used = [], cds = [], open = [];
    let total = 0;
    for (const x of all) {
      if (HELPER.has(x.act)) continue;
      if (x.act === 'use_item' || x.act === 'use_items' || x.act === 'potion' || RACIAL.has(x.act)) { cds.push(x); continue; }
      total += x.n;
      if (!dead.has(x.act)) dead.set(x.act, new Set());
      const d = dead.get(x.act);
      let e = given(x.e, d);
      kill(x.e, d); kill(e, d);
      if (isNum(e) && !e.v && !x.n) continue;
      if (!x.n) continue;
      // Pressed, so whatever only the setup decides was true.
      if (e.t === 'and') e = join('and', e.l.filter((y) => !(y.t === 'id' && /^(set_bonus|talent)\./.test(y.s))));
      // Windstrike is Stormstrike's button during Ascendance: say so, and nothing else needs saying for it.
      if (x.act === 'windstrike') e = join('and', [{ t: 'id', s: 'buff.ascendance.up' }, ...tops(e).filter((y) => ser(y) !== 'buff.maelstrom_weapon.up')]);
      const start = tops(e).some((y) => y.t === 'op' && ser(y.a) === 'time' && isNum(y.b) && (y.o === '<' || y.o === '<=') && y.b.v <= 10)
        || (x.n <= 1.5 && tops(e).some((y) => ser(y) === '!(dot.flame_shock.up)'));
      if (start) { open.push(x); continue; }
      used.push({ s: [x.act], e, n: x.n, k: ser(e) });
    }
    // Tempest takes Lightning Bolt's place on the bar, so the same rule for both is one row.
    for (const a of used.slice()) {
      const b = a.s[0] === 'lightning_bolt' || a.s[0] === 'tempest' ? used.find((y) => y !== a && y.s.length === 1 && y.k === a.k && y.s[0] === (a.s[0] === 'tempest' ? 'lightning_bolt' : 'tempest')) : null;
      if (b && a.s.length === 1 && used.includes(a)) { a.s = ['tempest', 'lightning_bolt']; a.n += b.n; used.splice(used.indexOf(b), 1); }
    }
    const same = (a, b) => a.s.join() === b.s.join(), simple = (e) => ['win', 'buff'].includes(part(e, '').kind);
    // Two rows of one spell with nothing between them are one row when the pair reads as one rule.
    const pairs = () => {
      for (let i = 0; i < used.length; i++) {
        let j = i + 1;
        while (j < used.length && used[j].n < SPECK && !same(used[i], used[j])) j++;
        const a = used[i], b = used[j];
        if (!b || a.n < SPECK || !same(a, b) || !(isUncond(a.e) || isUncond(b.e) || (simple(a.e) && simple(b.e)))) continue;
        a.e = join('or', [a.e, b.e]); a.n += b.n; used.splice(j, 1); i--;
      }
    };
    pairs();
    // A line pressed a few times a fight goes with the spell's main row.
    const main = (r) => used.filter((x) => x !== r && x.s.some((q) => r.s.includes(q))).reduce((m, x) => (!m || x.n > m.n ? x : m), null);
    for (const r of used.slice().sort((a, b) => a.n - b.n)) {
      const m = main(r);
      if (m && m.n >= r.n && r.n < FEW && r.n < SMALL * m.n) { m.n += r.n; used.splice(used.indexOf(r), 1); }
    }
    pairs();
    let rows = used.filter((r) => r.n >= HIDE);
    const rest = used.filter((r) => r.n < HIDE).reduce((t, r) => t + r.n, 0);
    // Three or more different spells in a row that share a rule and only differ in which window they need are one row.
    const split = (r) => { const w = [], x = []; for (const y of tops(r.e)) { const p = isNum(y) ? null : part(y, ''); (p && p.kind === 'win' ? w : x).push(y); } return { w, k: x.map(ser).sort().join('&'), x }; };
    for (let i = 0; i < rows.length; i++) {
      const a = split(rows[i]);
      if (!a.w.length || !a.k) continue;
      let j = i + 1;
      while (j < rows.length) { const b = split(rows[j]); if (!b.w.length || b.k !== a.k) break; j++; }
      if (j - i < 3) continue;
      const g = rows.slice(i, j), win = join('or', g.flatMap((r) => split(r).w));
      rows.splice(i, j - i, { s: [...new Set(g.flatMap((r) => r.s))], e: join('and', [...a.x, win]), n: g.reduce((t, r) => t + r.n, 0) });
    }
    // The last rows with no rule are the fillers: from the first spell that already has a row higher up.
    let from = rows.length;
    while (from > 0 && isUncond(rows[from - 1].e)) from--;
    while (from < rows.length && !rows.slice(0, from).some((x) => x.s.some((q) => rows[from].s.includes(q)))) from++;
    rows = rows.map((r, i) => {
      const w = isUncond(r.e) ? { rule: i >= from ? FILL : READY, icons: [], raw: '' } : words(r.e, r.s[0]);
      return { spells: r.s, rule: w.rule || (w.raw ? 'When' : READY), raw: w.raw, icons: w.icons, n: r.n };
    });
    return { rows, cds: cdText(cds, lists, cx), total, opener: open.reduce((t, x) => t + x.n, 0), rest };
  }
  // The trinkets, racial and potion under the opener: which window each one waits for.
  function cdText(cds, lists, cx) {
    const talents = cx.talents, pre = lists.find((l) => l.name === 'precombat'), first = pre && pre.lines.find((x) => { const p = lineOf(x.line), e = p.act === 'potion' && (p.cond ? fold(parseExpr(p.cond), cx, p.act) : num(1)); return e && !(isNum(e) && !e.v); });
    const before = !!first, one = first ? potionOf(first.line, cx.potion) : '', groups = new Map(), called = (k) => (POTION[k] || [pretty(k)])[0];
    const ups = (e, out) => { if (e.t === 'and' || e.t === 'or') e.l.forEach((x) => ups(x, out)); else if (e.t === 'id') { const m = e.s.match(/^(?:buff\.(\w+)\.up|pet\.(surging_totem)\.active)$/); if (m) out.add(m[1] || m[2]); } return out; };
    const order = { trinket: 0, racial: 1, potion: 2 };
    let mixed = false;
    // "The cooldown is back within N sec" as the reason to press something else.
    const back = (e) => { if (e.t === 'and' || e.t === 'or') return e.l.map(back).find(Boolean) || ''; const m = e.t === 'op' && (e.o === '<=' || e.o === '<') && e.a.t === 'id' && isNum(e.b) && e.a.s.match(/^cooldown\.(\w+)\.remains$/); return m ? low(atom(e, '').text) : ''; };
    // A second potion comes in longer fights only, so it is no speck at half a drink a fight.
    const list = cds.filter((x) => x.n >= (x.act === 'potion' ? 0.1 : SPECK) && x.list !== 'precombat').map((x) => ({ what: x.act === 'potion' ? 'potion' : RACIAL.has(x.act) ? 'racial' : 'trinket', w: ups(x.e, new Set()), back: back(x.e), drink: x.act === 'potion' ? potionOf(x.line, cx.potion) : '' }));
    if (talents && !talents.has('surging_totem')) list.forEach((x) => x.w.delete('surging_totem'));
    for (const x of list.sort((a, b) => order[a.what] - order[b.what])) {
      const win = WINDOWS.filter((w) => x.w.has(w)).map(bn);
      const when = x.w.has('surging_totem') ? 'once Surging Totem is placed' : win.length ? `once ${orList(win)} is up` : x.back || 'every time it is ready';
      if (!groups.has(when)) groups.set(when, []);
      const other = one && x.drink && x.drink !== one, label = x.what === 'potion' && before ? 'next potion' + (other ? ', ' + called(x.drink) : '') : x.what, g = groups.get(when);
      if (other) mixed = true;
      if (!g.includes(label)) g.push(label);
    }
    const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
    return (before ? [(mixed ? called(one) : 'Potion') + ' before the pull'] : []).concat([...groups].map(([when, l]) => cap(and(l)) + ': ' + when)).join('. ');
  }
  // The first buttons of the report's sample fight.
  function openerOf(player, max) {
    const seq = ((player && player.collected_data) || {}).action_sequence || [];
    return seq.filter((x) => SPELL[x.name]).slice(0, max || 9).map((x) => x.name);
  }
  root.SimcRotation = { SPELL, BUFF, OTHER, POTION, potionIn, potionOf, READY, FILL, parseReport, parseProfile, fullApl, withCounts, aplText, stamp, parseExpr, fold, words, priority, openerOf, ser };
})(typeof self !== 'undefined' ? self : this);
