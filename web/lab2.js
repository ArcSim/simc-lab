'use strict';
// SimC Lab page: the board's own component (web/board.js, from Lab2.dc.html) fed by real simc runs.
// Quick Sim = one sim of the character with the switches on. Compare = every actor written out in full,
// single_actor_batch=1. Talent strings use simc's export format (every Shaman node sorted by id).
// Share links: the hosted site stores the run (summary plus gzipped report) and hands back /r/<id>; where that
// fails (the dev page, storage full), the link carries the setup and the result in the URL hash instead.

const WASM_DIR = document.documentElement.dataset.wasm || 'wasm';
// SimC's own version of the same day, loaded only by a sim of another spec on Live data: our spell fixes for those specs are 12.2 numbers.
const LIVE_WASM = document.documentElement.dataset.live || '';
let LIVE_SIMC = document.documentElement.dataset.liveSimc || '';
const LIVE_WV = document.documentElement.dataset.lv ? '&v=' + encodeURIComponent(document.documentElement.dataset.lv) : '';
const RAW = document.documentElement.dataset.raw === '1' ? '&raw=1' : '';
let SIMC = document.documentElement.dataset.simc || '';
// The hosted page names its build (make_dist), so a newer deploy can offer a reload; the dev page has none and never asks.
const BUILD = document.documentElement.dataset.build || '';
// Engine files keep a day-long browser cache, so their URLs carry the engine's own hash: a new engine is a new URL.
const WV = document.documentElement.dataset.wv ? '&v=' + encodeURIComponent(document.documentElement.dataset.wv) : '';
const THREADS = Math.max(1, Math.min(navigator.hardwareConcurrency || 4, 36));
const DEFAULTS = { sb: 'profiles/MID2_Shaman_Enhancement.simc', totemic: 'profiles/MID2_Shaman_Enhancement_Totemic.simc',
  sb_st: 'profiles/12.2_sb_st_S3.simc', sb_aoe: 'profiles/12.2_sb_aoe_S3.simc', sb_hh: 'profiles/12.2_sb_hothand_S3.simc',
  tt_st: 'profiles/12.2_tt_st_S3.simc', tt_aoe: 'profiles/12.2_tt_aoe_S3.simc',
  sb_dre: 'profiles/12.2_sb_dre_st_S3.simc', sb_dre_aoe: 'profiles/12.2_sb_dre_aoe_S3.simc' };
// On some sets a card can be another build (its own talents and rotation): that set's file, DEFAULTS everywhere else.
const SET_FILES = { sb_st: { 0: 'profiles/12.2_sb_st_S2.simc', 2: 'profiles/12.2_sb_st_S2.simc' }, sb_aoe: { 0: 'profiles/12.2_sb_aoe_S2.simc', 2: 'profiles/12.2_sb_aoe_S2.simc' },
  sb_hh: { 0: 'profiles/12.2_sb_hothand_S2.simc', 2: 'profiles/12.2_sb_hothand_S2.simc' },
  tt_st: { 0: 'profiles/12.2_tt_st_S2.simc', 2: 'profiles/12.2_tt_st_S2.simc' },
  sb_dre: { 0: 'profiles/12.2_sb_dre_st_S2.simc', 2: 'profiles/12.2_sb_dre_st_S2.simc' } };
const fileOf = (id, tier) => (SET_FILES[id] && SET_FILES[id][Number(tier) || 0]) || DEFAULTS[id];
// The defaults row: simc's own two profiles, then the SimC lead's 12.2 builds (each keeps its own inline APL). A
// build sets the page around it: its target count, both 12.2 switches on, and its set on the tier card (0 = the
// gear's Season 2 4pc, 4 = Season 3 4pc), so the card shows what is simmed; its file's own set lines are left out.
const PRESETS = [
  ['sb', 'Stormbringer', "SimC's default Stormbringer profile and rotation."],
  ['totemic', 'Totemic', "SimC's default Totemic profile and rotation."],
  ['sb_st', 'Stormbringer ST', '12.2 single-target build: Supercharge, Lashing Flames, Season 3 4pc, its own rotation.', 1, 4],
  ['sb_aoe', 'Stormbringer AoE', '12.2 AoE build: default talents with Supercharge, Season 3 4pc, its own rotation.', 6, 4],
  ['sb_hh', 'Stormbringer Hot Hand', '12.2 Hot Hand build, Season 3 4pc, same rotation as Stormbringer ST. For comparison with it.', 1, 4],
  ['tt_st', 'Totemic ST', '12.2 single-target build: Ascendance, Season 3 4pc, its own rotation.', 1, 4],
  ['tt_aoe', 'Totemic AoE', '12.2 AoE build: Ascendance, Fire Nova, Chaining Storms, Season 3 4pc, its own rotation.', 6, 4],
  ['sb_dre', 'Stormbringer DRE ST', 'Stormbringer ST with Deeply Rooted Elements in place of Ascendance, Season 3 4pc, its rotation.', 1, 4],
  ['sb_dre_aoe', 'Stormbringer DRE AoE', 'Stormbringer AoE with Deeply Rooted Elements in place of Ascendance, Season 3 4pc, its rotation.', 6, 4],
];
// One set per line, or several on one line joined with a slash.
const SET_LINE = /^[ \t]*set_bonus=midnight_season_[23]_[24]pc=\d+(\/midnight_season_[23]_[24]pc=\d+)*[ \t]*\r?(\n|$)/gm;
const presetOf = (id) => PRESETS.find((x) => x[0] === id) || null;
// A build's profile text without its set lines (the tier card carries the set).
const presetText = (id, raw) => (presetOf(id) && presetOf(id)[4] != null ? String(raw).replace(SET_LINE, '') : raw);
// Live simc knows no Season 3 set and errors on its set_bonus lines, so on live data a profile's Season 2 / 3
// set_bonus lines go and the gear's own set counts.
// A rotation line that asks for the Season 3 set stops simc there too; nobody wears it on live, so it reads as 0.
const forData = (text, ptr) => (ptr ? text : String(text).replace(SET_LINE, '').replace(/set_bonus\.midnight_season_3_[24]pc/g, '0'));
// A build is its talents and rotation; the rest of a profile (gear, race, consumables) is the character's.
// Addon exports can carry class_ / spec_ / hero_talents override lines, which would bend a build's talents.
const BUILD_LINE = /^[ \t]*((class_|spec_|hero_)?talents\+?=|actions(\.\w+)?\+?=)/;
const onGear = (gear, build) => [...String(gear).trimEnd().split('\n').filter((l) => !BUILD_LINE.test(l)),
  ...String(build).split('\n').filter((l) => BUILD_LINE.test(l))].join('\n');
// A build in another gear set: its lines take the place of the profile's own gear lines. The new pieces name no tier set in simc, so the
// Season 2 4pc is stated with them, as the profile's own gear wears it; the picked set's lines come after and win.
const GEAR_LINE = /^[ \t]*(head|neck|shoulders?|back|chest|shirt|tabard|wrists?|hands|waist|legs|feet|finger[12]|trinket[12]|main_hand|off_hand)=/;
const withGear = (text, label, lines) => {
  const out = ['# Wears the ' + label + ' set. Numbers in the notes below are from Season 2 gear.'];
  let put = false;
  for (const l of String(text).split('\n')) {
    if (!GEAR_LINE.test(l)) out.push(l);
    else if (!put) { out.push(...lines, 'set_bonus=midnight_season_2_2pc=1/midnight_season_2_4pc=1'); put = true; }
  }
  return out.join('\n');
};
// A pasted character in one of the page's sets: the new lines take the place of its own (or go under its name when it states none), and its own set lines go.
const dressIn = (text, label, lines) => {
  const keys = lines.filter((l) => !GEAR_LINE.test(l)).map((l) => l.split('=')[0].trim());
  const kept = String(text).replace(SET_LINE, '').split('\n').filter((l) => !keys.includes(l.split('=')[0].trim())), rest = kept.filter((l) => !GEAR_LINE.test(l));
  const at = kept.findIndex((l) => GEAR_LINE.test(l));
  rest.splice(at >= 0 ? at : rest.findIndex((l) => CLASS_LINE.test(l)) + 1, 0, '# Wears the ' + label + ' set.', ...lines, 'set_bonus=midnight_season_2_2pc=1/midnight_season_2_4pc=1');
  return rest.join('\n');
};
// The set picked for a pasted character; its own gear is the empty one.
const wearId = (x) => (x === 's2' || x === 's3' ? x : '');
// A gear set's id in a link or a setup; Season 2 gear, the profile's own, is the empty one.
const gearId = (x) => (/^s[1-9]\d?$/.test(String(x || '')) && x !== 's2' ? String(x) : '');
// Player options act on the actor above them, so with several actors in one input (Advanced) the switch and set lines
// close EVERY actor's block, not only the last one. One actor: the lines simply follow it, as always.
// extra: the lines, or what each actor gets (its place in the input => lines).
const ACTOR_LINE = /^[ \t]*(shaman|warrior|paladin|hunter|rogue|priest|deathknight|death_knight|mage|warlock|monk|druid|demonhunter|demon_hunter|evoker|copy)[ \t]*=/;
const withEach = (text, extra) => {
  const lines = String(text).trimEnd().split('\n'), starts = [], of = (i) => (typeof extra === 'function' ? extra(i) : extra);
  lines.forEach((l, i) => { if (ACTOR_LINE.test(l)) starts.push(i); });
  const last = of(Math.max(0, starts.length - 1));
  if (starts.length < 2) return lines.join('\n') + '\n' + last.join('\n');
  const out = [];
  lines.forEach((l, i) => { const k = starts.indexOf(i); if (k > 0) { const mine = of(k - 1); if (mine.length) out.push(...mine, ''); } out.push(l); });
  return out.join('\n') + '\n' + last.join('\n');
};
// The class and spec every actor of an input states: its class line, its spec line, and the spec number in its talent string. A copy is what it copies.
const actorsIn = (text) => {
  const out = [];
  for (const l of String(text || '').split('\n')) {
    const a = l.match(ACTOR_LINE);
    if (a) {
      const [name, from] = l.slice(l.indexOf('=') + 1).split(',').map((x) => x.trim().replace(/^"|"$/g, '')), src = a[1] === 'copy' ? out.find((x) => x.name === from) || out[0] || {} : { cls: a[1].replace('_', '') };
      out.push({ name, cls: src.cls || '', spec: src.spec || '', id: src.id || 0, trinkets: Object.assign({}, src.trinkets), stat: !!src.stat });
      continue;
    }
    const me = out[out.length - 1], spec = me && l.match(/^[ \t]*spec[ \t]*=[ \t]*"?([A-Za-z_]+)/), tal = me && !spec && l.match(/^[ \t]*talents[ \t]*=[ \t]*([A-Za-z0-9+/]+)/);
    if (spec) me.spec = spec[1].toLowerCase();
    if (tal) me.id = specId(tal[1]);
    const tr = me && l.match(/^[ \t]*(trinket[12])[ \t]*=(.*)/);
    if (tr) me.trinkets[tr[1]] = /(^|,)id=282516(,|$)/.test(tr[2].trim());
    if (me && /^[ \t]*midnight\.cosmic_communicator_stat[ \t]*=/.test(l)) me.stat = true;
  }
  return out;
};
// The first character of an input, without the actors under it: the one Compare puts its builds on.
const firstActor = (text) => {
  const lines = String(text).split('\n'), at = lines.reduce((n, l, i) => (ACTOR_LINE.test(l) ? n.concat(i) : n), []);
  return at.length < 2 ? String(text) : lines.slice(0, at[1]).join('\n').trimEnd() + '\n';
};
// An Advanced input's actors are whatever it says: named as simc names them, with the page's switches.
// The DRE switch reaches only the actors that talent DRE (dre: the set of their names).
const advActors = (names, ran, dre) => names.map((name) => Object.assign({ name, build: '', src: 'adv', tier: ran.tier || 0, dre: dre && dre.has(name) ? ran.dre || 0 : 0 }, Object.fromEntries((ran.keys || ['dw', 'ad']).map((k) => [k, ran[k]]))));
// 12.2 tier set: Season 3 pieces take the place of the Season 2 set (five tier slots, the two sets never stack).
// Season 3 2pc leaves room for Season 2 2pc; Season 3 4pc leaves none.
const TIER_LINES = { 2: ['set_bonus=midnight_season_2_4pc=0', 'set_bonus=midnight_season_3_2pc=1'],
  4: ['set_bonus=midnight_season_2_2pc=0', 'set_bonus=midnight_season_2_4pc=0', 'set_bonus=midnight_season_3_2pc=1', 'set_bonus=midnight_season_3_4pc=1'] };
const tierOf = (x) => (Number(x) === 2 || Number(x) === 4 ? Number(x) : 0);
// The Season 2 pieces a build card's chip assumes, for a card actor on someone's own gear.
const CHIP_SET = { 0: ['set_bonus=midnight_season_2_2pc=1', 'set_bonus=midnight_season_2_4pc=1'], 2: ['set_bonus=midnight_season_2_2pc=1'] };
// Deeply Rooted Elements what-if: on a build that talents DRE, the switch replaces DRE's proc roll (each spender raises
// the chance until it procs) and a proc's Ascendance and Doom Winds both last the picked length. It never changes
// talents: without DRE the engine ignores these lines. One step per length on every set: the tuning where the DRE
// build ties the Ascendance build on Season 2 4pc.
const DRE_STEP = { 6: 0.01019, 7: 0.00863, 8: 0.00738 };
const dreOf = (x) => (DRE_STEP[Number(x)] ? Number(x) : 0);
const dreLines = (d) => (DRE_STEP[d] ? ['shaman.dre_rise=1', 'shaman.dre_rise_base=0',
  `shaman.dre_rise_step=${DRE_STEP[d]}`, `shaman.dre_duration=${d}`, 'shaman.dre_dw_match=1'] : []);
const DRE_BUILDS = { sb_dre: 1, sb_dre_aoe: 1 };
// Links from before Dec 12 put the switch on these Ascendance builds and swapped DRE in: they open on the DRE builds,
// the same sim (the DRE builds' talent strings are simc's own export of that swap).
const DRE_SWAP = 'spec_talents=ascendance:0/deeply_rooted_elements:1';
const DRE_OLD = { sb_st: 'sb_dre', sb_aoe: 'sb_dre_aoe' };
// A link's actor: name, build, Doom Winds, Arc Discharge, set, build card, then the DRE length and the gear set only when it has one
// (on a pasted character: the set picked in place of its own gear).
const linkActor = (a, dre, own) => { const g = own ? wearId(a.wear) : gearId(a.gear); return [a.name || '', a.build, a.dw ? 1 : 0, a.ad ? 1 : 0, a.tier || 0, a.src === 'build' ? 1 : 0].concat(g ? [dre || 0, g] : dre ? [dre] : []); };
// The Rotation tab's builds, each on the Season 3 4pc: [build, tree, targets as written, targets simmed, icon's spell, link].
const ROT = window.SimcRotation;
const ROT_CARDS = [['sb_st', 'Stormbringer', '1 target', 1, 'tempest', 'stormbringer-st'], ['sb_aoe', 'Stormbringer', '2+ targets', 6, 'chain_lightning', 'stormbringer-aoe'],
  ['tt_st', 'Totemic', '1 target', 1, 'surging_totem', 'totemic-st'], ['tt_aoe', 'Totemic', '4+ targets', 6, 'sundering', 'totemic-aoe']];
const SIM_TABS = ['quick', 'compare', 'advanced'], TABS = ['compare', 'advanced', 'pi', 'ptr', 'fixes'];
// The sets a text states, later lines winning; a build's own gear wears the Season 2 4pc.
const setsIn = (text, own) => {
  const out = own ? { midnight_season_2_2pc: 1, midnight_season_2_4pc: 1, midnight_season_3_2pc: 0, midnight_season_3_4pc: 0 } : {};
  for (const l of String(text).split('\n')) if (/^[ \t]*set_bonus=/.test(l)) for (const m of l.matchAll(/(midnight_season_\d_\dpc)=(\d)/g)) out[m[1]] = Number(m[2]);
  return out;
};
const FIGHTS = { Patchwerk: 'Patchwerk', DungeonSlice: 'Dungeon slice', HecticAddCleave: 'Hectic add cleave' };
const SLOTS = ['head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'finger1', 'finger2', 'trinket1', 'trinket2', 'main_hand', 'off_hand'];
const SMALL = new Set(['of', 'the', 'a', 'an', 'and', 'in', 'on']);
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// A talent string starts with its version (8 bits) and its spec's number (16 bits), six bits to a character.
const specId = (str) => { let v = 0; for (let i = 0; i < 4; i++) v += Math.max(0, B64.indexOf(str[i] || 'A')) * 2 ** (6 * i); return Math.floor(v / 256) % 65536; };
// The game's specs as simc names them, with the number a talent string carries. Which of them have spell fixes is for the fix list to say.
const GAME_SPECS = { deathknight: { blood: 250, frost: 251, unholy: 252 }, demonhunter: { havoc: 577, vengeance: 581, devourer: 1480 }, druid: { balance: 102, feral: 103, guardian: 104, restoration: 105 },
  evoker: { devastation: 1467, preservation: 1468, augmentation: 1473 }, hunter: { beast_mastery: 253, marksmanship: 254, survival: 255 }, mage: { arcane: 62, fire: 63, frost: 64 }, monk: { brewmaster: 268, windwalker: 269, mistweaver: 270 },
  paladin: { holy: 65, protection: 66, retribution: 70 }, priest: { discipline: 256, holy: 257, shadow: 258 }, rogue: { assassination: 259, outlaw: 260, subtlety: 261 }, shaman: { elemental: 262, enhancement: 263, restoration: 264 },
  warlock: { affliction: 265, demonology: 266, destruction: 267 }, warrior: { arms: 71, fury: 72, protection: 73 } };
// The numbers of the specs with a fix in our engine, or with one SimC has made itself. The list writes beastmastery, and dk_ before a Death Knight's spec, so its frost is the Mage's.
const fixedSpecs = (list, state = 'In our engine') => {
  const out = new Set();
  for (const f of (list && list.fixes) || []) if (f.state === state) {
    const dk = f.spec.startsWith('dk_'), key = dk ? f.spec.slice(3) : f.spec;
    for (const [cls, specs] of Object.entries(GAME_SPECS)) if ((cls === 'deathknight') === dk) for (const [name, id] of Object.entries(specs)) if (name.replace('_', '') === key) out.add(id);
  }
  return out;
};
// What simc says of an actor it has no damage sim for.
const NO_SIM = /(is|are) not currently supported|isn't supported yet/;
// Why an input runs on live data although 12.2 is picked.
const LIVE_WHY = { talents: 'These talents are for live, so it runs on Live data.', rotation: 'This rotation is for live, so it runs on Live data.', input: 'SimC cannot read this on 12.2 data, so it runs on Live data.' };
const CLASS_NAMES = { deathknight: 'Death Knight', demonhunter: 'Demon Hunter' };
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pretty = (s) => s.split('_').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const SEG_ON = 'background: #1A3253; border: 1px solid #5B9DF0; color: #E6EDF8; padding: 6px 12px; min-height: 36px';
const SEG_OFF = 'background: #1A2539; border: 1px solid #2D3D5C; color: #A9B8CD; padding: 6px 12px; min-height: 36px';

function runSim(profileText, args, outputs, onProgress, engine) {
  return new Promise((resolve) => {
    const w = new Worker(`sim_worker.js?wasm=${encodeURIComponent(engine === 'live' ? LIVE_WASM : WASM_DIR)}${RAW}${engine === 'live' ? LIVE_WV : WV}`);
    w.onmessage = (ev) => { const m = ev.data; if (m.type === 'progress') { if (onProgress) onProgress(m); return; } w.terminate(); resolve(m); };
    w.onerror = (e) => { w.terminate(); resolve({ rc: 'worker error: ' + (e.message || e), files: {}, stderr: [] }); };
    w.postMessage({ id: 1, profileText, args, outputs });
  });
}
// A look at an input: simc reads it, fights one second and stops. Whatever would make that long, or write other files, is left out.
const NOT_READ = /^[ \t]*(profileset\b|raid_events|fight_style|output|html|json2?|report_\w+|log|debug|save\w*|calculate_scale_factors|dps_plot\w*|reforge_plot\w*)[^=]*=/;
const realPlayers = (ps) => { const own = ps.filter((p) => p.specialization !== 'Unknown'); return own.length ? own : ps; };
const errorsOf = (r) => (r.stderr || []).filter((l) => /error|unknown option|could not|invalid/i.test(l) && !/^Trivial/.test(l));

// pets: the spell whose picture a pet's own melee takes, by a part of the pet's name (SPECS).
function abilities(p, top = 8, pets) {
  const MELEE_ROW = { main_hand: 'Melee (main hand)', off_hand: 'Melee (off hand)', offhand: 'Melee (off hand)', auto_attack_mh: 'Melee (main hand)', auto_attack_oh: 'Melee (off hand)', auto_attack: 'Auto Attack', melee: 'Auto Attack', cat_melee: 'Auto Attack', bear_melee: 'Auto Attack' };
  const out = new Map(), ids = new Map();
  const add = (k, v, id) => { out.set(k, (out.get(k) || 0) + v); if (!ids.has(k)) ids.set(k, id); };
  // A parent action (Stormstrike, Thorim's Invocation) often deals nothing itself: its hits are child rows, grouped under it as in simc's own report.
  // A pet's portion_aps is per second of the pet's own uptime; its share of the owner's damage is portion_amount.
  const total = (p.collected_data && p.collected_data.dps && p.collected_data.dps.mean) || 0;
  const own = (s, pet) => (s.type !== 'damage' ? 0 : pet ? (s.portion_amount || 0) * total : s.portion_aps ? s.portion_aps.mean : 0);
  const dps = (s, pet) => own(s, pet) + (s.children || []).reduce((a, c) => a + dps(c, pet), 0);
  // simc names auto attacks by hand or by form (main_hand, auto_attack_mh, cat_melee); none is a spell. Another action without a spell takes the picture of its biggest part.
  const idOf = (s) => (MELEE_ROW[s.name] ? 6603 : s.id > 2 ? s.id : (s.children || []).reduce((a, c) => (dps(c) > a[0] ? [dps(c), idOf(c)] : a), [0, 0])[1]);
  for (const s of p.stats || []) { const v = dps(s); if (v > 0) add(s.spell_name || MELEE_ROW[s.name] || pretty(s.name), v, idOf(s)); }
  for (const [pet, stats] of Object.entries(p.stats_pets || {})) {
    const dmg = stats.map((s) => [s, dps(s, true)]).filter(([, v]) => v > 0);
    const best = dmg.reduce((a, b) => (!a || b[1] > a[1] ? b : a), null);
    // A pet's own melee carries no spell id (0, 1, 2): the spec's own pets show the spell that brings them, others Auto Attack.
    const pid = best && best[0].id, own = Object.keys(pets || {}).find((k) => pet.includes(k));
    const id = pid > 2 ? pid : own ? pets[own] : 6603;
    for (const [, v] of dmg) add(pretty(pet) + ' (pet)', v, id);
  }
  return [...out.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, v]) => [k, v, ids.get(k) || 0]);
}
const actorName = (s, fallback) => (String(s || '').replace(/["\r\n]/g, '').trim() || fallback);
const ilOf = (gear) => { const il = Object.values(gear || {}).map((g) => g.ilevel).filter(Boolean); return il.length ? il.reduce((a, b) => a + b, 0) / il.length : 0; };
const round1 = (x) => Math.round(x * 10) / 10;
// The character a profile's class line names: a link without the simmed name shows the one its Advanced input sets.
const CLASS_LINE = /^[ \t]*(?:warrior|paladin|hunter|rogue|priest|death_?knight|shaman|mage|warlock|monk|druid|demon_?hunter|evoker)[ \t]*=[ \t]*(?:"([^"\r\n]*)"|([^\s#]+))/m;
const nameIn = (text) => { const m = CLASS_LINE.exec(String(text || '')); return m ? (m[1] ?? m[2]).trim() : ''; };
// Talents edited in the tree replace the profile's talents line and its class_/spec_/hero_talents overrides, which
// would otherwise change them again; the new line sits where the old one was (else under the class line). With several
// actors in the input they are the first one's; the others keep what they say.
const TAL_LINE = /^[ \t]*(class_|spec_|hero_)?talents\+?=/;
const withTalents = (text, str) => {
  if (!str) return text;
  const all = String(text || '').split('\n'), own = all.reduce((n, l, i) => (ACTOR_LINE.test(l) ? n.concat(i) : n), [])[1] ?? all.length;
  const lines = all.slice(0, own), at = lines.findIndex((l) => TAL_LINE.test(l));
  const kept = lines.filter((l) => !TAL_LINE.test(l));
  const pos = at >= 0 ? lines.slice(0, at).filter((l) => !TAL_LINE.test(l)).length : kept.findIndex((l) => CLASS_LINE.test(l)) + 1;
  kept.splice(pos, 0, 'talents=' + str);
  return kept.concat(all.slice(own)).join('\n');
};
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
// A setup kept over a reload for a new build may have no result yet; a link always carries one.
function clean(p, kept) {
  if (!p || typeof p !== 'object' || p.v !== 1 || (!kept && (!p.r || typeof p.r !== 'object'))) return null;
  const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  const str = (x, n) => String(x == null ? '' : x).slice(0, n);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const m = ['quick', 'advanced', 'compare'].includes(p.m) ? p.m : 'quick';
  const r = p.r, own = !DEFAULTS[str(p.p, 60000)], gear = own ? wearId : gearId;
  const out = { v: 1, m, d: p.d === 'ptr' ? 'ptr' : 'live', t: Math.min(20, Math.max(1, Math.round(num(p.t)) || 1)), i: num(p.i) === 1000 ? 1000 : 10000,
    f: FIGHTS[p.f] ? p.f : 'Patchwerk', dw: p.dw ? 1 : 0, ad: p.ad ? 1 : 0, p: str(p.p, 60000), x: p.x == null ? null : str(p.x, 60000), at: num(p.at), e: str(p.e, 80),
    a: arr(p.a).slice(0, 12).map((a) => [str(arr(a)[0], 60), str(arr(a)[1], 40), arr(a)[2] ? 1 : 0, arr(a)[3] ? 1 : 0, tierOf(arr(a)[4]), arr(a)[5] ? 1 : 0].concat(gear(arr(a)[7]) ? [dreOf(arr(a)[6]), gear(arr(a)[7])] : dreOf(arr(a)[6]) ? [dreOf(arr(a)[6])] : [])), tr: tierOf(p.tr),
    c: arr(p.c).slice(0, 12).map((c) => [str(arr(c)[0], 40), str(arr(c)[1], 80), str(arr(c)[2], 400)]),
    n: Object.fromEntries(Object.entries(p.n && typeof p.n === 'object' ? p.n : {}).slice(0, 24).map(([k, v]) => [str(k, 40), str(v, 80)])) };
  if (dreOf(p.dre)) out.dre = dreOf(p.dre);
  if (gear(p.g)) out.g = gear(p.g);
  if (/^[A-Za-z0-9+/]{1,400}$/.test(String(p.qt || ''))) out.qt = p.qt;
  out.a = out.a.map((a) => (a[6] && a[5] && DRE_OLD[a[1]] ? [a[0], DRE_OLD[a[1]], ...a.slice(2)] : a));
  if (out.dre && m !== 'compare' && DRE_OLD[out.p]) {
    if (m === 'advanced' && out.x != null) out.x = withEach(out.x, [DRE_SWAP]);
    out.p = DRE_OLD[out.p];
  }
  if (!r || typeof r !== 'object') return out;
  const base = { s: num(r.s), lv: num(r.lv), rc: str(r.rc, 30) };
  if (m === 'compare') out.r = Object.assign({ a: arr(r.a).slice(0, 12).map((x) => [num(arr(x)[0]), num(arr(x)[1])]), l: arr(r.l).slice(0, 8).map((l) => str(l, 300)) }, base);
  else out.r = Object.assign({ nm: str(r.nm, 60), dps: num(r.dps), err: num(r.err), ab: arr(r.ab).slice(0, 12).map((x) => [str(arr(x)[0], 80), num(arr(x)[1]), num(arr(x)[2])]) }, base);
  // A run of an input with several actors also carries each one's result and name.
  if (m !== 'compare' && arr(r.a).length > 1 && arr(r.a).length === arr(r.an).length)
    Object.assign(out.r, { a: arr(r.a).slice(0, 12).map((x) => [num(arr(x)[0]), num(arr(x)[1])]), an: arr(r.an).slice(0, 12).map((x) => str(x, 60)), l: arr(r.l).slice(0, 8).map((l) => str(l, 300)) });
  if (m === 'compare' && (!out.a.length || out.a.length !== out.r.a.length)) return null;
  return out;
}
// A reload for a new build and a visit to the guide hand the setup over in this tab's session storage, read once.
const KEPT = 'simclab.reload';
function takeKept() {
  try { const k = sessionStorage.getItem(KEPT) || ''; sessionStorage.removeItem(KEPT); return /^[\w-]+$/.test(k) ? k : ''; } catch { return ''; }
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
  if (!SIMC) SIMC = await fetch(WASM_DIR + '/SIMC_COMMIT').then((r) => (r.ok ? r.text() : '')).then((t) => (t ? 'arc-simc ' + t.trim().slice(0, 9) + ' (dev)' : 'dev build')).catch(() => 'dev build');
  if (LIVE_WASM && !LIVE_SIMC) LIVE_SIMC = await fetch(LIVE_WASM + '/SIMC_COMMIT').then((r) => r.text()).then((t) => 'midnight ' + t.trim().slice(0, 9) + ' (dev)').catch(() => 'midnight (dev)');
  const T = await (await fetch('data/enh_tree.json')).json();
  T.commit = SIMC.replace(/^arc-simc /, '');
  const P = { char: {}, text: {} };
  // Real icons (extracted from the game install) and tooltips (resolved from simc's 12.2 data).
  const [icons, tips, tlIcons, builds122, gearData, worn, specIcons, fixList] = await Promise.all([fetch('data/icons.json').then((r) => r.json()), fetch('data/tooltips.json').then((r) => r.json()), fetch('data/tl_icons.json').then((r) => r.json()),
    fetch('data/builds.json').then((r) => r.json()).catch(() => ({ builds: [] })), fetch('data/gear.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    fetch('data/worn.json').then((r) => r.json()).catch(() => ({ chars: {}, items: {}, sets: {} })),
    // Pictures of every other spec's spells.
    fetch('data/spec_icons.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    // Every spell fix by spec, the same file SimC vs In-Game reads.
    fetch('data/fix_list.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))]);
  const FIXED = fixedSpecs(fixList), TAKEN = fixedSpecs(fixList, 'Fixed by SimC'), simcDay = fixList.simc_date ? new Date(fixList.simc_date + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  // The gear sets a build can wear besides its profile's own (data from design/gear/import_gear.mjs).
  const gearSets = gearData.sets || [], cards = (builds122.builds || []).map((b) => {
    const own = gearSets.filter((g) => g.builds[b.id]).map(({ id, label, tier }) => ({ id, label, tier }));
    return own.length ? Object.assign({}, b, { gear: own }) : b;
  });
  // What a setup's build really wears: 's2' where the set is not there for it, and on live data, which has no Season 3 items.
  const gearIn = (id, st) => (st.data === 'ptr' && gearSets.some((g) => g.id === st.gear && g.builds[id]) ? st.gear : 's2');
  const inGear = (text, id, gear) => { const g = text && gearSets.find((x) => x.id === gear && x.builds[id]); return g ? withGear(text, g.label, g.builds[id]) : text; };
  // The "SimC vs In-Game" tab (data from design/simc-lab-canvas/gen_fixes.py).
  const fixes = await fetch('data/fixes.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  // The "PTR Changes" tab (data from design/simc-lab-canvas/gen_ptr.py).
  const ptrData = await fetch('data/ptr.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  // Recorded presses of the Rotation tab's builds (design/rotation/gen_rotation.mjs).
  const rotData = await fetch('data/rotation.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const tlMap = Object.assign({}, specIcons, icons.spell, tlIcons);
  const tlIcon = (id) => (tlMap[id] ? 'icons/' + tlMap[id] + '.jpg' : '');
  const files = {};
  for (const fd of new Set([...Object.values(specIcons), ...Object.values(icons.spell), ...Object.values(icons.entry)])) files[fd] = 'icons/' + fd + '.jpg';
  for (const f of fixes.fixes || []) files[f.fd] = 'icons/' + f.fd + '.jpg';
  for (const fd of ptrData.icons || []) files[fd] = 'icons/' + fd + '.jpg';
  for (const [, fd] of Object.values(ROT.BUFF)) files[fd] = 'icons/' + fd + '.jpg';
  for (const [, , fd] of Object.values(ROT.SPELL).concat(Object.values(ROT.OTHER), Object.values(ROT.POTION))) files[fd] = 'icons/' + fd + '.jpg';
  const lib = window.makeBoard(T, P, { files, spell: Object.assign({}, specIcons, icons.spell), entry: icons.entry, tips }, cards, fixes, ptrData, worn);
  const { BY_ID, maxRank, SPECS, PLAIN } = lib;
  // The entry of an actor (actorsIn), and of an input: its first actor's. No actor at all is the page as it opens.
  const entryOf = (a) => Object.assign({}, PLAIN, SPECS.find((e) => e.cls === a.cls && (a.spec ? e.spec.includes(a.spec) : a.id ? e.id === a.id : e === SPECS[0])));
  // Which engine an input runs on: ours for everything on 12.2 data and for Enhancement on Live, SimC's own on Live as soon as one actor is another spec.
  const engineOf = (text, ptr) => (!ptr && LIVE_WASM && specIn(text).actors.some((a) => entryOf(a).id !== SPECS[0].id) ? 'live' : '');
  const hasFixes = (a) => !!a && FIXED.has((GAME_SPECS[a.cls] || {})[a.spec] || a.id);
  const isTaken = (a) => !!a && TAKEN.has((GAME_SPECS[a.cls] || {})[a.spec] || a.id);
  const known = new Map();
  const specIn = (text) => {
    const t = String(text || '');
    if (!known.has(t)) { if (known.size > 30) known.clear(); const a = actorsIn(t); known.set(t, { entry: a.length ? entryOf(a[0]) : Object.assign({}, PLAIN, SPECS[0]), first: a[0] || null, actors: a }); }
    return known.get(t);
  };
  // As simc writes it: Beast Mastery Hunter.
  const specName = (text) => { const a = specIn(text).first; return a ? [a.spec && pretty(a.spec), CLASS_NAMES[a.cls] || pretty(a.cls)].filter(Boolean).join(' ') : SPECS[0].name; };
  // The stat for an actor's Cosmic Communicator, where its entry has one and the input names none.
  const communicator = (a) => { const stat = a && entryOf(a).communicator; return stat && !a.stat && (a.trinkets.trinket1 || a.trinkets.trinket2) ? ['midnight.cosmic_communicator_stat=' + stat] : []; };
  // Live data has no Season 3 set. Only an actor whose set the page picks loses those lines, any other keeps its text as it is.
  const onData = (text, ptr) => {
    if (ptr) return text;
    const all = specIn(text).actors, parts = [[]];
    for (const l of String(text).split('\n')) { if (ACTOR_LINE.test(l)) parts.push([]); parts[parts.length - 1].push(l); }
    return parts.map((p, i) => { const t = p.join('\n') + (p.length && i < parts.length - 1 ? '\n' : ''), a = all[Math.max(0, i - 1)]; return !a || entryOf(a).tier ? forData(t, false) : t; }).join('');
  };
  // Every build card's profile (its own talents and APL, set lines out), so a Compare actor sims its own build.
  // Kept by file: a card can have another one on some set (SET_FILES).
  const PRESET_TEXT = {};
  const presetAt = (id, tier) => PRESET_TEXT[fileOf(id, tier)];
  const readPreset = async (id, tier) => (PRESET_TEXT[fileOf(id, tier)] = presetText(id, await (await fetch(fileOf(id, tier))).text()));
  const presetsReady = Promise.all(Object.keys(DEFAULTS).flatMap((id) => [...new Set([DEFAULTS[id], ...Object.values(SET_FILES[id] || {})])]
    .map((f) => fetch(f).then((r) => r.text()).then((t) => { PRESET_TEXT[f] = presetText(id, t); if (!P.text[id]) P.text[id] = PRESET_TEXT[f].split('\n'); }).catch(() => {}))));

  // The gear lines of a build in one of the page's sets; Season 2 gear is what simc's own profile of its hero tree wears.
  const gearLines = (build, gear) => {
    const g = gearSets.find((x) => x.id === gear && x.builds[build]), b = lib.buildOf(build);
    if (g || gear !== 's2') return g ? g.builds[build] : [];
    return String(presetAt(b && b.tree === 'Totemic' ? 'totemic' : 'sb', 0) || '').split('\n').filter((l) => GEAR_LINE.test(l));
  };
  const wearing = (text, build, gear) => { const lines = wearId(gear) ? gearLines(build, gear) : []; return lines.length ? dressIn(text, gear === 's3' ? 'S3 gear' : 'S2 gear', lines) : text; };
  // The item table (names, pictures, effects of what players wear) comes with the first pasted input; without it a piece still has its name and stats.
  const BARE = { low: 0, curves: {}, at: new Map(), items: { n: {}, set: {} }, fx: {}, gems: {}, ench: {}, tags: [], tagof: {}, sets: {}, fabled: {}, fabled2: {} };
  let table = null;
  const itemTable = () => (table = table || fetch('data/items.json').then((r) => { if (!r.ok) throw new Error('no item table'); return r.json(); }).then((raw) => { worn.sets = Object.assign({}, raw.sets, worn.sets); return window.SimcGear.openPool(raw); }).catch(() => { table = null; return BARE; }));
  // The actors of an input as simc reads it, each with what it wears when gear is asked for.
  async function lookAt(text, ptr, gear) {
    const args = [...(ptr ? ['ptr=1'] : []), '@profile', 'iterations=1', 'threads=1', 'max_time=1', 'json2=/check.json', ...(gear ? ['debug=1', 'output=/check.txt'] : [])];
    const read = onData(text, ptr).split('\n').filter((l) => !NOT_READ.test(l)).join('\n');
    const [r, pool] = await Promise.all([runSim(read, args, gear ? ['/check.json', '/check.txt'] : ['/check.json'], null, engineOf(text, ptr)), gear ? itemTable() : null]);
    let players;
    const none = (r.stderr || []).some((l) => NO_SIM.test(l));
    // The helpers simc puts beside an Augmentation Evoker have no spec.
    try { players = realPlayers(JSON.parse(r.files['/check.json']).sim.players); } catch { throw Object.assign(new Error(errorsOf(r).slice(-3).join(' ')), { none }); }
    if (none && players.length < 2) throw Object.assign(new Error('not supported'), { none });
    const worn = gear ? window.SimcGear.readGear(r.files['/check.txt'] || '', players, pool) : [];
    return players.map((p, i) => {
      // The hero tree is in the talents: a one-second fight is too short to see its spells.
      const taken = p.talents ? decode(p.talents) : null, hero = taken ? (T.heroNames || {})[lib.heroSubOf(taken)] || '' : '';
      return Object.assign({}, worn[i], { name: p.name, hero, talents: p.talents || '', level: p.level, race: p.race, line: [p.specialization, pretty(p.race), 'Level ' + p.level, hero].filter(Boolean).join(' · ') });
    });
  }

  function decode(str) {
    const bits = [];
    for (const ch of str.trim()) { const v = B64.indexOf(ch); if (v < 0) return null; for (let i = 0; i < 6; i++) bits.push((v >> i) & 1); }
    let pos = 0;
    const take = (n) => { let v = 0; for (let i = 0; i < n; i++) v |= (bits[pos + i] || 0) << i; pos += n; return v; };
    take(8); const spec = take(16); take(128);
    // The one tree the page has (data/enh_tree.json).
    if (spec !== SPECS[0].id) return null;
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
  // The taken talents by simc's names, for the hero tree that is active.
  const talentNames = (taken) => {
    const sub = lib.heroSubOf(taken), out = new Map();
    for (const n of T.nodes) {
      const k = taken[n.id];
      if (!k || !k.rank || n.t === 'x' || (n.t === 'h' && n.sub !== sub)) continue;
      const e = n.e[n.ty === 1 ? 0 : Math.min(k.choice || 0, n.e.length - 1)];
      out.set(e[0].toLowerCase().replace(/[^a-z0-9 _]/g, '').replace(/ /g, '_'), k.rank);
    }
    return out;
  };
  // Node 92219 is the Ascendance / Deeply Rooted Elements choice: choice 0 is DRE.
  const takesDre = (taken) => !!(taken && taken[92219] && taken[92219].choice === 0);
  const hasDre = (text) => String(text || '').split('\n').some((l) => {
    const m = l.match(/^\s*talents=([A-Za-z0-9+/]+)\s*$/);
    return m ? takesDre(decode(m[1])) : /^\s*spec_talents=.*deeply_rooted_elements:1/.test(l);
  });
  // The names of an input's actors that talent DRE; a copy= actor without its own talents keeps its source's.
  const dreNames = (text) => {
    const out = new Set(), blocks = [];
    for (const l of String(text || '').split('\n')) {
      if (ACTOR_LINE.test(l)) {
        const [name, src] = l.slice(l.indexOf('=') + 1).split(',').map((x) => x.trim().replace(/^"|"$/g, ''));
        blocks.push({ name, src: /^\s*copy\s*=/.test(l) ? src : '', lines: [] });
      } else if (blocks.length) blocks[blocks.length - 1].lines.push(l);
    }
    for (const b of blocks) {
      const own = b.lines.some((l) => /^\s*(spec_)?talents=/.test(l));
      if (own ? hasDre(b.lines.join('\n')) : out.has(b.src)) out.add(b.name);
    }
    return out;
  };

  class Page extends lib.Component {
    state = Object.assign({}, this.state, { profile: 'sb', profileText: '', advText: null, checking: false, charErr: '', iters: 10000, fight: 'Patchwerk',
      qres: null, cres: null, html: '', input: '', error: '', copied: false, pasteTalents: '', progress: 'Starting', importTalents: '', hero: '', qTal: '', qTaken: null,
      shared: false, ranAt: 0, linkCopied: false, sharing: false, storedId: '', storedReport: false, tier: 0, tierPc: 4,
      buildsOpen: false });
    // The 12.2 tier set card (board M): off until the player turns it on; Compare actors start without it.
    // With a build card picked its version chips are the set control (board Q has no tier card); the card stays for
    // the player's own character, Advanced and Compare's talent actors.
    tierStyle() { const m = this.mode(); return m === 'quick' && DEFAULTS[this.state.profile] ? '' : 'switch'; }
    // The 12.2 build cards (boards Q and R, Arc's pick): the picked build is the loaded profile, and a version chip is
    // the tier card's state, so the cards and the card always agree.
    buildStyle() { return 'cards'; }
    // The DRE what-if (board V, Dec 11): a third switch card next to the 12.2 switches, and a per-actor switch in Compare.
    dreStyle() { return 'switch'; }
    // Compare's chip row adds one build as one more actor; it never replaces the actors (Arc, Dec 12).
    addChips() { return true; }
    // It acts on whatever talents DRE (Arc, Dec 12: it replaces DRE's proc, never Ascendance): the DRE build cards, a
    // pasted profile or Advanced input that takes it, a Compare talent actor that takes it.
    dreOk(id) {
      const s = this.state;
      if (!this.spec().dre) return false;
      if (this.simMode() === 'advanced') return hasDre(s.advText ?? this.inputText());
      if (s.qTal && this.simMode() === 'quick' && id === s.profile) return takesDre(decode(s.qTal));
      return !!DRE_BUILDS[id] || (id === 'paste' && hasDre(s.profileText));
    }
    dreActor(a) {
      if (a.src === 'build') return !!DRE_BUILDS[a.build];
      if (a.src === 'adv') return !!a.dre;
      const b = this.builds().find((x) => x.id === a.build);
      return takesDre(b && b.taken);
    }
    profile() { return this.state.profile; }
    // The setup tab in use, or the one the player came from.
    simMode() { const m = super.mode(); return SIM_TABS.includes(m) ? m : this.state.rotFrom || 'quick'; }
    // A tab the loaded spec does not have gives way to the setup it was opened from.
    mode() { const m = super.mode(); return SIM_TABS.includes(m) || this.spec().tabs.includes(m) ? m : this.simMode(); }
    // The input the page is about: the loaded one, in Advanced the one in its box. Its first actor picks the entry.
    shownText() { const s = this.state; return this.simMode() === 'advanced' && s.advText != null ? s.advText : s.profileText; }
    spec() { return specIn(this.shownText()).entry; }
    // An input only live data can read runs there, whatever is picked. What the player picked stays as it is for the next input.
    liveWhy() { const s = this.state, t = this.shownText(), why = s.data === 'ptr' && this.liveOnly && this.liveOnly.get(t); return why && !(why === 'talents' && s.qTal && t === s.profileText) ? why : ''; }
    now() { return this.liveWhy() ? Object.assign({}, this.state, { data: 'live' }) : this.state; }
    // Reads an input on the picked data. What 12.2 data cannot read may be made for live: then live data reads it, and it runs there.
    async readInput(text, gear) {
      const ptr = this.state.data === 'ptr';
      this.liveOnly = this.liveOnly || new Map();
      try { const got = await lookAt(text, ptr, gear); if (ptr) this.liveOnly.delete(text); return got; } catch (e) {
        if (!ptr || e.none) throw e;
        let got;
        try { got = await lookAt(text, false, gear); } catch { throw e; }
        if (this.liveOnly.size > 30) this.liveOnly.clear();
        this.liveOnly.set(text, /Action '|Invalid variable/.test(e.message) ? 'rotation' : /Hash '|\bnode\b|talent/i.test(e.message) ? 'talents' : 'input');
        return got;
      }
    }
    // Why an input cannot be read, in plain words where simc has no sim for its spec at all.
    sayWhy(e, text) { return e.none ? 'SimC has no damage sim for ' + specName(text) : e.message; }
    buildVer() { return this.state.tier || 0; }
    buildGear() { return this.state.gear || 's2'; }
    ownGear() { return this.state.profile === 'paste' && !!this.state.profileText.trim(); }
    ownActors() { return (this.ownGear() && P.char.cur && P.char.cur.actors) || []; }
    // A gear box with nothing to show says why, also when it is shut.
    gearTrouble() {
      const s = this.state, a = this.adv;
      if (this.mode() === 'advanced' && s.advText != null) return a && a.actors.length ? '' : a && a.none ? a.note : a && a.note && !/^Reading/.test(a.note) ? 'SimC could not read this input' : 'Reading the input...';
      return !this.ownGear() ? '' : s.charNone ? s.charErr : s.charErr ? 'SimC could not read this profile' : s.checking && !(P.char.cur && P.char.cur.name) ? 'Reading the profile...' : '';
    }
    // An edited Advanced input says who wears what.
    advActors() { return this.state.advText == null ? null : this.adv || { note: 'Reading the input...', actors: [] }; }
    // The loaded input as it is simmed: a pasted character in the set picked for it, and the talents edited in the tree.
    inputText() { const s = this.state, w = this.ownGear() ? this.wears() : null; return withTalents(w ? wearing(s.profileText, w.build, w.id) : s.profileText, s.qTal); }
    set(p) {
      const q = Object.assign({}, p);
      delete q.picked;
      // A card picked without a chip takes the default set, as on the board.
      if ('ver' in q) {
        let v = q.ver; delete q.ver;
        if (v == null && q.profile && lib.buildOf(q.profile)) v = lib.MAIN_VER;
        if (v != null) Object.assign(q, { tier: v, tierPc: v || this.state.tierPc || 4 });
      }
      // A set comes with its own gear unless the pick names one.
      if ('tier' in q && !('gear' in q)) q.gear = lib.gearFor(q.profile || this.state.profile, q.tier);
      if (q.profile && q.profile !== this.state.profile && DEFAULTS[q.profile]) {
        const id = q.profile, tier = 'tier' in q ? q.tier : undefined, gear = q.gear;
        delete q.profile; delete q.tier; delete q.tierPc; delete q.gear;
        this.setState(q);
        this.loadDefault(id, tier, gear);
        return;
      }
      if (q.mode) this.follow(q.mode, '');
      if (q.resTab || q.cmpTab) this.followView((q.resTab || q.cmpTab) === 'timeline');
      const id = this.state.profile, next = Object.assign({}, this.state, q);
      const other = DEFAULTS[id] && (fileOf(id, next.tier) !== fileOf(id, this.state.tier) || gearIn(id, next) !== gearIn(id, this.state));
      this.setSeq = (this.setSeq || 0) + 1;
      const data = 'data' in q && q.data !== this.state.data;
      if (other) this.followSet(id, q); else this.setState(q);
      // Other game data can know other items: what was read is read again.
      if (data && this.ownGear()) this.check(this.state.profileText);
      if (data && this.state.advText != null) this.readAdv(0);
    }
    // The address follows the tab, so it can be copied as it stands: #compare, #pi, #rotation-totemic-aoe.
    follow(mode, card) { history.replaceState(null, '', HOME + location.search + (mode === 'quick' ? '' : '#' + mode + (card ? '-' + card : ''))); }
    // A shared result opens on the view it was shared on.
    followView(timeline) {
      const at = location.hash.match(/^#s=[\w-]+/), stored = this.state.storedId && location.pathname === HOME + 'r/' + this.state.storedId;
      if (at || stored) history.replaceState(null, '', location.pathname + location.search + (at ? at[0] + (timeline ? '&timeline' : '') : timeline ? '#timeline' : ''));
    }
    // On a phone the result's head fills the screen, so a link to the timeline starts at the row of tabs above it.
    // The page keeps the room for it until it is drawn, or it is too short to scroll there.
    async toTimeline(drawn) {
      await null;
      const tab = [...document.querySelectorAll('button[aria-pressed="true"]')].find((b) => b.textContent === 'Timeline');
      if (!tab) return;
      const y = window.scrollY + tab.getBoundingClientRect().top - 12, room = document.body.style;
      room.minHeight = y + window.innerHeight + 'px';
      window.scrollTo(0, y);
      await drawn;
      room.minHeight = '';
    }
    onTimeline() { const s = this.state; return ((s.ran && s.ran.mode) === 'compare' ? s.cmpTab : s.resTab) === 'timeline'; }
    // The picked card is another build on this set, or wears other gear: the pick and that profile change together, never one
    // without the other. Talents edited in the tree stay, as on every card.
    async followSet(id, q) {
      const seq = this.setSeq, st = Object.assign({}, this.state, q);
      const text = inGear(presetAt(id, st.tier) || (await readPreset(id, st.tier)), id, gearIn(id, st));
      if (seq !== this.setSeq || this.state.profile !== id) return;
      P.text[id] = text.split('\n');
      this.setState(Object.assign({}, q, { profileText: text }));
      this.check(text);
    }
    // Without builds of ours Compare is the pasted input's own actors.
    actors() { return this.spec().builds ? this.state.actors || lib.BUILD_ACTORS : this.ownActors().map((x) => ({ name: x.name, build: '', src: 'own', tier: 0 })); }
    // The page opens on the best single-target build of the reference runs on the default set.
    loadTop() { const t = lib.topST(); return this.loadDefault(t ? t.id : 'sb', t ? t.ver : undefined); }
    componentDidMount() {
      const m = location.hash.match(/^#s=([\w-]+)(&timeline)?$/), rot = location.hash.match(/^#rotation=([\w-]+)$/), kept = takeKept(), quick = this.quickLink();
      // A tab's own address opens it, so its content can be linked; a kept setup waits under it and knows its own setup tab.
      const at = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : '', tab = /^#rotation(-|$)/.test(location.hash) ? 'rotation' : kept && SIM_TABS.includes(at) ? '' : at;
      if (/^#timeline$|&timeline$/.test(location.hash)) this.setState({ resTab: 'timeline', cmpTab: 'timeline' });
      if (kept) this.loadShared(kept, true, tab).then(() => { if (quick) this.loadQuick(quick); });
      else if (STORED) this.loadStored(STORED[2]);
      else if (m) this.loadShared(m[1]);
      else if (rot) this.loadRotation(rot[1]);
      else if (quick) this.loadQuick(quick);
      else this.loadTop();
      if (tab && tab !== 'rotation') this.setState({ mode: tab });
      this.openRotation();
      if (window.addEventListener) {
        // A link opened in a tab that already shows the page.
        window.addEventListener('hashchange', () => {
          const r = location.hash.match(/^#rotation=([\w-]+)$/), q = this.quickLink();
          if (r) this.loadRotation(r[1]); else if (q) this.loadQuick(q); else if (location.hash === '#guide') { history.replaceState(null, '', location.pathname + location.search); this.toGuide(''); } else if (TABS.includes(location.hash.slice(1))) { this.forTab(location.hash.slice(1)); this.setState({ mode: location.hash.slice(1), screen: 'setup' }); } else this.openRotation();
        });
        // Back from the guide to a page the browser had put aside whole: it still has its setup, the kept copy is old by the next load.
        window.addEventListener('pageshow', (e) => { if (e.persisted) takeKept(); });
      }
      window.NEWBUILD.watch(BUILD, HOME, () => this.setState({ newBuild: true }));
      // The guide's one picture is fetched ahead, so its page never opens with empty squares.
      presetsReady.then(() => { new Image().src = 'icons/guide.jpg'; });
    }
    // A link to a tab the loaded spec does not have still opens it, on the page's own build.
    forTab(tab) { if (!SIM_TABS.includes(tab) && !this.spec().tabs.includes(tab)) { this.setState({ rotFrom: 'quick', advText: null }); this.loadTop(); } }
    // The guide is a page of its own: the setup, or the result on screen, waits in this tab for the way back.
    async toGuide(hash) {
      await this.keep();
      location.href = 'guide' + hash;
    }
    guideLink(hash) { return (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); this.toGuide(hash); }; }
    // #quick-stormbringer-st is that build in Quick Sim on the Season 3 set. The address is cleared, so a later reload keeps what was changed since.
    quickLink() { const m = location.hash.match(/^#quick-([a-z-]+)$/), c = m && ROT_CARDS.find((x) => x[5] === m[1]); return c ? c[0] : ''; }
    async loadQuick(id) {
      history.replaceState(null, '', location.pathname + location.search);
      this.setState({ mode: 'quick', screen: 'setup', data: 'ptr', fight: 'Patchwerk' });
      window.scrollTo(0, 0);
      await this.loadDefault(id, 4);
    }
    // #rotation opens the tab on the loaded setup, #rotation-stormbringer-st on that build.
    openRotation() {
      const m = location.hash.match(/^#rotation(?:-([a-z-]+))?$/);
      if (!m) return;
      const c = ROT_CARDS.find((x) => x[5] === m[1]), mode = this.mode();
      this.forTab('rotation');
      this.setState(Object.assign({ mode: 'rotation', screen: 'setup', rotPick: c ? c[0] : '', rotCopied: '' }, SIM_TABS.includes(mode) ? { rotFrom: mode } : {}));
    }
    // #rotation=<setup> carries someone's own setup; the tab measures its rotation here.
    async loadRotation(code) {
      let p = null;
      try { p = clean(await unpack(code), true); } catch { p = null; }
      this.setState({ mode: 'rotation', screen: 'setup', rotFrom: p ? p.m : 'quick', rotPick: '', rotCopied: '' });
      if (!p) { this.loadTop(); return; }
      delete p.r;
      await this.showShared(p, {}, 'rotation');
    }
    // The new-build bar floats over the page, so nothing moves; it waits while a sim runs (a reload would end it).
    syncNewBuild() {
      const s = this.state, on = s.newBuild && !s.newBuildHidden && s.screen !== 'running';
      let el = document.getElementById('newBuild');
      if (!on) { if (el) el.remove(); return; }
      if (el) return;
      window.NEWBUILD.bar('SimC Lab was updated.', 'Reloads the page; your setup stays', () => this.reloadNew(), () => this.setState({ newBuildHidden: true }));
    }
    // Reload for a new build, keeping the setup and the result on screen; a stored link that is still on screen reloads as itself.
    async reloadNew() {
      const s = this.state;
      if (!(this.onScreen() && s.storedId && location.pathname.endsWith('/r/' + s.storedId))) await this.keep();
      location.reload();
    }
    onScreen() { const s = this.state; return s.screen === 'result' && s.ran && (s.qres || s.cres); }
    async keep() { try { sessionStorage.setItem(KEPT, await pack(this.onScreen() ? this.payload() : this.setupPayload())); } catch { /* go on without it */ } }
    // The setup as it stands, in the link format with no result: what a reload for a new build keeps.
    setupPayload() {
      const s = this.state;
      return Object.assign({ v: 1, m: this.simMode(), d: s.data, t: s.targets, i: s.iters, f: s.fight, dw: s.dw ? 1 : 0, ad: s.ad ? 1 : 0, tr: s.tier || 0,
        p: DEFAULTS[s.profile] ? s.profile : stripProfile(s.profileText), x: s.advText == null ? null : stripProfile(s.advText), at: 0, e: SIMC, qt: s.qTal || '', g: DEFAULTS[s.profile] ? gearId(s.gear) : wearId(s.wear),
        a: (s.actors || []).map((a) => linkActor(a, dreOf(a.dre), this.ownGear())),
        c: (s.custom || []).map((b) => [b.id, b.label, lib.encode(b.taken)]), n: s.names || {} }, dreOf(s.dre) ? { dre: dreOf(s.dre) } : {});
    }
    // A stored link: the result and, when there is one, the full report live on the site.
    async loadStored(id) {
      let got = null;
      try { got = await fetch(HOME + 'api/r/' + id).then((r) => (r.ok ? r.json() : null)); } catch { got = null; }
      const p = got && clean(got.p);
      if (!p) { await this.loadTop(); this.setState({ error: 'This share link has expired or does not exist.' }); return; }
      await this.showShared(p, { storedId: id, storedReport: !!got.h });
    }
    // A hash link carries the result itself (no full report: rerun for that).
    async loadShared(code, kept, tab) {
      let p = null;
      try { p = clean(await unpack(code), kept); } catch { p = null; }
      if (!p || (tab && !SIM_TABS.includes(tab) && !specIn(p.m === 'advanced' && p.x != null ? p.x : DEFAULTS[p.p] ? '' : p.p).entry.tabs.includes(tab))) { this.loadTop(); return; }
      if (tab) { delete p.r; this.setState({ rotFrom: p.m }); }
      await this.showShared(p, {}, tab);
    }
    // Restore the setup, read the profile, then show the result the link carries.
    async showShared(p, stored, tab) {
      // A switch the shared spec does not have says nothing: it stays on for the next character.
      const own = !DEFAULTS[p.p], entry = specIn(p.m === 'advanced' && p.x != null ? p.x : own ? p.p : '').entry, onIn = (key) => !!p[key] || !entry.switches.some((x) => x.key === key), custom = (p.c || []).map(([id, label, str]) => ({ id, label, taken: decode(str) })).filter((b) => b.taken);
      const actors = (p.a || []).map(([name, build, dw, ad, tier, card, dre, gear]) => Object.assign({ name, build, dw: !!dw, ad: !!ad, tier: tier || 0 }, card && DEFAULTS[build] ? { src: 'build' } : {},
        dre ? { dre, dreDur: dre } : {}, own ? { wear: wearId(gear) || undefined, gear: card && gearId(lib.gearFor(build, tier || 0)) ? lib.gearFor(build, tier || 0) : undefined } : gear ? { gear } : {}));
      this.setState({ mode: tab || p.m, data: p.d, targets: p.t, iters: p.i, fight: p.f, dw: onIn('dw'), ad: onIn('ad'), tier: p.tr || 0, gear: own ? 's2' : p.g || 's2', wear: own ? p.g || '' : '', ownAt: 0, gearOpen: {}, gearShut: {}, dre: p.dre || 0, dreDur: p.dre || this.state.dreDur || 6,
        custom, names: p.n || {}, actors: actors.length && entry.builds ? actors : null });
      let text = String(p.p || '');
      if (DEFAULTS[p.p]) { text = inGear(await readPreset(p.p, p.tr), p.p, gearIn(p.p, { data: p.d, gear: p.g })); P.text[p.p] = text.split('\n'); }
      this.setState({ profile: DEFAULTS[p.p] ? p.p : 'paste', profileText: text, advText: p.x ?? null, qTal: p.qt || '', qTaken: null });
      this.adv = null;
      if (p.x != null) this.readAdv(0);
      if (own) P.char.cur = null;
      await this.check(text);
      await presetsReady;
      if (!p.r) return;
      const built0 = this.buildRun(), input = built0.input;
      const r = p.r, base = { logs: r.l || [], seconds: r.s, iterations: p.i, level: r.lv, race: r.rc };
      const plain = p.m === 'compare' && !entry.builds, multi = plain || (p.m !== 'compare' && !!r.an), names = plain ? p.a.map((a) => a[0]) : r.an;
      const ran = multi ? Object.assign({}, built0.ran, { multi: true, actors: advActors(names, built0.ran, dreNames(built0.text)) }) : built0.ran;
      const res = p.m === 'compare' || multi ? { cres: Object.assign({ actors: r.a.map(([dps, err], i) => ({ name: multi ? names[i] : '', label: multi ? names[i] : '', dps, err, sd: 0 })) }, base) }
        : { qres: Object.assign({ name: r.nm || (p.m === 'advanced' ? nameIn(p.x) : ''), dps: r.dps, err: r.err, abilities: r.ab || [] }, base) };
      this.setState(Object.assign({ screen: 'result', ran, html: '', input, shared: true, ranAt: p.at || 0, linkEngine: p.e || '', storedId: '', storedReport: false }, stored, res));
      const built = this.buildRun();
      const drawn = this.startTimeline(ran, built.text, built.blocks, ran.actors.map((a, i) => actorName(a.name, 'Actor ' + String.fromCharCode(65 + i))), p.m === 'compare' || multi ? r.a.map(([d]) => d) : []);
      if (/timeline$/.test(location.hash)) this.toTimeline(drawn);
    }
    // Copy share link: store the run and copy /r/<id>; without the store (dev page, limit reached) copy a hash link.
    shareLink() {
      const s = this.state;
      if (!s.ran || !(s.qres || s.cres) || s.sharing) return;
      const urlP = this.makeLink().then((url) => url + (this.onTimeline() ? (url.includes('#s=') ? '&timeline' : '#timeline') : ''));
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
        p: DEFAULTS[s.profile] ? s.profile : stripProfile(s.profileText), at: s.ranAt || Date.now(), e: (s.shared && s.linkEngine) || (s.ran && s.ran.engine ? LIVE_SIMC : SIMC) };
      if (ran.mode === 'advanced' && s.advText != null) p.x = stripProfile(s.advText);
      if (ran.mode !== 'compare' && ran.tier) p.tr = ran.tier;
      // Which of the card's builds was loaded, also where the set itself does nothing (live data, Compare's base).
      if (SET_FILES[s.profile] && ran.at) p.tr = ran.at;
      if (ran.own ? wearId(ran.gear) : gearId(ran.gear)) p.g = ran.gear;
      if (ran.mode !== 'compare' && ran.dre) p.dre = ran.dre;
      if (ran.mode !== 'compare' && ran.qt) p.qt = ran.qt;
      if (ran.mode === 'compare') {
        p.a = ran.actors.map((a) => linkActor(a, this.dreActor(a) ? dreOf(a.dre) : 0, ran.own));
        p.c = this.state.custom.filter((b) => ids.has(b.id)).map((b) => [b.id, b.label, lib.encode(b.taken)]);
        p.n = s.names || {};
        p.r = { a: s.cres.actors.map((a) => [round1(a.dps), round1(a.err)]), s: round1(s.cres.seconds), lv: s.cres.level, rc: s.cres.race,
          l: (s.cres.logs || []).slice(0, 8).map((l) => String(l).slice(0, 300)) };
      } else if (s.cres) {
        // An input with several actors: every actor's result and name; the best one heads the link preview.
        const c = s.cres, best = c.actors.reduce((x, y) => (y.dps > x.dps ? y : x));
        p.r = { nm: String(best.name || '').slice(0, 60), dps: round1(best.dps), err: round1(best.err), ab: [], a: c.actors.map((a) => [round1(a.dps), round1(a.err)]),
          an: c.actors.map((a) => String(a.name || '').slice(0, 60)), s: round1(c.seconds), lv: c.level, rc: c.race, l: (c.logs || []).slice(0, 8).map((l) => String(l).slice(0, 300)) };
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
    // Quick Sim's actor: the talents simc read from the loaded profile (its overrides applied), and an edit of them.
    ownTalents() { return this.state.importTalents || ''; }
    ownTaken() { return (this.state.importTalents && decode(this.state.importTalents)) || lib.cloneTaken(this.builds()[0].taken); }
    editTaken() { return (this.state.qTal && decode(this.state.qTal)) || this.ownTaken(); }
    // ver: the set version a build card's chip picked; without one, the build's own set (PRESETS[i][4]). gear: the gear set picked, else the set's own.
    // An actor on a pasted character as it runs: live data has no Season 3 pieces to pick.
    wornNow(a) {
      const b = Object.assign({}, a, { gear: undefined, wear: wearId(this.onData(a.wear)) || undefined });
      return a.src === 'build' && b.wear !== a.wear && a.name === lib.autoName(a, true) ? Object.assign(b, { name: lib.autoName(b, true) }) : b;
    }
    // Compare's actors move between a card's gear and a pasted character's own: a name nobody changed says what they wear now.
    renamed(own, fresh) {
      const was = this.ownGear();
      return this.state.actors ? { actors: this.state.actors.map((a) => { const b = fresh ? Object.assign({}, a, { wear: undefined }) : a; return a.src === 'build' && a.name === lib.autoName(a, was) ? Object.assign({}, b, { name: lib.autoName(b, own) }) : b; }) } : {};
    }
    async loadDefault(id, ver, gearPick) {
      const preset = presetOf(id), tier = ver != null ? ver : preset && preset[4] != null ? preset[4] : null, gear = gearPick || lib.gearFor(id, tier);
      const text = inGear(presetAt(id, tier) || (await readPreset(id, tier)), id, gearIn(id, { data: this.state.data, gear }));
      P.text[id] = text.split('\n');
      this.setState(Object.assign({ profile: id, profileText: text, gear, wear: '', ownAt: 0, advText: null, qTal: '', qTaken: null }, this.renamed(false), preset && preset[3] ? { targets: preset[3] } : {},
        tier != null ? { tier, tierPc: tier || this.state.tierPc || 4, dw: true, ad: true } : {}));
      this.checked = this.check(text);
    }
    edit(text) {
      // A card's set is the card's: another character pasted over it starts on its own gear (tier card off), also when the last one had been put in S3 gear. An edited card keeps it: most of its pieces are still there,
      // where another player shares a piece or two with it.
      const old = this.state.profileText, line = (t, k) => (String(t).match(new RegExp('^' + k + '=.*$', 'm')) || [''])[0].trim(), card = !!DEFAULTS[this.state.profile];
      const other = nameIn(text) !== nameIn(old) && SLOTS.filter((k) => line(old, k) && line(old, k) === line(text, k)).length < 8 || JSON.stringify(specIn(text).entry) !== JSON.stringify(specIn(old).entry), w = card && !other ? this.wears() : null;
      // What is on screen belongs to the character that was loaded: another one starts empty, an edited card keeps its pieces until it is read.
      if (other || !P.char.cur) P.char.cur = null; else if (w && w.char) P.char.cur = Object.assign({}, P.char.cur, { actors: [Object.assign({}, w.char, { name: P.char.cur.name, line: P.char.cur.line, hero: this.state.hero, sets: { 2: 4 } })] });
      this.setState(Object.assign({ mode: this.mode(), profile: 'paste', profileText: text, advText: null, qTal: '', qTaken: null, checking: true, charErr: '' }, card || other ? Object.assign({ wear: '', ownAt: 0 }, this.renamed(true, true)) : {}, other ? { importTalents: '', hero: '' } : {}, other && (card || wearId(this.state.wear) === 's3') ? { tier: 0 } : {}));
      this.checkSeq = (this.checkSeq || 0) + 1; // an answer still on its way is about the text before this one
      clearTimeout(this.checkTimer);
      this.checkTimer = setTimeout(() => this.check(text), 700);
    }
    async check(text) {
      const seq = (this.checkSeq = (this.checkSeq || 0) + 1);
      this.setState({ checking: true, charErr: '', charNone: false });
      const own = this.ownGear();
      let got = null, err = '', none = false;
      // An emptied box is no character, not a broken one.
      if (this.state.profile === 'paste' && !text.trim()) none = true;
      else try { got = await this.readInput(text, own); if (!got.length) got = null; } catch (e) { err = this.sayWhy(e, text); none = !!e.none; }
      if (seq !== this.checkSeq) return;
      if (got) {
        P.char.cur = P.char.sb = Object.assign({}, got[0], { actors: own ? got : [] });
        this.setState({ checking: false, charErr: '', charNone: false, importTalents: got[0].talents, hero: got[0].hero });
      } else {
        P.char.cur = P.char.sb = { name: '', line: '', actors: [] };
        this.setState({ checking: false, charErr: err || (none ? '' : 'SimC could not read this profile.'), charNone: none });
      }
    }
    // Typing in the Advanced box: what its actors wear is read a moment after the last key, one read at a time. The last gear stays up meanwhile.
    editAdv(text) {
      if (this.state.advText == null || !this.adv) {
        const w = this.wears(), ch = P.char.cur || {};
        this.adv = { note: '', actors: w.acts.length > 1 ? w.acts : w.char ? [Object.assign({}, w.char, { name: w.id === 'own' ? w.char.name : ch.name || w.char.name, sets: w.id === 'own' ? w.char.sets : { 2: 4 } })] : [] };
      }
      this.setState({ advText: text });
      this.readAdv(900);
    }
    readAdv(ms) { clearTimeout(this.advTimer); this.advTimer = setTimeout(() => this.lookAdv(), ms); }
    async lookAdv() {
      if (this.advBusy) return;
      const text = this.state.advText, data = this.state.data;
      if (text == null) return;
      this.advBusy = true;
      let got;
      try { got = { note: '', actors: await this.readInput(text, true) }; } catch (e) { got = { none: !!e.none, note: e.none ? this.sayWhy(e, text) : 'SimC could not read this input. ' + e.message, actors: (!e.none && this.adv && this.adv.actors) || [] }; }
      this.advBusy = false;
      if (this.state.advText == null) return;
      if (this.state.advText !== text || this.state.data !== data) { this.readAdv(300); return; }
      this.adv = got;
      this.setState({});
    }
    // One sim (Quick, Advanced) or one sim with every actor (Compare), built from the current setup.
    buildRun() {
      const s = this.now(), mode = this.simMode(), ptr = s.data === 'ptr', spec = this.spec();
      const actors = this.actors();
      // The DRE what-if acts only on what talents DRE (in Compare: each such actor's own switch).
      const dre = ptr && mode !== 'compare' && this.dreOk(s.profile) ? dreOf(s.dre) : 0;
      const own = this.ownGear(), mine = own ? firstActor(s.profileText) : '', put = own && mode !== 'compare' ? wearId(this.wears().id) : '';
      // Quick Sim's edited talents; Advanced starts from them too until its own input is changed.
      const qt = mode !== 'compare' && !(mode === 'advanced' && s.advText != null) ? s.qTal || '' : '';
      const ran = { mode, profile: s.profile, data: s.data, targets: s.targets, keys: spec.switches.map((x) => x.key), ...Object.fromEntries(spec.switches.map(({ key }) => [key, s[key] !== false])), tier: ptr ? tierOf(this.tierNow()) : 0, at: tierOf(this.tierNow()), dre, spec: specName(this.shownText()), iters: s.iters, fight: s.fight, qt,
        // The gear the loaded build wears; a pasted character's own gear is worn by every actor, live data has none to pick.
        gear: DEFAULTS[s.profile] ? gearIn(s.profile, s) : put, own, actors: actors.map((a) => (own ? this.wornNow(a) : a.gear && (gearIn(a.build, { data: s.data, gear: a.gear }) === 's2') ? Object.assign({}, a, { gear: undefined }) : a)) };
      // The switches and the tier set exist on 12.2 data only (live simc rejects the Season 3 set_bonus lines). on: the setup or the actor whose switches count.
      const off = (on, tier, d) => (ptr ? [...spec.switches.flatMap((x) => (on[x.key] === false ? x.off : [])), ...((spec.tier && TIER_LINES[tierOf(tier)]) || []), ...dreLines(dreOf(d))] : []);
      let text, blocks = null;
      const common = [`iterations=${s.iters}`, `threads=${THREADS}`, 'deterministic=1', 'seed=41000', `desired_targets=${s.targets}`, `fight_style=${s.fight}`];
      if (mode === 'compare' && spec.builds) {
        const builds = this.builds(), used = new Set();
        // simc takes a name with or without quotes.
        const named = (t, n) => t.replace(CLASS_LINE, (l) => l.slice(0, l.indexOf('=') + 1) + '"' + n + '"');
        const block = (a, i, name) => {
          let n = actorName(name, 'Actor_' + String.fromCharCode(65 + i)), k = 2;
          while (used.has(n)) n = actorName(name) + ' ' + k++;
          used.add(n);
          // A build-card actor sims its build (talents + APL) at its set version: on a pasted character's gear,
          // otherwise on the build's own profile. A talent actor as before.
          const card = a.src === 'build' && presetAt(a.build, a.tier);
          const w = own ? this.actorWears(a) : null;
          if (card) {
            const t = own ? onGear(wearing(mine.replace(SET_LINE, ''), a.build, w.id), card) : inGear(card, a.build, gearIn(a.build, { data: s.data, gear: a.gear }));
            // On a character's own gear the chip's whole set is stated (a build's own gear already wears its Season 2 pieces).
            const set = own && ptr ? CHIP_SET[tierOf(a.tier)] || [] : [];
            return named(forData(t, ptr), n).trimEnd() + '\n' + [...set, ...off(a, a.tier, this.dreActor(a) ? a.dre : 0)].join('\n');
          }
          const b = builds.find((x) => x.id === a.build) || builds[0];
          return named(forData(own ? wearing(mine, w.build, w.id) : s.profileText, ptr), n) + '\n' + [`talents=${lib.encode(b.taken)}`, ...off(a, a.tier, this.dreActor(a) ? a.dre : 0)].join('\n');
        };
        blocks = actors.map((a, i) => { const b = block(a, i, ran.actors[i].name), more = ptr ? communicator(actorsIn(b)[0]) : []; return more.length ? b + '\n' + more.join('\n') : b; });
        text = blocks.join('\n\n') + '\n';
        common.push('single_actor_batch=1');
      } else {
        // The lines go to the actors of the page's spec only, each other actor keeps what its input says.
        const raw = onData(mode === 'advanced' && s.advText != null ? s.advText : this.inputText(), ptr), all = specIn(raw).actors, mine = off(s, s.tier, dre);
        text = withEach(raw, (i) => { const e = all[i] ? entryOf(all[i]) : spec; return [...(e.cls === spec.cls && e.id === spec.id ? mine : []), ...(ptr ? communicator(all[i]) : [])]; }) + '\n';
        // Compare of a pasted input: every actor fights alone, as our builds do.
        if (mode === 'compare') { common.push('single_actor_batch=1'); ran.multi = true; }
      }
      ran.engine = engineOf(text, ptr);
      const args = [...(ptr ? ['ptr=1'] : []), '@profile', ...common, 'json2=/out.json', 'html=/report.html'];
      const input = (ptr ? 'ptr=1\n' : '') + text + '\n' + common.join('\n') + '\n';
      return { ran, text, args, input, blocks };
    }
    // The Timeline tab: one fight of the same setup (iterations=1, log=1), one per actor in Compare, each actor alone.
    // Deterministic, so a shared link rebuilds the same fight.
    async startTimeline(ran, text, blocks, names, dps) {
      const seq = (this.tlSeq = (this.tlSeq || 0) + 1);
      // Advanced actors fought together, so one run of the whole input gives each its own timeline.
      const sets = ran.multi ? names.map((n, i) => ({ text, letter: String.fromCharCode(65 + i), name: n, actor: n }))
        : blocks ? blocks.map((b, i) => ({ text: b + '\n', letter: String.fromCharCode(65 + i), name: names[i] })) : [{ text, letter: '', name: '' }];
      this.tl = { kind: blocks || ran.multi ? 'compare' : 'quick', mwIcon: tlIcon(344179), runs: sets.map((x, i) => ({ letter: x.letter, name: x.name, dps10k: dps[i] || 0, run: null, status: '' })) };
      this.syncTimeline();
      const args = [...(ran.data === 'ptr' ? ['ptr=1'] : []), '@profile', 'iterations=1', 'threads=1', 'deterministic=1', 'seed=41000', `desired_targets=${ran.targets}`, `fight_style=${ran.fight}`, ...(ran.multi && ran.mode === 'compare' ? ['single_actor_batch=1'] : []), 'log=1', 'output=/log.txt', 'json2=/tl.json'];
      let last = null;
      for (let i = 0; i < sets.length; i++) {
        const r = last && last.text === sets[i].text ? last.r : await runSim(sets[i].text, args, ['/log.txt', '/tl.json'], null, ran.engine);
        last = { text: sets[i].text, r };
        if (seq !== this.tlSeq) return;
        let run = null, status = '';
        try {
          const j = JSON.parse(r.files['/tl.json']), actor = sets[i].actor || j.sim.players[0].name, S = window.SimcTimeline;
          run = S.compactTimeline(S.parseTimeline(r.files['/log.txt'], j, actor), S.namesFromJson(j, actor), tlIcon, (k) => this.itemPicture(k));
        } catch (e) { status = 'The timeline run failed: ' + (errorsOf(r).slice(-1)[0] || r.rc); }
        this.tl = Object.assign({}, this.tl, { runs: this.tl.runs.map((x, k) => (k === i ? Object.assign({}, x, { run, status }) : x)) });
        this.syncTimeline();
      }
    }
    // The picture of a worn item, by its name as simc writes it.
    itemPicture(key) {
      for (const c of [P.char.cur, ...this.ownActors(), ...((this.adv && this.adv.actors) || [])]) for (const x of Object.values((c && c.slots) || {})) {
        const it = typeof x === 'string' ? worn.items[x] : x;
        if (it && it.ic && it.n && it.n.toLowerCase().replace(/['.,:]/g, '').replace(/[^a-z0-9]+/g, '_') === key) return 'icons/item/' + it.ic + '.jpg';
      }
      return '';
    }
    // The timeline draws itself in its host (data-keep): mount it when its data changes, the host is new, or it shows.
    syncTimeline() {
      const tl = this.tl, host = tl && document.getElementById(tl.kind === 'compare' ? 'tl-compare' : 'tl-quick');
      if (!host) return;
      const vis = host.style.display !== 'none';
      if (host.__tlData === tl && (host.__tlVis || !vis)) return;
      host.__tlData = tl; host.__tlVis = vis;
      window.SimcTimeline.mount(host, tl);
    }
    async run() {
      const s = this.now(), mode = this.mode();
      if (!P.char.cur || !P.char.cur.name) return;
      if (mode === 'compare' && !this.actors().length) return;
      await presetsReady;
      const { ran, text, args, input, blocks } = this.buildRun();
      // A new run replaces whatever share link is in the address bar.
      if (location.hash || location.pathname !== HOME) history.replaceState(null, '', HOME + location.search);
      this.tl = null; this.tlSeq = (this.tlSeq || 0) + 1;
      clearInterval(this.timer);
      this.setState({ screen: 'running', pct: 0, ran, error: '', qres: null, cres: null, shared: false, storedId: '', storedReport: false, progress: mode === 'compare' && ran.actors.length > 1 ? 'Simming ' + ran.actors.length + ' actors' : 'Simming your character' });
      const t0 = performance.now();
      let best = 0;
      const r = await runSim(text, args, ['/out.json', '/report.html'], (m) => {
        const pct = 100 * Math.min(1, ((m.set || 1) - 1 + m.it / m.its) / (m.sets || 1));
        if (pct > best) { best = pct; this.setState({ pct: Math.round(pct) }); }
      }, ran.engine);
      const seconds = (performance.now() - t0) / 1000;
      let j;
      try { j = JSON.parse(r.files['/out.json']); } catch { j = null; }
      if (!j) {
        // Run pressed before the input was read: live data may be where it runs.
        const input = this.shownText(), none = (r.stderr || []).some((l) => NO_SIM.test(l));
        if (!none && ran.data === 'ptr' && (mode === 'advanced' || this.ownGear()) && !this.liveWhy()) { try { await this.readInput(input, true); } catch { /* the message below says it */ } if (this.liveWhy()) { this.run(); return; } }
        this.setState({ screen: 'setup', error: none ? this.sayWhy({ none }, input) + '.' : 'The sim did not finish: ' + (errorsOf(r).slice(-2).join(' ') || r.rc) });
        return;
      }
      const ps = realPlayers(j.sim.players);
      const common2 = { logs: (j.logs || []).map((l) => l.message), seconds, iterations: s.iters, level: ps[0].level, race: pretty(ps[0].race) };
      // An input with several actors shows Compare's bars, one row per actor.
      const multi = mode !== 'compare' && ps.length > 1;
      if (mode === 'compare' || multi) {
        const cres = Object.assign({ actors: ps.map((p) => ({ name: p.name, label: p.name, il: ilOf(p.gear), dps: p.collected_data.dps.mean, err: p.collected_data.dps.mean_std_dev, sd: p.collected_data.dps.std_dev, spec: p.specialization })) }, common2);
        const shown = multi || ran.multi ? Object.assign({}, ran, { multi: true, actors: advActors(ps.map((p) => p.name), ran, dreNames(text)) }) : ran;
        this.setState({ screen: 'result', ran: shown, cres, html: r.files['/report.html'] || '', input, ranAt: Date.now() });
        this.startTimeline(shown, text, blocks, ps.map((p) => p.name), cres.actors.map((a) => a.dps));
      } else {
        const d = ps[0].collected_data.dps;
        this.setState({ screen: 'result', qres: Object.assign({ name: ps[0].name, dps: d.mean, err: d.mean_std_dev, abilities: abilities(ps[0], 8, this.spec().pets) }, common2), html: r.files['/report.html'] || '', input, ranAt: Date.now() });
        this.startTimeline(ran, text, null, [], []);
        if (ran.fight === 'Patchwerk') this.rotKeep(this.rotKey(text, ran.targets, ran.data), ps[0], r.files['/report.html'], d.mean);
      }
    }
    // ---- the Rotation tab ----
    // What a finished run says about its rotation, kept by the exact input it ran.
    rotKey(text, targets, data) { return data + '|' + targets + '|' + text; }
    rotKeep(key, player, html, dps) {
      const report = ROT.parseReport(html || '');
      if (!report.length) return false;
      this.rotRuns = this.rotRuns || new Map();
      if (this.rotRuns.size > 30) this.rotRuns.clear();
      this.rotRuns.set(key, { report, taken: decode(player.talents || ''), opener: ROT.openerOf(player, 9), dps: dps || 0 });
      return true;
    }
    // The setup on the other tabs: Compare counts as its first actor.
    rotLoaded() {
      const s = this.now(), from = this.simMode(), own = !DEFAULTS[s.profile], built = this.buildRun(), a = from === 'compare' ? this.actors()[0] : null;
      const card = a ? a.src === 'build' : from !== 'advanced' || s.advText == null, id = a && card ? a.build : s.profile, b = card ? lib.buildOf(id) : null;
      const on = a || s, tier = tierOf(on.tier), dre = a ? (this.dreActor(a) ? dreOf(a.dre) : 0) : built.ran.dre, text = built.blocks ? built.blocks[0] + '\n' : built.text;
      const asIs = !!b && !own && s.data === 'ptr' && !!on.dw && !!on.ad && !dre && (from === 'compare' || !s.qTal);
      const gear = b && !own ? gearIn(id, { data: s.data, gear: on.gear }) : 's2', c = asIs && tier === 4 && gear === lib.gearFor(id, 4) ? ROT_CARDS.find((x) => x[0] === id && x[3] === s.targets) : null;
      const name = from === 'advanced' && s.advText != null ? nameIn(s.advText) || 'Your input' : a && !b ? a.name || 'Your actor' : b && (a || !own) ? b.label : (P.char.cur && P.char.cur.name) || 'Your character';
      const set = b && (!own || a) ? (s.data === 'ptr' ? { 0: 'S2 4pc', 2: 'S2 2pc + S3 2pc', 4: 'S3 4pc' }[tier] + (own ? '' : lib.gearSuffix(id, tier, gear)) : 'Live data') : s.data !== 'ptr' ? 'Live data' : tier === 4 ? 'S3 4pc' : tier === 2 ? 'S3 2pc' : '';
      const v = asIs && lib.buildDps(b, tier, s.targets, gear);
      return { card: c ? c[0] : '', id: 'mine', name: name + (s.qTal && from !== 'compare' ? ' (edited talents)' : ''), set, targets: s.targets, text, sets: setsIn(text, !own), key: this.rotKey(text, s.targets, s.data), data: s.data, dps: v || 0,
        hero: b ? b.tree : s.hero };
    }
    rotCard(id) {
      const c = ROT_CARDS.find((x) => x[0] === id), b = lib.buildOf(id), gear = lib.gearFor(id, 4), raw = inGear(presetAt(id, 4), id, gear), text = withEach(raw, TIER_LINES[4]) + '\n', rec = (rotData.builds || {})[id];
      return { card: id, id, name: b.label, set: 'S3 4pc', targets: c[3], text, sets: setsIn(text, true), key: this.rotKey(text, c[3], 'ptr'), data: 'ptr', dps: lib.buildDps(b, 4, c[3], gear), hero: c[1], link: c[5],
        rec: rec && rotData.commit === builds122.commit && rec.stamp === ROT.stamp(raw) && (rec.gear || 's2') === gear && rec.targets === c[3] ? rec : null };
    }
    // The setup on show: the picked build, or what the other tabs hold (null while the builds are still loading).
    rotShown() {
      if (!this.presetsIn) return null;
      if (ROT_CARDS.some((c) => c[0] === this.state.rotPick)) return this.rotCard(this.state.rotPick);
      const l = this.rotLoaded();
      return l.card ? this.rotCard(l.card) : l;
    }
    // Its rotation with the presses: recorded, from a run on this page, or null (then syncRotation measures it).
    rotRead(x) {
      this.rotRuns = this.rotRuns || new Map();
      const key = x.rec ? 'recorded|' + x.id : x.key;
      if (x.rec && !this.rotRuns.has(key)) this.rotRuns.set(key, { taken: null, opener: x.rec.opener, counts: x.rec.counts, dps: 0 });
      const run = this.rotRuns.get(key);
      if (!run || run.wait || run.bad) return run;
      if (!run.lists) {
        const m = String(x.text).match(/^[ \t]*talents=([A-Za-z0-9+/]+)[ \t\r]*$/m), taken = run.taken || (m && decode(m[1]));
        run.lists = run.counts ? ROT.withCounts(x.text, run.counts) : ROT.fullApl(x.text, run.report);
        run.list = ROT.priority(run.lists, { talents: taken ? talentNames(taken) : null, sets: x.sets, targets: x.targets, potion: ROT.potionIn(x.text) });
      }
      return run;
    }
    // Measures the shown rotation once when nothing has it yet: 200 fights, about a second of the engine's time.
    async syncRotation() {
      if (this.mode() !== 'rotation') return;
      if (!this.presetsIn) { await presetsReady; if (!this.presetsIn) { this.presetsIn = true; this.setState({}); } return; }
      const x = this.rotShown(), s = this.state;
      if (!x || (!x.card && (s.checking || !(P.char.cur && P.char.cur.name))) || this.rotRead(x)) return;
      this.rotRuns.set(x.key, { wait: true });
      const args = [...(x.data === 'ptr' ? ['ptr=1'] : []), '@profile', 'iterations=200', `threads=${THREADS}`, 'deterministic=1', 'seed=41000', `desired_targets=${x.targets}`, 'fight_style=Patchwerk', 'max_time=300', 'json2=/rot.json', 'html=/rot.html'];
      const r = await runSim(x.text.replace(/^[ \t]*profileset.*$/gm, ''), args, ['/rot.json', '/rot.html']);
      let ok = false;
      try { ok = this.rotKeep(x.key, JSON.parse(r.files['/rot.json']).sim.players[0], r.files['/rot.html'], 0); } catch { ok = false; }
      if (!ok) this.rotRuns.set(x.key, { bad: errorsOf(r).slice(-2).join(' ') || 'SimC could not read this rotation.' });
      this.setState({});
    }
    rotLink(x) {
      const here = location.origin + HOME;
      return x.link ? Promise.resolve(here + '#rotation-' + x.link) : pack(this.setupPayload()).then((c) => here + '#rotation=' + c);
    }
    // Loads the shown setup on its own tab and runs it.
    async rotSim(x) {
      if (x.link) { this.setState({ mode: 'quick', screen: 'setup', data: 'ptr', fight: 'Patchwerk' }); await this.loadDefault(x.id, 4); await this.checked; } else this.setState({ mode: this.simMode(), screen: 'setup' });
      this.run();
    }
    rotVals() {
      if (this.mode() !== 'rotation') return super.rotVals();
      const s = this.state, x = this.rotShown(), run = x && this.rotRead(x), on = (b) => (b ? 'true' : 'false'), apl = s.rotView === 'apl';
      const icon = (fd) => files[fd] || '', hover = (sid, fd, title) => (ev) => this.setState({ tip: Object.assign({ sid, title, sub: '', icon: icon(fd) }, lib.tipPos(ev)) });
      const spell = (k) => { const q = ROT.SPELL[k] || ROT.OTHER[k] || ROT.POTION[k]; return q ? { name: q[0], icon: icon(q[2]), hover: hover(q[1], q[2], q[0]) } : { name: pretty(k), icon: '', hover: () => {} }; };
      const chars = s.checking || !(P.char.cur && P.char.cur.name), mine = this.presetsIn ? this.rotLoaded() : null, showMine = mine && !mine.card;
      const card = (id, tree, t, k, me) => ({ tree, t, icon: spell(k).icon, on: on(me), pick: () => { this.setState({ rotPick: id, rotCopied: '', rotOpen: null, tip: null }); this.follow('rotation', (ROT_CARDS.find((c) => c[0] === id) || [])[5]); },
        style: 'display: flex; align-items: center; gap: 10px; min-width: 0; padding: 9px 12px; color: inherit; border: 1px solid ' + (me ? '#3FC9F2; background: #1A3253' : '#2D3D5C; background: #172133') });
      const nT = (n) => n + (n === 1 ? ' target' : ' targets'), at = x ? x.id : s.rotPick;
      const v = Object.assign(super.rotVals(), { rtBuilds: (showMine ? [card('mine', mine.name, (mine.set ? mine.set + ', ' : '') + nT(mine.targets), mine.hero === 'Totemic' ? 'surging_totem' : 'tempest', at === 'mine')] : [])
        .concat(ROT_CARDS.map(([id, tree, t, , k]) => card(id, tree, t, k, at === id))) });
      const dps = x && (x.dps || (run && run.dps));
      v.rtLabel = x ? x.name : 'Rotation';
      v.rtMeta = !x ? '' : (x.set ? x.set + ', ' : '') + (dps ? fmt(dps) + ' DPS on ' : '') + nT(x.targets);
      const btn = (done) => 'padding: 9px 16px; font-weight: 600; color: #E6EDF8; border: 1px solid #3FC9F2; background: ' + (done ? '#1F4A3A' : '#1A3253');
      v.rtCopied = !!s.rotCopied && s.rotCopied !== 'apl'; v.rtLink = s.rotCopied; v.rtCopyLabel = v.rtCopied ? 'Link copied' : 'Copy link'; v.rtCopyStyle = btn(v.rtCopied);
      v.rtCopy = () => { if (!x) return; const u = this.rotLink(x); copyWhenReady(u); u.then((link) => this.setState({ rotCopied: link })); };
      v.rtSim = () => { if (x && !(x.id === 'mine' && chars)) this.rotSim(x); };
      v.rtViews = [['', 'Priority'], ['apl', 'Full APL']].map(([id, label]) => ({ label, on: on(apl === (id === 'apl')), pick: () => this.setState({ rotView: id, tip: null }), style: apl === (id === 'apl') ? SEG_ON : SEG_OFF }));
      const ready = !!(run && run.list);
      v.rtWait = ready ? '' : run && run.bad ? run.bad : x && x.id === 'mine' && s.charErr && !s.checking ? 'SimC could not read this profile. ' + s.charErr : 'Reading the rotation...';
      v.rtIsList = ready && !apl; v.rtIsApl = ready && apl;
      if (!ready) return v;
      v.rtOpener = run.opener.map((k, i) => Object.assign(spell(k), { more: i < run.opener.length - 1 }));
      v.rtCds = run.list.cds;
      v.rtRows = run.list.rows.map((r, i) => ({ num: i + 1, name: r.spells.map((k) => spell(k).name).join(' / '), rule: r.rule, raw: r.raw, n: Math.round(r.n), spells: r.spells.map(spell), buffs: r.icons.filter((k) => ROT.BUFF[k]).map((k) => ({ icon: icon(ROT.BUFF[k][1]) })) }));
      // The list that does the pressing starts open, the rest folded; a click changes that.
      const sum = (l) => l.lines.reduce((a, q) => a + q.n, 0), top = run.lists.reduce((a, l) => (!a || sum(l) > sum(a) ? l : a), null);
      v.rtLists = run.lists.map((l) => {
        const open = (s.rotOpen || {})[l.name] ?? l === top, no = !l.runs;
        return { name: l.name ? 'actions.' + l.name : 'actions', note: l.lines.length + (l.lines.length === 1 ? ' line' : ' lines') + (no ? ', not used here' : ''), open, expanded: on(open), toggle: () => this.setState({ rotOpen: Object.assign({}, s.rotOpen, { [l.name]: !open }) }),
          style: 'width: 100%; display: flex; align-items: center; gap: 10px; padding: 11px 14px; text-align: left; border: none; color: inherit; background: ' + (open ? '#172133' : 'none'), arrow: 'flex: none; transform: rotate(' + (open ? 90 : 0) + 'deg)',
          lines: !open ? [] : l.lines.map(({ n, line }) => {
            const act = line.split(',')[0], q = spell((act === 'potion' && ROT.potionOf(line, ROT.potionIn(x.text))) || act), call = /^(call|run)_action_list$/.test(act) && line.match(/name=(\w+)/), used = n >= 0.05 || (!!call && l.runs && run.lists.some((o) => o.name === call[1] && o.runs));
            return { act, rest: line.slice(act.length), n: n >= 0.95 ? String(Math.round(n)) : n >= 0.05 ? '<1' : '', icon: q.icon, hover: q.hover, style: 'display: flex; align-items: flex-start; gap: 8px; padding: 4px 0; border-top: 1px solid #1C283D; color: ' + (used ? '#C9D4E5' : '#7B8CA5'),
              actStyle: 'font-weight: 600; color: ' + (used ? '#E6EDF8' : '#93A3BA') };
          }) };
      });
      const done = s.rotCopied === 'apl';
      v.rtCopyAplLabel = done ? 'APL copied' : 'Copy APL'; v.rtCopyAplStyle = SEG_OFF.replace('#1A2539', done ? '#1F4A3A' : '#1A2539') + '; font-weight: 600; color: #E6EDF8';
      v.rtCopyApl = () => { navigator.clipboard.writeText(ROT.aplText(run.lists)); this.setState({ rotCopied: 'apl' }); };
      return v;
    }
    renderVals() {
      const v = super.renderVals();
      setTimeout(() => this.syncTimeline(), 0);
      setTimeout(() => this.syncNewBuild(), 0);
      if (this.mode() === 'rotation') setTimeout(() => this.syncRotation(), 0);
      const s = this.now(), ran = s.ran || {}, mode = this.mode(), spec = this.spec(), who = specName(this.shownText()), live = this.liveWhy();
      const ptr = s.data === 'ptr', noSim = mode === 'advanced' && s.advText != null ? !!(this.adv && this.adv.none) : s.charNone;
      if (!spec.switches.length && !spec.tabs.length && !noSim) {
        // A result says what it ran on, the setup what it would run on.
        // An opened link ran on the engine it names, and only today's list is here: arc-all-specs held fixes for every spec it ran, of another one the line says no more than whose it is.
        const shown = s.screen === 'result', at = shown ? ran.data === 'ptr' : ptr, link = shown && s.shared && s.linkEngine && ![SIMC, LIVE_SIMC].includes(s.linkEngine) ? s.linkEngine : '', first = specIn(this.shownText()).first, fixed = hasFixes(first), taken = !fixed && isTaken(first);
        v.specNotes = [{ text: link ? "Runs on SimC Lab's engine" + (/^arc-all-specs /.test(link) ? ' with our ' + who + ' fixes.' : '.')
          : (at || !LIVE_WASM ? "Runs on SimC Lab's engine" + (at && fixed ? ' with our ' + who + ' fixes.' : '.') : "Live data runs on SimC's own version" + (simcDay ? ' of ' + simcDay : '') + '.') + (taken ? (at && !link ? ' Every ' + who + ' mistake we know of is fixed in SimC now.' : '') : !fixed ? ' No spell fixes for ' + who + ' yet.' : at ? '' : ' Our ' + who + ' fixes are for 12.2 data.') }];
      }
      v.sourceHref = 'https://github.com/ArcSim/simc-lab'; v.engineHref = 'https://github.com/ArcSim/simc/tree/arc-simc'; const own = (LIVE_SIMC.match(/[0-9a-f]{9}/) || [])[0]; v.liveHref = LIVE_WASM && own ? 'https://github.com/simulationcraft/simc/tree/' + own : '';
      v.discordHref = 'https://discord.gg/yMZmnFjUTd';
      v.toGuide = this.guideLink(''); v.toSb = this.guideLink('#stormbringer'); v.toTt = this.guideLink('#totemic');
      v.importText = s.profileText;
      v.importReadOnly = false;
      v.importEdit = (ev) => this.edit(ev.target.value);
      v.profSeg = PRESETS.map(([id, label, title]) => ({ label, title, on: s.profile === id, style: s.profile === id ? SEG_ON : SEG_OFF, pick: () => this.loadDefault(id) }));
      if (s.checking && !(P.char.cur && P.char.cur.name)) v.char = { name: 'Reading the profile...', line: this.reading() ? who + ' · Troll · Level 90 · Hero talents' : '' }; // hidden: it holds the room of the line that comes
      if (s.charNone) v.char = s.charErr ? { name: s.charErr, line: '' } : { name: 'No character', line: 'Paste one, or pick one of the 12.2 Builds.' };
      else if (s.charErr) v.char = { name: 'SimC could not read this profile', line: s.charErr };
      else if (this.ownActors().length > 1) { const me = this.wears().me; v.char = Object.assign({}, v.char, { name: me.name, line: me.line }); }
      if (mode === 'advanced' && s.advText == null && v.gxRows.length === 1) v.gxRows[0].name = v.char.name;
      // The result names the character that was simmed (an Advanced input can rename it), not the profile's.
      if (s.screen === 'result' && s.qres && s.qres.name) v.char = Object.assign({}, v.char, { name: s.qres.name });
      v.editorEditable = true; v.editorStatic = false;
      v.editorText = s.advText ?? this.inputText();
      v.editorEdit = (ev) => this.editAdv(ev.target.value);
      v.fightStatic = false; v.fightPick = true; v.fight = s.fight;
      v.pickFight = (ev) => this.setState({ fight: ev.target.value });
      v.iterSeg = [[1000, '1,000'], [10000, '10,000']].map(([n, label]) => ({ label, on: s.iters === n, style: s.iters === n ? SEG_ON : SEG_OFF, pick: () => this.setState({ iters: n }) }));
      v.runDisabled = s.checking || !(P.char.cur && P.char.cur.name) || (mode === 'compare' && !this.actors().length);
      v.quickTalOff = s.checking || !s.importTalents;
      if (live) v.simLine = LIVE_WHY[live];
      if (s.error) v.simLine = s.error;
      v.progressText = s.progress; v.progressSub = fmt(s.iters) + ' iterations, all CPU cores';
      const engine = (s.shared && s.linkEngine) || (ran.engine ? LIVE_SIMC : SIMC);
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
      // In Quick Sim the tree edits the actor's own talents, so those come first.
      const mine = mode === 'quick' ? [{ label: 'Your talents', on: tr.start === 'mine', style: tr.start === 'mine' ? SEG_ON : SEG_OFF,
        pick: () => this.setState({ tree: { taken: this.ownTaken(), start: 'mine', name: '' }, focus: null, msg: '' }) }] : [];
      // (the import is Your talents there, so it is not offered twice)
      v.startSeg = mine.concat(builds.filter((b) => !(mine.length && s.importTalents && b.id === 'sb')).map((b) => ({ label: 'Copy of ' + b.label, on: tr.start === b.id, style: tr.start === b.id ? SEG_ON : SEG_OFF,
        pick: () => this.setState({ tree: { taken: lib.cloneTaken(b.taken), start: b.id, name: 'Copy of ' + b.label }, focus: null, msg: '' }) }))
        .concat([{ label: 'Blank', on: tr.start === 'blank', style: tr.start === 'blank' ? SEG_ON : SEG_OFF, pick: () => this.setState({ tree: { taken: lib.blankTaken(lib.heroSubOf(tr.taken) || 55), start: 'blank', name: 'New build' }, focus: null, msg: '' }) }]));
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
