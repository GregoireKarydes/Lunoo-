// Ludothèque : une petite bibliothèque de vidéos YouTube choisies par les parents.
// - Les parents ajoutent une vidéo sur la tablette, ou l'envoient depuis leur téléphone par la boîte aux lettres
//   (lien #video=…) : la vidéo attend alors leur accord sur la tablette, comme une histoire reçue.
// - Les vidéos se lancent par un parent : pendant le moment « Vidéos » de la journée (bouton à maintenir),
//   depuis l'espace parent, ou la nuit en secours (enfant réveillé bien trop tôt), si c'est activé.
// - Choix des vidéos (ou au hasard) et durée, jusqu'à « jusqu'à ce que j'arrête ».
// Il faut Internet pour regarder (rien n'est téléchargé sur la tablette).
// Code lu aussi par Safari 12 : pas de ?. ni ??.
import { ctx, esc, go, render, save, uid, freeDone, keepAwake } from './ctx.js';
import { ICONS } from './data.js';
import { animalSVG, icon, moonSVG } from './animal.js';
import { parentLayout, toggle, toast, confirmBox, ask } from './ui.js';
import { relayOn, sendToBox } from './boite.js';
import { ensureBox, checkInbox, videoInbox, inboxState, dropVideoItem } from './voix.js';
import { stopAmbience } from './sound.js';

// ---------- Petits outils ----------

/** L'identifiant YouTube (11 caractères) trouvé dans un lien ou un texte partagé, sinon null. */
export function youtubeId(text) {
  const t = String(text || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/.exec(t);
  return m ? m[1] : null;
}
export const thumbUrl = (vid) => `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;
const watchUrl = (vid) => 'https://www.youtube.com/watch?v=' + vid;

function withTimeout(p, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}
/** Titre de la vidéo (facultatif : sans réponse, on garde « Vidéo »). */
export async function fetchTitle(vid) {
  const urls = [
    'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(watchUrl(vid)),
    'https://noembed.com/embed?url=' + encodeURIComponent(watchUrl(vid)),
  ];
  for (let i = 0; i < urls.length; i++) {
    try {
      const res = await withTimeout(fetch(urls[i], { cache: 'no-store' }), 6000);
      if (!res.ok) continue;
      const j = await res.json();
      if (j && j.title) return String(j.title).slice(0, 100);
    } catch (e) { /* on essaie la suivante */ }
  }
  return '';
}

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const L = () => ctx.s.ludo;
const childName = () => esc(ctx.s.child.name || 'l’enfant');

export const ludoOn = () => !!(ctx.s && ctx.s.ludo && ctx.s.ludo.on);
export const ludoReady = () => ludoOn() && L().videos.length > 0;
/** Secours de la nuit : vidéos (si la Ludothèque est prête) et histoires. */
export const rescueVideos = () => ludoReady() && !!(ctx.s.rescue && ctx.s.rescue.videos);
export const rescueStories = () => !!(ctx.s.rescue && ctx.s.rescue.stories);

function addVideo(vid, title, from) {
  if (L().videos.some((v) => v.vid === vid)) return false;
  L().videos.unshift({ id: uid(), vid, title: String(title || 'Vidéo').slice(0, 100), from: String(from || '').slice(0, 30), date: new Date().toISOString() });
  save();
  return true;
}
const findVideo = (vid) => L().videos.find((v) => v.vid === vid);

// ================= Côté téléphone : envoyer une vidéo =================

function appUrl() { return location.href.split('#')[0].split('?')[0]; }
/** Lien à ouvrir sur le téléphone des parents : il porte l'adresse et la clé de la boîte aux lettres. */
export function senderLink() {
  const box = ctx.s.boite;
  if (!relayOn() || !box) return '';
  return appUrl() + '#video=' + encodeURIComponent(ctx.s.child.name || '') + '&b=' + box.id + '&k=' + box.k;
}

/** Démarrage en mode « envoi de vidéo » si le lien contient #video=… */
export function videoRemoteFromHash() {
  const m = /^#video=?([^&]*)/.exec(location.hash);
  if (!m) return null;
  let child = '';
  try { child = decodeURIComponent(m[1]); } catch (e) { child = m[1]; }
  const b = /[#&]b=([A-Za-z0-9_-]{43})/.exec(location.hash);
  const k = /[#&]k=([A-Za-z0-9_-]{43})/.exec(location.hash);
  return { kind: 'video', child: child.slice(0, 40), box: b && k ? b[1] : null, key: k ? k[1] : null, sent: [] };
}

const lv = { url: '', vid: null, title: '', looking: false, state: 'idle', error: '' };
const FROM_KEY = 'lunoo-video-from';
function savedFrom() { try { return localStorage.getItem(FROM_KEY) || ''; } catch (e) { return ''; } }
function keepFrom(v) { try { localStorage.setItem(FROM_KEY, v); } catch (e) { /* navigation privée */ } }

const lvHead = () => `<div class="rv-head">${moonSVG(30)}<span class="rv-brand">lunoo</span><span class="grow"></span><span class="rv-step">Ludothèque</span></div>`;
function lvPreview() {
  if (!lv.vid) return lv.url.trim() ? '<p class="lv-bad">Ce lien n’est pas une vidéo YouTube. Copiez le lien depuis le bouton « Partager » de YouTube.</p>' : '';
  return `<div class="lv-preview"><img src="${thumbUrl(lv.vid)}" alt=""><div class="lv-ptxt">
    <label class="label" for="lv-title">Titre</label>
    <input id="lv-title" class="input" type="text" maxlength="100" value="${esc(lv.title)}" placeholder="${lv.looking ? 'Recherche du titre…' : 'Le nom de la vidéo'}" autocomplete="off"></div></div>`;
}

ctx.screens['lv-send'] = {
  render() {
    const r = ctx.remote, child = esc(r.child || 'l’enfant');
    if (!r.box || !relayOn()) {
      return `<div class="screen rv">${lvHead()}<div class="rv-body">
        <h1>Ce lien ne marche pas</h1>
        <p class="lead">Il est incomplet ou la boîte aux lettres n’est pas disponible. Sur la tablette, ouvrez Ludothèque et renvoyez-vous le lien.</p></div></div>`;
    }
    if (lv.state === 'sent') {
      return `<div class="screen rv">${lvHead()}<div class="rv-body">
        <div class="rv-hero ok">${icon(ICONS.check, 56)}</div>
        <h1>C’est envoyé !</h1>
        <p class="lead">La vidéo attend sur la tablette de ${child}. Elle n’apparaît dans la Ludothèque qu’une fois acceptée par un parent.</p>
        ${r.sent.length > 1 ? `<div class="lv-sent">${r.sent.map((t) => `<span>${icon(ICONS.check, 16)}${esc(t)}</span>`).join('')}</div>` : ''}
        <button type="button" class="btn primary xl" data-act="lv-again">Envoyer une autre vidéo</button>
        <span class="muted small">Vous pouvez fermer cette page.</span>
      </div></div>`;
    }
    const sending = lv.state === 'sending';
    return `<div class="screen rv">${lvHead()}<div class="rv-body top">
      <div class="rv-hero">${animalSVG('lapin', { size: 96 })}</div>
      <h1>Une vidéo pour ${child}</h1>
      <p class="lead">Collez le lien d’une vidéo YouTube. Elle arrive sur la tablette, et vous l’acceptez là-bas avant que ${child} puisse la voir.</p>
      <label class="label" for="lv-url">Lien de la vidéo</label>
      <div class="lv-row"><input id="lv-url" class="input" type="url" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" value="${esc(lv.url)}">
        ${navigator.clipboard && navigator.clipboard.readText ? '<button type="button" class="btn ghost sm" data-act="lv-paste">Coller</button>' : ''}</div>
      <div id="lv-prev">${lvPreview()}</div>
      <label class="label" for="lv-from">Votre nom <span class="muted small">(facultatif)</span></label>
      <input id="lv-from" class="input" type="text" maxlength="30" placeholder="Papa, Maman…" value="${esc(savedFrom())}" autocomplete="off">
      <button type="button" class="btn primary xl" id="lv-go" data-act="lv-send" ${lv.vid && !sending ? '' : 'disabled'}>${sending ? 'Envoi…' : `${icon(ICONS.upload, 24)}Envoyer à la tablette`}</button>
      ${lv.state === 'error' ? `<p class="lv-bad">${esc(lv.error)}</p>` : ''}
      <details class="card howto"><summary>Où trouver le lien ?</summary>
        <ol><li>Dans l’appli YouTube, ouvrez la vidéo.</li><li>Touchez « Partager », puis « Copier le lien ».</li><li>Revenez ici et touchez « Coller ».</li></ol>
        <span class="muted small">Astuce : ajoutez cette page à l’écran d’accueil de votre téléphone pour la retrouver facilement.</span>
      </details>
    </div></div>`;
  },
  mount(el) {
    const u = el.querySelector('#lv-url');
    if (u) u.oninput = () => setUrl(u.value);
    bindTitle(el);
  },
};
function bindTitle(el) {
  const t = el.querySelector('#lv-title');
  if (t) t.oninput = () => { lv.title = t.value; };
}
function setUrl(v) {
  lv.url = v;
  const id = youtubeId(v);
  if (id === lv.vid) return;
  lv.vid = id; lv.title = ''; lv.state = 'idle';
  const box = document.getElementById('lv-prev'), btn = document.getElementById('lv-go');
  const redraw = () => { if (box) { box.innerHTML = lvPreview(); bindTitle(box); } if (btn) btn.disabled = !lv.vid; };
  redraw();
  if (!id) return;
  lv.looking = true; redraw();
  fetchTitle(id).then((t) => {
    if (lv.vid !== id) return;
    lv.looking = false;
    if (!lv.title) lv.title = t;
    redraw();
  });
}
ctx.actions['lv-paste'] = () => {
  navigator.clipboard.readText().then((t) => {
    const u = document.getElementById('lv-url');
    if (u) u.value = t;
    setUrl(t);
    if (!youtubeId(t)) toast('Le presse-papiers ne contient pas de lien YouTube.');
  }, () => toast('Collez le lien dans le champ (appui long, puis « Coller »).'));
};
ctx.actions['lv-send'] = async () => {
  if (!lv.vid || lv.state === 'sending') return;
  const f = document.getElementById('lv-from'), t = document.getElementById('lv-title');
  const from = f ? f.value.trim().slice(0, 30) : '';
  if (t) lv.title = t.value.trim();
  keepFrom(from);
  const title = (lv.title || 'Vidéo').slice(0, 100);
  const meta = { kind: 'video', vid: lv.vid, title, from, date: new Date().toISOString() };
  lv.state = 'sending'; render();
  try {
    await sendToBox(ctx.remote.box, ctx.remote.key, JSON.stringify({ app: 'lunoo', kind: 'lunoo-video', vid: lv.vid, title, from }), meta);
    ctx.remote.sent.push(title);
    lv.state = 'sent';
  } catch (e) {
    lv.state = 'error';
    lv.error = { closed: 'Ce lien n’est plus actif : renvoyez-vous un lien depuis la tablette.', full: 'La boîte de la tablette est pleine : acceptez ou refusez d’abord ce qui attend sur la tablette.' }[e.code]
      || 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.';
  }
  render();
};
ctx.actions['lv-again'] = () => { lv.url = ''; lv.vid = null; lv.title = ''; lv.state = 'idle'; render(); };

// ================= Côté tablette : l'écran Ludothèque de l'espace parent =================

function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  const ta = document.createElement('textarea');
  ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'absolute'; ta.style.left = '-9999px';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
  document.execCommand('copy'); ta.remove();
  return Promise.resolve();
}
function qrSvg(text, size) {
  if (!window.qrcode) return '';
  const q = window.qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount(), cell = size / (n + 8);
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${(c + 4) * cell} ${(r + 4) * cell}h${cell}v${cell}h-${cell}z`;
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="QR code du lien"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#1F2250" shape-rendering="crispEdges"/></svg>`;
}
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };

function receivedCard() {
  if (!relayOn() || !ctx.s.boite) return '';
  const st = inboxState(), list = videoInbox();
  const refresh = `<button type="button" class="link-btn small" data-act="lu-check" ${st.state === 'loading' ? 'disabled' : ''}>${st.state === 'loading' ? 'Vérification…' : 'Relever le courrier'}</button>`;
  if (!list.length) {
    return `<div class="card recv empty"><div class="card-row"><span class="label">Vidéos reçues</span>${refresh}</div>
      <span class="muted">${st.state === 'error' ? esc(st.error) : 'Aucune vidéo en attente. Celles envoyées depuis votre téléphone arrivent ici.'}</span></div>`;
  }
  return `<div class="card recv has-mail"><div class="card-row"><span class="label">Vidéos reçues · ${list.length}</span>${refresh}</div>
    <span class="muted small">Regardez-la si vous voulez, puis acceptez-la : elle rejoint la Ludothèque. Sinon, elle est effacée.</span>
    ${list.map((it) => { const m = it.meta || {}; const dup = !!findVideo(m.vid); return `<div class="lu-row">
      <img class="lu-thumb" src="${thumbUrl(m.vid)}" alt="">
      <div class="grow"><strong>${esc(m.title || 'Vidéo')}</strong><span class="muted small">${m.from ? 'Envoyée par ' + esc(m.from) + ' · ' : ''}${fmtDate(it.date)}${dup ? ' · déjà dans la Ludothèque' : ''}</span></div>
      <div class="lu-acts">
        <button type="button" class="mini-btn" data-act="lu-preview" data-v="${esc(m.vid)}">${icon(ICONS.play, 16)}Regarder</button>
        <button type="button" class="btn primary sm" data-act="lu-accept" data-v="${esc(it.item)}">${icon(ICONS.check, 18)}Accepter</button>
        <button type="button" class="link-btn small" data-act="lu-refuse" data-v="${esc(it.item)}">Refuser</button>
      </div></div>`; }).join('')}
  </div>`;
}

function addCard() {
  const link = senderLink();
  return `<div class="card lu-add"><span class="label">Ajouter une vidéo</span>
    <div class="lv-row"><input id="lu-url" class="input" type="url" inputmode="url" autocomplete="off" placeholder="Collez un lien YouTube (https://youtu.be/…)">
      <button type="button" class="btn primary sm" data-act="lu-add">${icon(ICONS.plus, 18)}Ajouter</button></div>
    ${link ? `<div class="lu-phone">
      ${qrSvg(link, 150)}
      <div class="lu-phone-txt"><strong>Depuis votre téléphone</strong>
        <span>Visez ce carré avec l’appareil photo, ou envoyez-vous le lien. Sur cette page, collez le lien d’une vidéo YouTube : elle arrive ici, et vous l’acceptez.</span>
        <span class="muted small">Gardez ce lien pour vous : il permet d’envoyer des vidéos à la tablette.</span>
        <div class="pair"><button type="button" class="btn ghost sm" data-act="lu-share">${icon(ICONS.upload, 18)}M’envoyer le lien</button><button type="button" class="link-btn small" data-act="lu-copy">Copier</button></div>
      </div></div>` : (relayOn() ? '<span class="muted small">Préparation du lien pour votre téléphone…</span>' : '')}
  </div>`;
}

function libraryCard() {
  const v = L().videos;
  if (!v.length) return `<div class="card lu-empty">${animalSVG('lapin', { size: 90 })}<strong>La Ludothèque est vide</strong><span class="muted">Ajoutez une première vidéo ci-dessus.</span></div>`;
  return `<div class="card"><div class="card-row"><span class="label">La Ludothèque · ${v.length} vidéo${v.length > 1 ? 's' : ''}</span>
      <button type="button" class="btn primary sm" data-act="open-video" data-v="day">${icon(ICONS.play, 18)}Lancer des vidéos</button></div>
    <div class="lu-grid">${v.map((x) => `<div class="lu-card">
      <button type="button" class="lu-cover" data-act="lu-preview" data-v="${esc(x.vid)}" aria-label="Regarder ${esc(x.title)}"><img src="${thumbUrl(x.vid)}" alt=""><span class="lu-play">${icon(ICONS.play, 22, 'fill="#fff" stroke="none"')}</span></button>
      <strong class="lu-title">${esc(x.title)}</strong>
      <span class="muted small">${x.from ? 'Par ' + esc(x.from) + ' · ' : ''}${fmtDate(x.date)}</span>
      <div class="lu-cacts"><button type="button" class="link-btn small" data-act="lu-rename" data-v="${esc(x.vid)}">${icon(ICONS.edit, 14)}Renommer</button>
        <button type="button" class="icon-btn" data-act="lu-del" data-v="${esc(x.vid)}" aria-label="Retirer ${esc(x.title)}">${icon(ICONS.trash, 18)}</button></div>
    </div>`).join('')}</div></div>`;
}

ctx.screens['p-ludo'] = {
  render() {
    const on = ludoOn(), name = childName();
    const body = `
      <div class="card list">${toggle('ludo.on', on, 'Activer la Ludothèque', `Des vidéos YouTube choisies par vous, que vous lancez pour ${name} quand vous le décidez`)}</div>
      ${on ? `${receivedCard()}${addCard()}${libraryCard()}
      <div class="card"><strong>Quand lancer les vidéos ?</strong>
        <span>${icon(ICONS.clock, 16)} <strong>La journée</strong> : ajoutez le moment « Vidéos » dans La journée. Sur l’écran de ${name}, un bouton à garder appuyé permet aux grands de les lancer.</span>
        <button type="button" class="link-btn small" data-go="p-clock">Ouvrir La journée</button>
        <span>${icon(ICONS.nuit, 16)} <strong>La nuit, en secours</strong> : si ${name} se réveille bien trop tôt et que rien n’y fait.</span>
      </div>
      <div class="card list">${toggle('rescue.videos', !!ctx.s.rescue.videos, 'Vidéos de secours la nuit', 'Appui long sur la lune, puis « Lancer des vidéos ». À la fin, la veilleuse et le son de la nuit reviennent')}</div>
      <p class="muted small">Il faut Internet pour regarder (rien n’est téléchargé). Les vidéos passent par le lecteur YouTube : selon les chaînes, une publicité peut apparaître. Pendant la lecture, l’écran ne réagit pas aux doigts de ${name} : les boutons des grands sont à garder appuyés.</p>`
        : `<div class="card lu-intro">${animalSVG('lapin', { size: 100 })}<div><strong>Une petite bibliothèque de vidéos</strong>
          <span>Vous y rangez des vidéos YouTube, ajoutées ici ou envoyées depuis votre téléphone. Elles se lancent seulement par un grand : pendant le moment « Vidéos » de la journée, ou la nuit en secours. Vous choisissez les vidéos (ou le hasard) et la durée.</span></div></div>`}`;
    return parentLayout('p-ludo', 'Ludothèque', body);
  },
  mount(el) {
    const u = el.querySelector('#lu-url');
    if (u) u.onkeydown = (e) => { if (e.key === 'Enter') ctx.actions['lu-add'](); };
    if (!ludoOn() || !relayOn()) return;
    if (!ctx.s.boite) { ensureBox().then(() => { if (ctx.route === 'p-ludo') render(); }); return; }
    if (Date.now() - inboxState().at >= 60000) checkInbox(true).then(() => { if (ctx.route === 'p-ludo') render(); });
  },
};

ctx.actions['lu-check'] = () => { checkInbox(true).then(() => render()); render(); };
ctx.actions['lu-add'] = async () => {
  const u = document.getElementById('lu-url');
  const vid = youtubeId(u ? u.value : '');
  if (!vid) { toast('Ce n’est pas un lien de vidéo YouTube'); if (u) u.focus(); return; }
  if (findVideo(vid)) { toast('Cette vidéo est déjà dans la Ludothèque'); return; }
  toast('Ajout de la vidéo…');
  const title = await fetchTitle(vid);
  addVideo(vid, title || 'Vidéo', '');
  toast(title ? `« ${title} » est dans la Ludothèque` : 'Vidéo ajoutée : touchez « Renommer » pour lui donner un nom');
  render();
};
ctx.actions['lu-accept'] = async (b) => {
  const it = videoInbox().find((x) => x.item === b.dataset.v);
  if (!it) return;
  const m = it.meta || {};
  b.disabled = true;
  try {
    if (m.vid) addVideo(m.vid, m.title, m.from);
    await dropVideoItem(it.item);
    toast(`« ${m.title || 'Vidéo'} » est dans la Ludothèque`);
  } catch (e) { toast('Le relais ne répond pas : réessayez avec Internet.'); }
  render();
};
ctx.actions['lu-refuse'] = async (b) => {
  if (!(await confirmBox('Refuser cette vidéo ? Elle sera effacée.', 'Effacer'))) return;
  try { await dropVideoItem(b.dataset.v); } catch (e) { toast('Le relais ne répond pas : réessayez avec Internet.'); }
  render();
};
ctx.actions['lu-del'] = async (b) => {
  const v = findVideo(b.dataset.v);
  if (!v || !(await confirmBox(`Retirer « ${v.title} » de la Ludothèque ?`, 'Retirer'))) return;
  L().videos = L().videos.filter((x) => x.vid !== v.vid);
  ['day', 'night'].forEach((k) => { const l = L().launch[k]; if (l && l.ids) l.ids = l.ids.filter((id) => id !== v.vid); });
  save(); render();
};
ctx.actions['lu-rename'] = async (b) => {
  const v = findVideo(b.dataset.v);
  if (!v) return;
  const t = await ask('Nom de la vidéo', v.title);
  if (t && t.trim()) { v.title = t.trim().slice(0, 100); save(); render(); }
};
ctx.actions['lu-copy'] = () => copyText(senderLink()).then(() => toast('Lien copié'), () => toast('Copie impossible'));
ctx.actions['lu-share'] = () => {
  const url = senderLink();
  if (navigator.share) navigator.share({ title: 'Lunoo · envoyer une vidéo', text: 'Mon lien pour envoyer des vidéos à la Ludothèque de la tablette :', url }).catch(() => {});
  else ctx.actions['lu-copy']();
};

// Aperçu pour le parent (lecteur YouTube normal, dans une fenêtre).
ctx.actions['lu-preview'] = (b) => {
  const vid = b.dataset.v;
  if (!vid) return;
  const d = document.createElement('div');
  d.className = 'modal-wrap lu-modal';
  d.innerHTML = `<div class="modal lu-pv" role="dialog" aria-modal="true" aria-label="Aperçu de la vidéo">
    <div class="lu-pv-frame"><iframe src="https://www.youtube-nocookie.com/embed/${vid}?playsinline=1&rel=0&modestbranding=1&autoplay=1" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen title="Aperçu"></iframe></div>
    <div class="modal-actions">${navigator.onLine === false ? '<span class="muted small grow">Pas d’Internet : la vidéo ne peut pas se charger.</span>' : ''}<button type="button" class="btn primary" data-r="1">Fermer</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener('click', (e) => { if (e.target === d || (e.target.closest && e.target.closest('[data-r]'))) d.remove(); });
};

// ================= Lancer les vidéos : petit assistant =================

const DURS = [[10, '10 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 heure'], [0, 'Jusqu’à ce que j’arrête']];
let W = null, wel = null;

/** Ouvre l'assistant. when : 'day' (journée, espace parent) ou 'night' (secours de la nuit). */
export function openVideoLaunch(when) {
  when = when === 'night' ? 'night' : 'day';
  const saved = (L().launch && L().launch[when]) || {};
  const known = new Set(L().videos.map((v) => v.vid));
  W = { when, mode: saved.mode === 'pick' ? 'pick' : 'random', ids: (saved.ids || []).filter((id) => known.has(id)), mins: saved.mins == null ? (when === 'night' ? 0 : 20) : saved.mins, hist: [] };
  if (W.mode === 'pick' && !W.ids.length) W.mode = 'random';
  W.step = saved.done && L().videos.length ? 'recap' : 'mode';
  if (!wel) {
    wel = document.createElement('div');
    wel.className = 'modal-wrap wizard-wrap';
    wel.addEventListener('click', onWizClick);
    document.body.appendChild(wel);
  }
  drawWiz();
}
function closeWiz() { if (wel) wel.remove(); wel = null; W = null; }
const minsTxt = (m) => (m ? (m >= 60 ? '1 heure' : m + ' min') : 'jusqu’à ce que vous arrêtiez');
function videosTxt() {
  if (W.mode === 'pick') return `${W.ids.length} vidéo${W.ids.length > 1 ? 's' : ''} choisie${W.ids.length > 1 ? 's' : ''}, dans l’ordre`;
  return `Au hasard parmi les ${L().videos.length} vidéo${L().videos.length > 1 ? 's' : ''}`;
}
const tile = (attrs, inner, sel, cls) => `<button type="button" class="wz-tile ${cls || ''} ${sel ? 'sel' : ''}" aria-pressed="${!!sel}" ${attrs}>${inner}</button>`;

function wizBody() {
  const v = L().videos;
  if (!v.length) {
    return { q: 'La Ludothèque est vide', html: `<div class="wz-empty">${animalSVG('lapin', { size: 90 })}<span>Ajoutez des vidéos dans l’espace parent › Ludothèque, ou envoyez-les depuis votre téléphone.</span>
      <button type="button" class="btn primary" data-lw="open-ludo">Ouvrir la Ludothèque</button></div>` };
  }
  switch (W.step) {
    case 'mode': return {
      q: W.when === 'night' ? 'Des vidéos en secours' : 'Quelles vidéos ?',
      sub: W.when === 'night' ? 'À la fin, la veilleuse et le son de la nuit reviennent tout seuls.' : '',
      html: `<div class="wz-grid g2">
        ${tile('data-lw="mode" data-v="random"', `${icon(ICONS.star, 40)}<strong>Au hasard</strong><span>parmi les ${v.length} vidéo${v.length > 1 ? 's' : ''} de la Ludothèque</span>`, W.mode === 'random')}
        ${tile('data-lw="mode" data-v="pick"', `${icon(ICONS.list, 40)}<strong>Je choisis</strong><span>maintenant, dans l’ordre</span>`, W.mode === 'pick')}
      </div>`,
    };
    case 'pick': return {
      q: 'Quelles vidéos ?',
      sub: 'Touchez-les dans l’ordre. Quand c’est fini, on recommence au début.',
      html: `<div class="lw-grid">${v.map((x) => { const i = W.ids.indexOf(x.vid); return `
        <button type="button" class="lw-card ${i >= 0 ? 'sel' : ''}" aria-pressed="${i >= 0}" data-lw="pick" data-v="${esc(x.vid)}">
          <span class="lw-img"><img src="${thumbUrl(x.vid)}" alt="">${i >= 0 ? `<span class="order">${i + 1}</span>` : ''}</span>
          <strong>${esc(x.title)}</strong></button>`; }).join('')}</div>`,
      foot: `<div class="wz-total">${W.ids.length ? `<strong>${W.ids.length} vidéo${W.ids.length > 1 ? 's' : ''}</strong> <button type="button" class="link-btn small" data-lw="clear">tout retirer</button>` : '<span class="muted">Aucune vidéo choisie</span>'}</div>
        <button type="button" class="btn primary" data-lw="pick-ok" ${W.ids.length ? '' : 'disabled'}>Suivant</button>`,
    };
    case 'time': return {
      q: 'Pendant combien de temps ?',
      sub: 'Le temps démarre avec la première vidéo. À la fin, le son baisse doucement puis tout s’arrête.',
      html: `<div class="wz-grid g3">${DURS.map(([m, l]) => tile(`data-lw="time" data-v="${m}"`, `<strong>${l}</strong>${m ? '' : '<span>sans limite</span>'}`, W.mins === m)).join('')}</div>`,
    };
    default: return {
      q: 'C’est prêt !',
      sub: 'Touchez une ligne pour la changer.',
      html: `<div class="wz-recap">
        <button type="button" class="wz-line" data-lw="edit" data-v="mode">${icon(ICONS.tv, 26)}<span>${videosTxt()}</span>${icon(ICONS.next, 20)}</button>
        <button type="button" class="wz-line" data-lw="edit" data-v="time">${icon(ICONS.clock, 26)}<span>Durée : ${minsTxt(W.mins)}</span>${icon(ICONS.next, 20)}</button>
      </div>${navigator.onLine === false ? '<p class="wz-warn">La tablette n’est pas connectée à Internet : les vidéos ne pourront pas se charger.</p>' : ''}`,
      foot: `<button type="button" class="btn primary xl wz-go" data-lw="go">${icon(ICONS.play, 26)}Lancer les vidéos</button>`,
    };
  }
}
function drawWiz() {
  if (!wel || !W) return;
  const b = wizBody();
  wel.innerHTML = `<div class="modal wizard" role="dialog" aria-modal="true" aria-labelledby="lw-q">
    <div class="wz-head">${W.hist.length ? `<button type="button" class="link-btn" data-lw="back">${icon(ICONS.back)}Retour</button>` : '<span></span>'}<span></span>
      <button type="button" class="icon-btn" data-lw="close" aria-label="Fermer">${icon(ICONS.close, 22)}</button></div>
    <h2 id="lw-q" class="wz-q">${b.q}</h2>
    ${b.sub ? `<p class="muted wz-sub">${b.sub}</p>` : ''}
    <div class="wz-body">${b.html}</div>
    ${b.foot ? `<div class="wz-foot">${b.foot}</div>` : ''}
  </div>`;
}
// Étape suivante, ou retour au récapitulatif quand on ne modifie qu'un choix.
function wizTo(step) { W.hist.push(W.step); if (W.edit) { W.edit = false; W.step = 'recap'; } else W.step = step; drawWiz(); }
function persistWiz(done) {
  const l = L().launch || (L().launch = {});
  const prev = l[W.when] || {};
  l[W.when] = { mode: W.mode, ids: W.ids.slice(), mins: W.mins, done: done || !!prev.done };
  save();
}
function onWizClick(e) {
  if (e.target === wel) return closeWiz();
  const b = e.target.closest('[data-lw]');
  if (!b || b.disabled || !W) return;
  const v = b.dataset.v;
  switch (b.dataset.lw) {
    case 'close': return closeWiz();
    case 'back': W.step = W.hist.pop() || 'mode'; W.edit = false; return drawWiz();
    case 'edit': W.hist.push('recap'); W.edit = true; W.step = v; return drawWiz();
    case 'mode':
      W.mode = v;
      if (v === 'pick') { W.hist.push(W.step); W.step = 'pick'; return drawWiz(); }
      return wizTo('time');
    case 'pick': { const i = W.ids.indexOf(v); if (i >= 0) W.ids.splice(i, 1); else W.ids.push(v); return drawWiz(); }
    case 'clear': W.ids = []; return drawWiz();
    case 'pick-ok': return wizTo('time');
    case 'time': W.mins = Number(v); W.edit = false; W.hist.push(W.step); W.step = 'recap'; return drawWiz();
    case 'open-ludo': closeWiz(); return go('p-ludo');
    case 'go': {
      persistWiz(true);
      const plan = { mode: W.mode, ids: W.ids.slice(), mins: W.mins };
      closeWiz();
      return startVideos(plan);
    }
  }
}

/** Lance la lecture plein écran (par un parent). */
export function startVideos(plan) {
  ctx.ludoPlan = plan;
  if (ctx.night) stopAmbience(true); // le son de la nuit reprend à la fin
  keepAwake(true);
  go('ludo-play');
}

// ================= Lecture plein écran =================
// Le lecteur YouTube (API IFrame) enchaîne les vidéos. Un voile transparent couvre la vidéo pendant la lecture :
// l'enfant ne peut ni toucher les liens de YouTube, ni sortir de Lunoo. Les boutons des grands sont à garder appuyés.

let ytP = null;
function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytP) return ytP;
  ytP = withTimeout(new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) { try { prev(); } catch (e) { /* ignoré */ } } resolve(window.YT); };
    const sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    sc.async = true;
    sc.onerror = () => reject(new Error('api'));
    document.head.appendChild(sc);
  }), 12000);
  ytP.catch(() => { ytP = null; });
  return ytP;
}

let P = null; // séance en cours
const PS = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };

function buildQueue(plan) {
  const all = L().videos.map((v) => v.vid);
  const known = new Set(all);
  const picked = plan.mode === 'pick' ? (plan.ids || []).filter((id) => known.has(id)) : [];
  return picked.length ? { list: picked, random: false } : { list: shuffle(all.slice()), random: true };
}
function nextIndex() {
  P.idx += 1;
  if (P.idx < P.q.list.length) return;
  P.idx = 0;
  if (P.q.random && P.q.list.length > 1) {
    const last = P.q.list[P.q.list.length - 1];
    P.q.list = shuffle(P.q.list.slice());
    if (P.q.list[0] === last) P.q.list.push(P.q.list.shift()); // jamais deux fois la même d'affilée
  }
}
const curVid = () => P.q.list[P.idx];
const fmtLeft = (ms) => { const m = Math.ceil(ms / 60000); return m > 1 ? `Encore ${m} min` : 'Presque fini…'; };

// Cadre 16/9 le plus grand possible, calculé en pixels : sur Safari 12, une hauteur en % dans une colonne flex
// valait 0 et le lecteur restait invisible.
function fitFrame() {
  const st = document.querySelector('.lp-stage'), fr = document.querySelector('.lp-frame');
  if (!st || !fr) return;
  const W = st.clientWidth - 20, H = st.clientHeight - 20;
  let w = W, h = Math.round(W * 9 / 16);
  if (h > H) { h = H; w = Math.round(H * 16 / 9); }
  fr.style.width = Math.max(0, w) + 'px'; fr.style.height = Math.max(0, h) + 'px';
  fr.style.left = Math.round((st.clientWidth - w) / 2) + 'px'; fr.style.top = Math.round((st.clientHeight - h) / 2) + 'px';
}
window.addEventListener('resize', () => { if (ctx.route === 'ludo-play') fitFrame(); });
window.addEventListener('orientationchange', () => { if (ctx.route === 'ludo-play') setTimeout(fitFrame, 300); });

function setShield(on) { const s = document.getElementById('lp-shield'); if (s) s.hidden = !on; }
function setHint(t) { const h = document.getElementById('lp-hint'); if (h) { h.hidden = !t; h.textContent = t || ''; } }
function setTitle() {
  const el = document.getElementById('lp-title'), v = findVideo(curVid());
  if (el) el.textContent = v ? v.title : '';
}
// Démarrage direct : la vidéo part sans le son (seule façon pour qu'un iPad la lance tout seul), puis on essaie
// de remettre le son. Si l'iPad l'interdit (il met la vidéo en pause), on la relance sans le son et on propose
// « Mettre le son » : un toucher sur la vidéo (ou sur ce bouton) suffit.
function trySound() {
  P.soundState = 'trying';
  const yt = P.yt;
  try { yt.unMute(); yt.setVolume(100); } catch (e) { /* ignoré */ }
  clearTimeout(P.soundT);
  P.soundT = setTimeout(() => {
    if (!P || P.yt !== yt) return;
    let st = -1, muted = true;
    try { st = yt.getPlayerState(); muted = yt.isMuted(); } catch (e) { /* ignoré */ }
    if (st === PS.PLAYING && !muted) { soundOn(); return; }
    // Refusé : on repart sans le son.
    try { yt.mute(); yt.playVideo(); } catch (e) { /* ignoré */ }
    needSound();
  }, 1200);
}
function soundOn() {
  P.soundState = 'on';
  const b = document.getElementById('lp-sound'); if (b) b.hidden = true;
  setHint(''); if (P.playing) setShield(true);
}
function needSound() {
  P.soundState = 'need';
  setShield(false); // la vidéo doit pouvoir être touchée (bouton « son » de YouTube)
  const b = document.getElementById('lp-sound'); if (b) b.hidden = false;
  setHint('Touchez la vidéo pour mettre le son');
}
ctx.actions['lp-sound'] = () => {
  if (!P || !P.yt) return;
  try { P.yt.unMute(); P.yt.setVolume(100); P.yt.playVideo(); } catch (e) { /* ignoré */ }
};

function tick() {
  if (!P) return;
  // Son remis par un toucher sur la vidéo : on remet le voile qui protège des liens YouTube.
  if (P.soundState === 'need' && P.yt && P.yt.isMuted) {
    let muted = true; try { muted = P.yt.isMuted(); } catch (e) { /* ignoré */ }
    if (!muted && P.playing) soundOn();
  }
  const t = document.getElementById('lp-time');
  if (P.mins && P.endAt) {
    const left = P.endAt - Date.now();
    if (t) t.textContent = fmtLeft(Math.max(0, left));
    if (left <= 0 && !P.ending) fadeOut();
  } else if (t) t.textContent = P.mins ? `Durée : ${minsTxt(P.mins)}` : 'Sans limite';
}
function startClock() { if (!P.endAt && P.mins) P.endAt = Date.now() + P.mins * 60000; tick(); }

// Il faut parfois un toucher sur la vidéo pour démarrer (vieux iPad) : on retire alors le voile et on le dit.
function waitTap() {
  clearTimeout(P.tapT); clearTimeout(P.stuckT);
  P.tapT = setTimeout(() => {
    if (!P || P.playing || P.userPaused) return;
    setShield(false);
    setHint('Touchez la vidéo pour la lancer');
  }, 2500);
  // Toujours rien après 20 s : on le dit clairement, plutôt qu'un écran vide.
  P.stuckT = setTimeout(() => {
    if (!P || P.playing || P.userPaused || P.everPlayed) return;
    setHint('');
    showMessage('La vidéo ne démarre pas', `Touchez la vidéo si un bouton de lecture apparaît. Sinon, le lecteur YouTube ne fonctionne peut-être pas sur cette tablette${P.lastErr ? ' (erreur ' + P.lastErr + ')' : ''}.`, true);
  }, 20000);
}

function playCurrent() {
  setTitle();
  P.playing = false;
  if (P.yt && P.yt.loadVideoById) { try { P.yt.loadVideoById(curVid()); } catch (e) { /* ignoré */ } }
  else if (P.simple) simpleFrame();
  waitTap();
}
function onState(e) {
  if (!P) return;
  const s = e.data;
  if (s === PS.PLAYING) {
    P.playing = true; P.everPlayed = true; P.errors = 0; P.userPaused = false;
    clearTimeout(P.tapT); clearTimeout(P.stuckT); setHint(P.soundState === 'need' ? 'Touchez la vidéo pour mettre le son' : ''); hideMessage(); startClock();
    if (P.soundState === 'off') trySound();
    else if (P.soundState !== 'need') setShield(true);
  } else if (s === PS.ENDED) {
    P.playing = false;
    nextIndex(); playCurrent();
  } else if (s === PS.PAUSED) {
    P.playing = false;
    if (!P.userPaused) waitTap();
  }
}
function onError(e) {
  if (!P) return;
  P.lastErr = e && e.data;
  P.errors += 1;
  if (P.errors >= P.q.list.length) {
    setShield(false);
    setHint('');
    showMessage('Ces vidéos ne peuvent pas être lues ici', `Leur chaîne interdit peut-être la lecture en dehors de YouTube, ou le lecteur ne fonctionne pas sur cette tablette (erreur ${P.lastErr}).`);
    return;
  }
  nextIndex(); playCurrent();
}

// Sans l'API (bloquée ou trop lente) : le lecteur simple, qui enchaîne la liste en boucle.
function simpleFrame() {
  const box = document.getElementById('lp-yt');
  if (!box) return;
  const list = P.q.list.slice(P.idx).concat(P.q.list.slice(0, P.idx));
  box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${list[0]}?playsinline=1&rel=0&modestbranding=1&autoplay=1&mute=1&loop=1&playlist=${list.join(',')}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" title="Vidéo"></iframe>`;
  startClock();
}

// soft : la vidéo reste touchable (le message est en bas, il ne couvre pas le bouton de lecture).
function showMessage(title, txt, soft) {
  const m = document.getElementById('lp-msg');
  if (!m) return;
  m.innerHTML = `<strong>${esc(title)}</strong><span>${esc(txt)}</span><div class="pair"><button type="button" class="btn primary" data-act="lp-close">Fermer</button>${soft ? '<button type="button" class="btn ghost" data-act="lp-hide">Attendre encore</button>' : ''}</div>`;
  m.className = 'lp-msg' + (soft ? ' soft' : '');
  m.hidden = false;
}
function hideMessage() { const m = document.getElementById('lp-msg'); if (m) m.hidden = true; }
ctx.actions['lp-hide'] = () => hideMessage();

function fadeOut() {
  if (!P || P.ending) return;
  P.ending = true;
  const yt = P.yt;
  let vol = 100;
  const step = () => {
    if (!P) return;
    vol -= 10;
    if (yt && yt.setVolume) { try { yt.setVolume(Math.max(0, vol)); } catch (e) { /* ignoré */ } }
    if (vol > 0 && yt && yt.setVolume) { P.fadeT = setTimeout(step, 500); return; }
    finish();
  };
  step();
}
function finish() {
  if (!P) return;
  cleanup();
  const end = document.getElementById('lp-end');
  if (end) end.hidden = false;
  P = { done: true };
  P.exitT = setTimeout(exit, 6000);
}
function cleanup() {
  if (!P) return;
  clearInterval(P.timer); clearTimeout(P.soundT); clearTimeout(P.tapT); clearTimeout(P.fadeT); clearTimeout(P.stuckT); clearTimeout(P.apiT);
  if (P.yt && P.yt.destroy) { try { P.yt.destroy(); } catch (e) { /* ignoré */ } }
  P.yt = null;
  const box = document.getElementById('lp-yt'); if (box) box.innerHTML = '';
}
function exit() {
  if (P) { clearTimeout(P.exitT); cleanup(); }
  P = null; ctx.ludoPlan = null;
  freeDone(); // accueil, ou veilleuse et son de la nuit si c'est la nuit
}

ctx.screens['ludo-play'] = {
  render() {
    return `<div class="screen ludo-play">
      <div class="lp-stage"><div class="lp-frame">
        <div id="lp-yt" class="lp-yt"></div>
        <div class="lp-shield" id="lp-shield" hidden></div>
        <div class="lp-hint" id="lp-hint" hidden></div>
        <div class="lp-msg" id="lp-msg" hidden></div>
      </div></div>
      <div class="lp-bar">
        <span class="lp-info"><strong id="lp-title"></strong><span id="lp-time" class="lp-time"></span></span>
        <button type="button" class="btn primary lp-sound" data-act="lp-sound" id="lp-sound" hidden>${icon(ICONS.sound, 22)}Mettre le son</button>
        <button type="button" class="hold-btn" data-ludohold="pause" id="lp-pause">${icon(ICONS.pause, 22)}<span>Pause</span><i class="hold-bar"></i></button>
        <button type="button" class="hold-btn" data-ludohold="next">${icon(ICONS.next, 22)}<span>Vidéo suivante</span><i class="hold-bar"></i></button>
        <button type="button" class="hold-btn" data-ludohold="stop">${icon(ICONS.close, 22)}<span>Arrêter</span><i class="hold-bar"></i></button>
      </div>
      <div class="lp-end" id="lp-end" hidden>${animalSVG('lapin', { size: 220, cls: 'wiggle' })}<h1>C’est fini pour les vidéos !</h1></div>
    </div>`;
  },
  mount() {
    const plan = ctx.ludoPlan;
    if (!plan || !L().videos.length) { setTimeout(exit, 0); return; }
    P = { soundState: 'off', q: buildQueue(plan), idx: 0, mins: plan.mins || 0, endAt: 0, errors: 0, playing: false, userPaused: false, yt: null, simple: false };
    P.timer = setInterval(tick, 1000);
    fitFrame(); setTimeout(fitFrame, 300);
    tick(); setTitle();
    if (navigator.onLine === false) {
      showMessage('Pas d’Internet', 'Les vidéos ont besoin d’Internet. Connectez la tablette au wifi (ou à un partage de connexion), puis relancez.');
      return;
    }
    setHint('Chargement du lecteur YouTube…');
    const me = P;
    waitTap();
    loadYT().then((YT) => {
      if (P !== me) return;
      setHint('Préparation de la vidéo…');
      P.yt = new YT.Player('lp-yt', {
        host: 'https://www.youtube-nocookie.com',
        videoId: curVid(),
        width: '100%', height: '100%',
        // origin : YouTube exige désormais de savoir quel site affiche le lecteur (sinon « erreur 153 »).
        playerVars: { playsinline: 1, autoplay: 1, mute: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 0, disablekb: 1, controls: 1, origin: location.origin, widget_referrer: location.origin },
        events: {
          onReady: (e) => {
            try { const f = e.target.getIframe && e.target.getIframe(); if (f) { f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin'); f.setAttribute('playsinline', ''); } } catch (err) { /* ignoré */ }
            setHint('');
            try { e.target.mute(); e.target.playVideo(); } catch (err) { /* ignoré */ }
            waitTap();
          },
          onStateChange: onState,
          onError,
        },
      });
    }, () => {
      if (P !== me) return;
      setHint('');
      P.simple = true;
      const pb = document.getElementById('lp-pause'); if (pb) pb.hidden = true;
      simpleFrame();
    });
  },
  unmount() { if (ctx.route !== 'ludo-play') { cleanup(); if (P && P.exitT) clearTimeout(P.exitT); P = null; } },
};
ctx.actions['lp-close'] = () => exit();

function holdAct(act) {
  if (!P || P.done) return exit();
  if (act === 'stop') return exit();
  if (act === 'next') { P.errors = 0; nextIndex(); return playCurrent(); }
  if (act === 'pause' && P.yt) {
    const b = document.getElementById('lp-pause');
    if (P.playing) {
      P.userPaused = true;
      try { P.yt.pauseVideo(); } catch (e) { /* ignoré */ }
      if (b) b.innerHTML = `${icon(ICONS.play, 22)}<span>Reprendre</span><i class="hold-bar"></i>`;
    } else {
      P.userPaused = false;
      try { P.yt.playVideo(); } catch (e) { /* ignoré */ }
      waitTap();
      if (b) b.innerHTML = `${icon(ICONS.pause, 22)}<span>Pause</span><i class="hold-bar"></i>`;
    }
  }
}
// Boutons à garder appuyés (1,5 s), comme pendant les histoires.
let hT = null, hB = null;
function hStop() { clearTimeout(hT); hT = null; if (hB) hB.classList.remove('holding'); hB = null; }
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest && e.target.closest('[data-ludohold]');
  if (!b) return;
  e.preventDefault(); hStop(); hB = b;
  try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
  b.classList.add('holding');
  hT = setTimeout(() => { const a = b.dataset.ludohold; hStop(); if (navigator.vibrate) navigator.vibrate(30); holdAct(a); }, 1500);
});
document.addEventListener('pointerup', () => { if (hB) hStop(); }, true);
document.addEventListener('pointercancel', () => { if (hB) hStop(); }, true);
document.addEventListener('pointerleave', (e) => { if (hB && e.target === hB) hStop(); }, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-ludohold]')) e.preventDefault(); });
// Clavier (accessibilité, et pratique sur ordinateur) : Échap arrête.
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ctx.route === 'ludo-play') exit(); });
