// The 3D island: drawing, camera, clicking on tiles, little animations.
import * as THREE from '../vendor/three.module.min.js';
import { SIZE, MAP, DIRS, PIECES } from './data.js';
import { onHill } from './rules.js';
import {
  buildPiece, buildOwlTree, buildSpring, buildSquare, buildRock, buildIslandBase, buildCloud,
  emojiSprite, mat, COLORS,
} from './models.js';

const HALF = SIZE / 2 - 0.5;
const ROT_Y = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]; // door faces N, E, S, W
const tileTop = (x, y) => (onHill(x, y) ? 0.5 : 0);
const toWorld = (x, y) => new THREE.Vector3(x - HALF, tileTop(x, y), y - HALF);
const tkey = (x, y) => y * SIZE + x;

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    this.yaw = Math.PI / 4;
    this.yawTarget = this.yaw;
    this.zoom = 1;
    this.zoomTarget = 1;
    this.view = 0; // quarter turns
    this.target = new THREE.Vector3(0, -2.4, 0);

    this.hemi = new THREE.HemisphereLight(0xfff6e0, 0x7a8a6a, 1.6);
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.2);
    this.sun.position.set(8, 14, 6);
    this.sun.castShadow = true;
    const phone = window.matchMedia('(pointer: coarse)').matches;
    this.sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.island = new THREE.Group();
    this.scene.add(this.island);
    this.tiles = new THREE.Group();
    this.scenery = new THREE.Group();
    this.piecesG = new THREE.Group();
    this.peopleG = new THREE.Group();
    this.fxG = new THREE.Group();
    this.overlayG = new THREE.Group();
    this.island.add(this.tiles, this.scenery, this.piecesG, this.peopleG, this.fxG, this.overlayG);

    this.pieceObjs = new Map(); // id -> { group, sig, tile }
    this.people = new Map(); // vid -> sprite
    this.fx = [];
    this.bloom = new Float32Array(SIZE * SIZE).fill(0.2);
    this.bloomTarget = new Float32Array(SIZE * SIZE).fill(0.2);
    this.bloomDirty = true;
    this.night = 0;
    this.nightTarget = 0;
    this.time = 0;
    this.raycaster = new THREE.Raycaster();

    this.buildIsland();
    this.buildOverlays();
    this.buildSky();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // ---------- setup ----------
  buildIsland() {
    this.tileTops = [];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const hill = onHill(x, y);
      const h = hill ? 0.8 : 0.3;
      const checker = (x + y) % 2 === 0;
      const top = mat(hill ? (checker ? 0xa6d97c : 0x9bd072) : (checker ? 0x92cb6e : 0x87c264));
      const side = mat(COLORS.dirt);
      const geo = new THREE.BoxGeometry(1, h, 1);
      const m = new THREE.Mesh(geo, [side, side, top, side, side, side]);
      m.position.set(x - HALF, (hill ? 0.5 : 0) - h / 2, y - HALF);
      m.receiveShadow = true;
      m.castShadow = hill;
      m.userData.tile = { x, y };
      m.userData.bloomTile = tkey(x, y);
      this.tiles.add(m);
      this.tileTops.push(top);
    }
    const base = buildIslandBase(SIZE);
    base.position.y = -0.3;
    base.traverse((o) => { o.userData.bloomTile = tkey(5, 5); });
    this.island.add(base);
    this.base = base;

    // Fixed scenery
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const t = MAP[y][x];
      let obj = null;
      if (t === 'S') obj = buildSpring();
      if (t === 'Q') obj = buildSquare();
      if (t === 'R') obj = buildRock(x * 7 + y);
      if (obj) {
        obj.position.copy(toWorld(x, y));
        this.tagTile(obj, x, y);
        this.scenery.add(obj);
        if (t === 'S') this.spring = obj;
      }
    }
    // Owl tree spans a 2x2 block; find its top-left.
    let ox = -1, oy = -1;
    for (let y = 0; y < SIZE && ox < 0; y++) for (let x = 0; x < SIZE; x++) if (MAP[y][x] === 'O') { ox = x; oy = y; break; }
    const owl = buildOwlTree();
    owl.position.set(ox + 0.5 - HALF, 0, oy + 0.5 - HALF);
    owl.traverse((o) => { o.userData.tile = { x: ox, y: oy }; o.userData.bloomTile = tkey(ox, oy); });
    this.scenery.add(owl);
    this.owlTree = owl;
    this.owlTiles = [tkey(ox, oy), tkey(ox + 1, oy), tkey(ox, oy + 1), tkey(ox + 1, oy + 1)];

    // Rising sun on the east edge.
    const label = emojiSprite('☀️', 0.9);
    label.position.set(HALF + 1.6, 1.0, 0);
    this.island.add(label);
    this.sunMarker = label;
  }

  tagTile(obj, x, y) {
    obj.traverse((o) => { o.userData.tile = { x, y }; o.userData.bloomTile = tkey(x, y); });
  }

  buildOverlays() {
    const geo = new THREE.PlaneGeometry(0.94, 0.94);
    geo.rotateX(-Math.PI / 2);
    this.zonePlanes = [];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.35, depthWrite: false }));
      m.position.copy(toWorld(x, y)).add(new THREE.Vector3(0, 0.03, 0));
      m.visible = false;
      m.renderOrder = 2;
      this.overlayG.add(m);
      this.zonePlanes.push(m);
    }
    const hgeo = new THREE.RingGeometry(0.4, 0.5, 4, 1);
    hgeo.rotateX(-Math.PI / 2);
    hgeo.rotateY(Math.PI / 4);
    this.hover = new THREE.Mesh(hgeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    this.hover.scale.set(1.35, 1, 1.35);
    this.hover.visible = false;
    this.hover.renderOrder = 3;
    this.overlayG.add(this.hover);
    this.doorArrow = emojiSprite('🚪', 0.35);
    this.doorArrow.visible = false;
    this.overlayG.add(this.doorArrow);
  }

  buildSky() {
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      const c = buildCloud(i + 3);
      const a = (i / 7) * Math.PI * 2;
      const d = 11 + (i % 3) * 2;
      c.position.set(Math.cos(a) * d, -5.5 + (i % 4) * 0.8, Math.sin(a) * d);
      c.scale.setScalar(0.8 + (i % 3) * 0.3);
      c.userData.a = a;
      c.userData.d = d;
      this.scene.add(c);
      this.clouds.push(c);
    }
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const view = aspect < 1 ? 15 / aspect : 15;
    // Tall phone screens: sit the island a bit lower and closer.
    if (aspect < 1 && !this.phoneFramed) {
      this.phoneFramed = true;
      this.target.y = 0.4;
      this.zoom = this.zoomTarget = 1.04;
    }
    this.camera.left = (-view * aspect) / 2;
    this.camera.right = (view * aspect) / 2;
    this.camera.top = view / 2;
    this.camera.bottom = -view / 2;
    this.camera.updateProjectionMatrix();
  }

  rotateView(dir) {
    this.view += dir;
    this.yawTarget = Math.PI / 4 - (this.view * Math.PI) / 2;
  }

  // Drag the view around (screen pixels).
  panBy(dx, dy) {
    const k = (this.camera.right - this.camera.left) / this.zoom / (this.canvas.clientWidth || 1);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.target.addScaledVector(right, -dx * k);
    this.target.addScaledVector(fwd, (dy * k) / 0.66);
    this.target.x = Math.max(-6, Math.min(6, this.target.x));
    this.target.z = Math.max(-6, Math.min(6, this.target.z));
  }

  zoomBy(f) { this.zoomTarget = Math.min(2.2, Math.max(0.7, this.zoomTarget * f)); }

  // ---------- syncing with the game ----------
  sync(game, held) {
    const A = game.analysis();
    const seen = new Set();
    const linksFor = (p, net, terrain) => DIRS.map(([dx, dy]) => {
      const nx = p.x + dx, ny = p.y + dy;
      if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) return false;
      if (MAP[ny][nx] === terrain) return true;
      const q = A.at(nx, ny);
      return !!q && !!PIECES[q.type].net?.includes(net);
    });

    for (const p of game.state.pieces) {
      seen.add(p.id);
      const def = PIECES[p.type];
      const o = { seed: Number(p.id.slice(1)) || 1 };
      if (def.net?.includes('water')) {
        o.waterLinks = linksFor(p, 'water', 'S');
        o.flowing = A.flowing.has(p.id);
      }
      if (def.net?.includes('path')) o.pathLinks = linksFor(p, 'path', 'Q');
      if (p.type === 'waterwheel' || p.type === 'windmill') o.working = A.isWorking(p);
      const sig = JSON.stringify([p.type, o.waterLinks, o.flowing, o.pathLinks, o.working]);
      let rec = this.pieceObjs.get(p.id);
      const isNew = !rec;
      if (!rec || rec.sig !== sig) {
        if (rec) this.piecesG.remove(rec.group);
        const g = buildPiece(p.type, o);
        g.userData.pieceId = p.id;
        g.userData.working = o.working;
        g.traverse((c) => { c.userData.pieceId = p.id; });
        this.piecesG.add(g);
        rec = { group: g, sig };
        this.pieceObjs.set(p.id, rec);
        if (isNew) this.pop(g);
      }
      const g = rec.group;
      g.position.copy(toWorld(p.x, p.y));
      g.rotation.y = def.net ? 0 : ROT_Y[p.rot || 0];
      g.traverse((c) => { c.userData.bloomTile = tkey(p.x, p.y); c.userData.tile = { x: p.x, y: p.y }; });
      g.userData.resident = !!game.residentOf(p.id);
    }
    for (const [id, rec] of this.pieceObjs) {
      if (!seen.has(id)) { this.piecesG.remove(rec.group); this.pieceObjs.delete(id); }
    }

    // Villagers stand at their door.
    const housed = new Set();
    for (const v of game.arrived()) {
      const h = game.homeOf(v.id);
      if (!h) continue;
      housed.add(v.id);
      let s = this.people.get(v.id);
      if (!s) {
        s = emojiSprite(v.emoji, 0.5, v.color);
        s.renderOrder = 5;
        s.userData.vid = v.id;
        this.peopleG.add(s);
        this.people.set(v.id, s);
      }
      const [dx, dy] = DIRS[h.rot || 0];
      const p = toWorld(h.x, h.y);
      s.userData.tile = { x: h.x, y: h.y };
      s.userData.base = new THREE.Vector3(p.x + dx * 0.42, p.y + 0.3, p.z + dy * 0.42);
      s.userData.phase = (v.id.charCodeAt(0) % 7) * 0.9;
      s.visible = true;
    }
    for (const [vid, s] of this.people) if (!housed.has(vid)) s.visible = false;

    this.bloomDirty = true;
  }

  pop(g) {
    g.scale.setScalar(0.6);
    g.userData.popT = 0;
  }

  setBloom(homes, all = false) {
    this.bloomTarget.fill(all ? 1 : 0.2);
    if (!all) for (const h of homes) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = h.x + dx, y = h.y + dy;
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const v = d <= 1 ? 1 : 0.7;
        this.bloomTarget[tkey(x, y)] = Math.max(this.bloomTarget[tkey(x, y)], v);
      }
    }
    // The owl tree blooms as one piece, by its brightest tile.
    const owlB = Math.max(...this.owlTiles.map((k) => this.bloomTarget[k]));
    for (const k of this.owlTiles) this.bloomTarget[k] = owlB;
    this.bloomDirty = true;
  }

  applyBloom() {
    const grey = new THREE.Color();
    const tint = (m, b) => {
      if (!m.userData.base) return;
      const c = m.userData.base;
      const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
      grey.setRGB(l * 0.82 + 0.06, l * 0.82 + 0.07, l * 0.82 + 0.09);
      m.color.copy(grey).lerp(c, b);
      if (m.userData.baseEmissive && !m.userData.shimmer) {
        const boost = m.userData.emissiveBoost;
        m.emissiveIntensity = boost * (0.35 + 0.65 * b) + (boost >= 0.5 ? this.night * 0.8 : 0);
      }
    };
    const apply = (root) => root.traverse((o) => {
      if (!o.material || o.userData.bloomTile === undefined) return;
      const b = this.bloom[o.userData.bloomTile];
      if (Array.isArray(o.material)) o.material.forEach((m) => tint(m, b));
      else tint(o.material, b);
    });
    apply(this.tiles);
    apply(this.scenery);
    apply(this.piecesG);
    const avg = this.bloom.reduce((a, b) => a + b, 0) / this.bloom.length;
    this.base.traverse((o) => { if (o.material) tint(o.material, Math.min(1, avg * 1.2)); });
  }

  // ---------- picking ----------
  pick(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([this.peopleG, this.piecesG, this.scenery, this.tiles], true);
    for (const h of hits) {
      if (!h.object.visible) continue;
      const u = h.object.userData;
      if (u.vid) return { vid: u.vid, tile: u.tile };
      if (u.pieceId) return { pieceId: u.pieceId, tile: u.tile };
      if (u.tile) return { tile: u.tile };
    }
    // Fall back to the ground plane so the ghost still follows off-island.
    return null;
  }

  // ---------- held-piece ghost & highlights ----------
  setGhost(type, rot, x, y, ok, links) {
    const sig = type ? JSON.stringify([type, links]) : '';
    if (sig !== this.ghostSig) {
      if (this.ghost) this.overlayG.remove(this.ghost);
      this.ghost = null;
      this.ghostSig = sig;
      if (type) {
        const g = buildPiece(type, { waterLinks: links, pathLinks: links, flowing: true, seed: 3 });
        g.traverse((o) => {
          if (!o.material) return;
          o.material = o.material.clone();
          o.material.transparent = true;
          o.material.opacity = 0.6;
          o.material.depthWrite = false;
          o.castShadow = false;
        });
        this.overlayG.add(g);
        this.ghost = g;
      }
    }
    if (!this.ghost) return;
    if (x === undefined) { this.ghost.visible = false; return; }
    this.ghost.visible = true;
    this.ghost.position.copy(toWorld(x, y)).add(new THREE.Vector3(0, 0.02, 0));
    this.ghost.rotation.y = PIECES[type].net ? 0 : ROT_Y[rot || 0];
    this.ghost.traverse((o) => {
      if (!o.material) return;
      o.material.emissive = new THREE.Color(ok ? 0x000000 : 0xff3030);
      o.material.emissiveIntensity = ok ? 0 : 0.7;
    });
  }

  setHover(tile, ok = true) {
    if (!tile) { this.hover.visible = false; return; }
    this.hover.visible = true;
    this.hover.position.copy(toWorld(tile.x, tile.y)).add(new THREE.Vector3(0, 0.04, 0));
    this.hover.material.color.set(ok ? 0xffffff : 0xff6a5a);
  }

  // Door marker for a home being placed or hovered.
  setDoor(x, y, rot) {
    if (x === undefined) { this.doorArrow.visible = false; return; }
    const [dx, dy] = DIRS[rot];
    const p = toWorld(x, y);
    this.doorArrow.position.set(p.x + dx * 0.75, p.y + 0.25, p.z + dy * 0.75);
    this.doorArrow.visible = true;
  }

  showZone(cells) {
    this.zonePlanes.forEach((m) => { m.visible = false; });
    for (const { x, y, strong } of cells || []) {
      const m = this.zonePlanes[tkey(x, y)];
      m.visible = true;
      m.position.y = tileTop(x, y) + 0.03;
      m.material.opacity = strong ? 0.55 : 0.3;
    }
  }

  // ---------- effects ----------
  floatEmoji(emoji, pos, opts = {}) {
    const s = emojiSprite(emoji, opts.size || 0.45);
    s.position.copy(pos);
    s.renderOrder = 6;
    this.fxG.add(s);
    this.fx.push({ s, t: 0, life: opts.life || 1.6, rise: opts.rise ?? 0.8, delay: opts.delay || 0 });
    s.visible = !opts.delay;
  }

  villagerPos(vid) {
    const s = this.people.get(vid);
    return s && s.visible ? s.userData.base.clone() : null;
  }

  // Gather: happy villagers hop with a heart, others sigh.
  react(results) {
    let i = 0;
    for (const [vid, r] of Object.entries(results)) {
      const s = this.people.get(vid);
      if (!s || !s.visible) continue;
      const delay = i++ * 0.12;
      s.userData.hopT = r.happy ? -delay : undefined;
      const p = s.userData.base.clone().add(new THREE.Vector3(0, 0.45, 0));
      this.floatEmoji(r.happy ? '💖' : '💭', p, { delay, size: 0.4 });
      if (r.happy && r.secret) this.floatEmoji('✨', p.clone().add(new THREE.Vector3(0.25, 0.2, 0)), { delay: delay + 0.3, size: 0.4 });
    }
  }

  // Finale: night, Hoot flies home, lanterns rise.
  playFinale(game) {
    this.nightTarget = 1;
    const hoot = emojiSprite('🦉', 0.9);
    hoot.renderOrder = 7;
    this.island.add(hoot);
    const end = this.owlTree.position.clone().add(this.owlTree.userData.hollow).add(new THREE.Vector3(0, 0.25, 0.1));
    const start = new THREE.Vector3(-14, 8, -10);
    this.hoot = { s: hoot, t: -1.5, start, end };
    this.lanterns = [];
    const spots = game.state.pieces.filter((p) => PIECES[p.type].home || p.type === 'lantern');
    for (let i = 0; i < 28; i++) {
      const p = spots.length ? spots[i % spots.length] : { x: 4, y: 4 };
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      const w = toWorld(p.x, p.y);
      m.position.set(w.x + (Math.random() - 0.5) * 0.8, w.y + 0.6, w.z + (Math.random() - 0.5) * 0.8);
      m.userData.t = -1 - Math.random() * 4;
      m.userData.drift = Math.random() * Math.PI * 2;
      this.fxG.add(m);
      this.lanterns.push(m);
    }
    for (const s of this.people.values()) if (s.visible) s.userData.hopT = -Math.random() * 2;
  }

  endFinale() {
    this.nightTarget = 0;
    for (const m of this.lanterns || []) this.fxG.remove(m);
    this.lanterns = [];
  }

  // ---------- frame ----------
  tick(dt) {
    this.time += dt;
    const t = this.time;

    // Camera
    this.yaw += (this.yawTarget - this.yaw) * Math.min(1, dt * 8);
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt * 10);
    this.camera.position.set(this.target.x + Math.sin(this.yaw) * 24, this.target.y + 21, this.target.z + Math.cos(this.yaw) * 24);
    this.camera.lookAt(this.target);
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();

    this.island.position.y = Math.sin(t * 0.6) * 0.04;
    for (const c of this.clouds) {
      c.userData.a += dt * 0.01;
      c.position.x = Math.cos(c.userData.a) * c.userData.d;
      c.position.z = Math.sin(c.userData.a) * c.userData.d;
    }

    // Night
    this.night += (this.nightTarget - this.night) * Math.min(1, dt * 1.2);
    this.hemi.intensity = 1.6 - this.night * 1.15;
    this.sun.intensity = 2.2 - this.night * 1.9;
    this.hemi.color.setRGB(1 - this.night * 0.5, 0.96 - this.night * 0.4, 0.88 - this.night * 0.1);
    document.body.classList.toggle('night', this.night > 0.5);

    // Bloom
    let moving = this.bloomDirty;
    for (let i = 0; i < this.bloom.length; i++) {
      const diff = this.bloomTarget[i] - this.bloom[i];
      if (Math.abs(diff) > 0.002) { this.bloom[i] += diff * Math.min(1, dt * 1.5); moving = true; }
    }
    if (moving || this.night > 0.01) { this.applyBloom(); this.bloomDirty = false; }

    // Pieces
    for (const { group: g } of this.pieceObjs.values()) {
      if (g.userData.popT !== undefined) {
        g.userData.popT += dt * 5;
        const k = Math.min(1, g.userData.popT);
        g.scale.setScalar(0.6 + 0.4 * (1 + Math.sin(k * Math.PI) * 0.25));
        if (k >= 1) { g.scale.setScalar(1); delete g.userData.popT; }
      }
      animatePiece(g, t, dt);
    }
    animatePiece(this.owlTree, t, dt);
    if (this.spring) {
      this.spring.userData.bubbles.forEach((b, i) => {
        const k = (t * 0.5 + i / 4) % 1;
        b.position.set(Math.sin(i * 2.1) * 0.15, 0.05 + k * 0.3, Math.cos(i * 1.7) * 0.15);
        b.scale.setScalar(1 - k);
      });
    }
    this.sunMarker.position.y = 1.0 + Math.sin(t * 1.5) * 0.08;

    // Villagers
    for (const s of this.people.values()) {
      if (!s.visible || !s.userData.base) continue;
      let y = Math.abs(Math.sin(t * 2 + s.userData.phase)) * 0.04;
      if (s.userData.hopT !== undefined) {
        s.userData.hopT += dt;
        const k = s.userData.hopT;
        if (k > 0) y += Math.abs(Math.sin(k * Math.PI * 2.2)) * 0.3 * Math.max(0, 1 - k / 1.4);
        if (k > 1.4) s.userData.hopT = undefined;
      }
      s.position.copy(s.userData.base).add(new THREE.Vector3(0, y, 0));
    }

    // Floating emoji
    this.fx = this.fx.filter((f) => {
      if (f.delay > 0) { f.delay -= dt; if (f.delay <= 0) f.s.visible = true; return true; }
      f.t += dt;
      const k = f.t / f.life;
      f.s.position.y += dt * f.rise;
      f.s.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      if (k >= 1) { this.fxG.remove(f.s); return false; }
      return true;
    });

    // Finale bits
    if (this.hoot) {
      const h = this.hoot;
      h.t += dt / 3.2;
      const k = Math.max(0, Math.min(1, h.t));
      const e = 1 - Math.pow(1 - k, 3);
      h.s.position.lerpVectors(h.start, h.end, e);
      h.s.position.y += Math.sin(k * Math.PI) * 2 + (k < 1 ? Math.sin(t * 10) * 0.08 : Math.sin(t * 2) * 0.03);
    }
    for (const m of this.lanterns || []) {
      m.userData.t += dt;
      if (m.userData.t < 0) { m.visible = false; continue; }
      m.visible = true;
      m.position.y += dt * 0.6;
      m.position.x += Math.sin(t + m.userData.drift) * dt * 0.15;
      if (m.position.y > 9) m.visible = false;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

function animatePiece(g, t, dt) {
  const u = g.userData;
  const ph = (g.position.x * 1.3 + g.position.z * 0.7);
  if (u.sway) u.sway.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.3 + ph + i) * 0.05; o.rotation.x = Math.cos(t * 1.1 + ph + i) * 0.03; });
  if (u.spinner && u.working) u.spinner.rotation.z += dt * 1.8;
  if (u.wheel) u.wheel.rotation.z -= dt * 1.4;
  if (u.bees) u.bees.forEach((b, i) => {
    const a = t * (2 + i * 0.4) + i * 2;
    b.position.set(Math.cos(a) * 0.3, 0.45 + Math.sin(a * 1.7) * 0.12, Math.sin(a) * 0.3);
  });
  if (u.flies) u.flies.forEach((f, i) => {
    const a = t * 0.6 + i * 1.1;
    f.position.set(Math.cos(a + i) * 0.3, 0.2 + Math.sin(a * 1.3 + i) * 0.12, Math.sin(a * 0.8 + i * 2) * 0.3);
  });
  if (u.water) {
    const w = Array.isArray(u.water) ? u.water : [u.water];
    w.forEach((m) => {
      if (!m.material?.emissive) return;
      m.material.userData.shimmer = true;
      m.material.emissiveIntensity = 0.12 + Math.sin(t * 2 + ph) * 0.06;
    });
  }
  if (u.chimney && u.resident) {
    if (!u.puffs) {
      u.puffs = [0, 1, 2].map(() => {
        const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ color: 0xf0f0f0, transparent: true, flatShading: true }));
        g.add(s);
        return s;
      });
    }
    u.puffs.forEach((s, i) => {
      const k = (t * 0.35 + i / 3) % 1;
      s.position.set(u.chimney.x + k * 0.1, u.chimney.y + k * 0.6, u.chimney.z);
      s.scale.setScalar(0.6 + k * 1.4);
      s.material.opacity = 0.8 * (1 - k);
      s.visible = true;
    });
  } else if (u.puffs) {
    u.puffs.forEach((s) => { s.visible = false; });
  }
}

export { toWorld };
