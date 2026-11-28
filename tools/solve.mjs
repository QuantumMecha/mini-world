// Searches for layouts that make everyone happy, to check the level is
// solvable and has many solutions.
//   node tools/solve.mjs [runs] [goal]   goal: main | tidy | all
import { SIZE, PIECES, VILLAGERS, START } from '../js/data.js';
import { evaluate, canPlaceOn, doorTile, terrainAt } from '../js/rules.js';

const runs = Number(process.argv[2] || 10);
const goal = process.argv[3] || 'main';
// ONLY=pip checks a single villager; STOCK='{"oak":1}' overrides what pieces exist.
const VIDS = process.env.ONLY ? process.env.ONLY.split(',') : VILLAGERS.map((v) => v.id);

const stock = {};
// Everything you can own by the end: start pieces plus every villager's gift.
for (const src of [START, ...VILLAGERS.map((v) => v.gift)]) for (const [t, n] of Object.entries(src)) stock[t] = (stock[t] || 0) + n;
if (process.env.STOCK) { for (const k of Object.keys(stock)) delete stock[k]; Object.assign(stock, JSON.parse(process.env.STOCK)); }
const types = Object.keys(stock);

const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];

// Steps from a door to the path network, walking over empty tiles or paths.
function linkDistance(state, A, h) {
  const start = doorTile(h);
  const occupied = new Map(state.pieces.map((p) => [p.y * SIZE + p.x, p]));
  const seen = new Set([start.y * SIZE + start.x]);
  let frontier = [start];
  for (let d = 0; d < 20 && frontier.length; d++) {
    const next = [];
    for (const { x, y } of frontier) {
      const t = terrainAt(x, y);
      if (t === null) continue;
      if (t === 'Q') return d;
      const p = occupied.get(y * SIZE + x);
      if (p && A.linked.has(p.id)) return d;
      const walkable = (t === '.' || t === 'h') && (!p || PIECES[p.type].net?.includes('path'));
      if (!walkable) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (y + dy) * SIZE + x + dx;
        if (!seen.has(k)) { seen.add(k); next.push({ x: x + dx, y: y + dy }); }
      }
    }
    frontier = next;
  }
  return 20;
}

// Partial credit for "N or more" wishes so the search has a slope to climb.
function soft(A, v) {
  const h = A.homeOf[v];
  if (!h) return 0;
  const count = (r, tag) => {
    let n = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx || dy) && A.hasTag(h.x + dx, h.y + dy, tag)) n++;
    return n;
  };
  if (v === 'marigold') return 2 * Math.min(count(1, 'flower'), 3);
  if (v === 'dot') return 3 * Math.min(count(1, 'light'), 2);
  if (v === 'sable') return 2 * Math.min(count(1, 'food'), 2) + (count(1, 'water') ? 0 : 2);
  return 0;
}

const NEEDS_LINK = new Set(['tobias', 'bristle']);
function score(state) {
  const r = evaluate(state, VIDS);
  const A = r.analysis;
  let s = 0;
  for (const v of VIDS) {
    const x = r.villagers[v];
    s += x.happy ? 10 : soft(A, v);
    const wantLink = goal !== 'main' || NEEDS_LINK.has(v) || (goal === 'all' && v === 'dot');
    if (wantLink && A.homeOf[v]) s += x.linked ? 2 : -0.4 * linkDistance(state, A, A.homeOf[v]);
    if (goal === 'all') s += x.secret ? 3 : 0;
  }
  return { s, r };
}

function done(r) {
  if (!r.allHappy) return false;
  if (goal === 'tidy' || goal === 'all') if (!r.tidy) return false;
  if (goal === 'all') if (!r.allSecrets) return false;
  return true;
}

function emptyTiles(state) {
  const used = new Set(state.pieces.map((p) => p.y * SIZE + p.x));
  const out = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!used.has(y * SIZE + x)) out.push([x, y]);
  return out;
}

let nextId = 1;
function mutate(state) {
  const s = { pieces: state.pieces.map((p) => ({ ...p })), homeOf: { ...state.homeOf } };
  const m = rnd(10);
  const counts = {};
  for (const p of s.pieces) counts[p.type] = (counts[p.type] || 0) + 1;
  if (m < 3 && s.pieces.length) {
    // move a piece
    const p = pick(s.pieces);
    const [x, y] = pick(emptyTiles(s));
    if (canPlaceOn(p.type, x, y)) { p.x = x; p.y = y; }
  } else if (m < 4 && s.pieces.length) {
    // nudge a piece one step
    const p = pick(s.pieces);
    const x = p.x + rnd(3) - 1, y = p.y + rnd(3) - 1;
    if (canPlaceOn(p.type, x, y) && !s.pieces.some((q) => q.x === x && q.y === y)) { p.x = x; p.y = y; }
  } else if (m < 5) {
    // rotate a home
    const homes = s.pieces.filter((p) => PIECES[p.type].home);
    if (homes.length) pick(homes).rot = rnd(4);
  } else if (m < 6) {
    // swap villagers or move one to another home
    const homes = s.pieces.filter((p) => PIECES[p.type].home);
    const v = pick(VIDS);
    const h = pick(homes);
    if (h) {
      const other = Object.keys(s.homeOf).find((k) => s.homeOf[k] === h.id);
      if (other) s.homeOf[other] = s.homeOf[v];
      s.homeOf[v] = h.id;
    }
  } else if (m < 7) {
    // grow a path off the network
    if ((counts.path || 0) < stock.path) {
      const net = s.pieces.filter((p) => p.type === 'path' || p.type === 'bridge');
      const roots = net.length && rnd(2) ? net.map((p) => [p.x, p.y]) : [[4, 4]];
      const [rx, ry] = pick(roots);
      const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const x = rx + dx, y = ry + dy;
      if (canPlaceOn('path', x, y) && !s.pieces.some((q) => q.x === x && q.y === y)) s.pieces.push({ id: 'p' + nextId++, type: 'path', x, y, rot: 0 });
    }
  } else if (m < 8) {
    // add a piece
    const t = pick(types);
    if ((counts[t] || 0) < stock[t]) {
      const [x, y] = pick(emptyTiles(s));
      if (canPlaceOn(t, x, y)) s.pieces.push({ id: 'p' + nextId++, type: t, x, y, rot: rnd(4) });
    }
  } else if (s.pieces.length) {
    // remove a non-home piece
    const p = pick(s.pieces);
    if (!PIECES[p.type].home) s.pieces = s.pieces.filter((q) => q !== p);
  }
  return s;
}

function initial() {
  const s = { pieces: [], homeOf: {} };
  const homeTypes = types.filter((t) => PIECES[t].home).flatMap((t) => Array(stock[t]).fill(t));
  for (const t of homeTypes) {
    for (let k = 0; k < 50; k++) {
      const [x, y] = pick(emptyTiles(s));
      if (canPlaceOn(t, x, y)) { s.pieces.push({ id: 'p' + nextId++, type: t, x, y, rot: rnd(4) }); break; }
    }
  }
  const homes = s.pieces.slice();
  VIDS.forEach((v, i) => { s.homeOf[v] = homes[i].id; });
  return s;
}

function anneal(iters = Number(process.argv[4] || 400000)) {
  let cur = initial();
  let { s: cs, r: cr } = score(cur);
  let best = cur, bs = cs;
  for (let i = 0; i < iters; i++) {
    const T = 6 * (1 - i / iters) + 0.05;
    const nxt = mutate(cur);
    const { s: ns, r: nr } = score(nxt);
    if (ns >= cs || Math.random() < Math.exp((ns - cs) / T)) {
      cur = nxt; cs = ns; cr = nr;
      if (cs > bs) { best = cur; bs = cs; }
      if (done(cr)) return { ok: true, state: cur, iters: i };
    }
  }
  return { ok: false, state: best, score: bs, r: evaluate(best, VIDS) };
}

function draw(state) {
  const g = Array.from({ length: SIZE }, (_, y) => Array.from({ length: SIZE }, (_, x) => '  .  '));
  const who = Object.fromEntries(Object.entries(state.homeOf).map(([v, p]) => [p, v]));
  for (const p of state.pieces) {
    const label = who[p.id] ? who[p.id].slice(0, 3).toUpperCase() + '^>v<'[p.rot] : p.type.slice(0, 4);
    g[p.y][p.x] = label.padEnd(5);
  }
  return g.map((r) => r.join('|')).join('\n');
}

let wins = 0;
const sigs = new Set();
for (let k = 0; k < runs; k++) {
  const res = anneal();
  if (res.ok) {
    wins++;
    const sig = VIDS.map((v) => { const p = res.state.pieces.find((q) => q.id === res.state.homeOf[v]); return `${p.x},${p.y}`; }).join(' ');
    sigs.add(sig);
    if (process.env.DUMP && wins === 1) (await import('node:fs')).writeFileSync(process.env.DUMP, JSON.stringify(res.state));
    if (wins <= 2) console.log(`\nSolved in ${res.iters} steps:\n` + draw(res.state));
  } else {
    const fails = VIDS.filter((v) => !res.r.villagers[v].happy);
    console.log(`run ${k}: no solve (score ${res.score}); unhappy: ${fails.join(', ')}`);
  }
}
console.log(`\n${goal}: ${wins}/${runs} runs solved, ${sigs.size} different home layouts`);
