/* Ante Portas: screens */
(function () {
'use strict';
const E = AE, X = AU, C = AC, G = AG, { U, TR } = X;
const $ = id => document.getElementById(id), esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FN = ['Left wing', 'Left', 'Centre', 'Right', 'Right wing'], TN = ['Open', 'Woods', 'Stream', 'Your slope', 'Their slope'];
const TD = ['', 'Woods: charges get no bonus, and nobody can be flanked.', 'Stream: whoever charges here loses 1 more man.', 'Your slope: you kill 1 more here.', 'Their slope: Rome kills 1 more here.'];
const ON = ['Fight', 'Charge', 'Brace', 'Give ground', 'Relieve'];

/* ---------- saving: this phone first, then the account ---------- */
const KEY = 'ante.v1';
const newProf = () => ({ v: 1, ts: 0, open: { hannibal: 1, pyrrhus: 0, spartacus: 0 }, tier: { hannibal: 1, pyrrhus: 1, spartacus: 1 }, wins: {}, runs: 0, best: {}, daily: {}, habits: AI.newHabits(), rec: [], fast: 0, sound: 0, help: 0, cmd: 'hannibal', tips: 0 });
let P = newProf(), run = null, day = null, slot = 'run';
const cur = () => slot === 'day' ? day : run;
let cloud = null, cloudBusy = false, cloudDirty = false, saveT = 0, loadedCloud = false;
const pack = () => ({ v: 1, ts: P.ts, prof: P, run, day });
function save(now) {
  P.ts = Date.now(); touched = true;
  try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) {}
  cloudDirty = true; clearTimeout(saveT); saveT = setTimeout(pushCloud, now ? 50 : 1500);
}
async function pushCloud() {
  if (!cloud || !loadedCloud || cloudBusy || !cloudDirty) return; cloudBusy = true; cloudDirty = false;
  try { await cloud.set({ j: JSON.stringify(pack()), ts: P.ts }); } catch (e) { cloudDirty = true; }
  cloudBusy = false; if (cloudDirty) { clearTimeout(saveT); saveT = setTimeout(pushCloud, 6000); }
}
function adopt(d) { if (!d || !d.prof) return; P = Object.assign(newProf(), d.prof); run = d.run || null; day = d.day || null; C.mend(run); }
function loadLocal() { try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch (e) {} }
/* a save from another device arrived after play began here: keep the best of both, and the march in hand */
function merge(o) {
  const q = o.prof; if (!q) return;
  for (const k of ['hannibal', 'pyrrhus', 'spartacus']) { P.open[k] = P.open[k] || q.open[k] ? 1 : 0; P.tier[k] = Math.max(P.tier[k], q.tier[k] || 1); if (q.wins[k]) P.wins[k] = Math.max(P.wins[k] || 0, q.wins[k]); const a = P.best[k], b = q.best[k]; if (b && (!a || (b.tier || 0) > (a.tier || 0) || b.far > a.far)) P.best[k] = { tier: Math.max((a && a.tier) || 0, b.tier || 0) || undefined, far: Math.max((a && a.far) || 0, b.far) }; }
  for (const k in q.daily) if (!P.daily[k] || !P.daily[k].won) P.daily[k] = q.daily[k];
  P.runs = Math.max(P.runs, q.runs || 0); P.help = P.help || q.help; P.tips = Math.max(P.tips, q.tips || 0); if (q.habits && q.habits.n > P.habits.n) P.habits = q.habits;
  const seen = new Set(P.rec.map(r => r.t)); P.rec = q.rec.filter(r => !seen.has(r.t)).concat(P.rec).sort((a, b) => a.t - b.t).slice(-80); if (!run && o.run) { run = o.run; C.mend(run); } save();
}
let linking = false, bootTs = 0, touched = false; const gate = [];
const settled = f => { if (!linking) return f(); toast('Looking for your saved march'); gate.length = 0; gate.push(f); };
async function linkCloud() {
  const done = () => { linking = false; gate.splice(0).forEach(f => f()); };
  if (linking) setTimeout(done, 8000);
  try {
    const db = await window.claude?.use?.('db'), us = await window.claude?.use?.('user'); if (!db || !us) return;
    const id = await us.id(); if (!id) return;
    const ref = db.collection('data/users/' + id).doc('save'); const s = await ref.get();
    if (!s.exists && s.metadata && s.metadata.fromCache) return;
    if (s.exists) { const d = s.data(), o = JSON.parse(d.j); if (d.ts > bootTs && !touched) adopt(o); else merge(o); if (screen === 'title') showTitle(); }
    cloud = ref; loadedCloud = true; if (cloudDirty || !s.exists || (s.data().ts || 0) < P.ts) { cloudDirty = true; pushCloud(); }
  } catch (e) {} finally { done(); }
}
addEventListener('visibilitychange', () => { if (document.hidden && P.ts) { try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) {} pushCloud(); } });

/* ---------- the rival thinks in a worker ---------- */
let W = null, wid = 0; const wcb = {};
function boot() {
  const net = JSON.parse($('net').textContent); for (const k of ['w1', 'w2', 'w3', 'b1', 'b2', 'b3']) net[k] = Float32Array.from(net[k]); AI.setNet(net);
  try {
    const src = ['engine', 'units', 'ai'].map(i => $('s-' + i).textContent).join('\n') + `
      onmessage = e => { const d = e.data; if (d.net) { AI.setNet(d.net); return; } let t = d.seed >>> 0; const r = () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), t | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
        try { const o = AI.choose(d.b, Int8Array.from(d.s), 1, d.lv, r, d.h); postMessage({ id: d.id, a: Array.from(o.a) }); } catch (x) { postMessage({ id: d.id, err: String(x) }); } };`;
    W = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    W.onmessage = e => { const f = wcb[e.data.id]; delete wcb[e.data.id]; if (f) f(e.data); };
    W.onerror = () => { W = null; Object.values(wcb).forEach(f => f({ err: 1 })); };
    W.postMessage({ net });
  } catch (e) { W = null; }
}
function think(b, s, lv, seed, h) {
  return new Promise(res => {
    const here = () => { let t = seed; const o = AI.choose(b, Int8Array.from(s), 1, lv, () => { const q = { rs: t }; const v = C.rnd(q); t = q.rs; return v; }, h); res(Array.from(o.a)); };
    if (!W) { setTimeout(here, 20); return; }
    const id = ++wid; let done = false; wcb[id] = d => { if (done) return; done = true; if (d.err) here(); else res(d.a); }; W.postMessage({ id, b, s: Array.from(s), lv, seed, h });
    setTimeout(() => { if (!done) { done = true; here(); } }, 15000);
  });
}

/* ---------- sound ---------- */
let AC2 = null;
function snd(k) {
  if (!P.sound) return;
  try {
    AC2 = AC2 || new (window.AudioContext || window.webkitAudioContext)(); const t = AC2.currentTime, g = AC2.createGain(); g.connect(AC2.destination);
    if (k === 'hit' || k === 'dead') { const n = AC2.createBuffer(1, 4000, 22050), d = n.getChannelData(0); for (let i = 0; i < 4000; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / 4000, 3); const s = AC2.createBufferSource(); s.buffer = n; const f = AC2.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = k === 'dead' ? 380 : 900; s.connect(f); f.connect(g); g.gain.value = k === 'dead' ? 0.6 : 0.3; s.start(t); }
    else { const o = AC2.createOscillator(); o.type = 'sawtooth'; const f = AC2.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; o.connect(f); f.connect(g); const n = k === 'win' ? [220, 277, 330, 440] : k === 'lose' ? [220, 196, 165] : [165, 220]; n.forEach((v, i) => o.frequency.setValueAtTime(v, t + i * 0.16)); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.05); g.gain.linearRampToValueAtTime(0.001, t + n.length * 0.16 + 0.3); o.start(t); o.stop(t + n.length * 0.16 + 0.35); }
  } catch (e) {}
}

/* ---------- shared bits ---------- */
let screen = 'title', toastT = 0;
let swapAt = -999;
addEventListener('click', e => { if (e.isTrusted && performance.now() - swapAt < 330) { e.stopPropagation(); e.preventDefault(); } }, true); // a double tap must not choose twice
function show(id) { if (id !== screen) swapAt = performance.now(); screen = id; if (id !== 'title') $('title').innerHTML = ''; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); }
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2300); }
let sheetClose = null;
function sheet(html, opt) { opt = opt || {}; swapAt = performance.now(); const s = $('sheet'); s.className = 'on' + (opt.full ? ' full' : ''); s.firstElementChild.innerHTML = html; s.firstElementChild.scrollTop = 0; sheetClose = opt.close === false ? null : (opt.close || (() => {})); }
function closeSheet() { swapAt = performance.now(); $('sheet').className = ''; }
$('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' && sheetClose) { closeSheet(); sheetClose(); } });
const stars = r => r ? `<span class="st" aria-label="${C.RN[r]}">${'★'.repeat(r)}</span>` : '';
const uname = u => esc(C.unitName(u));
function traits(u) { return (u.tr || []).map(k => `<b style="display:inline;font-size:15px">${TR[k].n}:</b> ${TR[k].d[0].toLowerCase() + TR[k].d.slice(1)}`).join(' '); }
function uCard(u, o) { // u roster unit
  o = o || {}; const s = o.rome ? X.make(u) : C.applySide(cur() || { boons: [] }, X.make(u), u), t = U[u.t], hp = o.rome || o.plain ? s.hpMax : o.hp != null ? o.hp : s.hp;
  return `<${o.tag || 'div'} class="card${o.rome ? ' ro' : ''}" ${o.attr || ''}><span class="pic">${G.pic(t.art, Math.max(1, hp))}</span><span><span class="nm"><b>${o.plain ? esc(t.n) : uname(u)}</b>${stars(C.rankOf(u))}</span><span class="stt">Attack ${s.atk}${s.chg ? `, charge +${s.chg}` : ''}${s.flk > 1 ? `, flank ${s.flk}` : ''}, men ${o.plain ? s.hpMax : hp + '/' + s.hpMax}</span><span>${esc(t.d)}${u.tr && u.tr.length ? ' ' + traits(u) : ''}</span>${o.foot || ''}</span></${o.tag || 'div'}>`;
}
const typeCard = (t, x, attr, tr) => uCard({ t, tr: tr ? [tr] : [], xp: x || 0, hp: 99, no: 1 }, { plain: 1, tag: 'button', attr });
const boonCard = (k, attr) => `<button class="card tx" ${attr}><span><b>${C.BOON[k].n}</b><span>${C.BOON[k].d}</span></span></button>`;
const dateKey = d => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ---------- title ---------- */
function showTitle() {
  show('title'); const k = dateKey(), d = P.daily[k];
  const L = run && !run.shown;
  $('title').innerHTML = `<div class="art">${G.title()}</div><div class="t">${window.ANTE_HOME ? `<a class="home" href="${window.ANTE_HOME[1]}">${G.ic('back')}${window.ANTE_HOME[0]}</a>` : ''}<h1>Ante Portas</h1><p>Lead Rome's enemies to the gates of Rome.</p></div>
  <div class="m">${L ? `<button class="btn go" data-a="cont">Continue with ${C.CMD[run.cmd].n}<small>${C.CMD[run.cmd].legs[run.leg].n}</small></button>` : ''}
  <button class="btn ${L ? 'alt' : 'go'}" data-a="new">New march</button>
  <div class="two"><button class="btn alt" data-a="day">Today's field${d && d.won ? ' ✓' : ''}</button><button class="btn alt" data-a="rec">Records</button><button class="btn alt" data-a="help">Rules</button></div></div>`;
}
let pickC = 'hannibal', pickT = 1;
function showNew() {
  pickC = P.open[P.cmd] ? P.cmd : 'hannibal'; pickT = P.tier[pickC]; drawNew(); show('new');
}
const LOCK = { pyrrhus: 'Break the consul at the end of any first leg.', spartacus: 'Reach the last leg of any march.' };
function drawNew() {
  const bg = { hannibal: 'linear-gradient(#e9b65a,#c98a3a)', pyrrhus: 'linear-gradient(#5b93ae,#31647f)', spartacus: 'linear-gradient(#d2684a,#7c1c15)' };
  $('new').innerHTML = `<div class="hd"><button class="ic" data-a="title" aria-label="Back">${G.ic('back')}</button><h2>New march</h2></div><div class="scroll" style="flex:1"><div class="cm">
  ${Object.entries(C.CMD).map(([k, c]) => { const o = P.open[k]; const st = {}; c.start.forEach(t => st[t] = (st[t] || 0) + 1);
    return `<button class="cmd ${pickC === k ? 'on' : ''} ${o ? '' : 'lock'}" data-c="${k}" ${o ? '' : 'disabled'}><span class="ph" style="background:${bg[k]}"><svg viewBox="0 0 360 112" preserveAspectRatio="xMidYMax slice" color="#0b2f38" style="--s:#f7eed9">${Object.keys(st).map((t, i, a) => { const w = 340 / a.length; return `<g transform="translate(${10 + i * w} ${112 - Math.min(74, w + 8) - 4})">${G.block(U[t].art, U[t].art === 'eleph' ? 1 : st[t] * 2 + 1, w - 4, Math.min(74, w + 8))}</g>`; }).join('')}</svg></span>
    <span class="tx"><h3>${c.n}</h3><span>${c.of}, ${c.year}</span>${o ? `<span style="color:var(--bone);margin-top:4px">${c.line}</span><span style="margin-top:2px"><b style="color:var(--sun)">${C.BOON[c.boon].n}.</b> ${C.BOON[c.boon].d}</span>` : `<span style="color:var(--sun);margin-top:4px">Locked. ${LOCK[k]}</span>`}</span></button>`; }).join('')}
  <div class="tier"><button class="ic" data-t="-1" aria-label="Easier" ${pickT <= 1 ? 'disabled style="opacity:.3"' : ''}>−</button><div><b>Rome's resolve ${pickT}</b><ul>${C.TIERS.slice(pickT > 1 ? 1 : 0, pickT).slice(-3).map(t => `<li>${t}</li>`).join('')}${pickT > 4 ? `<li>and everything below it</li>` : ''}</ul></div><button class="ic" data-t="1" aria-label="Harder" ${pickT >= P.tier[pickC] ? 'disabled style="opacity:.3"' : ''}>+</button></div>
  ${P.tier[pickC] < 10 && pickT === P.tier[pickC] ? `<div style="text-align:center;color:var(--mut)">Win at ${pickT} to open ${pickT + 1}.</div>` : ''}
  </div></div><div style="padding:10px 14px" class="sab"><button class="btn go" style="width:100%" data-a="start">March on Rome</button></div>`;
}
$('new').addEventListener('click', e => {
  const c = e.target.closest('[data-c]'), t = e.target.closest('[data-t]'); const y = $('new').querySelector('.scroll')?.scrollTop;
  if (c) { pickC = c.dataset.c; pickT = P.tier[pickC]; } else if (t && !t.disabled) pickT = Math.max(1, Math.min(P.tier[pickC], pickT + +t.dataset.t)); else return;
  drawNew(); $('new').querySelector('.scroll').scrollTop = y;
});
function startRun() {
  const go = () => { P.cmd = pickC; P.runs++; run = C.start(pickC, pickT, (Math.random() * 4294967296) >>> 0); slot = 'run'; save(); closeSheet(); route(); if (!P.help) { P.help = 1; help(); } };
  if (run && !['won', 'lost'].includes(run.phase)) sheet(`<h2>Abandon this march?</h2><p>${C.CMD[run.cmd].n} is still on the road. Starting again ends that march for good.</p><button class="btn go" id="y">Start a new march</button><button class="btn alt" data-a="close">Keep marching</button>`), $('y').onclick = go;
  else go();
}

/* ---------- where are we? ---------- */
function route() {
  const R = cur(); if (!R) return showTitle();
  if (R.phase === 'line') return showLine();
  if (R.phase === 'battle') return showBattle();
  if (R.phase === 'won' || R.phase === 'lost') { if (R.shown) return showTitle(); return R.last && !R.seenEnd ? showResult() : showEnd(); }
  if (R.phase === 'after' && !R.seenRes) return showResult();
  const q = C.next(R);
  if (q) return showStop(q);
  showMap();
}

/* ---------- map ---------- */
let mapSel = null;
const KN = { battle: 'Battle', elite: 'Eagle guard', boss: 'The consul', town: 'Muster', camp: 'Camp', event: 'Unknown' };
const KD = { battle: 'A Roman army holds the way. Win and choose from the spoils.', elite: 'A larger army with an eagle. Win and choose a counsel that lasts all march.', town: 'Two units join you, chosen from three each time.', camp: 'Rest every wound away, or drill one unit up a rank.', event: 'Something on the road. It always asks you to choose.' };
function showMap() {
  const R = run, opt = C.options(R), leg = C.CMD[R.cmd].legs[R.leg], col = R.col + 1; mapSel = null; show('map');
  $('map').innerHTML = `<div class="hd" style="background:var(--ink)"><button class="ic" data-a="menu" aria-label="Menu">${G.ic('gear')}</button><h2>${leg.n}</h2><span class="ic" aria-label="${R.lives} standards" style="display:flex;gap:4px;align-items:center;color:var(--sun)">${G.ic('std')}${R.lives}</span><button class="ic" data-a="army">Army ${R.roster.length}</button></div><div id="mapart"></div><div class="tray" id="mtr"></div>`;
  const H = 600, Wd = 390, px = n => 40 + n.x * (Wd - 80), py = c => H - 62 - c * 112;
  let s = '';
  R.map.forEach((L, c) => L.forEach((n, i) => n.to.forEach(j => { const m = R.map[c + 1][j]; const taken = R.path.some(p => p[0] === R.leg && p[1] === c && p[2] === i) && ((c + 1 === R.col && j === R.row) || R.path.some(p => p[0] === R.leg && p[1] === c + 1 && p[2] === j)); const live = c === R.col && i === R.row; const y1 = py(c) - 24, y2 = py(c + 1) + 24;
    s += `<path d="M${px(n)} ${y1}C${px(n)} ${y1 - 34} ${px(m)} ${y2 + 34} ${px(m)} ${y2}" fill="none" stroke="${taken ? '#f7eed9' : live ? '#1a1518' : '#1a1518'}" stroke-width="${live || taken ? 5 : 3}" stroke-dasharray="${taken ? '' : '3 8'}" stroke-linecap="round" opacity="${live || taken ? 1 : .5}"/>`; })));
  R.map.forEach((L, c) => L.forEach((n, i) => { const o = c === col && opt.includes(i), here = c === R.col && i === R.row, past = c < col; const r = n.k === 'boss' ? 33 : 25, war = ['battle', 'elite', 'boss'].includes(n.k);
    s += `<g class="nd" data-n="${c},${i}" role="button" aria-label="${KN[n.k]} ${n.p}" transform="translate(${px(n)} ${py(c)})" opacity="${past && !here ? .55 : 1}">${o ? `<circle class="hal" r="${r + 7}" fill="#ffb81f"/>` : ''}<circle r="${r}" fill="${here ? '#ffb81f' : war ? '#a8281f' : '#0d4753'}" stroke="#f7eed9" stroke-width="3"/><svg x="${-r * .56}" y="${-r * .56}" width="${r * 1.12}" height="${r * 1.12}" color="${here ? '#1a1518' : '#f7eed9'}"><use href="#f-${here ? 'std' : n.k}"/></svg><text y="${r + 16}" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" stroke="#1a1518" stroke-width="3.5" paint-order="stroke">${esc(war ? n.p : KN[n.k])}</text></g>`; }));
  $('mapart').innerHTML = `<svg viewBox="0 0 ${Wd} ${H}" preserveAspectRatio="xMidYMid meet" style="z-index:1">${s}</svg><svg viewBox="0 0 ${Wd} ${H}" preserveAspectRatio="none" style="z-index:0">${G.land({ hannibal: [0, 1, 2], pyrrhus: [0, 2, 2], spartacus: [2, 1, 0] }[R.cmd][R.leg])}</svg>`;
  const hurt = R.roster.reduce((a, u) => a + C.full(u) - u.hp, 0);
  $('mtr').innerHTML = `<h3>Choose the road</h3><p>${R.roster.length} units, ${hurt ? hurt + ' men wounded' : 'at full strength'}. ${R.rome.length ? `<b>${R.rome.length} Roman ${R.rome.length > 1 ? 'units' : 'unit'} that escaped you will be back.</b>` : ''}</p>${R.rome.length ? `<button class="btn alt" style="background:#1a151814;color:var(--ink);width:100%" data-a="roll">Who got away</button>` : ''}`;
}
function mapPick(c, i) {
  const R = run, n = R.map[c][i], ok = c === R.col + 1 && C.options(R).includes(i), leg = C.CMD[R.cmd].legs[R.leg];
  const ter = n.ter ? [...new Set(n.ter.filter(x => x))].map(x => TN[x].toLowerCase()) : [];
  $('mtr').innerHTML = `<h3>${n.k === 'boss' ? esc(leg.boss) + ' at ' + esc(n.p) : KN[n.k] + (n.ter && n.p ? ', ' + esc(n.p) : '')}</h3><p>${n.k === 'boss' ? 'The consul and the best of the Romans who escaped you.' : KD[n.k]} ${n.ter ? (ter.length ? 'Ground: ' + ter.join(', ') + '.' : 'Open ground.') : ''}</p>${ok ? `<button class="btn go" style="width:100%" id="mgo">March</button>` : `<p>${c <= R.col ? 'Behind you.' : 'Further on.'}</p>`}`;
  if (ok) $('mgo').onclick = () => { C.go(R, i); R.seenRes = 0; save(); route(); };
}
$('map').addEventListener('click', e => { const n = e.target.closest('[data-n]'); if (n) { const [c, i] = n.dataset.n.split(',').map(Number); mapPick(c, i); } });

/* ---------- army, survivors, menu ---------- */
function armySheet() {
  const R = cur();
  sheet(`<h2>Your army</h2>${R.boons.length ? `<div class="sec">Counsels</div>${R.boons.map(k => `<p><b style="color:var(--ink)">${C.BOON[k].n}.</b> ${C.BOON[k].d}</p>`).join('')}` : ''}<div class="sec">Units, ${R.roster.length} of 9</div>${R.roster.map(u => { const r = C.rankOf(u); return uCard(u, { foot: `<span>${u.b} battles, ${u.k} units destroyed. ${r < 3 ? `Next rank in ${C.RANK[r] - u.xp}.` : ''}</span><span class="hp"><i style="width:${100 * u.hp / C.full(u)}%"></i></span>` }); }).join('')}${R.fallen.length ? `<div class="sec">Fallen</div><p>${R.fallen.slice(-14).map(f => esc(f.n) + ' at ' + esc(f.at)).join('. ')}.</p>` : ''}<button class="btn" style="background:var(--ink);color:var(--bone)" data-a="close">Close</button>`, { full: 1 });
}
function rollSheet() { const L = run.rome.slice().sort((a, b) => b.xp - a.xp); sheet(`<h2>Who got away</h2><p>Roman units still standing when a battle ends escape, learn from it, and fill the next armies you meet. The consuls get the best of them.</p>${L.map(u => uCard(u, { rome: 1, foot: `<span>Has fought you ${u.b} ${u.b > 1 ? 'times' : 'time'}.</span>` })).join('')}<button class="btn" style="background:var(--ink);color:var(--bone)" data-a="close">Close</button>`, { full: 1 }); }
function menuSheet() {
  const b = screen === 'bat' && cur() && cur().phase === 'battle';
  sheet(`<h2>Menu</h2><button class="btn alt" data-a="help">How to play</button><button class="btn alt" data-a="army">Your army</button><button class="btn alt" id="mf">Battle speed: ${P.fast ? 'fast' : 'normal'}</button><button class="btn alt" id="ms">Sound: ${P.sound ? 'on' : 'off'}</button>${b ? `<button class="btn alt" id="mw">Withdraw from this battle</button>` : ''}<button class="btn alt" data-a="title">Save and leave</button><button class="btn go" data-a="close">Back</button>`);
  $('mf').onclick = () => { P.fast = P.fast ? 0 : 1; save(); menuSheet(); }; $('ms').onclick = () => { P.sound = P.sound ? 0 : 1; save(); menuSheet(); snd('horn'); };
  if (b) $('mw').onclick = () => { if (busy) return; sheet(`<h2>Withdraw?</h2><p>This counts as a defeat${slot === 'run' ? ` and costs a standard, of which you have ${run.lives}. ${run.lives > 1 ? 'Your army will rally, but every experienced unit drops a rank' : 'It is your last, so the march would end'}` : ''}. </p><button class="btn go" id="wy">Withdraw</button><button class="btn alt" data-a="close">Fight on</button>`); $('wy').onclick = () => { closeSheet(); cur().fight.s[E.OV] = 2; endBattle(); }; };
}

/* ---------- drawing the field ---------- */
let V = null; // view: sizes
function sizes() { const r = $('fld').getBoundingClientRect(), w = r.width, h = r.height; const lw = w / 5, tw = Math.min(lw - 6, 78), th = Math.max(50, Math.min(66, h * 0.145)), rh = Math.max(34, Math.min(44, h * .095)); const st = Math.max(10, Math.min(34, (h - 2 * (th + 11) - 2 * rh - 30) / 6)); return { w, h, lw, tw, th, rh, st, mid: h / 2, x: f => lw * (f + .5) }; }
const yOf = p => V.mid - p * V.st;
function linePath(pos) { const y = pos.map(yOf), hw = V.lw * .5; let d = `M-4 ${y[0]}H${V.x(0) + hw * .42}`; for (let f = 1; f < 5; f++) { const a = V.x(f - 1) + hw * .42, b = V.x(f) - hw * .42, m = (a + b) / 2; d += `C${m} ${y[f - 1]} ${m} ${y[f]} ${b} ${y[f]}`; if (f < 5) d += `H${V.x(f) + (f < 4 ? hw * .42 : hw + 6)}`; } return d; }
function ground(ter) { let s = '';
  for (let f = 0; f < 5; f++) { const x = V.x(f) - V.lw / 2, t = ter[f];
    if (f) s += `<path d="M${x} 0V${V.h}" stroke="#fff" stroke-opacity=".07"/>`;
    if (t === 1) for (let i = 0; i < 16; i++) { const a = x + 9 + (i * 37 % (V.lw - 18)), b = 26 + i * (V.h - 40) / 16; s += `<path d="M${a - 7} ${b}l7-19 7 19z" fill="#12331d" opacity=".62"/>`; }
    if (t === 2) s += `<path d="M${x - 1} ${V.mid - 9}q${V.lw / 4}-7 ${V.lw / 2} 0t${V.lw / 2 + 2} 0v18q-${V.lw / 4} 7-${V.lw / 2} 0t-${V.lw / 2 + 2} 0z" fill="#5cc3e6" opacity=".55"/>`;
    if (t > 2) for (let i = 0; i < 9; i++) { const y = 18 + i * V.h / 9, d = t === 3 ? 1 : -1; s += `<path d="M${x + 12} ${y + 8 * d}l${V.lw / 2 - 12} ${-9 * d} ${V.lw / 2 - 12} ${9 * d}" fill="none" stroke="#ffe2a0" stroke-width="3" opacity=".3"/>`; }
  } return s; }
/* one unit block. side 0 bottom, 1 top */
function token(b, s, m, f, o) {
  o = o || {}; const i = o.i != null ? o.i : s[E.FR[m] + f]; if (i < 0) return '';
  const u = b.units[m][i], hp = Math.max(0, s[E.HP + m * E.MAXU + i]), w = o.w || V.tw, h = o.h || V.th, small = !!o.small, col = m ? 'var(--ro)' : 'var(--me)', dark = m ? '#5a130e' : '#0b3944';
  const bar = small ? 0 : 19, rk = o.rank || 0;
  return `<g class="tk" data-u="${m},${f == null ? 'r' + o.r : f}" ${o.op ? `opacity="${o.op}"` : ''}><rect x="${-w / 2}" y="${m ? 0 : 0}" width="${w}" height="${h}" rx="7" fill="${col}" stroke="${o.sel ? '#ffb81f' : dark}" stroke-width="${o.sel ? 4 : 1.5}"/>
  <g color="#f7eed9" style="--s:${dark}" transform="translate(${-w / 2 + 4} 3)">${G.block(U[u.id].art, hp, w - 8 - (small ? 16 : 0), h - bar - 4, m)}</g>
  ${small ? `<text x="${w / 2 - 5}" y="${h / 2 + 5}" text-anchor="end" font-size="15" fill="#fff">${hp}</text>` : `<path d="M${-w / 2 + .8} ${h - bar}h${w - 1.6}v${bar - 7}a6.200 6.200 0 01-6.200 6.200h-${w - 14}a6.200 6.200 0 01-6.200-6.200z" fill="${dark}"/><text x="${-w / 2 + 6}" y="${h - 5}" font-size="14.5" fill="#ffd27a">⚔${u.atk}</text><text x="${w / 2 - 6}" y="${h - 5}" text-anchor="end" font-size="15.5" fill="#fff">${hp}<tspan font-size="12" fill="#ffffffa0">/${u.hpMax}</tspan></text>`}
  ${rk ? `<text x="${-w / 2 + 3}" y="12" font-size="12" fill="#ffb81f" stroke="${dark}" stroke-width="2.500" paint-order="stroke">${'★'.repeat(rk)}</text>` : ''}</g>`;
}
const rankIn = (R, m, i) => C.rankOf(m ? R.fight.foe[i] : R.roster[i]);
function badge(o, m, x, y, r) { return `<g transform="translate(${x} ${y})" pointer-events="none"><g class="${r ? 'pop' : ''}"><circle r="14" fill="${m ? '#f7eed9' : '#ffb81f'}" stroke="#1a1518" stroke-width="2.500"/><svg x="-9" y="-9" width="18" height="18" color="#1a1518" style="--s:${m ? '#f7eed9' : '#ffb81f'}" ><use href="#f-o${o}" ${m && o === 1 ? 'transform="rotate(180 9 9)"' : ''}/></svg></g></g>`; }
const topY = (m, p) => m ? yOf(p) - 8 - V.th : yOf(p) + 8;

let B = null; // live battle view: {b, s, pos[], ord[], sel, foeOrd, spy}
function drawField(opt) {
  opt = opt || {}; const R = cur(), F = R.fight, { b, s, pos } = B; const hide = opt.line;
  let h = `<rect width="${V.w}" height="${V.h}" fill="#0d5664"/><path id="red" fill="#8f2219"/>${ground(F.ter)}<path id="ln" fill="none" stroke="#f7eed9" stroke-width="5"/>`;
  h += `<path d="M0 ${yOf(E.EDGE)}H${V.w}M0 ${yOf(-E.EDGE)}H${V.w}" stroke="#fff" stroke-opacity=".28" stroke-dasharray="2 7" stroke-width="2"/>`;
  for (let f = 0; f < 5; f++) for (let m = 0; m < 2; m++) {
    const g = `t${m}${f}`; let inner = '';
    if (hide && m) { const seen = F.sight.includes(f); if (seen) inner = token(b, s, 1, f, { rank: s[E.FR[1] + f] >= 0 ? rankIn(R, 1, s[E.FR[1] + f]) : 0 }); else inner = `<rect x="${-V.tw / 2}" width="${V.tw}" height="${V.th}" rx="7" fill="#6d1710" stroke="#f7eed9" stroke-opacity=".35" stroke-dasharray="5 5" stroke-width="2"/><text y="${V.th / 2 + 9}" text-anchor="middle" font-size="26" fill="#f7eed9" opacity=".6">?</text>`; }
    else if (hide) { const i = s[E.FR[0] + f]; inner = i < 0 ? `<g class="tk" data-u="0,${f}"><rect x="${-V.tw / 2}" width="${V.tw}" height="${V.th}" rx="7" fill="#ffffff10" stroke="#ffffff50" stroke-dasharray="5 5"/></g>` : token(b, s, 0, f, { sel: B.pick === f, rank: rankIn(R, 0, i) }); }
    else if (s[E.FR[m] + f] >= 0) inner = token(b, s, m, f, { sel: !m && B.sel === f, rank: rankIn(R, m, s[E.FR[m] + f]) });
    h += `<g id="${g}" transform="translate(${V.x(f)} ${topY(m, pos[f])})">${inner}</g>`;
  }
  // reserves
  for (let m = 0; m < 2; m++) { const L = []; for (let r = 0; r < E.NRES; r++) if (s[E.RS[m] + r] >= 0 || (hide && !m && r < Math.max(0, Math.min(4, R.roster.length - 5 + 1)) && r < 4)) L.push(r); const n = Math.max(1, L.length), w = Math.min(V.lw + 6, (V.w - 12) / Math.max(4, n) - 6), y = m ? 6 : V.h - V.rh - 6;
    if (hide && m) continue;
    L.forEach((r, k) => { const x = V.w / 2 + (k - (n - 1) / 2) * (w + 6); const i = s[E.RS[m] + r]; h += `<g transform="translate(${x} ${y})">${i < 0 ? `<g class="tk" data-u="0,r${r}"><rect x="${-w / 2}" width="${w}" height="${V.rh}" rx="7" fill="#ffffff10" stroke="#ffffff50" stroke-dasharray="5 5"/></g>` : token(b, s, m, null, { i, r, w, h: V.rh, small: 1, sel: hide && B.pick === 'r' + r, rank: rankIn(R, m, i) })}</g>`; }); }
  h += `<g id="fx">${hide ? '' : fx()}</g>`;
  $('fld').firstElementChild.setAttribute('viewBox', `0 0 ${V.w} ${V.h}`); $('fld').firstElementChild.innerHTML = h; setLine(pos);
}
function setLine(pos) { const d = linePath(pos); $('ln')?.setAttribute('d', d); $('red')?.setAttribute('d', d + 'V-4H-4Z'); for (let f = 0; f < 5; f++) for (let m = 0; m < 2; m++) $('t' + m + f)?.setAttribute('transform', `translate(${V.x(f)} ${topY(m, pos[f])})`); }
/* outcome if the pair of orders were played with nothing else changed (uses all your planned orders) */
function forecast(f, mine, theirs) {
  const { b, s } = B; const a = B.ord.slice(), c = [0, 0, 0, 0, 0]; if (mine != null) a[f] = mine; c[f] = theirs || 0; if (B.spy && theirs == null) c[B.spy[0]] = B.spy[1];
  const ev = []; E.step(b, Int8Array.from(s), a, c, ev); const x = ev.find(e => e.t === 'clash' && e.f === f), p = ev.filter(e => (e.t === 'push' || e.t === 'give') && e.f === f); return { d: x ? x.da : 0, t: x ? x.dc : 0, p: p.length ? p : null };
}
function fx() { // arrows, planned orders, forecast numbers
  const { b, s, pos } = B; let h = '';
  const P1 = B.sel;
  for (let f = 0; f < 5; f++) {
    if (s[E.FR[0] + f] < 0 || s[E.FR[1] + f] < 0) { continue; }
    for (let m = 0; m < 2; m++) if (b.ter[f] !== 1) { const e = b.units[1 - m][s[E.FR[1 - m] + f]]; if (e.guarded) continue; for (const j of [f - 1, f + 1]) if (E.flankFrom(b, s, m, f, j)) { const x1 = V.x(j) + (f > j ? V.tw / 2 - 6 : -V.tw / 2 + 6), x2 = V.x(f) + (f > j ? -V.tw / 2 + 5 : V.tw / 2 - 5), y1 = topY(m, pos[j]) + V.th / 2 + (m ? -9 : 9), y2 = topY(1 - m, pos[f]) + V.th / 2 + (m ? -9 : 9), c = m ? '#ff8f73' : '#ffb81f'; const dx = f > j ? 1 : -1; h += `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${y1} ${x2 - dx * 5} ${y2}" fill="none" stroke="#1a1518" stroke-width="8" stroke-linecap="round"/><path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${y1} ${x2 - dx * 5} ${y2}" fill="none" stroke="${c}" stroke-width="4.500" stroke-linecap="round"/><circle cx="${x2 - dx * 2}" cy="${y2}" r="6" fill="${c}" stroke="#1a1518" stroke-width="2"/>`; } }
    if (B.anim) continue;
    const q = forecast(f), x = V.x(f) + V.tw / 2 - 11;
    h += `<g pointer-events="none" font-weight="700" font-size="14" text-anchor="middle"><rect x="${x - 13}" y="${topY(1, pos[f]) - 9}" width="27" height="19" rx="9.500" fill="#f7eed9"/><text x="${x}" y="${topY(1, pos[f]) + 5}" fill="#1a1518">${q.d ? '−' + q.d : 0}</text><rect x="${x - 13}" y="${topY(0, pos[f]) - 9 + 0}" width="27" height="19" rx="9.500" fill="#1a1518"/><text x="${x}" y="${topY(0, pos[f]) + 5}" fill="#ff9d8a">${q.t ? '−' + q.t : 0}</text></g>`;
  }
  for (let f = 0; f < 5; f++) { if (B.ord[f]) h += badge(Math.min(4, B.ord[f]), 0, V.x(f) - V.tw / 2 + 11, topY(0, pos[f]) + 1, B.anim); const fo = B.foeOrd ? B.foeOrd[f] : B.spy && B.spy[0] === f ? B.spy[1] : 0; if (fo) h += badge(Math.min(4, fo), 1, V.x(f) - V.tw / 2 + 11, topY(1, pos[f]) + V.th - 1, B.anim); }
  return h;
}

/* ---------- line-up ---------- */
function showLine() {
  const R = cur(), F = R.fight; show('bat');
  if (!F.dep) { const d = AI.deploy(C.battleOf(R), 0, 1, () => C.rnd(R)); const prev = R.lastL; let L = [0, 1, 2, 3, 4].map(f => d.front[f]).concat(d.res); if (prev) { const ids = prev.filter(id => R.roster.some(u => u.id === id)).map(id => R.roster.findIndex(u => u.id === id)); const rest = R.roster.map((_, i) => i).filter(i => !ids.includes(i)); const all = ids.concat(rest); if (ids.length >= 4) L = all; } F.dep = { front: [0, 1, 2, 3, 4].map(f => L[f] == null ? -1 : L[f]), res: L.slice(5).filter(x => x != null && x >= 0).slice(0, 4) }; save(); }
  $('bat').innerHTML = `<div class="hd" style="background:var(--ink)"><button class="ic" data-a="menu" aria-label="Menu">${G.ic('gear')}</button><h2 style="line-height:1.1">${esc(F.at.replace(/^the /, 'The '))}</h2><button class="ic" data-a="foe">Their army</button></div>
  <div style="background:var(--ink);padding:0 10px 8px"><div class="foes">${F.foe.map(u => `<button class="fc" data-a="foe"><svg viewBox="0 0 ${U[u.t].horse ? 24 : 20} 24" color="#f7eed9" style="--s:#3a0a07"><use href="#f-${U[u.t].art}"/></svg>${U[u.t].n} ${stars(C.rankOf(u))}</button>`).join('')}</div></div>
  <div id="fld"><svg></svg></div><div class="otr" style="height:auto"><div class="tip">${esc(cap(F.who))} has <em>${F.foe.length} units</em> to your ${R.roster.length}. ${F.sight.length ? 'Your scouts can see part of the line. ' : ''}Tap two of your units to swap them. The bottom row waits in reserve.</div>${terLine(F.ter)}${habitLine(F)}<div class="fr"><button class="btn go" id="lgo">Form the line</button></div></div>`;
  const d = () => { const b = C.battleOf(R); V = sizes(); B = { b, s: E.setup(b, F.dep, F.foeDep), pos: [0, 0, 0, 0, 0], ord: [0, 0, 0, 0, 0], pick: B && B.line ? B.pick : null, line: 1 }; drawField({ line: 1 }); };
  B = null; d(); redraw = d;
  $('lgo').onclick = () => { if (F.dep.front.filter(i => i >= 0).length < Math.min(5, R.roster.length)) return toast('Fill all five places first.'); R.lastL = F.dep.front.concat(F.dep.res).filter(i => i >= 0).map(i => R.roster[i].id); C.begin(R, F.dep); snd('horn'); save(); B = null; showBattle(); };
}
const cap = t => t[0].toUpperCase() + t.slice(1);
function terLine(ter) { const L = [...new Set(ter.filter(x => x))]; return L.length ? `<div style="font-size:14.5px;color:#cbbfae;line-height:1.3">${L.map(t => TD[t]).join(' ')}</div>` : ''; }
function habitLine(F) { if (!F.study) return ''; const t = habitText(); return t ? `<div style="font-size:14.5px;color:#ff9d8a;line-height:1.3">${esc(cap(F.who))} has studied you: ${t}</div>` : ''; }
function habitText() { const h = P.habits; if (!h || h.n < 6) return ''; const g = h.g, o = g.slice(1).reduce((a, x) => a + x, 0) || 1, best = [1, 2, 3, 4].sort((a, b) => g[b] - g[a]); const wing = [0, 0, 0, 0, 0], mid = [0, 0, 0, 0, 0]; h.c.forEach((c, i) => c.forEach((v, k) => (i >= 12 ? wing : mid)[k] += v)); const wb = [1, 2, 3, 4].sort((a, b) => wing[b] - wing[a])[0], mb = [1, 2, 3, 4].sort((a, b) => mid[b] - mid[a])[0]; const vb = ['', 'charge', 'brace', 'give ground', 'rotate']; return `${Math.round(100 * g[best[0]] / o)}% of your orders are "${ON[best[0]].toLowerCase()}". On the wings you mostly ${vb[wb]}, in the middle you ${mb === wb ? 'do the same' : vb[mb]}.`; }
function lineTap(k) {
  const R = cur(), D = R.fight.dep; const get = q => q[0] === 'r' ? D.res[+q.slice(1)] : D.front[+q], set = (q, v) => { if (q[0] === 'r') D.res[+q.slice(1)] = v; else D.front[+q] = v; };
  if (B.pick == null) { const i = get(k); if (i == null || i < 0) return; B.pick = isNaN(+k) ? k : +k; } else { const a = String(B.pick); if (a !== k) { const x = get(a), y = get(k); set(a, y == null ? -1 : y); set(k, x); D.res = D.res.filter(i => i != null && i >= 0); save(); } B.pick = null; }
  redraw();
}
let redraw = null;
addEventListener('resize', () => { if (screen === 'bat' && redraw && !busy) redraw(); });

/* ---------- battle ---------- */
let busy = false;
function names() { const F = cur().fight; return [slot === 'day' ? C.CMD[cur().cmd].n : C.CMD[cur().cmd].n, F.who.replace(/^the (Praetor|Legate) /, '')]; }
function showBattle() {
  const R = cur(), F = R.fight; show('bat'); busy = false;
  if (F.s[E.OV]) return endBattle();
  $('bat').innerHTML = `<div class="bt" id="bt"></div><div id="fld"><svg></svg></div><div class="otr" id="otr"></div>`;
  fresh(); redraw = () => { top(); tray(); V = sizes(); drawField(); };
  redraw(); seal();
}
function fresh() { const R = cur(), F = R.fight, b = C.battleOf(R), s = Int8Array.from(F.s); B = { b, s, pos: Array.from(s.slice(0, 5)), ord: [0, 0, 0, 0, 0], sel: null, foeOrd: null, anim: 0, spy: null, last: F.lastEv || null }; if (F.plan && F.plan.r === s[E.RD]) B.ord = F.plan.o.slice(); }
/* Rome commits before you do; the order is stored so reloading changes nothing */
let sealing = null;
function seal() {
  const R = cur(), F = R.fight, r = F.s[E.RD];
  if (F.sealed && F.sealed.r === r) { spy(); sealing = Promise.resolve(F.sealed.o); return; }
  F.seed = F.seed || Math.floor(C.rnd(R) * 4294967296);
  sealing = think(C.battleOf(R), F.s, F.lv, (F.seed + r * 7919) >>> 0, F.study ? P.habits : null).then(o => { F.sealed = { r, o }; save(); if (cur() === R && screen === 'bat' && B && !busy) { spy(); $('fx') && ($('fx').innerHTML = fx()); if (B.sel == null) tray(); } return o; });
}
function spy() { const R = cur(), F = R.fight; if (!C.has(R, 'spies') || !F.sealed) return; const L = F.sealed.o.map((o, f) => [f, o]).filter(x => x[1]); if (L.length) B.spy = L[(F.seed + F.s[E.RD]) % L.length]; }
function top(lost) {
  const R = cur(), F = R.fight, s = B.s, mx = B.b.resolve, n = names();
  const bar = m => { let h = ''; const v = s[E.RV + m], l = lost ? lost[m] : 0; for (let i = 0; i < mx[m]; i++) h += `<i class="${i < v ? 'a' : i < v + l ? 'lost' : ''}"></i>`; return h; };
  $('bt').innerHTML = `<div class="rz"><span><b>${esc(n[0])}</b> ${s[E.RV]}</span><div class="pp" aria-label="Your resolve ${s[E.RV]}">${bar(0)}</div></div><div class="rd"><button data-a="menu" aria-label="Menu" style="min-width:56px;min-height:44px"><b>${Math.min(E.ROUNDS, s[E.RD] + 1)}/${E.ROUNDS}</b><span>round</span></button></div><div class="rz r"><span>${s[E.RV + 1]} <b>${esc(n[1])}</b></span><div class="pp" aria-label="Roman resolve ${s[E.RV + 1]}">${bar(1)}</div></div>`;
}
function left() { const { b, s, ord } = B; let n = 0, r = 0; ord.forEach(o => { if (o >= 4) r++; else if (o) n++; }); const fr = b.freeRelief[0], K = E.ords(b, s, 0); return { left: K - n - Math.max(0, r - fr), free: Math.max(0, fr - r), K }; }
const can = (f, o) => { if (B.ord[f] === o) return true; const old = B.ord[f]; B.ord[f] = o; const ok = left().left >= 0; B.ord[f] = old; return ok; };
const TIPS = [
  'Every unit fights by itself. You only have <em>2 orders</em> a round, given in secret. <em>Tap one of your units.</em>',
  'The line bends as units win or lose. A unit that gets <em>two steps ahead</em> of the unit beside it is exposed, once it is past the middle, and gets hit in the flank. Look for the arrows.',
  'If you think they will charge, <em>give ground</em>: the charge hits nothing and they tumble two steps into your line.',
  'You win when their <em>resolve</em> runs out: 2 for each unit destroyed, 1 each round for each file pushed to the dotted edge.',
];
const KEYS = [[1, 'hurts a unit that simply fights.'], [2, 'blunts a charge, holds the line, kills 1 less.'], [3, 'dodges a charge and baits a trap.']];
function tray() {
  const R = cur(), F = R.fight, { b, s } = B, t = $('otr'); if (!t) return; const L = left();
  const go = `<div class="fr">${B.ord.some(x => x) ? `<button class="btn alt" id="clr" style="flex:.55">Clear</button>` : ''}<button class="btn go" id="com">${L.left > 0 ? `Advance <small>${L.left} order${L.left > 1 ? 's' : ''} unused</small>` : 'Advance'}</button></div>`;
  if (B.sel != null && s[E.FR[0] + B.sel] >= 0 && s[E.FR[1] + B.sel] >= 0) {
    const f = B.sel, i = s[E.FR[0] + f], u = b.units[0][i], r = R.roster[i], o = B.ord[f], sur = E.surrounded(b, s, 0, f);
    const q = [0, 1, 2, 3].map(k => forecast(f, o, k));
    const sub = ['', u.chg ? `+${b.ter[f] === 1 ? 0 : u.chg} attack` : 'no bonus', `lose ${1 + (u.brc || 0)} less`, u.light ? 'lose none' : 'lose 3 less'];
    t.innerHTML = `<div class="uh"><b>${uname(r)}</b>${stars(C.rankOf(r))}<span>${FN[f]}${b.ter[f] ? ', ' + TN[b.ter[f]].toLowerCase() : ''}</span><button id="inf">Details</button></div>
    <div class="ob">${[1, 2, 3, 0].map(k => { const dis = k === 3 && (sur || s[f] <= -E.EDGE) || (k && !can(f, k)); return `<button class="${o === k ? 'on' : ''}" data-o="${k}" ${dis ? 'disabled' : ''}>${G.ic('o' + k, `style="--s:${o === k ? '#ffb81f' : '#2c272a'}"`)}<b>${ON[k]}</b>${k ? sub[k] : 'no order'}</button>`; }).join('')}</div>
    ${resChips(f, o, sur)}
    <div class="vs"><span class="l">If they</span><span>fight</span><span>charge</span><span>brace</span><span>give</span><span class="l">You kill</span>${q.map(x => `<b>${x.d}</b>`).join('')}<span class="l">You lose</span>${q.map(x => `<i>${x.t}</i>`).join('')}</div>${go}`;
    $('inf').onclick = () => info(0, i);
    t.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { const k = +x.dataset.o; setOrd(f, B.ord[f] === k ? 0 : k); });
  } else {
    const weak = [0, 1, 2, 3, 4].find(f => { const i = s[E.FR[0] + f]; return i >= 0 && s[E.FR[1] + f] >= 0 && s[E.HP + i] <= 3 && !B.ord[f] && !E.surrounded(b, s, 0, f); }), fresh = s[E.RS[0]] >= 0 && L.left + L.free > 0;
    const tip = weak != null && fresh ? `The <em>${uname(R.roster[s[E.FR[0] + weak]])}</em> ${s[E.HP + s[E.FR[0] + weak]] === 1 ? 'have 1 man' : `are down to ${s[E.HP + s[E.FR[0] + weak]]} men`}. Tap them, then <em>Relieve</em> to pull them out and send in a fresh unit.` : P.tips < 4 && slot === 'run' ? TIPS[Math.min(3, P.tips)] : B.last ? '' : L.K > 1 ? `Give up to <em>${L.K} orders</em>. Rome has ${E.ords(b, s, 1)}.${B.spy ? ' Your spies have seen one of theirs.' : ''}` : '';
    t.innerHTML = `${B.last ? lastStrip(B.last) : ''}${tip ? `<div class="tip">${tip}</div>` : ''}${!tip && B.last ? `<div class="tip">${L.left ? `<em>${L.left} order${L.left > 1 ? 's' : ''}</em> to give. ` : ''}${s[E.RD] >= 7 ? `Night falls after round 10. More resolve wins.` : F.sealed && F.sealed.r === s[E.RD] ? 'Rome has sealed its orders.' : 'Rome is deciding.'}</div>` : ''}<div class="key">${KEYS.map(([k, x]) => `<span>${G.ic('o' + k, 'style="--s:#1a1518"')}<b>${ON[k]}</b> ${x}</span>`).join('')}</div>${go}`;
  }
  $('com').onclick = commit; if ($('clr')) $('clr').onclick = () => { B.ord = [0, 0, 0, 0, 0]; plan(); };
}
function resChips(f, o, sur) { const { s, b } = B, R = cur(), L = []; for (let r = 0; r < E.NRES; r++) { const i = s[E.RS[0] + r]; if (i >= 0) L.push([r, i]); } if (!L.length) return ''; return `<div class="rl"><span>${sur ? 'Surrounded: no relief, no retreat' : b.freeRelief[0] ? 'Relieve<br>1 free' : 'Relieve'}</span>${sur ? '' : L.map(([r, i]) => { const used = B.ord.some((x, j) => j !== f && x === 4 + r); return `<button class="${o === 4 + r ? 'on' : ''}" data-o="${4 + r}" ${used || !can(f, 4 + r) ? 'disabled style="opacity:.35"' : ''} aria-label="${uname(R.roster[i])}, ${s[E.HP + i]} men"><svg viewBox="0 0 ${U[R.roster[i].t].art === 'eleph' ? '64 56' : U[R.roster[i].t].horse ? '24 24' : '20 24'}" style="--s:${o === 4 + r ? '#ffb81f' : '#2c272a'}"><use href="#f-${U[R.roster[i].t].art}"/></svg><span><b>${C.ORD(R.roster[i].no)}</b>${C.rankOf(R.roster[i]) ? ' ★' + C.rankOf(R.roster[i]) : ''}<br>${s[E.HP + i]} men</span></button>`; }).join('')}</div>`; }
function lastStrip(L) { return `<div class="last">${L.map(x => x ? `<div><div class="o" style="background:none;padding:0">${G.ic('o' + x.a, 'style="color:#ffb81f;--s:#1a1518"')} <span style="opacity:.6">v</span> ${G.ic('o' + x.b, 'style="color:#ff9d8a;--s:#1a1518"')}</div><b>${x.d}</b> kill, <i>${x.t}</i> lost</div>` : `<div style="opacity:.4">no fight</div>`).join('')}</div>`; }
function setOrd(f, k) { if (k && !can(f, k)) { toast('No orders left. Clear one first.'); return; } B.ord[f] = k; plan(); }
function plan() { cur().fight.plan = { r: B.s[E.RD], o: B.ord.slice() }; save(); drawField(); tray(); }
function info(m, i) { const R = cur(), u = m ? R.fight.foe[i] : R.roster[i]; sheet(uCard(u, { rome: m, hp: m ? null : B.s[E.HP + i], foot: m ? `<span>${B.s[E.HP + 9 + i]} men standing.${u.b ? ' Has fought you before.' : ''}</span>` : `<span>${u.b} battles, ${u.k} units destroyed.</span>` }) + `<button class="btn alt" data-a="close">Close</button>`); }

$('bat').addEventListener('click', e => {
  const k = e.target.closest('[data-u]'); const R = cur(); if (!R) return;
  if (busy) { if (e.target.closest('#fld')) hurry = true; return; }
  if (!k) { if (screen === 'bat' && B && !B.line && e.target.closest('#fld') && B.sel != null) { B.sel = null; drawField(); tray(); } return; }
  const [m, f] = k.dataset.u.split(',');
  if (R.phase === 'line') { if (m === '0') lineTap(f); else { const i = B.s[E.FR[1] + +f]; if (i >= 0) sheet(uCard(R.fight.foe[i], { rome: 1 }) + `<button class="btn alt" data-a="close">Close</button>`); } return; }
  if (f[0] === 'r') return info(+m, B.s[E.RS[+m] + +f.slice(1)]);
  if (m === '1') { if (B.sel === +f) return info(1, B.s[E.FR[1] + +f]); if (B.s[E.FR[0] + +f] < 0) return info(1, B.s[E.FR[1] + +f]); }
  if (B.sel === +f && m === '0') B.sel = null; else B.sel = +f;
  if (B.s[E.FR[1] + +f] < 0) { toast('Nobody faces this unit. It presses forward and hits the flanks beside it once it draws level.'); B.sel = null; }
  drawField(); tray();
});

let hurry = false;
const pause = async ms => { if (hurry) ms *= 0.25; const t = performance.now(); const L = P.fast ? ms * .5 : ms; while (performance.now() - t < L) { await new Promise(r => setTimeout(r, 30)); if (hurry && performance.now() - t > L * .25) return; } };
function tween(to, ms) { const a = B.pos.slice(); if (a.every((x, i) => x === to[i])) return Promise.resolve(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) { B.pos = to.slice(); setLine(to); return Promise.resolve(); } return new Promise(r => { const t0 = performance.now(), L = (P.fast ? .5 : 1) * ms; let fin = false; const end = () => { if (fin) return; fin = true; B.pos = to.slice(); setLine(to); r(); }; setTimeout(end, L + 250); (function k(t) { if (fin) return; const q = Math.min(1, (t - t0) / (hurry ? L * .3 : L)), e = 1 - Math.pow(1 - q, 3); setLine(a.map((x, i) => x + (to[i] - x) * Math.max(0, e))); if (q < 1) requestAnimationFrame(k); else end(); })(t0); }); }
async function commit() {
  if (busy) return; busy = true; hurry = false; const R = cur(), F = R.fight; B.sel = null; const t = $('otr');
  t.innerHTML = `<div class="tip" id="say">${F.sealed && F.sealed.r === B.s[E.RD] ? 'The horns sound.' : esc(cap(F.who)) + ' is weighing it up.'}</div><div class="grow"></div><div style="color:#cbbfae;font-size:14px">Tap the field to hurry.</div>`;
  snd('horn'); const theirs = await sealing; if (cur() !== R || screen !== 'bat') { busy = false; return; }
  const mine = B.ord.slice(), b = B.b, s0 = B.s;
  AI.learn(P.habits, b, s0, 0, mine);
  const ev = C.round(R, mine, theirs);
  const clash = {}; ev.forEach(e => { if (e.t === 'clash') clash[e.f] = e; });
  F.lastEv = [0, 1, 2, 3, 4].map(f => clash[f] ? { a: Math.min(4, mine[f]), b: Math.min(4, theirs[f]), d: clash[f].da, t: clash[f].dc } : ev.some(e => e.t === 'give' && e.f === f) ? { a: mine[f], b: theirs[f], d: 0, t: 0 } : null);
  if (P.tips < 4 && slot === 'run') P.tips++;
  F.sealed = null; F.plan = null; save();
  // play it back
  const say = t => { const x = $('say'); if (x) x.innerHTML = t; };
  B.anim = 1; B.foeOrd = theirs; drawField(); say(tell(mine, theirs)); await pause(1150);
  const rel = ev.filter(e => e.t === 'relief'); if (rel.length) { const s = Int8Array.from(B.s); rel.forEach(e => { for (let r = 0; r < 4; r++) if (s[E.RS[e.m] + r] === e.in) { s[E.RS[e.m] + r] = e.out; break; } s[E.FR[e.m] + e.f] = e.in; }); B.s = s; drawField(); await pause(380); }
  const gv = ev.filter(e => e.t === 'give'); if (gv.length) { const to = B.pos.slice(); gv.forEach(e => to[e.f] += (e.m ? 1 : -1) * e.k); $('fx').innerHTML = ''; await tween(to, 520); }
  { const s = Int8Array.from(B.s); Object.values(clash).forEach(e => { s[E.HP + e.a] = Math.max(0, s[E.HP + e.a] - e.dc); s[E.HP + 9 + e.c] = Math.max(0, s[E.HP + 9 + e.c] - e.da); }); B.s = s; for (let f = 0; f < 5; f++) s[f] = Math.round(B.pos[f]); drawField(); let h = $('fx').innerHTML; Object.values(clash).forEach(e => { h += pop(e.f, 1, e.da, e.fa, e.fs === 2) + pop(e.f, 0, e.dc, e.fb, e.fs === 1); }); $('fx').innerHTML = h; snd('hit'); try { navigator.vibrate && navigator.vibrate(18); } catch (x) {} }
  await pause(1050);
  const pu = ev.filter(e => e.t === 'push'); if (pu.length) { const to = B.pos.slice(); pu.forEach(e => to[e.f] = e.to); $('fx').innerHTML = ''; await tween(to, 480); }
  const dead = ev.filter(e => e.t === 'dead'), end = ev.find(e => e.t === 'end'), tr = ev.filter(e => e.t === 'trample');
  if (dead.length) { dead.forEach(e => { const g = $('t' + e.m + e.f); if (g) g.innerHTML = `<g class="pop"><rect x="${-V.tw / 2}" width="${V.tw}" height="${V.th}" rx="7" fill="#1a1518"/><text y="${V.th / 2 + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${e.m ? '#ffb81f' : '#ff9d8a'}">Broken</text></g>`; }); snd('dead'); }
  B.s = Int8Array.from(F.s); top(end.loss);
  const bits = []; dead.forEach(e => { const u = e.m ? F.foe[e.i] : R.roster[e.i]; bits.push(`${e.m ? 'You destroy' : 'You lose'} the <em>${uname(u)}</em>.`); }); tr.forEach(e => bits.push(`The dying elephant tramples ${e.k} of the men beside it.`)); const ed = [0, 1].map(m => ev.filter(e => e.t === 'edge' && e.m === m).length); if (ed[1]) bits.push(`Their line is at breaking point in ${ed[1]} ${ed[1] > 1 ? 'files' : 'file'}.`); if (ed[0]) bits.push(`Yours is at breaking point in ${ed[0]} ${ed[0] > 1 ? 'files' : 'file'}.`);
  if (bits.length) { say(bits.join(' ')); await pause(1200 + 350 * dead.length); } else await pause(200);
  busy = false; if (cur() !== R || screen !== 'bat') return;
  if (F.s[E.OV]) return endBattle();
  fresh(); B.last = F.lastEv; redraw(); seal();
}
const pop = (f, m, n, fl, fs) => `<g transform="translate(${V.x(f)} ${topY(m, B.pos[f]) + V.th / 2 - 4})"><g class="pop"><text text-anchor="middle" y="9" font-size="30" font-weight="700" fill="${m ? '#ffb81f' : '#fff'}" stroke="#1a1518" stroke-width="6" paint-order="stroke">${n ? '−' + n : 0}</text>${fl || fs ? `<text text-anchor="middle" y="${-15}" font-size="13" font-weight="700" fill="#fff" stroke="#1a1518" stroke-width="4" paint-order="stroke">${fs ? 'shot first' : fl >= 100 ? 'surrounded' : 'flanked'}</text>` : ''}</g></g>`;
function tell(a, c) { // one plain sentence on the sharpest meeting of orders
  const w = f => FN[f].toLowerCase(), n = names()[1];
  for (let f = 0; f < 5; f++) { if (B.s[E.FR[0] + f] < 0 || B.s[E.FR[1] + f] < 0) continue; const x = Math.min(4, a[f]), y = Math.min(4, c[f]); const at = f === 2 ? 'in the centre' : `on the ${w(f)}`;
    if (x === 3 && y === 1) return `They charge ${at} and <em>hit empty ground</em>.`; if (x === 1 && y === 3) return `Your charge ${at} finds them gone. <em>You are drawn in.</em>`; if (x === 2 && y === 1) return `Their charge ${at} <em>breaks on your shields</em>.`; if (x === 1 && y === 2) return `They braced ${at}. Your charge gets nothing.`; }
  const vb = ['', 'charges', 'braces', 'gives ground', 'brings up fresh men'], pl = ['on the left wing', 'on the left', 'in the centre', 'on the right', 'on the right wing'], L = [1, 2, 3, 4].map(k => { const w = [0, 1, 2, 3, 4].filter(f => Math.min(4, c[f]) === k); return w.length ? vb[k] + ' ' + w.map(f => pl[f]).join(' and ') : ''; }).filter(Boolean); return L.length ? `${esc(n)} ${L.join(', and ')}.` : `${esc(n)} gives no orders.`;
}

/* ---------- after ---------- */
function endBattle() {
  const R = cur(), F = R.fight; const s = F.s; if (!F.over) { const mix = [0, 0, 0, 0, 0], th = [0, 0, 0, 0, 0]; F.log.forEach(l => { l[0].forEach(o => mix[Math.min(4, o)]++); l[1].forEach(o => th[Math.min(4, o)]++); }); const you = R.roster.reduce((t, u) => t + C.cost(u) * u.hp / C.full(u), 0), ro = F.foe.reduce((t, u) => t + C.cost(u), 0);
    const L = C.finish(R); P.rec.push({ t: Date.now(), c: R.cmd, tier: R.tier, day: R.daily || 0, leg: R.leg, k: F.kind, lv: F.lv, w: L.won ? 1 : 0, r: L.rounds, rv: L.rv, you: Math.round(you), rome: Math.round(ro), dead: L.dead.length, slain: L.slain.length, mix, th }); P.rec = P.rec.slice(-80);
    if (slot === 'run' && L.won && F.kind === 'boss') { P.open.pyrrhus = 1; if (R.leg >= 1) P.open.spartacus = 1; }
    R.seenRes = 0; R.seenEnd = 0; if (slot === 'day') { const k = R.daily, o = P.daily[k] || { tries: 0, won: false }; o.tries++; const m = L.rv[0]; if (L.won && (!o.won || m > o.m)) { o.m = m; } if (L.won) o.won = true; P.daily[k] = o; }
    if (R.phase === 'won' || R.phase === 'lost') closeRun(R);
    save(1); }
  showResult();
}
function closeRun(R) { if (slot !== 'run') return; const b = P.best[R.cmd] || {}; const far = R.phase === 'won' ? 15 : R.leg * 5 + R.col; if (R.phase === 'won') { P.wins[R.cmd] = (P.wins[R.cmd] || 0) + 1; b.tier = Math.max(b.tier || 0, R.tier); P.tier[R.cmd] = Math.min(10, Math.max(P.tier[R.cmd], R.tier + 1)); } if (!b.far || far > b.far) b.far = far; P.best[R.cmd] = b; }
function showResult() {
  const R = cur(), L = R.last, rl = !L.won && slot === 'run' && R.phase !== 'lost'; if (screen !== 'bat') { show('bat'); $('bat').innerHTML = `<div class="art" style="position:absolute;inset:0">${G.title()}</div>`; }
  snd(L.won ? 'win' : 'lose');
  const luck = L.won ? (L.dead.length === 0 ? 'Not one unit lost.' : '') : '';
  sheet(`<h2>${L.won ? 'Victory' : L.draw ? 'Stalemate' : 'Defeat'} at ${esc(L.at)}</h2><p>${L.why === 'night' ? (L.won ? `Night falls with your line the stronger, ${L.rv[0]} resolve to ${L.rv[1]}. Rome slips away. ${luck}` : L.draw ? 'Night falls with neither side ahead, and Rome still holds the road. That counts as a defeat.' : `Night falls with Rome the stronger, ${L.rv[1]} resolve to ${L.rv[0]}.`) : L.draw ? 'Both armies break in the same round, and Rome still holds the road. That counts as a defeat.' : L.won ? `${esc(cap(L.who))}'s army breaks in round ${L.rounds}. ${luck}` : `Your army breaks in round ${L.rounds}.`}</p>
  <div class="kv"><div><b>${L.slain.length}</b>Romans destroyed</div><div><b>${L.ran.length}</b>Romans escaped</div><div><b>${L.dead.length}</b>of yours ${rl ? 'broken' : 'lost'}</div><div><b>${L.rv[0]}</b>resolve left</div></div>
  ${L.hunt[1] ? `<p>Your horse cut down ${L.hunt[1]} men in the pursuit.</p>` : ''}${L.hunt[0] ? `<p>Their horse cut down ${L.hunt[0]} of your men as they ran.</p>` : ''}
  ${rl ? `<p><b style="color:var(--ink)">You spend a standard, so nobody is lost.</b> The army will rally and can fight this battle again${L.down ? `, but the defeat costs <b>${L.down === 1 ? 'one unit' : L.down + ' units'} a rank</b> and the newest trait` : ''}.</p>` : L.dead.length ? `<p><b style="color:var(--ro2)">Lost:</b> ${L.dead.map(uname).join(', ')}.</p>` : ''}${slot === 'run' && !rl && L.ran.length && R.phase !== 'won' && R.phase !== 'lost' ? `<p><b style="color:var(--ink)">Got away, and will be back:</b> ${L.ran.map(u => uname(u)).join(', ')}.</p>` : ''}${L.joined ? `<p>Word spreads. The ${uname(L.joined)} join you.</p>` : ''}${slot === 'run' && L.heal && !rl && R.phase === 'after' ? `<p>${L.heal} men return to each wounded unit.</p>` : ''}
  <button class="btn go" id="ok">Continue</button>`, { close: false });
  $('ok').onclick = () => { closeSheet(); R.seenRes = 1; R.seenEnd = 1; save(); route(); };
}
function showEnd() {
  const R = cur(), won = R.phase === 'won', c = C.CMD[R.cmd]; R.shown = 1; save();
  if (slot === 'day') { const o = P.daily[R.daily]; show('bat'); $('bat').innerHTML = `<div class="art" style="position:absolute;inset:0">${G.title()}</div>`; sheet(`<h2>${won ? 'The field is yours' : 'Rome holds the field'}</h2><p>${won ? `Won with ${R.last.rv[0]} resolve left. Best today: ${o.m}.` : 'The same armies are waiting if you want another try today.'}</p>${week()}<button class="btn go" id="dag">Fight it again</button><button class="btn alt" data-a="title">Done</button>`, { close: false }); $('dag').onclick = () => { closeSheet(); startDay(); }; return; }
  show('bat'); $('bat').innerHTML = `<div class="art" style="position:absolute;inset:0">${G.title()}</div>`;
  const top3 = R.roster.slice().sort((a, b) => b.xp - a.xp).slice(0, 3);
  sheet(`<h2>${won ? 'Rome opens its gates' : 'The march ends here'}</h2><p>${won ? `${c.n} does what history would not let him do.${P.tier[R.cmd] > R.tier ? ` Rome's resolve ${R.tier + 1} is open.` : ''}` : `${c.n} falls at ${esc(R.last.at)}, ${R.leg === 2 ? 'within sight of Rome' : 'on the ' + ['first', 'second'][R.leg] + ' leg of the road'}.`}</p><div class="kv"><div><b>${R.stats.won}</b>battles won</div><div><b>${R.stats.lost}</b>lost</div><div><b>${R.stats.killed}</b>Romans destroyed</div><div><b>${R.stats.deaths}</b>units lost</div></div>${won && top3.length ? `<div class="sec">The men who got you here</div>${top3.map(u => uCard(u, { foot: `<span>${u.b} battles, ${u.k} units destroyed.</span>` })).join('')}` : ''}<button class="btn go" data-a="new">March again</button><button class="btn alt" data-a="title">Title</button>`, { close: false });
}

/* ---------- stops ---------- */
function showStop(q) {
  const R = run; const done = () => { C.done(R); save(); closeSheet(); route(); };
  if (screen !== 'map') { showMap(); }
  const opt = { close: false }; const bind = f => $('sheet').querySelectorAll('[data-k]').forEach(b => b.onclick = () => f(b.dataset.k)); const army = `<button class="btn alt" id="sa">Look over the army</button>`; const wa = () => { if ($('sa')) $('sa').onclick = () => { armySheet(); sheetClose = null; $('sheet').querySelector('[data-a=close]').onclick = ev => { ev.stopPropagation(); showStop(q); }; }; };
  if (q.k === 'rank') { // everyone who has earned a rank, on one screen
    const I = []; for (const x of R.queue) { if (x.k !== 'rank') break; if (I.some(y => y.id === x.id)) continue; const c = C.rankChoices(R, x); if (c) I.push(Object.assign({ x }, { id: x.id, u: c.u, L: c.L, pick: null })); }
    if (!I.length) return done(); save();
    sheet(`<h2>${I.length > 1 ? I.length + ' units gain a rank' : 'A unit gains a rank'}</h2><p>Choose what each has learned.</p>${I.map((z, n) => `${I.length < 3 ? uCard(z.u) : `<div class="uh2"><b>${uname(z.u)}</b> ${stars(C.rankOf(z.u))}<span>${z.u.tr.slice(0, 3).map(k => TR[k].n).join(', ')}</span></div>`}<div class="pair">${z.L.map(k => `<button class="card tx" data-n="${n}" data-t="${k}"><span><b>${TR[k].n}</b><span>${TR[k].d}</span></span></button>`).join('')}</div>`).join('')}<button class="btn go" id="rk" disabled>Done</button>`, { close: false, full: I.length > 2 });
    $('sheet').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const z = I[+b.dataset.n]; z.pick = b.dataset.t; $('sheet').querySelectorAll(`[data-n="${b.dataset.n}"]`).forEach(y => y.classList.toggle('on', y === b)); $('rk').disabled = I.some(y => !y.pick); });
    $('rk').onclick = () => { if (I.some(y => !y.pick)) return; I.forEach(z => { C.takeTrait(R, z.x, z.pick); R.queue.splice(R.queue.indexOf(z.x), 1); }); save(); closeSheet(); route(); }; return; }
  if (q.k === 'boon') { sheet(`<h2>Choose a counsel</h2><p>It lasts for the whole march.</p>${q.L.map(k => boonCard(k, `data-k="${k}"`)).join('')}`, opt); bind(k => { C.takeBoon(R, k); done(); }); return; }
  if (q.k === 'spoils' || q.k === 'town') {
    C.offer(R, q); save(); const full = R.roster.length >= C.MAXR, sp = q.k === 'spoils';
    sheet(`<h2>${sp ? 'Spoils' : q.n === 2 ? 'One more' : 'Muster'}</h2><p>${sp ? 'Take on one unit, or rest.' : 'Choose a unit to join you.'}${full ? ' You already have nine, so one must go home.' : ` You have ${R.roster.length} of 9.`}</p>${q.L.map(t => typeCard(t, q.x2, `data-k="${t}"`, q.tr[t])).join('')}<button class="btn alt" data-k="rest">${sp ? 'Rest: every unit recovers 4 men' : 'Take nobody'}</button>${army}`, opt); wa();
    bind(k => { if (k === 'rest') { if (sp) C.rest(R, 4); return done(); } if (!full) { const u = C.recruit(R, k, null, q.xp, q.tr[k]); toast(C.unitName(u) + ' joins you'); return done(); }
      sheet(`<h2>Who goes home?</h2><p>To make room for ${U[k].n}.</p>${R.roster.map(u => uCard(u, { tag: 'button', attr: `data-k="${u.id}"` })).join('')}<button class="btn alt" id="bk">Back</button>`, { close: false, full: 1 }); $('bk').onclick = () => showStop(q); bind(id => { C.recruit(R, k, +id, q.xp, q.tr[k]); done(); }); }); return;
  }
  if (q.k === 'camp') { const hurt = R.roster.reduce((a, u) => a + C.full(u) - u.hp, 0), D = R.roster.filter(u => C.rankOf(u) < 3); sheet(`<h2>Camp</h2><p>One night, one choice.</p><button class="card tx" data-k="rest"><span><b>Rest</b><span>Every unit recovers all its men. ${hurt} are wounded.</span></span></button>${D.length ? `<button class="card tx" data-k="drill"><span><b>Drill</b><span>One unit gains a rank and a new trait.</span></span></button>` : ''}${army}`, opt); wa(); bind(k => { if (k === 'rest') { C.rest(R); return done(); } sheet(`<h2>Drill which unit?</h2>${D.map(u => uCard(u, { tag: 'button', attr: `data-k="${u.id}"` })).join('')}<button class="btn alt" id="bk">Back</button>`, { close: false, full: 1 }); $('bk').onclick = () => showStop(q); bind(id => { const u = R.roster.find(x => x.id === +id); C.done(R); C.xp(R, u, C.RANK[C.rankOf(u)] - u.xp); save(); closeSheet(); route(); }); }); return; }
  if (q.k === 'event') { const e = C.EVENTS.find(x => x.id === q.id); sheet(`<h2>${e.n}</h2><p>${e.d}</p>${['a', 'b'].map(k => `<button class="card tx" data-k="${k}"><span><b>${e[k][0]}</b><span>${e[k][1]}</span></span></button>`).join('')}${army}`, opt); wa(); bind(k => { C.done(R); const n0 = R.roster.length; e[k][2](R); if (R.roster.length > n0) toast(C.unitName(R.roster[R.roster.length - 1]) + ' joins you'); save(); closeSheet(); route(); }); return; }
  if (q.k === 'leg') { const n = C.CMD[R.cmd].legs[R.leg + 1]; sheet(`<h2>${n.n}</h2><p>${esc(n.boss)} is waiting at ${esc(n.at)}. Your army is rested and at full strength.${R.leg === 1 ? ' He has been reading reports of every battle you have fought.' : ''}</p><button class="btn go" data-k="x">March on</button>`, opt); bind(() => { C.done(R); C.nextLeg(R); R.phase = 'map'; save(); closeSheet(); route(); }); return; }
  if (q.k === 'again') { sheet(`<h2>Rally</h2><p>A standard is lost. ${R.lives === 1 ? 'This is your last one' : R.lives + ' remain'}. Your whole army has come back to it with its men recovered${R.last && R.last.down ? ', <b>each experienced unit one rank lower</b>' : ''}. Rome has had no such luck: the units you destroyed stay destroyed, and <b>${R.stand ? R.stand.foe.length : 'the rest'}</b> are left to face you.</p>${army}<button class="btn go" data-k="x">Fight again</button>`, opt); wa(); bind(() => { C.done(R); C.prepare(R, q.kind); R.seenRes = 0; save(); closeSheet(); route(); }); return; }
  done();
}

/* ---------- field of the day, records, help ---------- */
function startDay() { const k = dateKey(); slot = 'day'; if (!day || day.daily !== k || day.phase === 'won' || day.phase === 'lost') day = C.daily(k); save(); route(); }
function week() { let h = ''; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const o = P.daily[dateKey(d)]; h += `<i class="${o ? o.won ? 'w' : 'l' : ''}">${'SMTWTFS'[d.getDay()]}</i>`; } return `<div class="week" aria-label="Last seven days">${h}</div>`; }
/* carry a save to another copy of the game as text */
const pipe = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
async function toCode() { const z = await pipe(new TextEncoder().encode(JSON.stringify(pack())), new CompressionStream('gzip')); let s = ''; for (const c of z) s += String.fromCharCode(c); return 'AP1.' + btoa(s); }
async function fromCode(t) { t = t.replace(/\s+/g, ''); if (!t.startsWith('AP1.')) throw 0; const z = Uint8Array.from(atob(t.slice(4)), c => c.charCodeAt(0)); const o = JSON.parse(new TextDecoder().decode(await pipe(z, new DecompressionStream('gzip')))); if (!o.prof || o.prof.v !== 1 || !o.prof.tier || !o.prof.habits) throw 0; return o; }
function moveSheet() {
  sheet(`<h2>Move your save</h2><p>Copy the code in the game you have been playing. Paste it into the other copy of Ante Portas.</p><button class="btn go" id="cc">Copy my save code</button><div class="sec">Load a code here</div><textarea id="code" rows="4" aria-label="Save code" placeholder="Paste the code" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p id="cm"></p><button class="btn alt" id="cl">Load this code</button><button class="btn alt" data-a="close">Close</button>`);
  const ready = toCode().catch(() => null);
  $('cc').onclick = async () => { const c = await ready; if (!c) { $('cm').textContent = 'This browser is too old to make a code.'; return; } try { await navigator.clipboard.writeText(c); $('cc').textContent = 'Copied'; } catch (e) { $('code').value = c; $('code').focus(); $('code').select(); $('cm').textContent = 'Could not copy by itself. The code is in the box: copy it from there.'; } };
  let sure = false; $('code').oninput = () => { sure = false; $('cl').textContent = 'Load this code'; };
  $('cl').onclick = async () => { let o; try { o = await fromCode($('code').value); } catch (e) { $('cm').textContent = 'That is not a whole Ante Portas code. Copy it again and paste all of it.'; return; }
    if (P.runs && !sure) { sure = true; $('cm').textContent = 'This replaces the save on this copy of the game.'; $('cl').textContent = 'Replace it'; return; }
    adopt(o); slot = 'run'; save(1); closeSheet(); showTitle(); toast('Save loaded'); };
}
function records() {
  const w = P.rec.filter(r => r.w).length; let streak = 0; for (let i = 0; i < 400; i++) { const d = new Date(); d.setDate(d.getDate() - i); const o = P.daily[dateKey(d)]; if (o && o.won) streak++; else if (i) break; }
  const far = b => !b ? 'Not tried' : b.tier ? `Took Rome at resolve ${b.tier}` : `Got as far as stop ${b.far % 5 + 1} of leg ${Math.floor(b.far / 5) + 1}`;
  sheet(`<h2>Records</h2><div class="kv"><div><b>${P.runs}</b>marches</div><div><b>${Object.values(P.wins).reduce((a, x) => a + x, 0)}</b>won</div><div><b>${P.rec.length ? Math.round(100 * w / P.rec.length) : 0}%</b>battles won</div><div><b>${streak}</b>day streak</div></div>${Object.entries(C.CMD).map(([k, c]) => `<div class="card tx"><span><b>${c.n}</b><span>${P.open[k] ? far(P.best[k]) : 'Locked'}</span></span></div>`).join('')}<div class="sec">Field of the day</div>${week()}${habitText() ? `<div class="sec">What Rome has learned</div><p>${cap(habitText())}</p>` : ''}<button class="btn alt" data-a="move">Move your save</button><button class="btn" style="background:var(--ink);color:var(--bone)" data-a="close">Close</button>`);
}
const HP = [
  ['The line', 'Two armies meet along five files. Each round every unit fights the one facing it, and the side that kills more pushes the line one step.', [0, 1, 0, -1, 0], {}, { 1: ['−1', '−3'], 3: ['−3', '−1'] }],
  ['Orders', 'You give 2 orders a round, in secret, and so does Rome. <b>Charge</b> hits harder. <b>Brace</b> blunts a charge and holds the line. <b>Give ground</b> steps back out of reach.', [0, 0, 0, 0, 0], { 0: 1, 2: 3, 4: 2 }, {}],
  ['The trap', 'A charge into a unit that gives ground tumbles two steps forward. Past the middle, anything two steps ahead of its own line is exposed, and your units beside it hit its flank. <b>Hit from both sides, it is surrounded: terrible losses and no escape.</b>', [0, 0, -2, 0, 0], {}, {}, 1],
  ['The war', 'Break their resolve to win: destroy units, or push files to the dotted edge. Night falls after round 10, and the side with more resolve wins. But Romans who escape come back as veterans. <b>Killing them now is safer than chasing them off.</b>', [2, 1, 1, 2, 3], {}, {}],
];
let hp = 0;
function help(i) {
  hp = i || 0; const [t, d, pos, ord, num, fl] = HP[hp]; const V0 = V, B0 = B; const w = 360, h = 230; V = { w, h, lw: 72, tw: 62, th: 48, rh: 30, st: 19, mid: h / 2, x: f => 72 * (f + .5) };
  const uf = ['numid', 'iberian', 'libyan', 'iberian', 'hhorse'], ur = ['equites', 'hastati', 'princ', 'hastati', 'equites']; const b = { units: [uf.map(t => X.make({ t, tr: [] })), ur.map(t => X.make({ t, tr: [] }))], ter: [0, 0, 0, 0, 0], orders: [2, 2], freeRelief: [0, 0] }; const s = E.setup(b, { front: [0, 1, 2, 3, 4], res: [] }, { front: [0, 1, 2, 3, 4], res: [] }); pos.forEach((p, f) => s[f] = p);
  B = { b, s, pos, ord: [0, 1, 2, 3, 4].map(f => ord[f] || 0), anim: 1 };
  let g = `<rect width="${w}" height="${h}" fill="#0d5664"/><path d="${linePath(pos)}V-4H-4Z" fill="#8f2219"/><path d="${linePath(pos)}" fill="none" stroke="#f7eed9" stroke-width="5"/>`; if (hp === 3) g += `<path d="M0 ${yOf(3)}H${w}" stroke="#fff" stroke-dasharray="2 7" stroke-width="2"/>`;
  for (let f = 0; f < 5; f++) for (let m = 0; m < 2; m++) g += `<g transform="translate(${V.x(f)} ${topY(m, pos[f])})">${token(b, s, m, f)}</g>`;
  g += fl || hp === 1 ? fx() : ''; Object.entries(num).forEach(([f, n]) => { g += `<g transform="translate(${V.x(+f)} ${topY(1, pos[f]) + 28})"><text text-anchor="middle" font-size="26" font-weight="700" fill="#ffb81f" stroke="#1a1518" stroke-width="5" paint-order="stroke">${n[1]}</text></g><g transform="translate(${V.x(+f)} ${topY(0, pos[f]) + 28})"><text text-anchor="middle" font-size="26" font-weight="700" fill="#fff" stroke="#1a1518" stroke-width="5" paint-order="stroke">${n[0]}</text></g>`; });
  V = V0; B = B0;
  sheet(`<h2>${t}</h2><div class="demo"><svg viewBox="0 0 ${w} ${h}">${g}</svg></div><p style="min-height:7em;font-size:17px">${d}</p><div class="dots">${HP.map((_, j) => `<i class="${j === hp ? 'on' : ''}"></i>`).join('')}</div><button class="btn go" id="hn">${hp < 3 ? 'Next' : 'To war'}</button>`);
  $('hn').onclick = () => hp < 3 ? help(hp + 1) : closeSheet();
}

/* ---------- taps ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'cont') { slot = 'run'; route(); } else if (a === 'new') settled(() => { closeSheet(); slot = 'run'; showNew(); }); else if (a === 'day') settled(startDay); else if (a === 'rec') records(); else if (a === 'help') help(); else if (a === 'move') moveSheet();
  else if (a === 'title') { closeSheet(); if (busy) { busy = false; } slot = 'run'; showTitle(); } else if (a === 'start') startRun(); else if (a === 'close') closeSheet(); else if (a === 'menu') { if (!busy) menuSheet(); } else if (a === 'army') armySheet(); else if (a === 'roll') rollSheet();
  else if (a === 'foe') { const F = cur().fight; sheet(`<h2>${esc(cap(F.who))}</h2><p>${F.foe.length} units, ${['an unsteady commander', 'a sound commander', 'a sharp commander', 'a commander who studies you'][F.lv]}.${F.lv > 1 ? '' : ''} Orders a round: ${C.battleOf(cur()).orders[1]}.${C.battleOf(cur()).freeRelief[1] ? ' Rotates one unit a round for free.' : ''}</p>${F.foe.map(u => uCard(u, { rome: 1, foot: u.b ? `<span><b style="display:inline;font-size:15px;color:var(--ro2)">Has fought you ${u.b} ${u.b > 1 ? 'times' : 'time'}.</b></span>` : '' })).join('')}<button class="btn" style="background:var(--ink);color:var(--bone)" data-a="close">Close</button>`, { full: 1 }); }
});
document.body.insertAdjacentHTML('afterbegin', G.defs());
loadLocal(); bootTs = P.ts; linking = !P.ts && !!(window.claude && window.claude.use); boot(); showTitle(); linkCloud();
window.ANTE = { get R() { return cur(); }, get P() { return P; }, get B() { return B; }, get busy() { return busy; }, route, save };
})();
