/* Ante Portas: drawings. Figures take the colour of their side (currentColor) with a darker shield plane (--s). */
(function (root) {
'use strict';
const S = 'var(--s,#0b2f38)';
const man = (x) => `<circle cx="10" cy="4.2" r="2.9"/><path d="M6.4 8.2q3.6-2 7.2 0l.8 7.6-1.2 7.2h-2.4L10 17l-.8 6H6.8l-1.2-7.2z"/>${x}`;
const helm = `<path d="M6.8 4q.4-3.9 3.6-3.7Q13 .6 13 3.6z"/><path d="M8.2.8Q11-.9 13.6 1.4L12 2.4Q10 .8 8.6 1.8z" fill="${S}"/>`;
const horse = `<path d="M3.5 13.5Q8 11.6 14 12.4L18.4 6l1-2 .7 1.7 3.4 3-.8 1.9-3-.4-1.6 5.3-.4 1.5.9 6.9h-2.2l-1.6-6-6.4.2L6.6 24H4.4l.5-6.5Q3.4 16.5 3 18.8L1.2 21q-.4-5 2.3-7.5z"/>`;
const rider = (x) => `<circle cx="10.8" cy="2.9" r="2.4"/><path d="M8 6.2h5l.7 6.6-2.4 4.4-2-.4.8-3.6-2.6-.3z"/>${x}`;
const SYM = {
  spear: ['0 0 20 24', man(helm + `<path d="M16.4 0l1.4 3h-2.8z"/><path d="M16.4 2v22" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="12.4" r="5" fill="${S}"/><circle cx="8" cy="12.4" r="3.6"/><circle cx="8" cy="12.4" r="1.3" fill="${S}"/>`)],
  pike: ['0 0 20 24', man(helm + `<path d="M4 24L18.6-1" stroke="currentColor" stroke-width="1.4"/><circle cx="11" cy="12" r="3.8" fill="${S}"/><circle cx="11" cy="12" r="2"/>`)],
  sword: ['0 0 20 24', man(helm + `<path d="M13.6 11l5.2-6.4.9 1.2-4.8 6.4z"/><path d="M3 8.6q3.2-1.6 6 0v6.6q-1 2.6-3 3.4-2-.8-3-3.4z" fill="${S}"/><path d="M4.6 10q1.6-.7 3 0v4.8L6 16.8l-1.4-2z"/>`)],
  legion: ['0 0 20 24', man(helm + `<path d="M15.6 1.4l1 2.6h-2z"/><path d="M15.6 3v14" stroke="currentColor" stroke-width="1.2"/><rect x="3.4" y="7.4" width="8.4" height="12" rx="2.6" fill="${S}"/><path d="M7.6 8.6v9.6M4.6 13.4h6" stroke="currentColor" stroke-width="1.3"/>`)],
  axe: ['0 0 20 24', man(`<path d="M7 2.6Q9 0 12 1.4l2 3-1.6-.8z"/><path d="M12.6 14.5L17 3" stroke="currentColor" stroke-width="1.5"/><path d="M15.6 1.6q3.6 0 4.2 3.8-2-.8-3.8.2z"/><path d="M3.4 8.4h5.4v9l-2.7 1.8-2.7-1.8z" fill="${S}"/><path d="M6.1 9.6v7.6" stroke="currentColor" stroke-width="1.2"/>`)],
  club: ['0 0 20 24', man(`<path d="M12.6 14L16.8 5" stroke="currentColor" stroke-width="1.5"/><path d="M15.4 6.2L17.6.6q2.4.2 2.2 2.2l-2.6 4.6z"/><path d="M6.6 9.6h7" stroke="${S}" stroke-width="1.4"/>`)],
  sling: ['0 0 20 24', man(`<path d="M12.8 9.4q5-1 4.6-6.6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="17.4" cy="1.8" r="1.8"/><path d="M6.6 13.4h7" stroke="${S}" stroke-width="1.6"/>`)],
  bow: ['0 0 20 24', man(`<path d="M14 2.4q6 7.6 0 15.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M14 2.4V18M8 10.2h9.4" stroke="currentColor" stroke-width=".9"/><path d="M6.6 13.6h7" stroke="${S}" stroke-width="1.6"/>`)],
  lhorse: ['0 0 24 24', horse + rider(`<path d="M5 12L20.6 1.6" stroke="currentColor" stroke-width="1.1"/><circle cx="10" cy="9.8" r="2.2" fill="${S}"/>`)],
  hhorse: ['0 0 24 24', horse + rider(`<path d="M8.4 2.6q.2-3 2.8-3 2 .2 2.2 2.8z"/><path d="M4 11.6L23.4 3" stroke="currentColor" stroke-width="1.5"/><path d="M5 15.4q5 1.6 9.6-.4l.4 2.8q-5 1.8-9.6.6z" fill="${S}"/>`)],
  eleph: ['0 0 64 56', `<path d="M8 27Q9 13 25 12.5q8-.3 13 2.2Q43 8 50 10q7 2 7.6 10 .4 5 1 10 .7 6 .2 11 0 4.6 3.6 4.4l-.6 3Q56 50 55 43q-.6-6-3-10-2.6 2.4-6.4 1.6-1 6-1 10.4V54h-9v-9.6q-7 2-14.6.4V54H11.6V41Q8 36 8 27z"/><path d="M8.6 26Q4 29 4.8 38" fill="none" stroke="currentColor" stroke-width="2"/><path d="M41 14q-7 4-5 14 4 4.6 9.4 2Q50 22 41 14z" fill="${S}"/><circle cx="52" cy="19" r="1.5" fill="${S}"/><path d="M52 33q3 7 10 5.6-5 5.4-11.4-.6z" fill="#fff"/><path d="M14 12.6h21l-1-10h-3v3h-3.4v-3h-6v3H18v-3h-3z" fill="${S}"/><path d="M12 15q12-3.6 25-.2l-.6 12q-12 3.4-24 .2z" fill="${S}"/><path d="M15 17.6q9-2.4 19 0l-.4 7q-9 2.2-18.2.2z"/>`],
  // orders
  o0: ['0 0 24 24', `<path d="M5 19L18 4l1.6 1.6L7 20zM19 19L6 4 4.4 5.6 17 20z"/><path d="M3 16l5 5M21 16l-5 5" stroke="currentColor" stroke-width="2.2"/>`],
  o1: ['0 0 24 24', `<path d="M12 2l8 9h-4.6v4H8.6v-4H4z"/><path d="M8.6 17h6.8v2H8.6zM8.6 20.6h6.8v1.8H8.6z"/>`],
  o2: ['0 0 24 24', `<path d="M12 1.6l9 3v8q0 7-9 10.2Q3 19.600 3 12.600v-8z"/><path d="M12 5.4v13.4M6.4 11h11.2" stroke="${S}" stroke-width="2"/>`],
  o3: ['0 0 24 24', `<path d="M8 13V9.500a5 5 0 0110 0V21" fill="none" stroke="currentColor" stroke-width="4"/><path d="M8 21L1.500 12.500h13z"/>`],
  o4: ['0 0 24 24', `<path d="M8 2l6 5.600H10V17H6V7.600H2zM16 22l-6-5.600h4V7h4v9.400h4z"/>`],
  gear: ['0 0 24 24', `<path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>`],
  back: ['0 0 24 24', `<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`],
  std: ['0 0 24 24', `<path d="M5 1h2.400v22H5z"/><path d="M8 3h13l-3.600 5L21 13H8z"/>`],
  battle: ['0 0 24 24', `<path d="M5 19L18 3l2.600 1L7 21zM19 19L6 3 3.400 4 17 21z"/><path d="M2.600 15.600l6 5.600M21.400 15.600l-6 5.600" stroke="currentColor" stroke-width="2.200"/>`],
  elite: ['0 0 24 24', `<path d="M12 1.500l2 3.200 9-1.200q-1.500 6-7.500 6.800l-1.700 1.700v3h3.400v2h-3.400V23h-3.600v-6H6.800v-2h3.400v-3L8.500 10.300Q2.500 9.500 1 3.500l9 1.200z"/>`],
  boss: ['0 0 24 24', `<path d="M2 23V8h3.400v3H8V8h2.200v3h3.600V8H16v3h2.600V8H22v15h-6.400v-4.600a3.600 3.600 0 00-7.200 0V23z"/><path d="M12 6.600V1h6l-1.800 2 1.800 2h-4.600v1.600z"/>`],
  camp: ['0 0 24 24', `<path d="M12 3L1.500 21h7L12 13l3.500 8h7z"/><path d="M12 5l3-4" stroke="currentColor" stroke-width="1.800"/>`],
  town: ['0 0 24 24', `<circle cx="8" cy="7" r="3.600"/><path d="M1.500 22q0-10 6.500-10t6.500 10z"/><path d="M18.500 6v12M12.900 12h11.200" stroke="currentColor" stroke-width="3.400"/>`],
  event: ['0 0 24 24', `<path d="M6.600 8.200Q6.600 2 12.200 2q5.800 0 5.800 5.200 0 3-3.200 5-1.400 1-1.400 3.200H9.800q0-4 2.600-5.800 1.800-1.200 1.800-2.400 0-1.800-2-1.800-2.200 0-2.200 2.800zM9.600 18h4v4h-4z"/>`],
  lock: ['0 0 24 24', `<path d="M4 11h16v11H4z"/><path d="M7.500 11V7.500a4.500 4.500 0 019 0V11" fill="none" stroke="currentColor" stroke-width="2.600"/>`],
};
const defs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(SYM).map(([k, v]) => `<symbol id="f-${k}" viewBox="${v[0]}"><g fill="currentColor">${v[1]}</g></symbol>`).join('')}</defs></svg>`;
const ic = (k, st) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${st || ''}><use href="#f-${k}"/></svg>`;

/* a block of little men, one for each man left. box w x h, at x,y */
function block(art, n, w, h, flip) {
  if (n <= 0) return '';
  if (art === 'eleph') { const k = Math.min(w / 64, h / 56); const W = 64 * k, H = 56 * k; const u = `<use href="#f-eleph" x="${(w - W) / 2}" y="${h - H}" width="${W}" height="${H}"/>`; return flip ? `<g transform="translate(${w} 0) scale(-1 1)">${u}</g>` : u; }
  const hz = art === 'lhorse' || art === 'hhorse', aw = hz ? 24 : 20;
  const rows = n > (hz ? 3 : 4) ? 2 : 1, per = Math.ceil(n / rows);
  let fh = rows === 2 ? h * 0.62 : h * 0.86; let fw = fh * aw / 24; const step = Math.min(fw * (hz ? 0.9 : 0.86), (w - fw) / Math.max(1, per - 1));
  let out = '', left = n;
  for (let r = 0; r < rows; r++) { const c = Math.min(per, left); left -= c; const tw = fw + step * (c - 1), x0 = (w - tw) / 2 + (rows === 2 ? (r ? step * 0.12 : -step * 0.12) : 0), y = rows === 2 ? (r ? h - fh : h - fh * 1.58) : h - fh; for (let i = 0; i < c; i++) out += `<use href="#f-${art}" x="${(x0 + i * step).toFixed(1)}" y="${y.toFixed(1)}" width="${fw.toFixed(1)}" height="${fh.toFixed(1)}"${r === 0 && rows === 2 ? ' opacity=".72"' : ''}/>`; }
  return flip ? `<g transform="translate(${w} 0) scale(-1 1)">${out}</g>` : out;
}
const pic = (art, n, w, h) => `<svg viewBox="0 0 ${w || 58} ${h || 52}" aria-hidden="true">${block(art, n, w || 58, h || 52)}</svg>`;

/* title: the elephant, the bent line, the city */
function title() {
  const wall = []; for (let i = -1; i < 9; i++) wall.push(`<path d="M${i * 52} 372v-58h14v12h12v-12h14v12h12v46z"/>`);
  return `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8f2219"/><stop offset="1" stop-color="#e0603a"/></linearGradient><linearGradient id="tm" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1c8ea0"/><stop offset="1" stop-color="#0a3b46"/></linearGradient></defs>
  <rect width="400" height="800" fill="url(#tg)"/><g transform="translate(0 -112)"><circle cx="312" cy="296" r="58" fill="#ffb81f"/>
  <g fill="#6d1710">${wall.join('')}<path d="M-10 366h420v90H-10z"/><path d="M52 372V262h16v13h14v-13h16v13h14v-13h16v110z"/><path d="M262 372V276h14v11h12v-11h14v11h12v-11h14v96z"/></g>
  <path d="M262 372v-96h14v11h12v-11h6v96z" fill="#51100b"/><path d="M52 372V262h16v13h14v-13h8v110z" fill="#51100b"/>
  <path d="M166 456v-52a26 26 0 0152 0v52z" fill="#3a0a07"/><path d="M178 456v-50a14 14 0 0128 0v50z" fill="#ffb81f"/>
  <g color="#51100b" style="--s:#c43f28">${Array.from({ length: 13 }, (_, i) => `<use href="#f-legion" x="${-8 + i * 33}" y="${446 - Math.abs(i - 6) * 1 + 0}" width="26" height="31"/>`).join('')}</g>
  <path d="M-10 484C60 484 70 470 110 478 160 488 160 540 205 540 250 540 250 486 300 476 340 468 350 484 410 484V950H-10z" fill="#f7eed9"/>
  <path d="M-10 491C60 491 70 477 110 485 157 495 158 547 205 547 252 547 253 493 300 483 340 475 350 491 410 491V950H-10z" fill="url(#tm)"/>
  <g color="#f7eed9" style="--s:#0a3b46"><use href="#f-hhorse" x="4" y="496" width="50" height="50"/><use href="#f-hhorse" x="50" y="488" width="50" height="50"/><use href="#f-lhorse" x="352" y="496" width="46" height="46"/><use href="#f-lhorse" x="312" y="492" width="46" height="46"/><use href="#f-spear" x="100" y="502" width="38" height="46"/><use href="#f-spear" x="272" y="502" width="38" height="46"/></g>
  <g color="#062a33" style="--s:#ffb81f"><use href="#f-eleph" x="102" y="528" width="200" height="175"/></g>
  <path d="M-10 690q100-22 210-6t210-6v300H-10z" fill="#072a33"/></g></svg>`;
}
/* map backdrop for each leg: 390 x 560, travel runs bottom to top */
function land(leg) {
  const hill = (d, c) => `<path d="${d}" fill="${c}"/>`;
  if (leg === 0) return `<rect width="390" height="600" fill="#e9b65a"/><path d="M390 0v600H300q-46-60-20-130 34-80-6-150-34-70 14-140 34-60 6-180z" fill="#2aa0ae"/><path d="M390 0v600h-52q-40-70-20-130 30-80-8-150-30-70 16-140 34-70 14-180z" fill="#1c8ea0"/>` +
    hill('M0 0h200q-20 60-90 66T0 110z', '#c98a3a') + hill('M0 150q60-30 110 8t70 70q-70 10-110-6T0 250z', '#d99f48') + hill('M0 330q70-20 100 30t130 40q-60 40-130 20T0 450z', '#c98a3a') + hill('M0 520q80-40 160-6t126 20q14 30 6 66H0z', '#b5722c') +
    Array.from({ length: 16 }, (_, i) => { const x = 14 + (i * 83) % 220, y = 40 + (i * 137) % 530; return `<path d="M${x} ${y}q-9-14 4-20 14 4 6 20z" fill="#6f7a2c"/>`; }).join('');
  if (leg === 1) { const pk = (x, y, s, a, b) => `<path d="M${x} ${y}l${s * .5}-${s} ${s * .5} ${s}z" fill="${a}"/><path d="M${x + s * .5} ${y - s}l${s * .5} ${s}h-${s * .42}l${s * .1}-${s * .45}z" fill="${b}"/><path d="M${x + s * .5} ${y - s}l${s * .19} ${s * .38}-${s * .1}-.0-${s * .09} ${s * .12}-${s * .1}-${s * .14}-${s * .09} ${s * .03}z" fill="#fff"/>`;
    return `<rect width="390" height="600" fill="#bfe0ea"/><path d="M0 480q100-40 200-10t190-10v140H0z" fill="#7fa65a"/><path d="M0 0h390v70q-90 40-190 20T0 90z" fill="#8fae5a"/>` + [[-30, 200, 150], [90, 170, 130], [200, 210, 170], [300, 180, 140], [-60, 330, 190], [70, 340, 160], [190, 350, 190], [290, 320, 160], [-20, 470, 170], [110, 480, 150], [230, 480, 190]].map((p, i) => pk(p[0], p[1], p[2], i < 4 ? '#7fb0c6' : i < 8 ? '#5b93ae' : '#457b97', i < 4 ? '#6397b0' : i < 8 ? '#437a96' : '#31647f')).join(''); }
  return `<rect width="390" height="600" fill="#9db04e"/>` + hill('M0 0h390v96q-80 20-190 6T0 110z', '#d2684a') + hill('M0 170q90-50 190-10t200-30v110q-110 40-200 10T0 280z', '#87a043') + hill('M0 330q110-40 210 0t180-20v120q-90 40-190 10T0 450z', '#748f39') + hill('M0 500q120-40 220-6t170-14v120H0z', '#5f7b30') +
    `<path d="M-10 600q80-90 40-190T110 240 60 90" stroke="#2aa0ae" stroke-width="13" fill="none" opacity=".9"/>` +
    Array.from({ length: 22 }, (_, i) => { const x = 12 + (i * 97) % 366, y = 130 + (i * 61) % 450; return `<path d="M${x} ${y}l5-24 5 24z" fill="#3f5a22"/>`; }).join('');
}
const G = { SYM, defs, ic, block, pic, title, land };
if (typeof module !== 'undefined' && module.exports) module.exports = G; else root.AG = G;
})(typeof self !== 'undefined' ? self : this);
