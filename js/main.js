// Wires the game, the 3D world and the screens together.
import { SIZE, DIRS, PIECES, VILLAGER, INTRO, MAP } from './data.js';
import { Game } from './game.js';
import { World } from './world.js';
import { makeThumbs } from './thumbs.js';
import { sfx } from './audio.js';
import {
  $, renderPortraits, renderTray, renderLeaves, showCard, hideCard, say, modal,
  giftHtml, secretHtml, journalHtml, helpHtml, pieceTooltip, showTooltip, hideTooltip,
} from './ui.js';

const game = new Game();
const world = new World($('#world'));
const thumbs = makeThumbs();
game.load();

let held = null; // { type, rot, pieceId? }
let hoverTile = null;
let hoverPiece = null;
let tab = 'homes';
let selected = null;
let drag = null;
let busy = false;
let hoverVid = null;
let fresh = new Set(); // tray items to wiggle after a gift
let playing = false;
let assigning = null; // villager waiting to be tapped onto a home
let t0 = null; // tile of the last preview tap (phones)
let touchMode = window.matchMedia('(pointer: coarse)').matches;

const narrator = { emoji: '🍃', name: '', color: '#e9f4dc' };
const hoot = { emoji: '🦉', name: 'Hoot', color: '#c9a77a' };

// ---------- refresh ----------
function refresh() {
  world.sync(game, held);
  // Hide the piece being carried.
  for (const [id, rec] of world.pieceObjs) rec.group.visible = !(held && held.pieceId === id);
  renderPortraits(game, selected);
  renderTray(game, tab, held, thumbs, fresh);
  renderLeaves(game);
  $('#btn-undo').disabled = !game.history.length;
  $('#btn-redo').disabled = !game.future.length;
  updateGhost();
  updateHint();
  if (selected) showZone(selected);
}

const tagWords = (type) => {
  const t = PIECES[type].tags.filter((x) => x !== 'path').map((x) => x[0].toUpperCase() + x.slice(1));
  return t.length ? ` (${t.join(', ')})` : '';
};

function updateHint() {
  let text = '';
  if (held) {
    text = touchMode
      ? `${PIECES[held.type].name}${tagWords(held.type)}: tap a tile, then tap it again to place`
      : `${PIECES[held.type].name}: click a tile to place · R turns · right-click ${held.pieceId ? 'puts it away' : 'cancels'}`;
  } else if (assigning) text = `Tap a home for ${VILLAGER[assigning].name}`;
  else if (drag?.moved) text = `Drop ${VILLAGER[drag.vid].name} on a home`;
  $('#hint-line').textContent = text;
  updateActions();
}

// On-screen buttons while carrying a piece (needed on phones: no R key or right-click).
function updateActions() {
  const bar = $('#actions');
  bar.classList.toggle('hidden', !(held || assigning));
  bar.querySelector('[data-a="turn"]').classList.toggle('hidden', !held);
  bar.querySelector('[data-a="place"]').classList.toggle('hidden', !held || !touchMode);
  bar.querySelector('[data-a="place"]').disabled = !(held && canDrop(hoverTile));
  bar.querySelector('[data-a="away"]').classList.toggle('hidden', !held?.pieceId);
}

function bloomFromGame() {
  world.setBloom(game.bloomHomes(), game.leaves.restored);
}

// ---------- held piece & ghost ----------
function canDrop(tile) {
  if (!tile || !held) return false;
  const occ = game.pieceAt(tile.x, tile.y);
  if (occ && occ.id !== held.pieceId) return false;
  const t = MAP[tile.y][tile.x];
  if (t !== '.' && t !== 'h') return false;
  if (t === 'h' && PIECES[held.type].noHill) return false;
  return true;
}

function ghostLinks(tile) {
  const net = PIECES[held.type].net;
  if (!net) return null;
  return DIRS.map(([dx, dy]) => {
    const x = tile.x + dx, y = tile.y + dy;
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return false;
    const t = MAP[y][x];
    if ((net.includes('water') && t === 'S') || (net.includes('path') && t === 'Q')) return true;
    const q = game.pieceAt(x, y);
    return !!q && q.id !== held.pieceId && PIECES[q.type].net?.some((n) => net.includes(n));
  });
}

function updateGhost() {
  if (!held || !hoverTile) {
    world.setGhost(held ? held.type : null);
    world.setDoor();
    world.setHover(hoverTile && !held && hoverPiece ? hoverTile : null);
    return;
  }
  const ok = canDrop(hoverTile);
  world.setGhost(held.type, held.rot, hoverTile.x, hoverTile.y, ok, ghostLinks(hoverTile));
  world.setHover(hoverTile, ok);
  if (PIECES[held.type].home) world.setDoor(hoverTile.x, hoverTile.y, held.rot);
  else world.setDoor();
  updateActions();
}

function pickFromTray(type) {
  if (busy) return;
  if (held?.pieceId) cancelHeld();
  if (held && held.type === type) { held = null; refresh(); return; }
  if (game.available(type) <= 0) return;
  assigning = null;
  t0 = null;
  held = { type, rot: 2 };
  if (touchMode) hoverTile = null;
  sfx.click();
  refresh();
}

function cancelHeld() {
  held = null;
  refresh();
}

function placeHeld() {
  if (!held || !canDrop(hoverTile)) return;
  if (held.pieceId) {
    game.movePiece(held.pieceId, hoverTile.x, hoverTile.y, held.rot);
    held = null;
  } else {
    game.addPiece(held.type, hoverTile.x, hoverTile.y, held.rot);
    const again = (held.type === 'path' || held.type === 'stream') && game.available(held.type) > 0;
    if (!again) held = null;
  }
  sfx.place();
  refresh();
}

function rotateHeldOrHovered(dir = 1) {
  if (held) { held.rot = (held.rot + dir + 4) % 4; updateGhost(); return; }
  if (hoverPiece) {
    game.rotatePiece(hoverPiece, dir);
    sfx.click();
    refresh();
  }
}

// ---------- villager card zones ----------
function showZone(vid) {
  const v = VILLAGER[vid];
  const h = game.homeOf(vid);
  if (!h) { world.showZone([]); return; }
  const cells = [{ x: h.x, y: h.y, strong: true }];
  const add = (x, y, strong) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) cells.push({ x, y, strong }); };
  if (vid === 'rusty') {
    const [dx, dy] = DIRS[h.rot];
    for (let d = 1; d <= 3; d++) add(h.x + dx * d, h.y + dy * d, false);
  } else if (vid === 'lily') {
    for (const [dx, dy] of DIRS) add(h.x + dx, h.y + dy, false);
  } else {
    const r = v.zone;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx || dy) add(h.x + dx, h.y + dy, false);
  }
  world.showZone(cells);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const cardActions = {
  moveOut(vid) {
    game.unassign(vid);
    sfx.remove();
    showCard(game, vid, { housed: false }, cardActions);
    refresh();
  },
  chooseHome(vid) {
    if (held) held = null;
    assigning = vid;
    hideCard();
    sfx.click();
    refresh();
  },
};

// Clicking a villager is the only way to find out how they feel.
async function talkTo(vid) {
  if (busy) return;
  if (held) cancelHeld();
  selected = vid;
  const r = game.talk(vid);
  showCard(game, vid, r, cardActions);
  showZone(vid);
  renderPortraits(game, selected);
  if (r.housed) world.react({ [vid]: r });
  if (!r.housed) sfx.click(); else if (r.happy) sfx.happy(); else sfx.sad();
  if (!r.newGift && !r.newSecret && !r.newLeaves.length) return;

  busy = true;
  await wait(800);
  if (r.newGift) {
    sfx.fanfare();
    const first = Object.keys(game.rewarded).length === 1;
    await modal(giftHtml(game, vid, first), [['Thank you!', 'ok']]);
    const types = Object.keys(VILLAGER[vid].gift);
    fresh = new Set(types);
    tab = PIECES[types[0]].cat;
    bloomFromGame();
  }
  if (r.newSecret) {
    sfx.sparkle();
    await modal(secretHtml(vid), [['Lovely', 'ok']]);
    fresh.add(VILLAGER[vid].keepsake);
    if (!r.newGift) tab = 'keepsake';
  }
  if (r.restoredNow) await finale();
  else if (r.newLeaves.length) await leafPopup(r.newLeaves);
  busy = false;
  renderPortraits(game, selected);
  refresh();
  setTimeout(() => { fresh = new Set(); renderTray(game, tab, held, thumbs, fresh); }, 3500);
}
hideCard.onHide = () => { selected = null; world.showZone([]); renderPortraits(game, null); };

// ---------- pointer on the island ----------
// Tap/click = act, drag = pan the view, two fingers = pinch zoom.
const canvas = $('#world');
const pointers = new Map();
let tap = null; // the press that may become a tap
let pinch = 0;

function hoverAt(x, y) {
  const hit = world.pick(x, y);
  hoverTile = hit?.tile || null;
  hoverVid = !held && hit?.vid ? hit.vid : null;
  hoverPiece = hit?.pieceId && hit.pieceId !== held?.pieceId ? hit.pieceId : null;
  if (held && hit?.vid) hoverPiece = null;
  return hit;
}

canvas.addEventListener('pointerdown', (e) => {
  touchMode = e.pointerType === 'touch';
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = Math.hypot(a.x - b.x, a.y - b.y);
    tap = null;
    return;
  }
  if (e.button === 2) { rightClick(); return; }
  tap = { x: e.clientX, y: e.clientY, panning: false };
});

canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (p && pointers.size === 2) {
    p.x = e.clientX; p.y = e.clientY;
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) world.zoomBy(d / pinch);
    pinch = d;
    return;
  }
  if (p && tap) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!tap.panning && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap.panning = true;
    if (tap.panning) world.panBy(dx, dy);
    p.x = e.clientX; p.y = e.clientY;
    if (tap.panning) { hideTooltip(); return; }
  }
  if (drag || e.pointerType === 'touch') return;
  // Mouse hover: show the ghost / tooltips.
  hoverAt(e.clientX, e.clientY);
  updateGhost();
  if (hoverVid) {
    showTooltip(`<b>${VILLAGER[hoverVid].name}</b><div>Click to talk</div>`, e.clientX, e.clientY);
    canvas.style.cursor = 'pointer';
  } else if (!held && hoverPiece) {
    const pc = game.piece(hoverPiece);
    showTooltip(pieceTooltip(pc.type, game.residentOf(pc.id)), e.clientX, e.clientY);
    canvas.style.cursor = 'pointer';
  } else {
    hideTooltip();
    canvas.style.cursor = held ? 'crosshair' : 'grab';
  }
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = 0;
  const t = tap;
  if (e.type === 'pointerup' && t && !t.panning && e.button === 0) {
    tap = null;
    handleTap(e.clientX, e.clientY, e.pointerType === 'touch');
  }
  if (!pointers.size) tap = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'touch') return;
  hoverTile = null; hoverPiece = null; hoverVid = null;
  hideTooltip();
  updateGhost();
});

function handleTap(x, y, touch) {
  if (busy || !playing) return;
  // Phones: the card covers the island, so a tap on the island just closes it.
  if (touch && selected && !held && !assigning) { hideCard(); return; }
  const hit = hoverAt(x, y);
  if (held) {
    // Phones: first tap shows where it goes, second tap on the same tile places it.
    if (touch && !(t0 && hit?.tile && t0.x === hit.tile.x && t0.y === hit.tile.y)) {
      t0 = hit?.tile || null;
      updateGhost();
      updateHint();
      return;
    }
    t0 = null;
    placeHeld();
    return;
  }
  if (assigning) {
    const p = hit?.pieceId && game.piece(hit.pieceId);
    if (p && PIECES[p.type].home) {
      game.assign(assigning, p.id);
      sfx.place();
      assigning = null;
      refresh();
    }
    return;
  }
  if (hit?.vid) { talkTo(hit.vid); return; }
  if (hit?.pieceId) {
    const p = game.piece(hit.pieceId);
    held = { type: p.type, rot: p.rot || 0, pieceId: p.id };
    hoverPiece = null;
    t0 = touch ? { x: p.x, y: p.y } : null;
    hoverTile = touch ? { x: p.x, y: p.y } : hoverTile;
    hideTooltip();
    sfx.lift();
    refresh();
  }
}

function rightClick() {
  if (busy || !playing) return;
  if (held) {
    if (held.pieceId) { game.removePiece(held.pieceId); sfx.remove(); }
    held = null;
    refresh();
  } else if (assigning) {
    assigning = null;
    refresh();
  } else if (hoverPiece) {
    game.removePiece(hoverPiece);
    hoverPiece = null;
    hideTooltip();
    sfx.remove();
    refresh();
  }
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); world.zoomBy(e.deltaY > 0 ? 0.9 : 1.1); }, { passive: false });

$('#actions').addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (!a || busy) return;
  if (a === 'turn') { rotateHeldOrHovered(1); sfx.click(); }
  if (a === 'place') { t0 = null; placeHeld(); }
  if (a === 'away') { rightClick(); }
  if (a === 'cancel') { held = null; assigning = null; t0 = null; refresh(); }
});

// ---------- villager row: scrolls sideways when it doesn't fit ----------
const row = $('#portraits');
const updateRowFades = () => {
  row.classList.toggle('more-left', row.scrollLeft > 2);
  row.classList.toggle('more-right', row.scrollLeft + row.clientWidth < row.scrollWidth - 2);
};
row.addEventListener('scroll', updateRowFades, { passive: true });
new ResizeObserver(updateRowFades).observe(row);
new MutationObserver(updateRowFades).observe(row, { childList: true });
row.addEventListener('wheel', (e) => {
  if (row.scrollWidth <= row.clientWidth) return;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });

// ---------- dragging villagers ----------
$('#portraits').addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.portrait');
  if (!el || busy) return;
  const touch = e.pointerType === 'touch';
  if (!touch) e.preventDefault();
  drag = { vid: el.dataset.vid, x: e.clientX, y: e.clientY, moved: false, touch };
});
window.addEventListener('pointercancel', () => { drag = null; });
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
    if (drag.touch) { drag = null; return; } // scrolling the portrait row
    if (held) cancelHeld();
    drag.moved = true;
    const v = VILLAGER[drag.vid];
    const tok = $('#drag-token');
    tok.textContent = v.emoji;
    tok.style.background = v.color;
    tok.classList.remove('hidden');
    updateHint();
  }
  if (!drag.moved) return;
  const tok = $('#drag-token');
  tok.style.left = e.clientX + 'px';
  tok.style.top = e.clientY + 'px';
  const hit = world.pick(e.clientX, e.clientY);
  const p = hit?.pieceId && game.piece(hit.pieceId);
  const isHome = p && PIECES[p.type].home;
  world.setHover(hit?.tile || null, !!isHome);
  if (isHome) world.setDoor(p.x, p.y, p.rot); else world.setDoor();
});
window.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  $('#drag-token').classList.add('hidden');
  world.setHover(null);
  world.setDoor();
  if (!d.moved) {
    talkTo(d.vid);
    updateHint();
    return;
  }
  const hit = world.pick(e.clientX, e.clientY);
  const p = hit?.pieceId && game.piece(hit.pieceId);
  if (p && PIECES[p.type].home) {
    game.assign(d.vid, p.id);
    sfx.place();
    if (selected) hideCard();
  }
  refresh();
});

// ---------- tray ----------
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  tab = b.dataset.tab;
  sfx.click();
  renderTray(game, tab, held, thumbs);
});
$('#items').addEventListener('click', (e) => {
  const b = e.target.closest('[data-type]');
  if (b) pickFromTray(b.dataset.type);
});
$('#items').addEventListener('pointermove', (e) => {
  const b = e.target.closest('[data-type]');
  if (b) showTooltip(pieceTooltip(b.dataset.type), e.clientX, e.clientY); else hideTooltip();
});
$('#items').addEventListener('pointerleave', hideTooltip);
$('#items').addEventListener('wheel', (e) => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('#items').scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });

// ---------- buttons & keys ----------
const doUndo = () => { if (busy) return; held = null; if (game.undo()) { sfx.click(); refresh(); } };
const doRedo = () => { if (busy) return; held = null; if (game.redo()) { sfx.click(); refresh(); } };
$('#btn-undo').onclick = doUndo;
$('#btn-redo').onclick = doRedo;
$('#btn-rotl').onclick = () => world.rotateView(-1);
$('#btn-rotr').onclick = () => world.rotateView(1);
$('#btn-help').onclick = () => modal(helpHtml(), [['Got it', 'ok']]);
$('#btn-journal').onclick = () => modal(journalHtml(game), [['Close', 'ok']]);
$('#btn-sound').onclick = () => { $('#btn-sound').textContent = sfx.toggle() ? '🔇' : '🔊'; };
$('#btn-menu').onclick = () => { if (!busy) showTitle(); };

window.addEventListener('keydown', (e) => {
  if (!playing || busy) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); return; }
  if (k === 'r') rotateHeldOrHovered(e.shiftKey ? -1 : 1);
  if (k === 'q') world.rotateView(-1);
  if (k === 'e') world.rotateView(1);
  if (k === 'escape') { if (held || assigning) { assigning = null; cancelHeld(); } else hideCard(); }
  if ((k === 'delete' || k === 'backspace') && hoverPiece && !held) { game.removePiece(hoverPiece); hoverPiece = null; hideTooltip(); sfx.remove(); refresh(); }
});

async function leafPopup(leaves) {
  sfx.sparkle();
  const names = { restored: 'Restored', tidy: 'Tidy Town', heart: "Heart's Delight" };
  await modal(`<h2>🍃 New leaf!</h2><div class="center" style="font-size:18px">${leaves.map((l) => names[l]).join(' · ')}</div>`, [['Lovely', 'ok']]);
}

async function finale() {
  world.playFinale(game);
  sfx.fanfare();
  await wait(600);
  await say([
    [narrator, "Everyone's happy! Night falls over Hushwood Hollow..."],
    [narrator, 'The lanterns rise. Something is following them home.'],
  ]);
  await wait(800);
  await say([
    [hoot, 'Hoo-hoo. I saw your lights from far away.'],
    [hoot, 'Thank you, little builder. Hushwood is home again.'],
    [hoot, 'Take this feather. It will lead you to the next island, when it is ready.'],
  ]);
  world.setBloom([], true);
  const extra = [];
  if (game.leaves.tidy) extra.push('Tidy Town');
  if (game.leaves.heart) extra.push("Heart's Delight");
  await modal(`<h2>Hushwood Hollow is restored!</h2>
    <div class="dock"><div class="planet"></div><span class="isle-icon">🌲</span></div>
    <div class="center" style="margin-top:0">The island joins your Mini World. 🪶 Hoot's feather is in your journal.</div>
    <div class="big-leaves" style="margin-top:10px"><span class="got">🍃</span><span class="${game.leaves.tidy ? 'got' : ''}">🍃</span><span class="${game.leaves.heart ? 'got' : ''}">🍃</span></div>
    <div class="center" style="margin-top:4px;font-size:13px;color:#7a6a55">${extra.length ? 'Also earned: ' + extra.join(', ') : 'Two more leaves to find: Tidy Town and Heart\'s Delight. See the journal.'}</div>`, [['Keep playing', 'ok']]);
  world.endFinale();
}

// ---------- title & start ----------
function showTitle() {
  playing = false;
  held = null;
  hideCard();
  $('#title').classList.remove('hidden');
  $('#hud').classList.add('hidden');
  $('#btn-play').textContent = game.introSeen ? 'Continue' : 'Play';
  $('#btn-new').classList.toggle('hidden', !game.introSeen);
  $('.isle-main').classList.toggle('restored', !!game.leaves.restored);
  $('.isle-main .isle-icon').textContent = game.leaves.restored ? '🦉' : '🌲';
}

$('#btn-play').onclick = async () => {
  sfx.click();
  $('#title').classList.add('hidden');
  $('#hud').classList.remove('hidden');
  playing = true;
  // Snap the slowly-spinning title camera back to the nearest quarter view.
  const base = Math.PI / 4 - (world.view * Math.PI) / 2;
  world.yawTarget = base + Math.PI * 2 * Math.round((world.yaw - base) / (Math.PI * 2));
  refresh();
  bloomFromGame();
  if (!game.introSeen) {
    busy = true;
    await say(INTRO.map((t) => [narrator, t]));
    game.introSeen = true;
    game.save();
    await modal(helpHtml(), [["Let's build", 'ok']]);
    await say([[narrator, 'Click a villager up top to hear what they want. You only have 3 homes for now!']]);
    busy = false;
    refresh();
  }
};
$('#btn-new').onclick = async () => {
  const ok = await modal('<h2>Start over?</h2><div class="center">This clears your town and progress.</div>', [['Start over', 'yes'], ['Cancel', 'no']]);
  if (ok !== 'yes') return;
  game.wipe();
  world.endFinale();
  refresh();
  bloomFromGame();
  showTitle();
};

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.tick(dt);
  if (!playing) world.yawTarget += dt * 0.08;
  requestAnimationFrame(frame);
}

refresh();
bloomFromGame();
showTitle();
requestAnimationFrame(frame);
// Handy for poking at the game from the browser console.
window.__mw = { world, game, refresh, bloomFromGame };
