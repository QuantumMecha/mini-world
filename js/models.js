// Low-poly toy-diorama models, all built from simple shapes.
import * as THREE from '../vendor/three.module.min.js';

const C = {
  grass: 0x8cc66a, grassHill: 0x9fd477, dirt: 0x8b5e3c, dirtDark: 0x6a4630,
  stone: 0xbdb6a6, stoneDark: 0x948d80, water: 0x5ab4e5, waterDeep: 0x3f8fc4, dry: 0xa98b66,
  wood: 0xa8743f, woodDark: 0x7a5230, cream: 0xf4e9d2, red: 0xd9534f, cap: 0xe0564a,
  leaf: 0x5aa64a, leafLight: 0x7cc25a, pine: 0x3f8a4f, doorC: 0x5a3a22, path: 0xd8c39a,
  glow: 0xffd66b, teal: 0x6fe3d4, pink: 0xf29bc0, yellow: 0xf2c94c,
};
export const COLORS = C;

export function mat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, flatShading: true, ...o });
  m.userData.base = new THREE.Color(color);
  if (o.emissive !== undefined) {
    m.userData.baseEmissive = new THREE.Color(o.emissive);
    m.userData.emissiveBoost = o.emissiveIntensity ?? 1;
  }
  return m;
}

function mesh(geo, color, x = 0, y = 0, z = 0, o) {
  const m = new THREE.Mesh(geo, color instanceof THREE.Material ? color : mat(color, o));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
const cyl = (rt, rb, h, c, x, y, z, seg = 8, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z, o);
const cone = (r, h, c, x, y, z, seg = 7, o) => mesh(new THREE.ConeGeometry(r, h, seg), c, x, y, z, o);
const ball = (r, c, x, y, z, detail = 0, o) => mesh(new THREE.IcosahedronGeometry(r, detail), c, x, y, z, o);
// Triangular roof running along z, apex up, base at y.
function prism(w, h, d, c, x, y, z) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  return mesh(geo, c, x, y, z);
}
const glowMat = (c) => mat(c, { emissive: c, emissiveIntensity: 0.9 });

function door(g, w = 0.16, h = 0.24, z = 0.3, y = 0) {
  g.add(box(w, h, 0.04, C.doorC, 0, y + h / 2, z));
}

// Seeded wobble so trees aren't identical but stay stable between rebuilds.
function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

const BUILD = {
  mushroom(g) {
    g.add(cyl(0.2, 0.24, 0.42, C.cream, 0, 0.21, 0));
    const capGeo = new THREE.SphereGeometry(0.4, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    const capM = mesh(capGeo, C.cap, 0, 0.38, 0);
    capM.scale.y = 0.8;
    g.add(capM);
    for (const [a, h] of [[0.4, 0.62], [2.1, 0.58], [3.6, 0.6], [5.0, 0.55], [1.2, 0.7]]) {
      g.add(ball(0.05, C.cream, Math.sin(a) * 0.27, h, Math.cos(a) * 0.27));
    }
    door(g, 0.13, 0.22, 0.225);
    g.add(cyl(0.05, 0.05, 0.02, C.glow, 0.12, 0.28, 0.2, 8, { emissive: C.glow, emissiveIntensity: 0.3 }));
    g.children.at(-1).rotation.x = Math.PI / 2;
  },
  cabin(g) {
    g.add(box(0.66, 0.42, 0.56, C.wood, 0, 0.21, 0));
    for (let i = 0; i < 4; i++) g.add(box(0.68, 0.025, 0.58, C.woodDark, 0, 0.06 + i * 0.1, 0));
    g.add(prism(0.8, 0.32, 0.66, C.red, 0, 0.42, 0));
    g.add(box(0.1, 0.3, 0.1, C.stoneDark, 0.2, 0.7, -0.12));
    door(g, 0.14, 0.24, 0.29);
    g.add(box(0.12, 0.1, 0.03, C.glow, -0.18, 0.26, 0.285, { emissive: C.glow, emissiveIntensity: 0.3 }));
    g.userData.chimney = new THREE.Vector3(0.2, 0.9, -0.12);
  },
  treehouse(g) {
    g.add(cyl(0.1, 0.15, 1.2, C.woodDark, 0, 0.6, 0));
    g.add(cyl(0.36, 0.36, 0.05, C.wood, 0, 0.6, 0, 8));
    g.add(box(0.4, 0.3, 0.36, C.wood, 0, 0.78, 0));
    g.add(cone(0.34, 0.25, C.red, 0, 1.05, 0, 4));
    g.children.at(-1).rotation.y = Math.PI / 4;
    door(g, 0.12, 0.2, 0.185, 0.63);
    for (let i = 0; i < 4; i++) g.add(box(0.16, 0.025, 0.025, C.wood, 0, 0.1 + i * 0.13, 0.3));
    g.add(box(0.02, 0.55, 0.02, C.wood, -0.08, 0.3, 0.3));
    g.add(box(0.02, 0.55, 0.02, C.wood, 0.08, 0.3, 0.3));
    g.add(ball(0.42, C.leaf, -0.05, 1.42, -0.05, 0));
    g.add(ball(0.28, C.leafLight, 0.22, 1.3, 0.1, 0));
    g.userData.sway = [g.children.at(-1), g.children.at(-2)];
  },
  burrow(g) {
    const m = mesh(new THREE.SphereGeometry(0.42, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), C.grassHill, 0, 0, 0);
    m.scale.y = 0.75;
    g.add(m);
    const d = cyl(0.13, 0.13, 0.04, C.doorC, 0, 0.14, 0.36, 10);
    d.rotation.x = Math.PI / 2;
    g.add(d);
    g.add(box(0.36, 0.03, 0.18, C.stone, 0, 0.015, 0.42));
    g.add(ball(0.05, C.pink, 0.2, 0.3, 0.12));
    g.add(ball(0.05, C.yellow, -0.15, 0.28, 0.18));
    g.add(cyl(0.025, 0.025, 0.2, C.stoneDark, -0.12, 0.38, -0.1));
  },
  lilyhut(g) {
    g.add(cyl(0.26, 0.28, 0.4, 0xe9e1c4, 0, 0.2, 0, 9));
    g.add(cone(0.4, 0.38, 0x5fae63, 0, 0.58, 0, 9));
    g.add(ball(0.08, C.pink, 0, 0.8, 0));
    door(g, 0.12, 0.22, 0.27);
    const pad = cyl(0.18, 0.18, 0.02, 0x4f9a4f, 0.28, 0.02, 0.25, 9);
    g.add(pad);
  },
  pine(g, r) {
    g.add(cyl(0.06, 0.08, 0.3, C.woodDark, 0, 0.15, 0));
    const s = 0.9 + r() * 0.2;
    const parts = [cone(0.4 * s, 0.6, C.pine, 0, 0.5, 0), cone(0.32 * s, 0.5, C.pine, 0, 0.82, 0), cone(0.22 * s, 0.42, C.pine, 0, 1.1, 0)];
    parts.forEach((p) => g.add(p));
    g.userData.sway = parts;
  },
  oak(g, r) {
    g.add(cyl(0.07, 0.1, 0.5, C.woodDark, 0, 0.25, 0));
    const a = ball(0.38, C.leaf, 0, 0.72, 0, 0);
    const b = ball(0.26, C.leafLight, 0.18 * (r() - 0.5) * 2, 0.95, 0.1, 0);
    g.add(a, b);
    g.userData.sway = [a, b];
  },
  apple(g) {
    g.add(cyl(0.07, 0.1, 0.45, C.woodDark, 0, 0.22, 0));
    const a = ball(0.38, 0x6cb34e, 0, 0.7, 0, 0);
    g.add(a);
    for (const [x, y, z] of [[0.3, 0.7, 0.15], [-0.25, 0.62, 0.22], [0.1, 0.95, 0.25], [-0.15, 0.85, -0.28], [0.28, 0.55, -0.15]]) {
      g.add(ball(0.06, 0xd93a3a, x, y, z));
    }
    for (const [x, y, z] of [[-0.3, 0.8, 0.0], [0.05, 1.05, -0.1], [0.22, 0.85, 0.28]]) g.add(ball(0.055, 0xffc3d8, x, y, z));
    g.userData.sway = [a];
  },
  berry(g) {
    g.add(ball(0.25, 0x4c8f45, -0.08, 0.2, 0, 0));
    g.add(ball(0.2, 0x5aa04f, 0.15, 0.17, 0.08, 0));
    for (const [x, y, z] of [[-0.15, 0.32, 0.18], [0.05, 0.36, 0.12], [0.25, 0.25, 0.2], [-0.25, 0.22, 0.12], [0.1, 0.22, -0.18]]) {
      g.add(ball(0.045, 0x4a5bd6, x, y, z));
    }
  },
  flowers(g, r) {
    g.add(box(0.7, 0.08, 0.7, 0x7a5232, 0, 0.04, 0));
    const cols = [0xf28fb4, 0xf2d24c, 0xffffff, 0xb48ef2, 0xf27a5a];
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 0.21 + (r() - 0.5) * 0.06;
      const z = (Math.floor(i / 3) - 1) * 0.21 + (r() - 0.5) * 0.06;
      g.add(cyl(0.012, 0.012, 0.16, 0x4f9a3f, x, 0.16, z, 4));
      g.add(ball(0.06, cols[i % cols.length], x, 0.25, z));
    }
  },
  beehive(g) {
    g.add(box(0.1, 0.25, 0.1, C.woodDark, 0, 0.12, 0));
    g.add(box(0.36, 0.04, 0.36, C.wood, 0, 0.26, 0));
    g.add(cyl(0.18, 0.2, 0.14, C.yellow, 0, 0.35, 0, 10));
    g.add(cyl(0.16, 0.18, 0.12, 0xe6b83a, 0, 0.47, 0, 10));
    g.add(cyl(0.1, 0.16, 0.12, C.yellow, 0, 0.58, 0, 10));
    const hole = cyl(0.04, 0.04, 0.02, 0x3a2a1a, 0, 0.36, 0.19, 8);
    hole.rotation.x = Math.PI / 2;
    g.add(hole);
    const bees = [];
    for (let i = 0; i < 3; i++) {
      const b = ball(0.035, 0x222222, 0, 0.5, 0);
      b.castShadow = false;
      g.add(b);
      bees.push(b);
    }
    g.userData.bees = bees;
  },
  glowshroom(g) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * 0.25, z = Math.sin(a) * 0.25;
      const h = 0.12 + (i % 3) * 0.04;
      g.add(cyl(0.025, 0.03, h, C.cream, x, h / 2, z, 5));
      g.add(mesh(new THREE.SphereGeometry(0.08, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), glowMat(C.teal), x, h, z));
    }
    g.userData.glow = true;
  },
  pond(g) {
    g.add(cyl(0.4, 0.4, 0.04, C.water, 0, 0.02, 0, 12));
    g.userData.water = g.children.at(-1);
    pebbles(g, 0.42, 10);
  },
  lilypond(g) {
    BUILD.pond(g);
    for (const [x, z] of [[0.15, 0.1], [-0.15, -0.12], [-0.05, 0.2]]) g.add(cyl(0.09, 0.09, 0.015, 0x4f9a4f, x, 0.05, z, 8));
    g.add(ball(0.05, C.pink, 0.15, 0.08, 0.1));
    g.add(ball(0.04, 0xffffff, -0.15, 0.07, -0.12));
  },
  firefly(g) {
    g.add(cyl(0.4, 0.4, 0.04, 0x3f7fb4, 0, 0.02, 0, 12));
    g.userData.water = g.children.at(-1);
    pebbles(g, 0.42, 10);
    const flies = [];
    for (let i = 0; i < 6; i++) {
      const f = ball(0.025, 0xfff07a, 0, 0.3, 0, 0, { emissive: 0xfff07a, emissiveIntensity: 1 });
      f.castShadow = false;
      g.add(f);
      flies.push(f);
    }
    g.userData.flies = flies;
  },
  well(g) {
    g.add(cyl(0.22, 0.24, 0.24, C.stone, 0, 0.12, 0, 9));
    g.add(cyl(0.17, 0.17, 0.02, C.waterDeep, 0, 0.23, 0, 9));
    g.add(box(0.04, 0.5, 0.04, C.wood, -0.2, 0.35, 0));
    g.add(box(0.04, 0.5, 0.04, C.wood, 0.2, 0.35, 0));
    const roof = prism(0.56, 0.2, 0.3, C.red, 0, 0.6, 0);
    roof.rotation.y = Math.PI / 2;
    g.add(roof);
    g.add(cyl(0.05, 0.04, 0.07, C.woodDark, 0.05, 0.42, 0));
  },
  windmill(g) {
    g.add(cyl(0.18, 0.3, 1.1, C.cream, 0, 0.55, 0, 8));
    g.add(cone(0.24, 0.3, C.red, 0, 1.25, 0, 8));
    door(g, 0.12, 0.2, 0.27);
    const hub = new THREE.Group();
    hub.position.set(0, 0.95, 0.24);
    hub.add(cyl(0.05, 0.05, 0.08, C.woodDark, 0, 0, 0, 6));
    hub.children[0].rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(box(0.03, 0.45, 0.02, C.woodDark, 0, 0.25, 0.03));
      arm.add(box(0.13, 0.36, 0.015, 0xf7f1e3, 0.07, 0.28, 0.03));
      hub.add(arm);
    }
    g.add(hub);
    g.userData.spinner = hub;
  },
  lantern(g) {
    g.add(box(0.05, 0.6, 0.05, 0x4a3a2a, 0, 0.3, 0));
    g.add(box(0.2, 0.03, 0.04, 0x4a3a2a, 0.08, 0.6, 0));
    g.add(box(0.12, 0.14, 0.12, C.glow, 0.15, 0.5, 0, { emissive: C.glow, emissiveIntensity: 0.9 }));
    g.add(cone(0.1, 0.07, 0x4a3a2a, 0.15, 0.6, 0, 4));
    g.children.at(-1).rotation.y = Math.PI / 4;
    g.userData.glow = true;
  },

  // Keepsakes
  k_chime(g) {
    g.add(box(0.04, 0.6, 0.04, C.wood, 0, 0.3, 0));
    g.add(box(0.3, 0.03, 0.03, C.wood, 0.1, 0.58, 0));
    const bits = [];
    for (let i = 0; i < 3; i++) { const b = ball(0.05, 0xb07a3a, 0.02 + i * 0.09, 0.45 - (i % 2) * 0.05, 0); g.add(b); bits.push(b); }
    g.userData.sway = bits;
  },
  k_cart(g) {
    g.add(box(0.45, 0.2, 0.3, C.wood, 0, 0.22, 0));
    for (const x of [-0.15, 0.15]) { const w = cyl(0.1, 0.1, 0.04, C.woodDark, x, 0.1, 0.17, 8); w.rotation.x = Math.PI / 2; g.add(w); }
    for (let i = 0; i < 3; i++) g.add(ball(0.08, 0xd9a35a, -0.12 + i * 0.12, 0.36, 0));
  },
  k_arch(g) {
    const a = mesh(new THREE.TorusGeometry(0.3, 0.04, 5, 12, Math.PI), 0x4f9a3f, 0, 0.3, 0);
    g.add(a);
    for (let i = 0; i < 7; i++) { const t = (i / 6) * Math.PI; g.add(ball(0.06, 0xe84a5f, Math.cos(t) * 0.3, 0.3 + Math.sin(t) * 0.3, 0.03)); }
  },
  k_hammock(g) {
    g.add(box(0.05, 0.45, 0.05, C.woodDark, -0.3, 0.22, 0));
    g.add(box(0.05, 0.45, 0.05, C.woodDark, 0.3, 0.22, 0));
    const h = mesh(new THREE.TorusGeometry(0.3, 0.06, 4, 10, Math.PI), 0xe8d6a0, 0, 0.4, 0);
    h.rotation.z = Math.PI;
    h.scale.y = 0.5;
    g.add(h);
  },
  k_stump(g) {
    g.add(cyl(0.22, 0.26, 0.25, C.wood, 0, 0.12, 0, 9));
    g.add(cyl(0.2, 0.2, 0.01, 0xd9b48a, 0, 0.255, 0, 9));
    g.add(box(0.03, 0.18, 0.03, 0x333333, 0.05, 0.36, 0));
    g.add(ball(0.04, 0x333333, 0.03, 0.27, 0));
  },
  k_lamp(g) {
    g.add(cyl(0.03, 0.03, 0.35, 0x4f9a3f, 0, 0.17, 0, 5));
    g.add(cone(0.14, 0.2, C.pink, 0, 0.42, 0, 6, { emissive: C.pink, emissiveIntensity: 0.6 }));
    g.children.at(-1).rotation.x = Math.PI;
    g.userData.glow = true;
  },
  k_sacks(g) {
    g.add(ball(0.17, 0xe9dcc0, -0.1, 0.15, 0, 1));
    g.add(ball(0.15, 0xe9dcc0, 0.15, 0.13, 0.05, 1));
    g.add(ball(0.13, 0xe9dcc0, 0.03, 0.33, 0, 1));
  },
  k_lanterns(g) {
    g.add(box(0.04, 0.6, 0.04, C.woodDark, -0.32, 0.3, 0));
    g.add(box(0.04, 0.6, 0.04, C.woodDark, 0.32, 0.3, 0));
    for (let i = 0; i < 4; i++) g.add(ball(0.06, 0xe84a3a, -0.2 + i * 0.13, 0.5 - Math.sin((i / 3) * Math.PI) * 0.06, 0, 0, { emissive: 0xe84a3a, emissiveIntensity: 0.6 }));
    g.userData.glow = true;
  },
  k_stool(g) {
    g.add(cyl(0.18, 0.2, 0.3, C.woodDark, 0, 0.15, 0, 8));
    g.add(cyl(0.17, 0.17, 0.01, 0xd9b48a, 0, 0.305, 0, 8));
    g.add(ball(0.05, 0xe84a5f, 0.2, 0.06, 0.1));
  },
  k_trinkets(g) {
    const cols = [0x6fd3e3, 0xf2c94c, 0xe36fb4, 0xc0c0c0];
    for (let i = 0; i < 6; i++) {
      const m = mesh(new THREE.OctahedronGeometry(0.06 + (i % 2) * 0.03), mat(cols[i % 4], { emissive: cols[i % 4], emissiveIntensity: 0.25 }), Math.cos(i) * 0.15, 0.06 + (i > 3 ? 0.08 : 0), Math.sin(i * 1.7) * 0.15);
      g.add(m);
    }
  },
};

function pebbles(g, r, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const p = mesh(new THREE.DodecahedronGeometry(0.05), C.stoneDark, Math.cos(a) * r, 0.03, Math.sin(a) * r);
    g.add(p);
  }
}

// links: [n, e, s, w] booleans for joined neighbours.
function netShape(g, links, color, y, width, o) {
  const w = width;
  g.add(box(w, 0.03, w, color, 0, y, 0, o));
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  dirs.forEach(([dx, dz], i) => {
    if (!links[i]) return;
    const len = (1 - w) / 2 + 0.001;
    const off = w / 2 + len / 2;
    g.add(box(dx ? len : w, 0.03, dz ? len : w, color, dx * off, y, dz * off, o));
  });
  g.children.forEach((c) => { c.castShadow = false; });
}

function buildStream(g, o) {
  const color = o.flowing ? C.water : C.dry;
  const before = g.children.length;
  netShape(g, o.waterLinks || [0, 0, 0, 0], color, 0.012, 0.5, o.flowing ? { emissive: 0x2a6f9a, emissiveIntensity: 0.15 } : {});
  g.userData.water = o.flowing ? g.children.slice(before) : null;
  // banks
  const r = rng(o.seed || 1);
  for (let i = 0; i < 4; i++) {
    const a = r() * Math.PI * 2;
    g.add(mesh(new THREE.DodecahedronGeometry(0.04 + r() * 0.03), C.stoneDark, Math.cos(a) * 0.36, 0.03, Math.sin(a) * 0.36));
  }
}

export function buildPiece(type, o = {}) {
  const g = new THREE.Group();
  const r = rng(o.seed || 1);
  if (type === 'path') {
    netShape(g, o.pathLinks || [0, 0, 0, 0], C.path, 0.012, 0.42);
    for (let i = 0; i < 3; i++) {
      const p = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 6), 0xc4ad85, (r() - 0.5) * 0.3, 0.03, (r() - 0.5) * 0.3);
      p.castShadow = false;
      g.add(p);
    }
  } else if (type === 'stream') {
    buildStream(g, o);
  } else if (type === 'waterwheel') {
    buildStream(g, o);
    const wl = o.waterLinks || [0, 0, 0, 0];
    const alongX = (wl[1] || wl[3]) && !(wl[0] || wl[2]);
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.28, 0);
    const holder = new THREE.Group();
    holder.rotation.y = alongX ? 0 : Math.PI / 2;
    holder.add(wheel);
    const rim = mesh(new THREE.TorusGeometry(0.24, 0.025, 4, 12), C.wood, 0, 0, 0);
    wheel.add(rim);
    for (let i = 0; i < 8; i++) {
      const pad = box(0.06, 0.12, 0.14, C.woodDark, 0, 0, 0);
      const a = (i / 8) * Math.PI * 2;
      pad.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0);
      pad.rotation.z = a;
      wheel.add(pad);
    }
    holder.add(box(0.05, 0.32, 0.05, C.woodDark, 0, 0.16, 0.12));
    holder.add(box(0.05, 0.32, 0.05, C.woodDark, 0, 0.16, -0.12));
    g.add(holder);
    if (o.working) g.userData.wheel = wheel;
  } else if (type === 'bridge') {
    buildStream(g, o);
    const pl = o.pathLinks || [0, 0, 0, 0];
    const wl = o.waterLinks || [0, 0, 0, 0];
    const alongX = (pl[1] || pl[3]) ? true : (pl[0] || pl[2]) ? false : !!(wl[0] || wl[2]);
    const deck = new THREE.Group();
    deck.rotation.y = alongX ? Math.PI / 2 : 0;
    for (let i = 0; i < 6; i++) {
      const z = -0.45 + i * 0.18;
      const lift = Math.sin(((i + 0.5) / 6) * Math.PI) * 0.12;
      deck.add(box(0.42, 0.04, 0.16, C.wood, 0, 0.06 + lift, z));
    }
    deck.add(box(0.03, 0.12, 0.9, C.woodDark, 0.22, 0.22, 0));
    deck.add(box(0.03, 0.12, 0.9, C.woodDark, -0.22, 0.22, 0));
    g.add(deck);
  } else if (BUILD[type]) {
    BUILD[type](g, r);
  }
  g.userData.type = type;
  return g;
}

// Fixed scenery.
export function buildOwlTree() {
  const g = new THREE.Group();
  g.add(cyl(0.38, 0.55, 2.2, C.woodDark, 0, 1.1, 0, 9));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const root = box(0.18, 0.12, 0.6, C.woodDark, Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5);
    root.rotation.y = -a + Math.PI / 2;
    g.add(root);
  }
  const hollow = cyl(0.16, 0.16, 0.05, 0x2a1a10, 0, 1.55, 0.42, 10);
  hollow.rotation.x = Math.PI / 2 - 0.15;
  g.add(hollow);
  const crowns = [];
  for (const [x, y, z, s, c] of [[0, 2.6, 0, 1.05, 0x4c9a45], [0.6, 2.3, 0.3, 0.7, 0x5aa64a], [-0.6, 2.35, -0.2, 0.75, 0x479040], [0.1, 3.2, -0.1, 0.65, 0x6cb34e], [-0.3, 2.2, 0.55, 0.55, 0x5aa64a]]) {
    const b = ball(s, c, x, y, z, 0);
    g.add(b);
    crowns.push(b);
  }
  g.userData.sway = crowns;
  g.userData.hollow = new THREE.Vector3(0, 1.75, 0.55);
  return g;
}

export function buildSpring() {
  const g = new THREE.Group();
  g.add(cyl(0.34, 0.34, 0.05, C.water, 0, 0.03, 0, 12, { emissive: 0x2a6f9a, emissiveIntensity: 0.2 }));
  g.userData.water = [g.children[0]];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.add(mesh(new THREE.DodecahedronGeometry(0.09 + (i % 3) * 0.03), C.stone, Math.cos(a) * 0.4, 0.06, Math.sin(a) * 0.4));
  }
  const bubbles = [];
  for (let i = 0; i < 4; i++) {
    const b = ball(0.035, 0xdff4ff, 0, 0.05, 0);
    b.castShadow = false;
    g.add(b);
    bubbles.push(b);
  }
  g.userData.bubbles = bubbles;
  return g;
}

export function buildSquare() {
  const g = new THREE.Group();
  g.add(cyl(0.48, 0.48, 0.04, 0xd9c7a0, 0, 0.02, 0, 12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const s = cyl(0.08, 0.08, 0.02, 0xc4ad85, Math.cos(a) * 0.32, 0.05, Math.sin(a) * 0.32, 6);
    s.castShadow = false;
    g.add(s);
  }
  g.add(box(0.05, 0.55, 0.05, C.woodDark, 0, 0.27, 0));
  g.add(box(0.3, 0.1, 0.03, C.wood, 0.08, 0.48, 0));
  g.add(box(0.26, 0.09, 0.03, C.wood, -0.06, 0.34, 0.01));
  g.children.at(-1).rotation.y = 0.6;
  return g;
}

export function buildRock(seed) {
  const g = new THREE.Group();
  const r = rng(seed);
  g.add(mesh(new THREE.DodecahedronGeometry(0.3), C.stoneDark, 0, 0.2, 0));
  g.add(mesh(new THREE.DodecahedronGeometry(0.18), C.stone, 0.25 * (r() - 0.3), 0.12, 0.25));
  g.add(mesh(new THREE.DodecahedronGeometry(0.12), C.stone, -0.25, 0.08, -0.1 + r() * 0.1));
  g.children[0].rotation.set(r(), r(), r());
  return g;
}

export function buildIslandBase(size) {
  const g = new THREE.Group();
  const half = size / 2;
  // Stepped dirt layers. Straight sides, so the camera can see them.
  const layers = [
    [5.0, 0.45, C.dirt], [4.55, 0.45, C.dirtDark], [3.9, 0.45, 0x5a3b28], [3.0, 0.45, 0x4a3122], [1.9, 0.4, 0x3f2a1d],
  ];
  let y = -0.0;
  layers.forEach(([hw, h, c], i) => {
    const m = box(hw * 2, h, hw * 2, c, (i % 2 ? 0.12 : -0.08) * i, y - h / 2, (i % 2 ? -0.1 : 0.06) * i);
    m.castShadow = false;
    g.add(m);
    y -= h;
  });
  const r = rng(7);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const d = half * (0.4 + r() * 0.8);
    const root = cyl(0.03, 0.01, 0.5 + r() * 0.7, 0x6a4a2e, Math.cos(a) * d * 0.6, -1.6 - r() * 0.9, Math.sin(a) * d * 0.6, 4);
    root.rotation.z = (r() - 0.5) * 0.5;
    g.add(root);
  }
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2;
    g.add(mesh(new THREE.DodecahedronGeometry(0.15 + r() * 0.2), C.stoneDark, Math.cos(a) * half * 0.8, -0.5 - r() * 0.6, Math.sin(a) * half * 0.8));
  }
  return g;
}

export function buildCloud(seed) {
  const g = new THREE.Group();
  const r = rng(seed);
  const m = mat(0xffffff, { roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + r() * 0.5, 1), m);
    b.position.set((i - 2) * 0.6, r() * 0.3, (r() - 0.5) * 0.6);
    g.add(b);
  }
  return g;
}

// Emoji drawn onto a sprite. bg = circle colour behind it (optional).
const texCache = new Map();
export function emojiTexture(emoji, bg) {
  const k = emoji + (bg || '');
  if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  if (bg) {
    x.fillStyle = bg;
    x.beginPath();
    x.arc(64, 64, 58, 0, Math.PI * 2);
    x.fill();
    x.lineWidth = 6;
    x.strokeStyle = 'rgba(255,255,255,0.9)';
    x.stroke();
  }
  x.font = `${bg ? 74 : 96}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(emoji, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(k, t);
  return t;
}

export function emojiSprite(emoji, size = 0.6, bg) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexture(emoji, bg), transparent: true, depthWrite: false }));
  s.scale.set(size, size, size);
  return s;
}
