/* Ante Portas: the march. A run is a plain JSON object; every function here changes it in place. */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports;
const E = node ? require('./engine.js') : root.AE, X = node ? require('./units.js') : root.AU, A = node ? require('./ai.js') : root.AI;
const { U, TR } = X;
const MAXR = 9, RANK = [2, 4, 7], RN = ['Recruits', 'Seasoned', 'Veterans', 'Elite'];

function rnd(o) { let t = (o.rs = (o.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (o, L) => L[Math.floor(rnd(o) * L.length)];
function shuffle(o, L) { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd(o) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
function wpick(o, L) { let t = 0; for (const x of L) t += x[1]; let r = rnd(o) * t; for (const x of L) { r -= x[1]; if (r <= 0) return x[0]; } return L[0][0]; }

const CMD = {
  hannibal: {
    n: 'Hannibal', of: 'of Carthage', year: '218 BC', col: 'blue', start: ['libyan', 'libyan', 'iberian', 'gaul', 'numid', 'slinger', 'eleph'],
    boon: 'trap', pool: [['libyan', 3], ['iberian', 3], ['gaul', 4], ['numid', 3], ['hhorse', 2], ['slinger', 3], ['eleph', 1]], base: 'gaul',
    line: 'Give ground in the middle, close in from the wings.',
    legs: [
      { n: 'Spain to the Rhône', boss: 'Gnaeus Scipio', at: 'the Rhône', places: ['Saguntum', 'the Ebro', 'Emporiae', 'Ruscino', 'Narbo', 'Nemausus'] },
      { n: 'Over the Alps', boss: 'Sempronius Longus', at: 'the Trebia', places: ['the Isère', 'the High Pass', 'Taurasia', 'the Ticinus', 'Placentia', 'Clastidium'] },
      { n: 'Down to Rome', boss: 'Scipio', at: 'the gates of Rome', places: ['Arretium', 'Lake Trasimene', 'Spoletium', 'Capua', 'Cannae', 'the Anio'] }],
  },
  pyrrhus: {
    n: 'Pyrrhus', of: 'of Epirus', year: '280 BC', col: 'blue', start: ['phalanx', 'phalanx', 'hoplite', 'agema', 'archer', 'eleph'],
    boon: 'drill', pool: [['phalanx', 3], ['hoplite', 4], ['samnite', 3], ['agema', 2], ['archer', 3], ['eleph', 1]], base: 'hoplite',
    line: 'Pin them on the pikes and rotate fresh men in.',
    legs: [
      { n: 'The Heel of Italy', boss: 'Laevinus', at: 'Heraclea', places: ['Tarentum', 'Brundisium', 'Metapontum', 'the Siris', 'Thurii', 'Pandosia'] },
      { n: 'Through Samnium', boss: 'Fabricius', at: 'Asculum', places: ['Venusia', 'Luceria', 'Beneventum', 'Aufidena', 'Caudium', 'the Aufidus'] },
      { n: 'The Latin Way', boss: 'Curius Dentatus', at: 'the gates of Rome', places: ['Capua', 'Fregellae', 'Anagnia', 'Praeneste', 'Tusculum', 'Alba'] }],
  },
  spartacus: {
    n: 'Spartacus', of: 'the Thracian', year: '73 BC', col: 'blue', start: ['slaves', 'slaves', 'slaves', 'gladi', 'gladi', 'herder', 'thrace', 'german'],
    boon: 'flock', pool: [['gladi', 3], ['slaves', 4], ['herder', 3], ['thrace', 3], ['german', 3]], base: 'slaves',
    line: 'Every victory brings more to your side. Spend them.',
    legs: [
      { n: 'Out of the Arena', boss: 'Varinius', at: 'Vesuvius', places: ['Capua', 'Nola', 'Nuceria', 'the Vineyards', 'Abella', 'Acerrae'] },
      { n: 'The Length of Italy', boss: 'Gellius', at: 'Mount Garganus', places: ['Thurii', 'Metapontum', 'Lucania', 'Picenum', 'Mutina', 'the Po'] },
      { n: 'The Appian Way', boss: 'Crassus', at: 'the gates of Rome', places: ['Rhegium', 'Croton', 'the Silarus', 'Venusia', 'Tarracina', 'Aricia'] }],
  },
};

const BOON = {
  trap:    { n: 'Master of the Trap', d: 'Surrounding a unit adds 1 more.', k: 0 },
  drill:   { n: 'Drilled Reliefs', d: 'One relief each round costs no order.', k: 1 },
  flock:   { n: 'Word Spreads', d: 'A band of Seasoned Freed Slaves joins after every victory.', k: 0 },
  horns:   { n: 'War Horns', d: 'Give one more order every round.', k: 2 },
  heart:   { n: 'High Hearts', d: 'Your army starts with 2 more resolve.', k: 1 },
  surgeon: { n: 'Surgeons', d: 'Wounded units recover 2 more men after a battle.', k: 1 },
  spies:   { n: 'Spies', d: 'See one Roman order before you give yours.', k: 2 },
  scouts:  { n: 'Far Scouts', d: 'See two more Roman files before you line up.', k: 1 },
  ambush:  { n: 'Night March', d: 'Rome gives one order fewer in round 1.', k: 1 },
  hunt:    { n: 'Hunters', d: 'Your horse cut down twice as many in the pursuit.', k: 1 },
  cadre:   { n: 'Old Hands', d: 'Recruits join you already Seasoned.', k: 1 },
  standard:{ n: 'Spare Standard', d: 'Gain a standard: one more defeat you can survive.', k: 1, once: 1 },
  shields: { n: 'Captured Shields', d: 'Your foot units hold 1 more man.', k: 2 },
  spurs:   { n: 'Fresh Horses', d: 'Your horse charge for 1 more.', k: 1 },
  bullets: { n: 'Lead Shot', d: 'Units that shoot first hold 1 more man and attack for 1 more.', k: 2 },
};

const TIERS = [
  'Rome as you find it.',
  'Roman commanders think harder.',
  'Roman armies are larger.',
  'Your wounded recover 1 man fewer.',
  'Roman commanders think harder still, and rotate a unit for free each round.',
  'Roman armies are larger again.',
  'You carry one standard, not two.',
  'Romans who survive come back a rank higher.',
  'Roman armies start with 2 more resolve.',
  'Consuls give one more order.',
];

/* ---------- units ---------- */
const ORD = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const rankOf = u => { let k = 0; while (k < 3 && u.xp >= RANK[k]) k++; return k; };
function newUnit(R, t, xp) {
  const rome = U[t].rome, key = (rome ? 'r_' : 'p_') + t; R.cnt[key] = (R.cnt[key] || 0) + 1;
  const u = { id: ++R.uid, t, xp: 0, tr: [], hp: 0, no: R.cnt[key], k: 0, b: 0 };
  const g = xp || 0; u.xp = g; for (let i = 0; i < rankOf(u); i++) u.tr.push(pick(R, traitChoices(R, u)));
  u.hp = full(u); return u;
}
const unitName = u => ORD(u.no) + ' ' + U[u.t].n;
const full = u => X.make({ t: u.t, tr: u.tr }).hpMax;
function traitChoices(R, u) {
  const cls = U[u.t].cls, has = X.make({ t: u.t, tr: u.tr });
  let L = Object.keys(TR).filter(k => { const t = TR[k]; if ((t.no || []).includes(cls)) return false; if (t.un && has[t.un]) return false; if (k === 'blade' && u.tr.includes(k)) return false; if (k === 'wall' && has.wall) return false; return true; });
  const a = wpick(R, L.map(k => [k, TR[k].w])); L = L.filter(k => k !== a); return [a, wpick(R, L.map(k => [k, TR[k].w]))];
}
const cost = u => U[u.t].cost * (1 + 0.2 * rankOf(u));
const has = (R, b) => R.boons.includes(b);

/* ---------- a new march ---------- */
function start(cmd, tier, seed) {
  const R = { v: 1, cmd, tier: tier || 1, rs: seed >>> 0, uid: 0, cnt: {}, roster: [], rome: [], boons: [], leg: 0, col: -1, row: 0, lives: tier >= 7 ? 1 : 2, map: null, phase: 'map', queue: [], stats: { won: 0, lost: 0, killed: 0, deaths: 0, rounds: 0 }, fallen: [], path: [], mod: 0, seen: [] };
  for (const t of CMD[cmd].start) R.roster.push(newUnit(R, t));
  R.boons.push(CMD[cmd].boon);
  R.map = makeLeg(R);
  return R;
}
/* 5 columns: opening battle, a fork, battles, a last stop, the consul */
function makeLeg(R) {
  const L = CMD[R.cmd].legs[R.leg], pl = shuffle(R, L.places); let pi = 0; const nm = () => pl[pi++ % pl.length];
  const cols = [];
  cols.push([{ k: 'battle' }, { k: 'battle' }]);
  cols.push(shuffle(R, [{ k: 'town' }, { k: 'event' }, { k: R.leg ? pick(R, ['camp', 'event']) : 'event' }]));
  cols.push(shuffle(R, [{ k: 'battle' }, { k: 'elite' }, { k: pick(R, ['battle', 'elite']) }]));
  cols.push(shuffle(R, [{ k: 'camp' }, { k: 'town' }]));
  cols.push([{ k: 'boss' }]);
  cols.forEach((c, i) => c.forEach((n, j) => { n.p = n.k === 'boss' ? L.at : ['battle', 'elite'].includes(n.k) ? nm() : ''; n.x = (j + 1) / (c.length + 1); n.to = []; if (['battle', 'elite', 'boss'].includes(n.k)) n.ter = terrain(R, n.k, i); }));
  for (let i = 0; i < 4; i++) {
    const a = cols[i], b = cols[i + 1];
    a.forEach((n, j) => { const t = a.length === 1 ? 0 : j / (a.length - 1) * (b.length - 1); const s = new Set([Math.floor(t), Math.ceil(t)]); if (i === 0) { s.add(1); } if (b.length > 1 && s.size < 2 && rnd(R) < 0.6) s.add(Math.min(b.length - 1, Math.floor(t) + 1)); n.to = [...s].sort(); });
    b.forEach((n, j) => { if (!a.some(q => q.to.includes(j))) { const q = a[Math.min(a.length - 1, Math.round(j / Math.max(1, b.length - 1) * (a.length - 1)))]; q.to.push(j); q.to.sort(); } });
  }
  return cols;
}
function terrain(R, k, col) {
  const t = [0, 0, 0, 0, 0]; const n = R.leg === 0 && col === 0 ? 0 : wpick(R, [[0, 2], [1, 3], [2, 3], [3, 1]]);
  const st = wpick(R, [['woods', 3], ['stream', 3], ['hill', 3], ['mix', 3]]);
  const at = shuffle(R, [0, 1, 2, 3, 4]).slice(0, n);
  at.forEach((f, i) => t[f] = st === 'woods' ? 1 : st === 'stream' ? 2 : st === 'hill' ? 3 + (i % 2) : 1 + Math.floor(rnd(R) * 4));
  return t;
}
function options(R) { // node indexes you may walk to in the next column
  if (R.col < 0) return R.map[0].map((_, i) => i);
  if (R.col >= 4) return [];
  return R.map[R.col][R.row].to;
}
const nodeAt = R => R.map[R.col][R.row];

/* ---------- Rome's armies ---------- */
const BUD = [[21, 24, 27], [27, 30, 35], [34, 37, 43]]; // opening, middle, consul by leg
const MIX = [['hastati', 5], ['princ', 3], ['triarii', 1.5], ['equites', 2.5], ['velite', 2], ['socii', 3]];
function romanArmy(R, kind, fixed) {
  let b = fixed || BUD[R.leg][kind === 'boss' ? 2 : R.col === 0 ? 0 : 1];
  if (kind === 'elite') b *= 1.15;
  b *= 1 + (R.tier >= 3 ? 0.06 : 0) + (R.tier >= 6 ? 0.06 : 0) + (R.mod || 0);
  const L = []; let c = 0;
  const take = kind === 'boss' ? 6 : 3;
  R.rome.sort((x, y) => y.xp - x.xp);
  for (const u of R.rome.slice()) { if (L.length >= take) break; const k = cost(u); if (c + k > b * 0.8) continue; L.push(u); c += k; R.rome.splice(R.rome.indexOf(u), 1); }
  const base = R.leg === 0 ? 0 : R.leg === 1 ? 1 : 2; // xp new Roman units arrive with
  let guard = 0;
  while (L.length < MAXR && guard++ < 60) {
    const t = wpick(R, MIX.filter(m => !(R.leg === 0 && m[0] === 'triarii') && !(R.leg === 2 && m[0] === 'socii') && L.filter(u => u.t === m[0]).length < 3));
    if (c + U[t].cost > b + 1) { if (L.length >= 5) break; }
    const u = newUnit(R, t, base); L.push(u); c += cost(u);
  }
  guard = 0;
  while (c < b - 1.5 && guard++ < 60) { const u = pick(R, L); const k = rankOf(u); if (k >= 3) continue; const c0 = cost(u); u.xp = RANK[k]; u.tr.push(pick(R, traitChoices(R, u))); c += cost(u) - c0; }
  L.forEach(u => u.hp = full(u));
  return L;
}
const LVT = [[0, 0, 1], [1, 1, 2], [1, 1, 2]];
const level = (R, kind) => Math.min(3, LVT[R.leg][kind === 'boss' ? 2 : R.col === 0 ? 0 : 1] + (R.tier >= 2 ? 1 : 0) + (R.tier >= 5 ? 1 : 0));
function applySide(R, u, r) { // boons that change a unit
  if (has(R, 'shields') && U[r.t].cls === 'foot') { u.hpMax++; u.hp++; }
  if (has(R, 'spurs') && u.horse) u.chg++;
  if (has(R, 'bullets') && u.first) { u.hpMax++; u.hp++; u.atk++; }
  return u;
}
/* builds R.fight; the player then lines up, and `begin` starts it */
function prepare(R, kind, fixed, flv) {
  const N = nodeAt(R), leg = CMD[R.cmd].legs[R.leg];
  const st = R.stand; R.stand = null;
  const foe = st ? st.foe : romanArmy(R, kind, fixed); // a rematch is against the same army, less the men you killed
  if (st) while (foe.length < 4) foe.push(newUnit(R, 'hastati', R.leg));
  const lv = flv == null ? level(R, kind) : flv;
  const names = ['the Praetor Fulvius', 'the Praetor Manlius', 'the Legate Varro', 'the Praetor Atilius', 'the Legate Servilius', 'the Praetor Flaminius', 'the Legate Minucius'];
  const f = { kind, at: N.p, ter: N.ter, foe, lv, study: lv === 3 || (kind === 'boss' && R.leg === 2), who: st ? st.who : kind === 'boss' ? leg.boss : pick(R, names), sight: [], dep: null, foeDep: null, s: null, log: [], ks: 0 };
  R.fight = f; R.mod = 0;
  const b = battleOf(R);
  const rr = () => rnd(R);
  f.foeDep = A.deploy(b, 1, lv, rr, (R.deps || []).map(d => depFrom(R, d)).filter(Boolean));
  const horse = R.roster.filter(u => U[u.t].horse).length;
  f.sight = shuffle(R, [0, 1, 2, 3, 4]).slice(0, Math.min(5, (horse ? 1 : 0) + (has(R, 'scouts') ? 2 : 0)));
  R.phase = 'line';
}
function depFrom(R, d) { // earlier line-up expressed as unit types -> a likely deployment now
  const left = R.roster.map((u, i) => i), L = [];
  for (const t of d) { const i = left.findIndex(k => R.roster[k].t === t); L.push(i < 0 ? null : left.splice(i, 1)[0]); }
  for (let i = 0; i < 5; i++) if (L[i] == null) L[i] = left.length ? left.shift() : null;
  return { front: L.slice(0, 5).map(x => x == null ? -1 : x), res: left.slice(0, 4) };
}
function battleOf(R) {
  const f = R.fight, n = [R.roster.length, f.foe.length];
  return {
    units: [R.roster.map(r => applySide(R, X.make(r), r)), f.foe.map(r => X.make(r))], ter: f.ter,
    orders: [2 + (has(R, 'horns') ? 1 : 0), 2 + (R.tier >= 10 && f.kind === 'boss' ? 1 : 0) + (f.kind === 'boss' && R.leg === 2 ? 1 : 0)],
    r0: [0, has(R, 'ambush') ? -1 : 0],
    freeRelief: [has(R, 'drill') ? 1 : 0, R.tier >= 5 || (f.kind === 'boss' && R.leg >= 1) ? 1 : 0],
    env: [has(R, 'trap') ? 1 : 0, 0],
    resolve: [6 + n[0] + (has(R, 'heart') ? 2 : 0), 6 + n[1] + (R.tier >= 9 ? 2 : 0)],
  };
}
function begin(R, dep) { // dep: {front:[roster index], res:[...]}
  const f = R.fight; f.dep = dep;
  const b = battleOf(R); f.s = Array.from(E.setup(b, dep, f.foeDep));
  R.deps = [dep.front.map(i => i < 0 ? null : R.roster[i].t)].concat(R.deps || []).slice(0, 4);
  R.phase = 'battle';
}
/* one round of the current battle; returns the events for the screen */
function round(R, oa, ob) {
  const f = R.fight, b = battleOf(R), ev = [], s0 = Int8Array.from(f.s);
  const s = E.step(b, s0, oa, ob, ev);
  f.kills = f.kills || {};
  for (const e of ev) if (e.t === 'dead' && e.m === 1) { const c = ev.find(x => x.t === 'clash' && x.f === e.f); if (c) f.kills[c.a] = (f.kills[c.a] || 0) + 1; }
  f.s = Array.from(s); f.log.push([Array.from(oa), Array.from(ob)]);
  return ev;
}
/* after the last round: casualties, pursuit, experience, Rome's survivors */
/* the price of a defeat: a unit falls back one rank and forgets its newest trait */
function demote(u) { const r = rankOf(u); if (!r) return false; u.xp = r > 1 ? RANK[r - 2] : 0; u.tr = u.tr.slice(0, r - 1); return true; }
function finish(R) {
  const f = R.fight, s = f.s, won = s[E.OV] === 1, rep = { won, draw: s[E.OV] === 3, dead: [], slain: [], ran: [], hunt: [0, 0], ranks: [], down: [] };
  const b = battleOf(R);
  const hp = [R.roster.map((u, i) => s[E.HP + i]), f.foe.map((u, i) => s[E.HP + E.MAXU + i])];
  const L = [R.roster, f.foe];
  if (s[E.OV] !== 3) { // the winner's horse ride down the weakest who run
    const w = won ? 0 : 1, l = 1 - w;
    let q = b.units[w].filter((u, i) => u.horse && hp[w][i] > 0).length * (w === 0 && has(R, 'hunt') ? 2 : 1);
    while (q-- > 0) { let k = -1; hp[l].forEach((h, i) => { if (h > 0 && (k < 0 || h < hp[l][k])) k = i; }); if (k < 0) break; const c = Math.min(3, hp[l][k]); hp[l][k] -= c; rep.hunt[l] += c; }
  }
  const rally = !won && f.kind !== 'daily' && R.lives > 1; // a standard is spent: the army comes back whole, Rome keeps its losses
  f.foe.forEach((u, i) => { if (hp[1][i] <= 0) rep.slain.push(u); else if (rally) { u.b++; rep.ran.push(u); } else { u.b++; u.xp += won ? 1 : 2; if (R.tier >= 8 && rankOf(u) < 3) u.xp = Math.max(u.xp, RANK[rankOf(u)]); while (u.tr.length < rankOf(u)) u.tr.push(pick(R, traitChoices(R, u))); u.hp = full(u); R.rome.push(u); rep.ran.push(u); } });
  const kills = f.kills || {};
  const keep = [];
  R.roster.forEach((u, i) => {
    if (hp[0][i] <= 0) { rep.dead.push(u); if (rally) { u.b++; if (demote(u)) rep.down.push(u.id); keep.push(u); return; } R.fallen.push({ n: unitName(u), at: f.at, r: rankOf(u) }); R.stats.deaths++; return; }
    if (rally) { u.b++; u.k += kills[i] || 0; if (demote(u)) rep.down.push(u.id); keep.push(u); return; } const r0 = rankOf(u); u.b++; u.xp += 1 + (kills[i] || 0); u.k += kills[i] || 0;
    const extra = has(R, 'shields') && U[u.t].cls === 'foot' || has(R, 'bullets') && U[u.t].first ? 1 : 0;
    u.hp = Math.max(1, Math.min(full(u), hp[0][i] - (extra && hp[0][i] > full(u) ? 1 : 0)));
    if (rankOf(u) > r0) rep.ranks.push(u.id);
    keep.push(u);
  });
  R.roster = keep; R.stats.killed += rep.slain.length; R.stats.rounds += s[E.RD]; R.stats[won ? 'won' : 'lost']++;
  const heal = Math.max(0, 3 + (has(R, "surgeon") ? 2 : 0) - (R.tier >= 4 ? 1 : 0)) + (won ? 0 : 1);
  R.roster.forEach(u => u.hp = Math.min(full(u), u.hp + heal));
  R.queue = [];
  for (const id of rep.ranks) queueRank(R, id);
  const kind = f.kind; f.over = true;
  if (kind === 'daily') { R.queue = []; R.phase = won ? 'won' : 'lost'; }
  else
  if (won) {
    if (has(R, 'flock') && R.roster.length < MAXR) { const u = newUnit(R, 'slaves', 2); R.roster.push(u); rep.joined = u; }
    if (kind === 'boss') {
      if (R.leg === 2) { R.phase = 'won'; }
      else { R.roster.forEach(u => u.hp = full(u)); R.queue.push({ k: 'boon', L: boons(R, true) }); R.queue.push({ k: 'town', L: recruits(R, 3), xp: 2, n: 3 }); R.queue.push({ k: 'leg' }); }
    } else if (kind === 'elite') R.queue.push({ k: 'boon', L: boons(R, false) });
    else R.queue.push({ k: 'spoils', L: recruits(R, 3) });
  } else {
    R.lives--;
    if (R.lives <= 0) R.phase = 'lost';
    else { rest(R); while (R.roster.length < 5) R.roster.push(newUnit(R, CMD[R.cmd].base, 0)); R.stand = { foe: rep.ran.slice(), who: f.who }; R.queue.push({ k: 'again', kind }); }
  }
  R.last = { down: rep.down.length, won, draw: rep.draw, dead: rep.dead, slain: rep.slain, ran: rep.ran.map(u => ({ t: u.t, no: u.no, xp: u.xp, tr: u.tr, b: u.b })), hunt: rep.hunt, joined: rep.joined, kind, at: f.at, who: f.who, rounds: s[E.RD], why: s[E.RV] <= 0 && s[E.RV + 1] <= 0 ? 'both' : s[E.RD] >= E.ROUNDS && s[E.RV] > 0 && s[E.RV + 1] > 0 ? 'night' : '', rv: [s[E.RV], s[E.RV + 1]], heal };
  if (R.phase === 'battle') R.phase = 'after';
  return R.last;
}
/* marches saved before the rally rule, waiting to fight again: give back the veterans lost at this battle */
function mend(R) {
  if (!R || R.stand || !R.queue || !R.queue[0] || R.queue[0].k !== 'again' || !R.fight) return false;
  const at = R.fight.at, base = CMD[R.cmd].base, back = [];
  R.fallen = R.fallen.filter(x => { if (x.at !== at) return true; if (!x.r) return false; const m = /^(\d+)\D\D (.+)$/.exec(x.n), t = m && Object.keys(U).find(k => U[k].n === m[2] && !U[k].rome); if (!t) return true; const c = Object.assign({}, R.cnt), old = R.last && R.last.dead.find(d => d.t === t && d.no === +m[1]); const u = old || newUnit(R, t, RANK[x.r - 1]); R.cnt = c; u.no = +m[1]; back.push(u); R.stats.deaths--; return false; });
  R.roster = R.roster.filter(u => !(u.t === base && !u.b && !u.xp)).concat(back).slice(0, MAXR); rest(R);
  while (R.roster.length < 5) R.roster.push(newUnit(R, base, 0));
  const foe = R.fight.foe.slice().sort((a, b) => b.xp - a.xp).slice(0, Math.max(4, R.fight.foe.length - 2)); const ids = new Set(R.fight.foe.map(u => u.id));
  R.rome = R.rome.filter(u => !ids.has(u.id)); foe.forEach(u => u.hp = full(u)); R.stand = { foe, who: R.fight.who }; R.lastL = null;
  return true;
}
function queueRank(R, id) { const u = R.roster.find(x => x.id === id); if (!u) return; for (let i = u.tr.length; i < rankOf(u); i++) R.queue.push({ k: 'rank', id, i }); }
function rankChoices(R, q) { const u = R.roster.find(x => x.id === q.id); if (!u) return null; if (!q.L) q.L = traitChoices(R, u); return { u, L: q.L }; }
function takeTrait(R, q, k) { const u = R.roster.find(x => x.id === q.id), f0 = full(u); u.tr.push(k); u.hp += full(u) - f0; }
function recruits(R, n) { const P = CMD[R.cmd].pool, L = []; while (L.length < n) { const t = wpick(R, P); if (!L.includes(t)) L.push(t); } return L; }
function boons(R, big) {
  const L = Object.keys(BOON).filter(k => BOON[k].k && !has(R, k) && (big ? BOON[k].k === 2 || rnd(R) < 0.35 : BOON[k].k === 1 || rnd(R) < 0.12));
  const all = Object.keys(BOON).filter(k => BOON[k].k && !has(R, k)); const q = shuffle(R, L).slice(0, 3); for (const k of shuffle(R, all)) if (q.length < 3 && !q.includes(k)) q.push(k); return q;
}
function takeBoon(R, k) { if (k === 'standard') { R.lives++; if (!R.boons.includes(k)) R.boons.push(k); return; } R.boons.push(k); }
function offer(R, q) { // settle now what trait each recruit on offer brings, so the card can show it
  q.x2 = Math.max(q.xp || 0, has(R, 'cadre') ? 2 : 0); q.tr = q.tr || {};
  for (const t of q.L) if (q.x2 >= RANK[0] && !q.tr[t]) q.tr[t] = traitChoices(R, { t, tr: [], xp: 0 })[0];
  return q;
}
function recruit(R, t, swapId, xp, tr) { const u = newUnit(R, t, Math.max(xp || 0, has(R, 'cadre') ? 2 : 0)); if (tr && u.tr.length === 1) { u.tr = [tr]; u.hp = full(u); } if (R.roster.length >= MAXR) { const i = R.roster.findIndex(x => x.id === swapId); if (i < 0) return null; R.roster.splice(i, 1); } R.roster.push(u); return u; }
function rest(R, n) { R.roster.forEach(u => u.hp = Math.min(full(u), u.hp + (n || 99))); }

const EVENTS = [
  { id: 'pass', n: 'Snow on the pass', d: 'The short road is high and white. Rome is not watching it.', a: ['Take the pass', 'Every unit loses 1 man. The next Roman army is a fifth smaller.', R => { hurt(R, 1); R.mod = -0.2; }], b: ['Wait for the thaw', 'Every unit recovers 3 men.', R => rest(R, 3)] },
  { id: 'deserters', n: 'Men at the picket line', d: 'A band of fighters asks to march with you.', a: ['Take them in', 'A new unit joins.', R => { gift(R, 0); }], b: ['Send them home', 'Your oldest hands approve: the most experienced unit gains 2 experience.', R => xp(R, best(R), 2)] },
  { id: 'grain', n: 'A full granary', d: 'A Roman grain store, lightly held.', a: ['Eat well', 'Every unit recovers 4 men.', R => rest(R, 4)], b: ['Burn it', 'The next Roman army marches hungry and a fifth smaller.', R => { R.mod = -0.2; }] },
  { id: 'duel', n: 'A challenge', d: 'A Roman champion rides out alone and calls for your best.', a: ['Send your best', 'Your most experienced unit loses 3 men and gains 3 experience.', R => { const u = best(R); u.hp = Math.max(1, u.hp - 3); xp(R, u, 3); }], b: ['Ignore him', 'Nothing happens.', () => {}] },
  { id: 'smith', n: 'The hill smiths', d: 'They will arm one unit, if you leave them hands to work.', a: ['Leave the hands', 'Every unit loses 1 man. Your greenest unit gains a rank.', R => { hurt(R, 1); const u = R.roster.slice().sort((p, q) => p.xp - q.xp)[0]; xp(R, u, RANK[Math.min(2, rankOf(u))] - u.xp); }], b: ['March on', 'Every unit recovers 2 men.', R => rest(R, 2)] },
  { id: 'veterans', n: 'Stragglers from the legions', d: 'Your riders have found Romans who escaped you, sleeping by the road.', a: ['Ride them down', 'Destroy the most experienced Roman unit that got away.', R => { R.rome.sort((x, y) => y.xp - x.xp); R.rome.shift(); }], b: ['Let them carry the story', 'Rome hesitates: the next army is a tenth smaller, and all your units recover 1 man.', R => { R.mod = -0.1; rest(R, 1); }], need: R => R.rome.length > 0 },
  { id: 'games', n: 'Funeral games', d: 'The army asks to honour its dead.', a: ['Hold the games', 'Every unit gains 1 experience.', R => R.roster.slice().forEach(u => xp(R, u, 1))], b: ['Keep moving', 'The next Roman army is a tenth smaller.', R => { R.mod = -0.1; }] },
  { id: 'guide', n: 'A guide with an offer', d: 'He knows the ground, and wants a place at your table.', a: ['Listen to him', 'Choose one of two counsels. Every unit loses 2 men on the hard road.', R => { hurt(R, 2); R.queue.unshift({ k: 'boon', L: boons(R, false).slice(0, 2) }); }], b: ['Pay him off', 'Every unit recovers 2 men.', R => rest(R, 2)] },
];
const best = R => R.roster.slice().sort((p, q) => q.xp - p.xp)[0];
function hurt(R, n) { R.roster.forEach(u => u.hp = Math.max(1, u.hp - n)); }
function xp(R, u, n) { u.xp += n; queueRank(R, u.id); }
function gift(R, x) { const t = recruits(R, 1)[0]; if (R.roster.length < MAXR) recruit(R, t, null, x); else R.queue.unshift({ k: 'town', L: [t] }); }

/* walk to a node in the next column */
function go(R, row) {
  R.path.push([R.leg, R.col, R.row]); R.col++; R.row = row; const N = nodeAt(R);
  if (['battle', 'elite', 'boss'].includes(N.k)) { prepare(R, N.k); return; }
  R.phase = 'stop'; R.queue = [];
  if (N.k === 'town') { R.queue.push({ k: 'town', L: recruits(R, 3), xp: 2, n: 1 }); R.queue.push({ k: 'town', L: recruits(R, 3), xp: 0, n: 2 }); }
  if (N.k === 'camp') R.queue.push({ k: 'camp' });
  if (N.k === 'event') { const L = EVENTS.filter(e => !R.seen.includes(e.id) && (!e.need || e.need(R))); const e = pick(R, L.length ? L : EVENTS.filter(e => !e.need)); R.seen.push(e.id); R.queue.push({ k: 'event', id: e.id }); }
}
function done(R) { // current queue item is finished
  R.queue.shift();
}
function next(R) { // where to go when the queue is empty
  if (R.queue.length) return R.queue[0];
  if (R.phase === 'after' || R.phase === 'stop') { R.phase = 'map'; }
  return null;
}
function nextLeg(R) { R.leg++; R.col = -1; R.row = 0; R.map = makeLeg(R); }

/* one battle for the date: same armies and ground for the day, one standard, a rival who studies you */
function daily(key) {
  let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const R = start(['hannibal', 'pyrrhus', 'spartacus'][h % 3], 1, h); R.daily = key; R.leg = 1; R.lives = 1; R.roster = []; R.boons = [];
  const t0 = pick(R, CMD[R.cmd].pool)[0]; let c = 0;
  while (c < 42 && R.roster.length < 9) { const t = R.roster.length ? wpick(R, CMD[R.cmd].pool.filter(p => R.roster.filter(u => u.t === p[0]).length < 3)) : t0; const u = newUnit(R, t, rnd(R) < 0.45 ? 2 : 0); R.roster.push(u); c += cost(u); }
  R.boons = shuffle(R, ['trap', 'drill', 'heart', 'ambush', 'spies']).slice(0, 1);
  R.map = [[{ k: 'battle', p: pick(R, CMD[R.cmd].legs[1].places), to: [], ter: [0, 0, 0, 0, 0].map(() => rnd(R) < 0.4 ? 1 + Math.floor(rnd(R) * 4) : 0) }]]; R.col = 0; R.row = 0;
  prepare(R, 'battle', 40, 3); R.fight.kind = 'daily';
  return R;
}
const C = { daily, CMD, BOON, TIERS, EVENTS, RANK, RN, MAXR, BUD, rnd, pick, shuffle, start, options, nodeAt, go, prepare, battleOf, begin, round, finish, mend, rankOf, unitName, full, has, rankChoices, takeTrait, takeBoon, offer, recruit, rest, xp, done, next, nextLeg, newUnit, cost, ORD, applySide, recruits, boons, romanArmy, traitChoices, wpick };
if (node) module.exports = C; else root.AC = C;
})(typeof self !== 'undefined' ? self : this);
