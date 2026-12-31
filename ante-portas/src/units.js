/* Ante Portas: troop types. atk = men it kills a round, chg = extra when charging, flk = extra it adds to a neighbour's fight when it is past the enemy's flank */
(function (root) {
'use strict';
const U = {
  /* Hannibal */
  libyan:  { n: 'Libyan Foot', hp: 8, atk: 2, chg: 1, flk: 1, cost: 5, brc: 1, spear: 1, art: 'spear', d: 'Bracing stops 1 more. +1 against horse.' },
  iberian: { n: 'Iberian Swords', hp: 6, atk: 3, chg: 1, flk: 1, cost: 5, art: 'sword', d: 'Hits hard every round.' },
  gaul:    { n: 'Gallic Warriors', hp: 7, atk: 2, chg: 2, flk: 1, cost: 4, art: 'axe', d: 'A wild charge, little else.' },
  numid:   { n: 'Numidian Horse', hp: 5, atk: 2, chg: 1, flk: 2, cost: 5, horse: 1, light: 1, art: 'lhorse', d: 'Gives ground without loss. Flanks for 2.' },
  hhorse:  { n: 'Iberian Horse', hp: 6, atk: 2, chg: 3, flk: 2, cost: 6, horse: 1, art: 'hhorse', d: 'A crushing charge. Flanks for 2.' },
  slinger: { n: 'Balearic Slingers', hp: 4, atk: 2, chg: 0, flk: 1, cost: 4, first: 1, kite: 1, art: 'sling', d: 'Shoots first: a unit it finishes off never hits back. Still shoots while giving ground.' },
  eleph:   { n: 'War Elephant', hp: 9, atk: 3, chg: 2, flk: 1, cost: 8, dread: 1, tramp: 1, art: 'eleph', d: 'Horse fear it. If it dies it tramples the units beside it.' },
  /* Pyrrhus */
  phalanx: { n: 'Phalangites', hp: 9, atk: 2, chg: 1, flk: 1, cost: 6, spear: 1, steady: 1, art: 'pike', d: 'Never pushed back. +1 against horse.' },
  hoplite: { n: 'Tarentine Hoplites', hp: 7, atk: 2, chg: 1, flk: 1, cost: 4, brc: 1, art: 'spear', d: 'Bracing stops 1 more.' },
  agema:   { n: 'Companion Horse', hp: 6, atk: 2, chg: 3, flk: 2, cost: 6, horse: 1, art: 'hhorse', d: 'A crushing charge. Flanks for 2.' },
  archer:  { n: 'Cretan Archers', hp: 4, atk: 2, chg: 0, flk: 1, cost: 4, first: 1, kite: 1, art: 'bow', d: 'Shoots first: a unit it finishes off never hits back. Still shoots while giving ground.' },
  samnite: { n: 'Samnite Hillmen', hp: 6, atk: 2, chg: 2, flk: 2, cost: 5, art: 'axe', d: 'Foot that flanks for 2.' },
  /* Spartacus */
  gladi:   { n: 'Gladiators', hp: 6, atk: 3, chg: 1, flk: 1, cost: 5, fury: 1, art: 'sword', d: '+1 once half of them are down.' },
  slaves:  { n: 'Freed Slaves', hp: 7, atk: 2, chg: 1, flk: 1, cost: 3, art: 'club', d: 'Many hands.' },
  herder:  { n: 'Lucanian Herdsmen', hp: 5, atk: 2, chg: 1, flk: 1, cost: 4, light: 1, art: 'bow', kite: 1, d: 'Gives ground without loss and still shoots.' },
  thrace:  { n: 'Thracian Riders', hp: 5, atk: 2, chg: 2, flk: 2, cost: 5, horse: 1, art: 'lhorse', d: 'Quick to turn a flank: adds 2.' },
  german:  { n: 'German Warband', hp: 7, atk: 2, chg: 3, flk: 1, cost: 5, art: 'axe', d: 'The hardest charge on foot.' },
  /* Rome */
  velite:  { n: 'Velites', hp: 4, atk: 2, chg: 0, flk: 1, cost: 3, first: 1, kite: 1, rome: 1, art: 'sling', d: 'Throws first: a unit it finishes off never hits back. Still throws while giving ground.' },
  hastati: { n: 'Hastati', hp: 7, atk: 2, chg: 1, flk: 1, cost: 4, rome: 1, art: 'legion', d: 'Rome\'s first line.' },
  princ:   { n: 'Principes', hp: 7, atk: 3, chg: 1, flk: 1, cost: 6, rome: 1, art: 'legion', d: 'Hits hard every round.' },
  triarii: { n: 'Triarii', hp: 8, atk: 2, chg: 1, flk: 1, cost: 6, brc: 1, spear: 1, steady: 1, rome: 1, art: 'spear', d: 'Never pushed back. Bracing stops 1 more. +1 against horse.' },
  equites: { n: 'Equites', hp: 5, atk: 2, chg: 2, flk: 2, cost: 5, horse: 1, rome: 1, art: 'hhorse', d: 'Horse. Flanks for 2.' },
  socii:   { n: 'Allied Foot', hp: 6, atk: 2, chg: 1, flk: 1, cost: 3, rome: 1, art: 'legion', d: 'Levies from the Italian towns.' },
};
for (const k in U) { U[k].id = k; U[k].hpMax = U[k].hp; U[k].cls = U[k].horse ? 'horse' : U[k].first || U[k].kite ? 'light' : k === 'eleph' ? 'beast' : 'foot'; }
/* one trait each time a unit gains a rank: pick 1 of 2 */
const TR = {
  blade:  { n: 'Killers', d: 'Attack +1.', f: { atk: 1 }, w: 0.55 },
  thick:  { n: 'Hardy', d: '+2 men.', f: { hpMax: 2 }, w: 1 },
  chg:    { n: 'Headlong', d: 'Charge +1.', f: { chg: 1 }, w: 1, no: ['light'] },
  wall:   { n: 'Shield Wall', d: 'Loses no attack when bracing.', f: { wall: 1 }, w: 0.8, no: ['light', 'horse'] },
  brc:    { n: 'Locked Shields', d: 'Bracing stops 1 more.', f: { brc: 1 }, w: 0.9, no: ['light', 'beast'] },
  sting:  { n: 'Spear Hedge', d: 'Bracing against a charge hits 2 harder.', f: { sting: 2 }, w: 0.7, no: ['light', 'horse', 'beast'] },
  flk:    { n: 'Encirclers', d: 'Flanks for 1 more.', f: { flk: 1 }, w: 0.9 },
  steady: { n: 'Immovable', d: 'Never pushed back.', f: { steady: 1 }, w: 0.7, no: ['light', 'horse'], un: 'steady' },
  light:  { n: 'Feigned Flight', d: 'Gives ground without loss.', f: { light: 1 }, w: 0.8, un: 'light' },
  fury:   { n: 'Last Stand', d: '+1 once half of them are down.', f: { fury: 1 }, w: 0.8, un: 'fury' },
  guard:  { n: 'Back to Back', d: 'Can\'t be flanked or surrounded.', f: { guarded: 1 }, w: 0.7, un: 'guarded' },
  spear:  { n: 'Horse Killers', d: '+1 against horse.', f: { spear: 1 }, w: 0.5, un: 'spear' },
};
/* battle unit from a roster unit {t, hp, tr:[...], ...} */
function make(r) {
  const u = Object.assign({}, U[r.t]);
  for (const k of r.tr || []) for (const g in TR[k].f) u[g] = (u[g] || 0) + TR[k].f[g];
  u.hp = r.hp == null ? u.hpMax : Math.min(r.hp, u.hpMax);
  return u;
}
const X = { U, TR, make };
if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.AU = X;
})(typeof self !== 'undefined' ? self : this);
