/* Ante Portas: battle rules. Pure and deterministic: next state = step(state, orders A, orders B). */
(function (root) {
'use strict';
const F = 5, EDGE = 3;
/* orders */
const FIGHT = 0, CHARGE = 1, BRACE = 2, GIVE = 3, RELIEF = 4; // RELIEF + r = swap with reserve r
const MAXU = 9;           // units per side
/* state layout (Int8Array): pos[5], front[2][5], res[2][4], hp[18], resolve[2], round, used[18] (first-charge flags), over */
const POS = 0, FR = [5, 10], RS = [15, 19], HP = 23, RV = 41, RD = 43, OV = 44, SIZE = 46;
const NRES = 4, ROUNDS = 10;

/* terrain per file: 0 open, 1 woods, 2 stream, 3 slope favouring side 0, 4 slope favouring side 1 */
const T = {
  edgeCost: 1, deathCost: 2, unitResolve: 1, baseResolve: 6,
  braceSoak: 1, giveSoak: 3, flankNeed: 2, surround: 2, braceSting: 1,
};

/* battle = {units:[[..],[..]], ter:[5], orders:[ka,kb], freeRelief:[0,0], env:[0,0], resolve:[a,b]} ; units have static stats */
function setup(b, depA, depB) {
  // dep = {front:[idx or -1 x5], res:[idx...]}
  const s = new Int8Array(SIZE).fill(0);
  for (let side = 0; side < 2; side++) {
    const d = side ? depB : depA;
    for (let f = 0; f < F; f++) s[FR[side] + f] = d.front[f] == null ? -1 : d.front[f];
    for (let r = 0; r < NRES; r++) s[RS[side] + r] = d.res[r] == null ? -1 : d.res[r];
    let n = 0;
    b.units[side].forEach((u, i) => { s[HP + side * MAXU + i] = u.hp; n++; });
    s[RV + side] = b.resolve ? b.resolve[side] : T.baseResolve + n * T.unitResolve;
  }
  return s;
}

/* is the enemy (side e) unit at file f flanked by side m's unit at file j? */
function flankFrom(b, s, m, f, j) {
  if (j < 0 || j >= F) return 0;
  const mi = s[FR[m] + j]; if (mi < 0) return 0;
  const e = 1 - m;
  const sg = m ? -1 : 1;
  const depth = sg * (s[POS + j] - s[POS + f]);
  /* exposed = over the starting line and two steps ahead of the unit beside it */
  if (s[FR[e] + j] < 0 ? depth >= 0 : depth >= T.flankNeed && -sg * s[POS + f] >= 1) return b.units[m][mi].flk;
  return 0;
}
function flanks(b, s, m, f) { // total flank bonus side m has against the enemy in file f; bit 8 set if both sides
  if (b.ter[f] === 1) return 0;
  const l = flankFrom(b, s, m, f, f - 1), r = flankFrom(b, s, m, f, f + 1);
  let t = l + r;
  const e = b.units[1 - m][s[FR[1 - m] + f]];
  if (e && e.guarded) t = 0;
  if (l && r && !(e && e.guarded)) t += T.surround + (b.env ? b.env[m] : 0) + 100;
  return t;
}
function surrounded(b, s, m, f) { return flanks(b, s, 1 - m, f) >= 100; } // side m's unit at f

/* damage side m deals in file f given both orders */
function blow(b, s, m, f, om, oe, fl) {
  const mi = s[FR[m] + f], ei = s[FR[1 - m] + f];
  const u = b.units[m][mi], e = b.units[1 - m][ei];
  let d = u.atk;
  const hp = s[HP + m * MAXU + mi];
  if (u.fury && hp * 2 <= u.hpMax) d += 1;
  if (om === GIVE) { if (!u.kite) return 0; }
  else if (om === CHARGE) { if (oe !== BRACE && b.ter[f] !== 1) d += u.chg; }
  else if (om === BRACE) d += u.wall ? 0 : -1;
  if (om !== CHARGE && om !== GIVE && oe === CHARGE && om === BRACE) d += T.braceSting + (u.sting || 0);
  if (u.spear && e.horse) d += 1;
  if (e.dread && u.horse) d -= 1;
  if (b.ter[f] === 3 + m) d += 1;
  if (b.ter[f] === 2 && oe === CHARGE) d += 1;
  if (fl === undefined) fl = flanks(b, s, m, f);
  d += fl % 100;
  if (oe === BRACE) d -= T.braceSoak + (e.brc || 0);
  else if (oe === GIVE) d -= e.light ? 9 : T.giveSoak;
  return d < 0 ? 0 : d;
}

/* one round. oa/ob: arrays of 5 order codes. ev: optional event list for the UI */
function step(b, s0, oa, ob, ev) {
  const s = s0.slice();
  const o = [new Int8Array(F), new Int8Array(F)];
  for (let f = 0; f < F; f++) { o[0][f] = oa[f]; o[1][f] = ob[f]; }
  // 1 reliefs
  for (let m = 0; m < 2; m++) for (let f = 0; f < F; f++) if (o[m][f] >= RELIEF) {
    const r = RS[m] + o[m][f] - RELIEF, a = s[FR[m] + f];
    if (s[r] >= 0) { if (ev) ev.push({ t: 'relief', m, f, out: a, in: s[r] }); s[FR[m] + f] = s[r]; s[r] = a; }
    o[m][f] = FIGHT;
  }
  // 2 giving ground (surrounded units can't)
  const moved = [0, 0, 0, 0, 0];
  for (let m = 0; m < 2; m++) for (let f = 0; f < F; f++) if (o[m][f] === GIVE) {
    const sg = m ? -1 : 1;
    if (s[FR[m] + f] < 0 || s[FR[1 - m] + f] < 0 || surrounded(b, s0, m, f) || sg * s0[POS + f] <= -EDGE) o[m][f] = FIGHT;
  }
  for (let f = 0; f < F; f++) {
    const ga = o[0][f] === GIVE, gb = o[1][f] === GIVE;
    if (ga && gb) { moved[f] = 1; continue; }
    if (ga || gb) {
      const m = ga ? 0 : 1, sg = ga ? -1 : 1;
      let k = o[1 - m][f] === CHARGE ? 2 : 1;
      let p = s[POS + f] + sg * k; if (p > EDGE) p = EDGE; if (p < -EDGE) p = -EDGE;
      if (ev) ev.push({ t: 'give', m, f, k: Math.abs(p - s[POS + f]), chased: k === 2 });
      s[POS + f] = p; moved[f] = 1;
    }
  }
  // 3 blows, on the line as it now stands
  const dm = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; // dm[m][f] = damage dealt BY m in f
  const fls = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
  for (let f = 0; f < F; f++) if (s[FR[0] + f] >= 0 && s[FR[1] + f] >= 0) for (let m = 0; m < 2; m++) fls[m][f] = flanks(b, s, m, f);
  for (let f = 0; f < F; f++) {
    const a = s[FR[0] + f], c = s[FR[1] + f];
    if (a < 0 || c < 0) continue;
    if (moved[f] && o[0][f] === GIVE && o[1][f] === GIVE) continue;
    const ua = b.units[0][a], uc = b.units[1][c], ha = HP + a, hc = HP + MAXU + c;
    let da = blow(b, s, 0, f, o[0][f], o[1][f], fls[0][f]), dc = blow(b, s, 1, f, o[1][f], o[0][f], fls[1][f]);
    let fs = 0;
    if (ua.first && !uc.first && da >= s[hc]) { if (dc) fs = 1; dc = 0; }
    else if (uc.first && !ua.first && dc >= s[ha]) { if (da) fs = 2; da = 0; }
    dm[0][f] = da; dm[1][f] = dc;
    s[hc] = Math.max(0, s[hc] - da); s[ha] = Math.max(0, s[ha] - dc);
    if (ev) ev.push({ t: 'clash', f, da, dc, oa: o[0][f], ob: o[1][f], fa: fls[0][f], fb: fls[1][f], a, c, fs });
  }
  // 4 pushes
  for (let f = 0; f < F; f++) {
    const a = s[FR[0] + f], c = s[FR[1] + f];
    if (a < 0 && c < 0) continue;
    let p = s[POS + f];
    if (a < 0) p--; else if (c < 0) p++;
    else if (!moved[f]) {
      const d = dm[0][f] - dm[1][f];
      if (d > 0) { if (!(o[1][f] === BRACE || b.units[1][c].steady) || s[HP + MAXU + c] <= 0) p++; }
      else if (d < 0) { if (!(o[0][f] === BRACE || b.units[0][a].steady) || s[HP + a] <= 0) p--; }
    }
    if (p > EDGE) p = EDGE; if (p < -EDGE) p = -EDGE;
    if (p !== s[POS + f]) { if (ev) ev.push({ t: 'push', f, from: s[POS + f], to: p }); s[POS + f] = p; }
  }
  // 5 deaths, reserves step up, resolve
  const loss = [0, 0];
  for (let m = 0; m < 2; m++) for (let f = 0; f < F; f++) {
    const i = s[FR[m] + f]; if (i < 0 || s[HP + m * MAXU + i] > 0) continue;
    const u = b.units[m][i];
    loss[m] += T.deathCost + (u.heart || 0);
    s[FR[m] + f] = -1;
    if (ev) ev.push({ t: 'dead', m, f, i });
    if (u.tramp) for (const j of [f - 1, f + 1]) if (j >= 0 && j < F && s[FR[m] + j] >= 0 && s[HP + m * MAXU + s[FR[m] + j]] > 0) {
      const h = HP + m * MAXU + s[FR[m] + j]; const k = Math.min(2, s[h] - 1); s[h] -= k;
      if (ev && k) ev.push({ t: 'trample', m, f: j, k });
    }
  }
  for (let m = 0; m < 2; m++) for (let f = 0; f < F; f++) if (s[FR[m] + f] < 0) {
    for (let r = 0; r < NRES; r++) { const i = s[RS[m] + r]; if (i >= 0) { s[FR[m] + f] = i; s[RS[m] + r] = -1; if (ev) ev.push({ t: 'fill', m, f, i }); break; } }
  }
  for (let m = 0; m < 2; m++) { // keep reserves packed
    let w = 0; for (let r = 0; r < NRES; r++) { const i = s[RS[m] + r]; if (i >= 0) { s[RS[m] + r] = -1; s[RS[m] + w++] = i; } }
  }
  for (let f = 0; f < F; f++) {
    if (s[POS + f] === -EDGE) { loss[0] += T.edgeCost; if (ev) ev.push({ t: 'edge', m: 0, f }); }
    if (s[POS + f] === EDGE) { loss[1] += T.edgeCost; if (ev) ev.push({ t: 'edge', m: 1, f }); }
  }
  for (let m = 0; m < 2; m++) s[RV + m] = Math.max(0, s[RV + m] - loss[m]);
  s[RD]++;
  const da = s[RV] <= 0 || !anyFront(s, 0), db = s[RV + 1] <= 0 || !anyFront(s, 1);
  if (da && db) s[OV] = 3; else if (db) s[OV] = 1; else if (da) s[OV] = 2;
  else if (s[RD] >= ROUNDS) s[OV] = s[RV] > s[RV + 1] ? 1 : s[RV] < s[RV + 1] ? 2 : 3;
  if (ev) ev.push({ t: 'end', loss });
  return s;
}
function anyFront(s, m) { for (let f = 0; f < F; f++) if (s[FR[m] + f] >= 0) return true; return false; }

const ords = (b, s, m) => b.orders[m] + (s[RD] === 0 && b.r0 ? b.r0[m] : 0);
/* all legal order sets for one side */
function actions(b, s, m) {
  const k = ords(b, s, m), free = b.freeRelief ? b.freeRelief[m] : 0, sg = m ? -1 : 1;
  const opt = [];
  const nr = []; for (let r = 0; r < NRES; r++) if (s[RS[m] + r] >= 0) nr.push(r);
  for (let f = 0; f < F; f++) {
    const L = [0];
    if (s[FR[m] + f] >= 0 && s[FR[1 - m] + f] >= 0) {
      const sur = surrounded(b, s, m, f);
      L.push(CHARGE, BRACE);
      if (!sur && sg * s[POS + f] > -EDGE) L.push(GIVE);
      if (!sur) for (const r of nr) L.push(RELIEF + r);
    }
    opt.push(L);
  }
  const out = [], cur = [0, 0, 0, 0, 0];
  (function rec(f, left, fr, used) {
    if (f === F) { out.push(Int8Array.from(cur)); return; }
    for (const x of opt[f]) {
      if (x === 0) { cur[f] = 0; rec(f + 1, left, fr, used); continue; }
      if (x >= RELIEF) {
        if (used & (1 << x)) continue;
        cur[f] = x;
        if (fr > 0) rec(f + 1, left, fr - 1, used | (1 << x)); else if (left > 0) rec(f + 1, left - 1, fr, used | (1 << x));
      } else if (left > 0) { cur[f] = x; rec(f + 1, left - 1, fr, used); }
    }
    cur[f] = 0;
  })(0, k, free, 0);
  return out;
}

const E = { ords, F, EDGE, FIGHT, CHARGE, BRACE, GIVE, RELIEF, MAXU, NRES, ROUNDS, POS, FR, RS, HP, RV, RD, OV, SIZE, T, setup, step, actions, blow, flanks, surrounded, flankFrom };
if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.AE = E;
})(typeof self !== 'undefined' ? self : this);
