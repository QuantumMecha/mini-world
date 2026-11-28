// Game state: what's on the island, who lives where, progress and rewards.
import { SIZE, PIECES, VILLAGERS, VILLAGER, START } from './data.js';
import { evaluate, canPlaceOn } from './rules.js';

const SAVE_KEY = 'mini-world-hushwood-v2';

export class Game {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = { pieces: [], homeOf: {} };
    this.nextId = 1;
    this.rewarded = {}; // villager gave their gift (wish met at least once)
    this.secretsFound = {};
    this.leaves = { restored: false, tidy: false, heart: false };
    this.introSeen = false;
    this.history = [];
    this.future = [];
  }

  // ---- lookups ----
  arrived() { return VILLAGERS; }
  pieceAt(x, y) { return this.state.pieces.find((p) => p.x === x && p.y === y); }
  piece(id) { return this.state.pieces.find((p) => p.id === id); }
  residentOf(pieceId) { return Object.keys(this.state.homeOf).find((v) => this.state.homeOf[v] === pieceId) || null; }
  homeOf(vid) { return this.piece(this.state.homeOf[vid]); }

  stock(type) {
    let n = START[type] || 0;
    for (const v of VILLAGERS) {
      if (this.rewarded[v.id]) n += v.gift[type] || 0;
      if (this.secretsFound[v.id] && v.keepsake === type) n += 1;
    }
    return n;
  }
  placed(type) { return this.state.pieces.filter((p) => p.type === type).length; }
  available(type) { return this.stock(type) - this.placed(type); }
  trayTypes() { return Object.keys(PIECES).filter((t) => this.stock(t) > 0); }

  canPlace(type, x, y) {
    return canPlaceOn(type, x, y) && !this.pieceAt(x, y);
  }

  // ---- history ----
  snapshot() { return JSON.stringify(this.state); }
  commit() {
    this.history.push(this.snapshot());
    if (this.history.length > 200) this.history.shift();
    this.future = [];
  }
  undo() {
    if (!this.history.length) return false;
    this.future.push(this.snapshot());
    this.state = JSON.parse(this.history.pop());
    this.save();
    return true;
  }
  redo() {
    if (!this.future.length) return false;
    this.history.push(this.snapshot());
    this.state = JSON.parse(this.future.pop());
    this.save();
    return true;
  }

  // ---- actions (each one is a single undo step) ----
  addPiece(type, x, y, rot = 0) {
    if (!this.canPlace(type, x, y) || this.available(type) <= 0) return null;
    this.commit();
    const p = { id: 'p' + this.nextId++, type, x, y, rot };
    this.state.pieces.push(p);
    this.save();
    return p;
  }

  // Moving = a picked-up piece put down somewhere (maybe the same spot).
  movePiece(id, x, y, rot) {
    const p = this.piece(id);
    if (!p) return false;
    const other = this.pieceAt(x, y);
    if ((other && other !== p) || !canPlaceOn(p.type, x, y)) return false;
    if (p.x === x && p.y === y && p.rot === rot) return true;
    this.commit();
    Object.assign(p, { x, y, rot });
    this.save();
    return true;
  }

  removePiece(id) {
    const p = this.piece(id);
    if (!p) return;
    this.commit();
    this.state.pieces = this.state.pieces.filter((q) => q !== p);
    for (const v of Object.keys(this.state.homeOf)) if (this.state.homeOf[v] === id) delete this.state.homeOf[v];
    this.save();
  }

  rotatePiece(id, dir = 1) {
    const p = this.piece(id);
    if (!p) return;
    this.commit();
    p.rot = (p.rot + dir + 4) % 4;
    this.save();
  }

  assign(vid, pieceId) {
    const p = this.piece(pieceId);
    if (!p || !PIECES[p.type].home) return false;
    if (this.state.homeOf[vid] === pieceId) return true;
    this.commit();
    const other = this.residentOf(pieceId);
    const old = this.state.homeOf[vid];
    if (other) {
      if (old) this.state.homeOf[other] = old;
      else delete this.state.homeOf[other];
    }
    this.state.homeOf[vid] = pieceId;
    this.save();
    return true;
  }

  unassign(vid) {
    if (!this.state.homeOf[vid]) return;
    this.commit();
    delete this.state.homeOf[vid];
    this.save();
  }

  analysis() { return evaluate(this.state).analysis; }

  // ---- talking to a villager is how you find out if they're happy ----
  talk(vid) {
    const r = evaluate(this.state);
    const me = r.villagers[vid];
    const out = { ...me, newGift: false, newSecret: false, restoredNow: false, newLeaves: [] };
    if (me.happy && !this.rewarded[vid]) { this.rewarded[vid] = true; out.newGift = true; }
    if (me.happy && me.secret && !this.secretsFound[vid]) { this.secretsFound[vid] = true; out.newSecret = true; }
    if (me.happy && r.allHappy) {
      if (!this.leaves.restored) { this.leaves.restored = true; out.restoredNow = true; out.newLeaves.push('restored'); }
      if (r.tidy && !this.leaves.tidy) { this.leaves.tidy = true; out.newLeaves.push('tidy'); }
      if (r.allSecrets && !this.leaves.heart) { this.leaves.heart = true; out.newLeaves.push('heart'); }
    }
    this.save();
    return out;
  }

  // Homes of villagers who've given their gift: the forest blooms around them.
  bloomHomes() {
    return VILLAGERS.filter((v) => this.rewarded[v.id] && this.homeOf(v.id)).map((v) => this.homeOf(v.id));
  }

  // ---- saving ----
  save() {
    const data = {
      state: this.state, nextId: this.nextId, rewarded: this.rewarded,
      secretsFound: this.secretsFound, leaves: this.leaves, introSeen: this.introSeen,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* private mode */ }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      Object.assign(this, JSON.parse(raw));
      this.history = [];
      this.future = [];
      // Drop anything that no longer fits the map or the stock (e.g. after tweaks).
      this.state.pieces = this.state.pieces.filter((p) => PIECES[p.type] && p.x >= 0 && p.y >= 0 && p.x < SIZE && p.y < SIZE && canPlaceOn(p.type, p.x, p.y));
      for (const t of Object.keys(PIECES)) {
        while (this.available(t) < 0) {
          const extra = this.state.pieces.filter((p) => p.type === t).pop();
          this.state.pieces = this.state.pieces.filter((p) => p !== extra);
        }
      }
      for (const [v, id] of Object.entries(this.state.homeOf)) if (!VILLAGER[v] || !this.piece(id)) delete this.state.homeOf[v];
      return true;
    } catch {
      return false;
    }
  }

  wipe() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    this.reset();
  }
}
