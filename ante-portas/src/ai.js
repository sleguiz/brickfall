/* Ante Portas: the rival. Both sides order in secret, so there is no single best move:
   it solves each round as a game (double oracle + regret matching) and draws from the mix it finds. */
(function (root) {
'use strict';
const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.AE;
const { F, EDGE, POS, FR, RS, HP, RV, RD, OV, MAXU, NRES, FIGHT, CHARGE, BRACE, GIVE, RELIEF } = E;

/* ---------- features and value net ---------- */
const PF = 25, NG = 14, NIN = F * PF + NG;
function feats(b, s, x) {
  x.fill(0);
  const U0 = b.units[0], U1 = b.units[1];
  for (let f = 0; f < F; f++) {
    const o = f * PF, a = s[FR[0] + f], c = s[FR[1] + f], p = s[POS + f];
    x[o] = p / 3;
    x[o + 1] = f > 0 ? (s[POS + f - 1] - p) / 3 : 0; x[o + 2] = f < F - 1 ? (s[POS + f + 1] - p) / 3 : 0;
    const t = b.ter[f]; x[o + 3] = t === 3 ? 1 : t === 4 ? -1 : 0; x[o + 4] = t === 1 ? 1 : 0;
    if (a >= 0) { const u = U0[a], h = s[HP + a];
      x[o + 5] = h / 8; x[o + 6] = u.atk / 3; x[o + 7] = u.chg / 3; x[o + 8] = (u.flk - 1); x[o + 9] = (u.kite ? 0.5 : 0) + (u.first ? 0.5 : 0); x[o + 10] = (u.light ? 1 : 0); x[o + 11] = (u.steady ? 1 : 0) + (u.brc || 0) * 0.5; x[o + 12] = u.horse ? 1 : 0;
    } else x[o + 13] = 1;
    if (c >= 0) { const u = U1[c], h = s[HP + MAXU + c];
      x[o + 14] = h / 8; x[o + 15] = u.atk / 3; x[o + 16] = u.chg / 3; x[o + 17] = (u.flk - 1); x[o + 18] = (u.kite ? 0.5 : 0) + (u.first ? 0.5 : 0); x[o + 19] = (u.light ? 1 : 0); x[o + 20] = (u.steady ? 1 : 0) + (u.brc || 0) * 0.5; x[o + 21] = u.horse ? 1 : 0;
    } else x[o + 22] = 1;
    if (a >= 0 && c >= 0) {
      const f0 = E.flanks(b, s, 0, f), f1 = E.flanks(b, s, 1, f);
      const d0 = E.blow(b, s, 0, f, 0, 0, f0), d1 = E.blow(b, s, 1, f, 0, 0, f1);
      x[o + 23] = (d0 - d1) / 4;
      x[o + 24] = d0 / Math.max(1, s[HP + MAXU + c]) - d1 / Math.max(1, s[HP + a]);
      if (x[o + 24] > 1.5) x[o + 24] = 1.5; if (x[o + 24] < -1.5) x[o + 24] = -1.5;
    }
  }
  const g = F * PF; let i = g;
  for (let m = 0; m < 2; m++) {
    let n = 0, h = 0, at = 0;
    for (let r = 0; r < NRES; r++) { const k = s[RS[m] + r]; if (k >= 0) { n++; h += s[HP + m * MAXU + k]; at += b.units[m][k].atk * s[HP + m * MAXU + k]; } }
    x[i++] = n / 2; x[i++] = h / 14; x[i++] = at / 30; x[i++] = s[RV + m] / 8; x[i++] = s[RV + m] <= 2 ? 1 : s[RV + m] <= 4 ? 0.5 : 0; x[i++] = E.ords(b, s, m) / 2 + (b.freeRelief && b.freeRelief[m] ? 0.25 : 0);
  }
  x[i++] = s[RD] / 10; x[i++] = (s[RV] - s[RV + 1]) / 8;
  return x;
}
let NET = null; // {h1, h2, w:Float32Array...}
const buf = new Float32Array(NIN), H1 = new Float32Array(128), H2 = new Float32Array(64);
function forward(net, x) {
  const n1 = net.n1, n2 = net.n2, w1 = net.w1, w2 = net.w2, w3 = net.w3, b1 = net.b1, b2 = net.b2;
  for (let j = 0; j < n1; j++) H1[j] = b1[j];
  for (let i = 0; i < NIN; i++) { const v = x[i]; if (v === 0) continue; const o = i * n1; for (let j = 0; j < n1; j++) H1[j] += v * w1[o + j]; }
  let out = net.b3[0];
  for (let k = 0; k < n2; k++) { let t = b2[k]; const o = k * n1; for (let j = 0; j < n1; j++) { const h = H1[j]; if (h > 0) t += h * w2[o + j]; } H2[k] = t; if (t > 0) out += t * w3[k]; }
  return Math.tanh(out);
}
const uval = u => (u.atk * 2 + u.chg + u.flk + (u.brc || 0) + (u.kite ? 1 : 0) + (u.light ? 1 : 0) + (u.steady ? 1 : 0));
function material(b, s, m) { let t = 0; const L = b.units[m]; for (let i = 0; i < L.length; i++) t += uval(L[i]) * s[HP + m * MAXU + i] / 8; return t; }
function total(b, m) { let t = 0; for (const u of b.units[m]) t += uval(u) * u.hp / 8; return t; }
function outcome(b, s) { // for side 0; winning matters most, men saved and killed a little
  const o = s[OV], w = o === 1 ? 1 : o === 2 ? -1 : 0;
  if (!b._t) b._t = [total(b, 0), total(b, 1)];
  const md = material(b, s, 0) / b._t[0] - material(b, s, 1) / b._t[1];
  return 0.8 * w + 0.2 * Math.max(-1, Math.min(1, md));
}
function heur(b, s) {
  let v = (material(b, s, 0) - material(b, s, 1)) * 0.05 + (s[RV] - s[RV + 1]) * 0.09;
  for (let f = 0; f < F; f++) {
    v += s[POS + f] * 0.03;
    const a = s[FR[0] + f], c = s[FR[1] + f];
    if (a >= 0 && c >= 0) v += ((E.flanks(b, s, 0, f) % 100) - (E.flanks(b, s, 1, f) % 100)) * 0.05;
    else if (a >= 0) v += 0.12; else if (c >= 0) v -= 0.12;
  }
  return Math.tanh(v);
}
function value(b, s) { // value for side 0, -1..1
  if (s[OV]) return outcome(b, s);
  return NET ? forward(NET, feats(b, s, buf)) : heur(b, s);
}

/* ---------- solving one round ---------- */
function mk(rng) { return rng || Math.random; }
/* list single orders legal for side m, as [file, code] */
function singles(b, s, m) {
  const out = [], sg = m ? -1 : 1;
  for (let f = 0; f < F; f++) {
    if (s[FR[m] + f] < 0 || s[FR[1 - m] + f] < 0) continue;
    const sur = E.surrounded(b, s, m, f);
    out.push([f, CHARGE], [f, BRACE]);
    if (!sur) { if (sg * s[POS + f] > -EDGE) out.push([f, GIVE]); for (let r = 0; r < NRES; r++) if (s[RS[m] + r] >= 0) out.push([f, RELIEF + r]); }
  }
  return out;
}
const keyOf = a => a[0] + 9 * (a[1] + 9 * (a[2] + 9 * (a[3] + 9 * a[4])));
/* best response of side m to a mix {A:[actions], p:[...]} by building up from the best single orders */
function bestResponse(b, s, m, mix, val, width) {
  const sg = m ? -1 : 1, K = E.ords(b, s, m), fr = b.freeRelief ? b.freeRelief[m] : 0;
  const sup = []; for (let i = 0; i < mix.A.length; i++) if (mix.p[i] > 0.015) sup.push(i);
  const ev = a => { let t = 0, w = 0; for (const i of sup) { const s2 = m ? E.step(b, s, mix.A[i], a) : E.step(b, s, a, mix.A[i]); t += mix.p[i] * val(b, s2); w += mix.p[i]; } return sg * t / w; };
  const zero = new Int8Array(F); let best = zero, bv = ev(zero);
  const S = singles(b, s, m).map(([f, c]) => { const a = new Int8Array(F); a[f] = c; const v = ev(a); if (v > bv) { bv = v; best = a; } return { f, c, a, v }; });
  S.sort((x, y) => y.v - x.v);
  const top = S.slice(0, width);
  let beam = top.map(x => ({ a: x.a, n: x.c >= RELIEF ? 0 : 1, r: x.c >= RELIEF ? 1 : 0, v: x.v }));
  const seen = new Set();
  for (let d = 2; d <= K + (fr ? 1 : 0); d++) {
    const nx = [];
    for (const q of beam) for (const x of top) {
      if (q.a[x.f]) continue;
      const rel = x.c >= RELIEF; let n = q.n + (rel ? 0 : 1), r = q.r + (rel ? 1 : 0);
      if (n + Math.max(0, r - fr) > K) continue;
      if (rel && q.a.includes(x.c)) continue;
      const a = q.a.slice(); a[x.f] = x.c; const k = keyOf(a); if (seen.has(k)) continue; seen.add(k);
      const v = ev(a); nx.push({ a, n, r, v }); if (v > bv) { bv = v; best = a; }
    }
    nx.sort((x, y) => y.v - x.v); beam = nx.slice(0, width);
  }
  return { a: best, v: bv };
}
function rm(M, n, k, iters, fix, w) { // regret matching+ on an n x k zero-sum matrix; the column player may be pinned to a model mix with weight w
  const ra = new Float64Array(n), rb = new Float64Array(k), sa = new Float64Array(n), sb = new Float64Array(k), pa = new Float64Array(n), pb = new Float64Array(k);
  const norm = (r, p, n) => { let t = 0; for (let i = 0; i < n; i++) t += r[i]; for (let i = 0; i < n; i++) p[i] = t > 0 ? r[i] / t : 1 / n; };
  const ua = new Float64Array(n), ub = new Float64Array(k);
  for (let it = 1; it <= iters; it++) {
    norm(ra, pa, n); norm(rb, pb, k);
    let v = 0;
    for (let i = 0; i < n; i++) { let t = 0; for (let j = 0; j < k; j++) t += M[i * k + j] * (fix ? (1 - w) * pb[j] + w * fix[j] : pb[j]); ua[i] = t; v += pa[i] * t; }
    for (let i = 0; i < n; i++) { ra[i] = Math.max(0, ra[i] + ua[i] - v); sa[i] += it * pa[i]; }
    v = 0;
    for (let j = 0; j < k; j++) { let t = 0; for (let i = 0; i < n; i++) t -= M[i * k + j] * pa[i]; ub[j] = t; v += pb[j] * t; }
    for (let j = 0; j < k; j++) { rb[j] = Math.max(0, rb[j] + ub[j] - v); sb[j] += it * pb[j]; }
  }
  const nn = (x) => { let t = 0; for (const v of x) t += v; return Array.from(x, v => v / t); };
  return { a: nn(sa), b: nn(sb) };
}
/* opt: {iters, width, model:{A,p}, w, me, val}  ; side `me` faces the model */
function solve(b, s, opt) {
  const val = opt.val || value, me = opt.me || 0, W = opt.width || 7;
  const A = [new Int8Array(F)], B = [new Int8Array(F)], ka = new Set([0]), kb = new Set([0]);
  const model = opt.model && opt.w > 0 ? opt.model : null;
  let fixIdx = null;
  if (model) { const X = me ? A : B, kx = me ? ka : kb; fixIdx = model.A.map(a => { const k = keyOf(a); if (kx.has(k)) return X.findIndex(z => keyOf(z) === k); kx.add(k); X.push(a); return X.length - 1; }); }
  const M = new Map(); let res = { a: A.map(() => 1 / A.length), b: B.map(() => 1 / B.length) };
  const cell = (i, j) => { const k = i * 1000 + j; let v = M.get(k); if (v === undefined) { v = val(b, E.step(b, s, A[i], B[j])); M.set(k, v); } return v; };
  const eff = p => { if (!model) return p; const q = p.map(x => x * (1 - opt.w)); fixIdx.forEach((i, z) => q[i] += opt.w * model.p[z]); return q; };
  for (let it = 0; it < (opt.iters || 8); it++) {
    if (it || model) {
      const n = A.length, k = B.length;
      let fix = null; if (model) { fix = new Float64Array(me ? n : k); fixIdx.forEach((i, z) => fix[i] += model.p[z]); }
      if (me && model) { // transpose so the modelled side is the column player
        const mt = new Float64Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) mt[j * n + i] = -cell(i, j);
        const r = rm(mt, k, n, 160, fix, opt.w); res = { a: r.b, b: r.a };
      } else { const mt = new Float64Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) mt[i * k + j] = cell(i, j); const r = rm(mt, n, k, 160, fix, opt.w || 0); res = r; }
    }
    if (it === (opt.iters || 8) - 1) break;
    const mb = { A: B, p: me === 0 ? eff(res.b) : res.b }, ma = { A, p: me === 1 ? eff(res.a) : res.a };
    const x = bestResponse(b, s, 0, mb, val, W), y = bestResponse(b, s, 1, ma, val, W);
    let add = 0;
    const kx = keyOf(x.a), ky = keyOf(y.a);
    if (!ka.has(kx)) { ka.add(kx); A.push(x.a); res.a.push(0); add++; }
    if (!kb.has(ky)) { kb.add(ky); B.push(y.a); res.b.push(0); add++; }
    if (!add) break;
  }
  if (opt.deep) { // look a round further: solve what follows each likely pair of orders, then settle the mix again
    const ia = [], ib = []; res.a.forEach((p, i) => { if (p > 0.01) ia.push(i); }); res.b.forEach((p, i) => { if (p > 0.01) ib.push(i); });
    if (model) fixIdx.forEach(i => { const L = me ? ia : ib; if (!L.includes(i)) L.push(i); });
    [[ia, A], [ib, B]].forEach(([L, X]) => { for (let i = X.length - 1; i >= 0 && L.length < 7; i--) if (!L.includes(i)) L.push(i); });
    const n = ia.length, k = ib.length, mt = new Float64Array(n * k);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const s2 = E.step(b, s, A[ia[i]], B[ib[j]]); mt[i * k + j] = s2[OV] ? outcome(b, s2) : solve(b, s2, { iters: 4, width: 4 }).v; }
    let r;
    if (model) { const fix = new Float64Array(me ? n : k); fixIdx.forEach((i, z) => fix[(me ? ia : ib).indexOf(i)] += model.p[z]);
      if (me) { const tr = new Float64Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) tr[j * n + i] = -mt[i * k + j]; const q = rm(tr, k, n, 200, fix, opt.w); r = { a: q.b, b: q.a }; } else r = rm(mt, n, k, 200, fix, opt.w);
    } else r = rm(mt, n, k, 200, null, 0);
    let v = 0; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) v += r.a[i] * r.b[j] * mt[i * k + j];
    return { A: ia.map(i => A[i]), B: ib.map(i => B[i]), pa: r.a, pb: r.b, v };
  }
  let v = 0; for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (res.a[i] > 0.002 && res.b[j] > 0.002) v += res.a[i] * res.b[j] * cell(i, j);
  return { A, B, pa: res.a.slice(0, A.length), pb: res.b.slice(0, B.length), v };
}
function draw(A, p, rnd, sharp) {
  let q = p.map(x => x < 0.03 ? 0 : Math.pow(x, sharp || 1)), t = 0; for (const x of q) t += x;
  let r = rnd() * t; for (let i = 0; i < q.length; i++) { r -= q[i]; if (r <= 0 && q[i] > 0) return A[i]; } return A[p.indexOf(Math.max(...p))];
}

/* ---------- habits: what it has learned about how you order ---------- */
const NCTX = 24;
function ctxOf(b, s, m, f) {
  const sg = m ? -1 : 1, i = s[FR[m] + f], c = s[FR[1 - m] + f];
  if (i < 0 || c < 0) return -1;
  const wing = f === 0 || f === F - 1 ? 1 : 0, low = s[HP + m * MAXU + i] * 2 <= b.units[m][i].hpMax ? 1 : 0;
  const d = E.blow(b, s, m, f, 0, 0) - E.blow(b, s, 1 - m, f, 0, 0), pw = d > 0 ? 2 : d < 0 ? 0 : 1;
  const p = sg * s[POS + f] < 0 ? 1 : 0;
  return wing * 12 + low * 6 + pw * 2 + p;
}
const newHabits = () => ({ n: 0, c: Array.from({ length: NCTX }, () => [0, 0, 0, 0, 0]), g: [0, 0, 0, 0, 0] });
function learn(h, b, s, m, act) {
  for (let f = 0; f < F; f++) { const c = ctxOf(b, s, m, f); if (c < 0) continue; const o = Math.min(act[f], 4); for (let k = 0; k < 5; k++) h.c[c][k] *= 0.97; h.c[c][o] += 1; h.g[o] += 1; }
  h.n++;
}
/* a mix of likely order sets for side m, from habits */
function habitModel(h, b, s, m, rnd, nS) {
  const gt = h.g.reduce((a, x) => a + x, 0) + 5, base = h.g.map(x => (x + 1) / gt);
  const S = singles(b, s, m), W = {};
  const wt = S.map(([f, o]) => { const c = h.c[ctxOf(b, s, m, f)], t = c.reduce((a, x) => a + x, 0); const k = Math.min(o, 4), nr = k === 4 ? Math.max(1, S.filter(z => z[0] === f && z[1] >= 4).length) : 1; const p = q => (c[q] + 4 * base[q]) / (t + 4); return p(k) / nr / Math.max(0.05, p(0)); });
  const map = new Map(); const K = E.ords(b, s, m);
  for (let i = 0; i < nS; i++) {
    const a = new Int8Array(F); let left = K; const w = wt.slice(); const avail = S.slice();
    while (left > 0) {
      let t = 0; for (let j = 0; j < w.length; j++) if (!a[S[j][0]] && !(S[j][1] >= 4 && a.includes(S[j][1]))) t += w[j]; if (t <= 0) break;
      let r = rnd() * t, pick = -1; for (let j = 0; j < w.length; j++) if (!a[S[j][0]] && !(S[j][1] >= 4 && a.includes(S[j][1]))) { r -= w[j]; if (r <= 0) { pick = j; break; } }
      if (pick < 0) break; a[S[pick][0]] = S[pick][1]; left--;
    }
    const k = keyOf(a); const e = map.get(k); if (e) e.n++; else map.set(k, { a, n: 1 });
  }
  const L = [...map.values()].sort((x, y) => y.n - x.n).slice(0, 10); const t = L.reduce((q, x) => q + x.n, 0);
  return { A: L.map(x => x.a), p: L.map(x => x.n / t) };
}

/* ---------- strength levels ---------- */
/* 0 Tribune: fuzzy, sees poorly. 1 Praetor: sound but plain. 2 Consul: solves the round. 3 Consul who studies you. */
const LV = [
  { n: 'Tribune', iters: 3, width: 4, noise: 0.22, slip: 0.25, w: 0 },
  { n: 'Praetor', iters: 5, width: 6, noise: 0.08, slip: 0, w: 0 },
  { n: 'Consul', iters: 9, width: 8, noise: 0, slip: 0, w: 0 },
  { n: 'Proconsul', iters: 10, width: 9, noise: 0, slip: 0, w: 0.4, deep: 1 },
];
function choose(b, s, m, lv, rnd, habits) {
  const L = LV[lv];
  let val = value;
  if (L.noise) { const seed = Math.floor(rnd() * 1e9); val = (b2, x) => { let h = seed; for (let i = 0; i < SIZEH; i++) h = Math.imul(h ^ x[i], 16777619); h ^= h >>> 13; return value(b2, x) + (((h >>> 0) % 1000) / 1000 - 0.5) * 2 * L.noise; }; }
  if (L.slip && rnd() < L.slip) { const S = singles(b, s, m); const a = new Int8Array(F); if (S.length) { const z = S[Math.floor(rnd() * S.length)]; a[z[0]] = z[1]; } return { a, v: 0 }; }
  let model = null, w = 0;
  if (lv > 1 && habits && habits.n >= 4) { model = habitModel(habits, b, s, 1 - m, rnd, 160); w = (L.w || 0.2) * Math.min(1, habits.n / 40); }
  const r = solve(b, s, { iters: L.iters, width: L.width, val, model, w, me: m, deep: L.deep });
  return { a: m ? draw(r.B, r.pb, rnd) : draw(r.A, r.pa, rnd), v: r.v, r };
}
const SIZEH = 43;

/* ---------- drawing up the line ---------- */
function randDep(n, rnd) { const L = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return toDep(L); }
function toDep(L) { return { front: [0, 1, 2, 3, 4].map(f => L[f] == null ? -1 : L[f]), res: L.slice(5) }; }
/* b, side m, foes: list of deployments it expects from the other side. Hill climb over orderings. */
function deploy(b, m, lv, rnd, guess) {
  const n = b.units[m].length, k = b.units[1 - m].length, sg = m ? -1 : 1;
  const nf = [2, 6, 10, 12][lv], tries = [2, 5, 8, 10][lv];
  const foes = (guess || []).slice(0, 6); while (foes.length < nf) foes.push(randDep(k, rnd));
  const sc = L => { const d = toDep(L); let t = 0; for (const e of foes) t += value(b, m ? E.setup(b, e, d) : E.setup(b, d, e)); return sg * t / foes.length; };
  const found = [];
  for (let t = 0; t < tries; t++) {
    let L = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    while (L.length < 5) L.push(null);
    let v = sc(L), go = true;
    while (go) { go = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const M = L.slice(); [M[i], M[j]] = [M[j], M[i]]; const w = sc(M); if (w > v + 1e-6) { v = w; L = M; go = true; } } if (lv === 0) break; }
    found.push({ L, v });
  }
  found.sort((x, y) => y.v - x.v);
  const pick = found[Math.floor(rnd() * Math.min(found.length, 3))]; // don't always line up the same way
  const d = toDep(pick.L); d.res = d.res.filter(x => x != null); return d;
}

const A = { NIN, PF, NG, feats, forward, value, heur, outcome, solve, choose, deploy, randDep, toDep, newHabits, learn, habitModel, ctxOf, LV, uval, material, total, singles, setNet(n) { NET = n; }, getNet() { return NET; } };
if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.AI = A;
})(typeof self !== 'undefined' ? self : this);
