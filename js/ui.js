// DOM helpers: portraits, tray, cards, dialog, popups.
import { PIECES, TAGS, VILLAGER, VILLAGERS, KEEPSAKES } from './data.js';

export const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const TABS = [
  ['homes', 'Homes'], ['nature', 'Nature'], ['water', 'Water'], ['village', 'Village'], ['keepsake', 'Gifts'],
];

export const LEAVES = [
  ['restored', 'Restored', 'Everyone happy at the same time'],
  ['tidy', 'Tidy Town', 'Everyone happy, and every door joined to the Square by path'],
  ['heart', "Heart's Delight", 'Everyone happy, and every secret wish found'],
];

export function tagChips(type) {
  const def = PIECES[type];
  const tags = [...def.tags];
  if (type === 'stream' || type === 'bridge' || type === 'waterwheel') tags.push('flowing');
  if (type === 'windmill' || type === 'waterwheel') tags.push('power');
  return `<div class="tags">${tags.map((t) => `<span class="tag" style="background:${TAGS[t].color}">${TAGS[t].label}${(t === 'flowing' || t === 'power') ? '*' : ''}</span>`).join('')}</div>`;
}

export function renderLeaves(game) {
  $('#leaves').innerHTML = LEAVES.map(([k, name, desc]) => `<span class="${game.leaves[k] ? 'got' : ''}" title="${esc(name)}: ${esc(desc)}">🍃</span>`).join('');
}

export function renderPortraits(game, selected) {
  $('#portraits').innerHTML = game.arrived().map((v) => {
    const housed = !!game.homeOf(v.id);
    const mark = game.secretsFound[v.id] ? '✨' : game.rewarded[v.id] ? '⭐' : '';
    const tip = game.rewarded[v.id] ? (game.secretsFound[v.id] ? 'gift given, secret found' : 'gift given') : 'click to talk';
    return `<div class="portrait ${housed ? '' : 'unhoused'} ${selected === v.id ? 'selected' : ''}" data-vid="${v.id}" title="${esc(v.name)}: ${tip}. Drag onto a home to move in.">
      <div class="face" style="background:${v.color}">${v.emoji}</div>
      ${mark ? `<div class="badge">${mark}</div>` : ''}
      ${housed ? '<div class="home-badge">🏠</div>' : ''}
      <div class="name">${esc(v.name)}</div>
    </div>`;
  }).join('');
}

export function renderTabs(game, tab) {
  $('#tabs').innerHTML = TABS
    .filter(([k]) => k === 'homes' || game.trayTypes().some((t) => PIECES[t].cat === k))
    .map(([k, label]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${label}</button>`).join('');
}

export function renderTray(game, tab, held, thumbs, fresh = new Set()) {
  renderTabs(game, tab);
  const types = game.trayTypes().filter((t) => PIECES[t].cat === tab);
  $('#items').innerHTML = types.map((t) => {
    const n = game.available(t);
    const on = held && !held.pieceId && held.type === t;
    return `<button class="item ${on ? 'on' : ''} ${n <= 0 ? 'empty' : ''} ${fresh.has(t) ? 'fresh' : ''}" data-type="${t}">
      <span class="ct">${n}</span>
      <img src="${thumbs[t] || ''}" alt="">
      <span class="info"><span class="nm">${esc(PIECES[t].name)}</span>${tagChips(t)}</span>
    </button>`;
  }).join('') || '<div style="padding:20px;color:#7a6a55">Nothing here yet.</div>';
}

export function pieceTooltip(type, resident) {
  const def = PIECES[type];
  const who = resident ? `<div>${VILLAGER[resident].emoji} ${esc(VILLAGER[resident].name)} lives here</div>` : '';
  const dyn = (type === 'stream' || type === 'bridge' || type === 'waterwheel' || type === 'windmill') ? '<div style="opacity:.75">* only sometimes — see note</div>' : '';
  return `<b>${esc(def.name)}</b>${who}${def.note ? `<div>${esc(def.note)}</div>` : ''}${def.home && !resident ? '<div>Drag a villager here to move them in.</div>' : ''}${tagChips(type)}${dyn}`;
}

export function showTooltip(html, x, y) {
  const t = $('#tooltip');
  t.innerHTML = html;
  t.classList.remove('hidden');
  const w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = Math.min(window.innerWidth - w - 8, x + 16) + 'px';
  t.style.top = Math.max(8, y - h - 12) + 'px';
}
export const hideTooltip = () => $('#tooltip').classList.add('hidden');

export const giftList = (gift) => Object.entries(gift)
  .map(([t, n]) => `${PIECES[t].icon} ${esc(PIECES[t].name)}${n > 1 ? ' ×' + n : ''}`).join(', ');

// The card shows what the villager said when you last clicked them.
// It does not update by itself; click them again to check.
export function showCard(game, vid, talk, actions) {
  const v = VILLAGER[vid];
  const h = game.homeOf(vid);
  let quote, status = '';
  if (!talk.housed) {
    quote = v.says;
    status = '<div class="status">🏕️ I need a home first!</div>';
  } else if (!talk.happy) {
    quote = v.says;
  } else if (!talk.secret) {
    quote = v.thanks;
    status = `<div class="status ok">💖 Wish granted!</div><div class="chatter">💬 “${esc(v.hint)}”</div>`;
  } else {
    quote = v.delight;
    status = '<div class="status ok">💖 Wish granted! ✨ Secret wish found!</div>';
  }
  const gift = game.rewarded[vid] ? `<div class="giftnote">🎁 Gave you: ${giftList(v.gift)}</div>` : `<div class="giftnote">🎁 Will give: ${giftList(v.gift)}</div>`;
  const card = $('#card');
  card.innerHTML = `<button class="close" title="Close">✕</button>
    <div class="head"><div class="face" style="background:${v.color}">${v.emoji}</div>
    <div><h3>${esc(v.name)}</h3><div class="animal">the ${esc(v.animal)}${h ? ` · lives in a ${esc(PIECES[h.type].name)}` : ''}</div></div></div>
    <div class="quote">“${esc(quote)}”</div>
    ${status}
    <div class="rule"><b>Wish</b>${esc(v.rule)}</div>
    ${gift}
    <div class="actions"><button class="pill" data-act="home">🏠 ${h ? 'Move to another home' : 'Choose a home'}</button>${h ? '<button class="pill" data-act="out">Move out</button>' : ''}</div>`;
  card.classList.remove('hidden');
  card.querySelector('.close').onclick = () => hideCard();
  const out = card.querySelector('[data-act="out"]');
  if (out) out.onclick = () => actions.moveOut(vid);
  card.querySelector('[data-act="home"]').onclick = () => actions.chooseHome(vid);
}
export function hideCard() {
  $('#card').classList.add('hidden');
  hideCard.onHide?.();
}

// Click-through dialogue. lines: [{ vid } | { emoji, name, color }, text]
export function say(lines) {
  return new Promise((resolve) => {
    const box = $('#dialog');
    let i = 0;
    const show = () => {
      if (i >= lines.length) { box.classList.add('hidden'); box.onclick = null; resolve(); return; }
      const [who, text] = lines[i];
      const v = who.vid ? VILLAGER[who.vid] : who;
      box.querySelector('.who').innerHTML = `${v.emoji}<span class="nm">${esc(v.name || '')}</span>`;
      box.querySelector('.who').style.background = v.color || '#f6ead2';
      box.querySelector('.text').textContent = text;
      box.classList.remove('hidden');
      box.style.animation = 'none';
      void box.offsetWidth;
      box.style.animation = '';
    };
    box.onclick = () => { i++; show(); };
    show();
  });
}

export function modal(html, buttons = [['OK', 'ok']]) {
  return new Promise((resolve) => {
    const m = $('#modal');
    m.querySelector('.panel').innerHTML = html + `<div class="center">${buttons.map(([l, v], i) => `<button class="${i === 0 ? 'big' : 'ghost'}" data-v="${v}" style="margin:0 4px">${esc(l)}</button>`).join('')}</div>`;
    m.classList.remove('hidden');
    m.querySelectorAll('[data-v]').forEach((b) => {
      b.onclick = () => { m.classList.add('hidden'); resolve(b.dataset.v); };
    });
  });
}

export function giftHtml(game, vid, firstGift) {
  const v = VILLAGER[vid];
  const reuse = firstGift ? '<div class="center" style="font-size:13px;color:#7a6a55;margin-top:8px">Gifts are yours for good. You can move or reuse any piece, even this home.</div>' : '';
  return `<h2>${v.emoji} ${esc(v.name)} is happy!</h2>
    <div class="gift"><i>“${esc(v.story)}”</i></div>
    <div class="gift">🎁 ${esc(v.name)} gives you: <b>${giftList(v.gift)}</b></div>${reuse}`;
}

export function secretHtml(vid) {
  const v = VILLAGER[vid];
  const k = KEEPSAKES[v.keepsake];
  return `<h2>✨ Secret wish found!</h2>
    <div class="gift">${v.emoji} “${esc(v.delight)}”</div>
    <div class="gift">${esc(v.secret)}<br>🎁 A keepsake for your town: <b>${k.icon} ${esc(k.name)}</b></div>`;
}

export function journalHtml(game) {
  const story = VILLAGERS.map((v) => {
    if (!game.rewarded[v.id]) return `<div class="row"><div class="mini" style="background:#ddd">❔</div><div class="line"><small>Not told yet...</small></div></div>`;
    return `<div class="row"><div class="mini" style="background:${v.color}">${v.emoji}</div><div class="line">“${esc(v.story)}”<small>Secret wish: ${game.secretsFound[v.id] ? '✨ ' + esc(v.secret) : '???'}</small></div></div>`;
  }).join('');
  const leaves = `<div class="big-leaves">${LEAVES.map(([k]) => `<span class="${game.leaves[k] ? 'got' : ''}">🍃</span>`).join('')}</div>
    <div class="leaf-names">${LEAVES.map(([k, n, d]) => `<span title="${esc(d)}">${esc(n)}</span>`).join('')}</div>`;
  return `<h2>📖 Journal</h2>${leaves}<h2 style="margin-top:14px;font-size:17px">The night of the storm</h2>${story}`;
}

export function helpHtml() {
  return `<h2>How to play</h2><ul>
    <li><b>Talk:</b> click a villager (their portrait, or them on the island) to hear how they feel.</li>
    <li><b>Gifts:</b> the first time someone is happy, they give you new pieces. You'll need those for others.</li>
    <li><b>Reuse:</b> once a villager has given their gift, you can borrow their pieces, even their home, for someone else.</li>
    <li><b>Goal:</b> everyone happy at the same time. Then talk to anyone.</li>
    <li><b>Place:</b> pick a piece in the tray, click a tile (on a phone: tap a tile, then tap again). <b>R</b> or ⟳ turns it. Click a placed piece to pick it up. <b>Right-click</b> or 🗑 puts it back.</li>
    <li><b>Move in:</b> drag a portrait onto a home, or use "Choose a home" on their card. The 🚪 shows which way the door faces.</li>
    <li><b>Secrets:</b> happy villagers hint 💬 at a secret wish.</li>
    <li><b>View:</b> drag to move around, scroll or pinch to zoom, Q / E or ⟲ ⟳ to turn. Ctrl+Z or ↶ undoes.</li>
    <li>"Next to" = the 8 touching tiles. "Within 2" = up to 2 tiles away, diagonals too.</li>
  </ul>`;
}
