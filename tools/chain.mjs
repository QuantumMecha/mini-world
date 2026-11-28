// Checks the gift chain: who can be made happy with the pieces you own,
// round by round, as gifts come in. Each step is confirmed by the solver.
//   node tools/chain.mjs
import { execFileSync } from 'node:child_process';
import { VILLAGERS, START } from '../js/data.js';

const sum = (c, ...types) => types.reduce((n, t) => n + (c[t] || 0), 0);
const LIGHTS = ['lantern', 'glowshroom', 'firefly'];
const FOOD = ['apple', 'berry', 'beehive'];

// What each villager needs to be happy on their own (others can be moved away).
const CAN = {
  pip: () => true, rusty: () => true, wren: () => true, bristle: () => true, bramble: () => true,
  lily: (c) => sum(c, 'lilyhut', 'stream', 'waterwheel', 'bridge', 'lilypond', 'firefly', 'pond', 'well') >= 1,
  marigold: (c) => sum(c, 'flowers', 'apple', 'lilypond') >= 3,
  tobias: (c) => sum(c, 'windmill', 'waterwheel') >= 1,
  dot: (c) => sum(c, ...LIGHTS) >= 2,
  sable: (c) => sum(c, ...FOOD) >= 2 && sum(c, ...LIGHTS) >= 1,
};

function confirm(vid, stock) {
  const out = execFileSync('node', ['tools/solve.mjs', '1', 'main', '250000'], {
    env: { ...process.env, ONLY: vid, STOCK: JSON.stringify(stock) }, encoding: 'utf8',
  });
  return out.includes('1/1 runs solved');
}

let stock = { ...START };
const claimed = new Set();
let round = 0;
let ok = true;
while (claimed.size < VILLAGERS.length) {
  round++;
  const now = VILLAGERS.filter((v) => !claimed.has(v.id) && CAN[v.id](stock));
  if (!now.length) { console.log('STUCK. Never happy:', VILLAGERS.filter((v) => !claimed.has(v.id)).map((v) => v.name).join(', ')); ok = false; break; }
  const blocked = VILLAGERS.filter((v) => !claimed.has(v.id) && !now.includes(v));
  console.log(`Round ${round}: can do ${now.map((v) => v.name).join(', ')}`);
  for (const v of now) {
    if (!confirm(v.id, stock)) { console.log(`  !! solver could not make ${v.name} happy with this stock`); ok = false; }
  }
  for (const v of blocked) {
    if (confirm(v.id, stock)) { console.log(`  !! ${v.name} was thought blocked but the solver made them happy`); ok = false; }
  }
  for (const v of now) {
    claimed.add(v.id);
    for (const [t, n] of Object.entries(v.gift)) stock[t] = (stock[t] || 0) + n;
  }
}
console.log(ok ? 'Chain OK.' : 'Chain has problems.');
