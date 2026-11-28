// Pure puzzle rules. No DOM, no Three — also used by tools/solve.mjs.
import { SIZE, MAP, DIRS, PIECES, VILLAGERS } from './data.js';

export const terrainAt = (x, y) =>
  x < 0 || y < 0 || x >= SIZE || y >= SIZE ? null : MAP[y][x];

export const onHill = (x, y) => terrainAt(x, y) === 'h';

export function canPlaceOn(type, x, y) {
  const t = terrainAt(x, y);
  if (t !== '.' && t !== 'h') return false;
  if (t === 'h' && PIECES[type].noHill) return false;
  return true;
}

const key = (x, y) => y * SIZE + x;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// Build lookups once per evaluation.
export function analyze(state) {
  const grid = new Map();
  for (const p of state.pieces) grid.set(key(p.x, p.y), p);
  const at = (x, y) => grid.get(key(x, y));
  const homeOf = {};
  for (const [vid, pid] of Object.entries(state.homeOf || {})) {
    const p = state.pieces.find((q) => q.id === pid);
    if (p) homeOf[vid] = p;
  }

  const inNet = (p, net) => p && PIECES[p.type].net && PIECES[p.type].net.includes(net);

  // Flowing water: stream network touching the Spring.
  const flowing = new Set();
  const flood = (seeds, net, out) => {
    const stack = seeds.filter((p) => inNet(p, net));
    for (const p of stack) out.add(p.id);
    while (stack.length) {
      const p = stack.pop();
      for (const [dx, dy] of DIRS) {
        const q = at(p.x + dx, p.y + dy);
        if (inNet(q, net) && !out.has(q.id)) { out.add(q.id); stack.push(q); }
      }
    }
  };
  const springSeeds = [];
  const pathSeeds = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (MAP[y][x] === 'S') for (const [dx, dy] of DIRS) { const q = at(x + dx, y + dy); if (q) springSeeds.push(q); }
    if (MAP[y][x] === 'Q') for (const [dx, dy] of DIRS) { const q = at(x + dx, y + dy); if (q) pathSeeds.push(q); }
  }
  flood(springSeeds, 'water', flowing);
  const linked = new Set();
  flood(pathSeeds, 'path', linked);

  const isTall = (x, y) => terrainAt(x, y) === 'O' || (at(x, y) && PIECES[at(x, y).type].tags.includes('tall'));

  const hasTag = (x, y, tag) => {
    const t = terrainAt(x, y);
    if (t === 'O') return tag === 'tall' || tag === 'shade';
    if (t === 'S') return tag === 'water' || tag === 'flowing';
    const p = at(x, y);
    if (!p) return false;
    if (tag === 'flowing') return flowing.has(p.id);
    if (tag === 'power') return isWorking(p);
    return PIECES[p.type].tags.includes(tag);
  };

  const isWorking = (p) => {
    if (p.type === 'waterwheel') return flowing.has(p.id);
    if (p.type === 'windmill') {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && isTall(p.x + dx, p.y + dy)) return false;
      }
      return true;
    }
    return false;
  };

  return { grid, at, homeOf, flowing, linked, isTall, hasTag, isWorking };
}

// Tiles around (x,y) within Chebyshev distance r (not the tile itself).
function around(x, y, r, fn) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (!dx && !dy) continue;
    const nx = x + dx, ny = y + dy;
    if (terrainAt(nx, ny) === null) continue;
    fn(nx, ny);
  }
}
const countAround = (A, h, r, tag) => {
  let n = 0;
  around(h.x, h.y, r, (x, y) => { if (A.hasTag(x, y, tag)) n++; });
  return n;
};
const anyAround = (A, h, r, tag) => countAround(A, h, r, tag) > 0;
const countSides = (A, h, tag) =>
  DIRS.reduce((n, [dx, dy]) => n + (A.hasTag(h.x + dx, h.y + dy, tag) ? 1 : 0), 0);

export function doorTile(h) {
  const [dx, dy] = DIRS[h.rot || 0];
  return { x: h.x + dx, y: h.y + dy };
}

export function doorLinked(A, h) {
  const d = doorTile(h);
  if (terrainAt(d.x, d.y) === 'Q') return true;
  const p = A.at(d.x, d.y);
  return !!p && A.linked.has(p.id);
}

const findTypeAround = (A, h, r, type, exact) => {
  let found = false;
  around(h.x, h.y, r, (x, y) => {
    const p = A.at(x, y);
    if (p && p.type === type && (!exact || cheb(p, h) === r)) found = true;
  });
  return found;
};

// Main wishes.
export const WISH = {
  pip: (A, h) => {
    const high = PIECES[h.type].tags.includes('high') || onHill(h.x, h.y);
    const rusty = A.homeOf.rusty;
    return high && !(rusty && cheb(rusty, h) <= 2);
  },
  rusty: (A, h) => {
    if (h.rot !== 1) return false;
    if (onHill(h.x, h.y)) return true;
    for (let d = 1; d <= 3; d++) if (A.isTall(h.x + d, h.y)) return false;
    return true;
  },
  marigold: (A, h) => countAround(A, h, 1, 'flower') >= 3,
  bramble: (A, h) =>
    (PIECES[h.type].tags.includes('shade') || anyAround(A, h, 1, 'shade')) && !anyAround(A, h, 2, 'noisy'),
  wren: (A, h) => anyAround(A, h, 2, 'flowing'),
  lily: (A, h) => countSides(A, h, 'water') + (h.type === 'lilyhut' ? 1 : 0) >= 2,
  tobias: (A, h) => anyAround(A, h, 2, 'power') && doorLinked(A, h),
  dot: (A, h) => countAround(A, h, 1, 'light') >= 2,
  bristle: (A, h) => {
    for (const [vid, o] of Object.entries(A.homeOf)) if (vid !== 'bristle' && cheb(o, h) <= 2) return false;
    // Empty homes count as neighbours too.
    let crowded = false;
    around(h.x, h.y, 2, (x, y) => { const p = A.at(x, y); if (p && PIECES[p.type].home) crowded = true; });
    return !crowded && doorLinked(A, h);
  },
  sable: (A, h) => countAround(A, h, 1, 'food') >= 2 && anyAround(A, h, 2, 'light') && !anyAround(A, h, 1, 'water'),
};

// Secret wishes.
export const SECRET = {
  pip: (A, h) => findTypeAround(A, h, 1, 'apple'),
  rusty: (A, h) => findTypeAround(A, h, 2, 'berry'),
  marigold: (A, h) => findTypeAround(A, h, 2, 'beehive'),
  bramble: (A, h) => findTypeAround(A, h, 3, 'beehive', true) && !findTypeAround(A, h, 2, 'beehive'),
  wren: (A, h) => {
    const [dx, dy] = DIRS[h.rot || 0];
    for (let d = 1; d <= 4; d++) if (terrainAt(h.x + dx * d, h.y + dy * d) === 'O') return true;
    return false;
  },
  lily: (A, h) => DIRS.some(([dx, dy]) => A.at(h.x + dx, h.y + dy)?.type === 'firefly'),
  tobias: (A, h) => !!A.homeOf.rusty && cheb(A.homeOf.rusty, h) === 1,
  dot: (A, h) => doorLinked(A, h),
  bristle: (A, h) => {
    const dot = A.homeOf.dot;
    if (!dot) return false;
    const d = cheb(dot, h);
    return Object.entries(A.homeOf).every(([vid, o]) => vid === 'bristle' || cheb(o, h) >= d);
  },
  sable: (A, h) => findTypeAround(A, h, 1, 'beehive'),
};

// Full check of the town for the given villagers.
export function evaluate(state, villagerIds = VILLAGERS.map((v) => v.id)) {
  const A = analyze(state);
  const result = {};
  for (const vid of villagerIds) {
    const h = A.homeOf[vid];
    result[vid] = h
      ? { housed: true, happy: WISH[vid](A, h), secret: SECRET[vid](A, h), linked: doorLinked(A, h) }
      : { housed: false, happy: false, secret: false, linked: false };
  }
  const all = villagerIds.map((v) => result[v]);
  return {
    villagers: result,
    allHappy: all.every((r) => r.happy),
    tidy: all.every((r) => r.linked),
    allSecrets: all.every((r) => r.secret),
    analysis: A,
  };
}
