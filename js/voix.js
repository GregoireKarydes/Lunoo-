// Voix d'un proche : enregistrer une histoire sur un autre téléphone et l'envoyer à la tablette.
// Utile surtout pour les vieilles tablettes qui ne savent pas enregistrer (iPad sous iOS 12),
// et pour les grands-parents qui habitent loin.
//
// Côté tablette : écran « p-voix » (envoyer le lien, puis importer le fichier reçu).
// Côté téléphone : le lien ouvre Lunoo en « mode enregistreur » (#voix=Prénom) : rien n'est enregistré
// sur le téléphone, on ne touche pas aux réglages d'un Lunoo déjà installé dessus.
// Le fichier échangé est un .txt (accepté partout par le partage) qui contient du JSON.
// Code lu aussi par Safari 12 : pas de ?. ni ??.
import { ctx, esc, go, render, save } from './ctx.js';
import { BUILTIN_STORIES, storyPage, storyMinutes, storyLength, ICONS, WORLDS, WORLD_ORDER, LEVELS } from './data.js';
import { animalSVG, icon, moonSVG } from './animal.js';
import { audio } from './store.js';
import { recKey, newVersion, sameVoice, removeVersion, library, cleanMarks } from './narrator.js';
import { openTrack, stopTrack, trackOn, trackBar } from './track.js';
import { masterTake } from './master.js';
import { parentLayout, toast, confirmBox } from './ui.js';
import { relayOn, newBox, listBox, fetchItem, deleteItem, closeBox, sendToBox } from './boite.js';

const FILE_KIND = 'lunoo-voix';

// ---------- Petits outils ----------

export const isApple = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
const canRecord = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

function appUrl() { return location.href.split('#')[0].split('?')[0]; }
// Lien d'invitation. Avec la boîte aux lettres, il porte l'adresse de la boîte (b) et la clé de chiffrement (k),
// et, si le parent l'a précisé, le nom du proche (n) et les histoires à lire (s).
// Tout est après le # : rien de tout ça n'est envoyé au serveur qui héberge Lunoo.
export function recorderLink(childName, opts = {}) {
  const box = relayOn() && ctx.s.boite;
  let h = '#voix=' + encodeURIComponent(childName || '');
  if (box) h += '&b=' + box.id + '&k=' + box.k;
  if (opts.name) h += '&n=' + encodeURIComponent(opts.name);
  if (opts.stories && opts.stories.length) h += '&s=' + opts.stories.map(encodeURIComponent).join(',');
  return appUrl() + h;
}

function slug(t) {
  return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

// Sans fetch() : plus sûr sur les vieux Safari.
function dataUrlToBlob(dataUrl) {
  const i = dataUrl.indexOf(',');
  const type = (dataUrl.slice(5, i).split(';')[0]) || 'application/octet-stream';
  const bin = atob(dataUrl.slice(i + 1));
  const bytes = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
  return new Blob([bytes], { type });
}

// Les pages sortent du studio déjà « masterisées » en MP3 (lu partout, même par les vieux iPad).
// Si une page n'a pas pu l'être (rare), on retente ici ; à défaut, on garde le son d'origine.
async function finalPage(blob) {
  if (/mpeg|wav/.test(blob.type)) return blob;
  try { return (await masterTake(blob)).blob; } catch (e) { return blob; }
}

async function buildVoiceFile(story, voice, childName, takes, marks) {
  const pages = [];
  for (let k = 0; k < takes.length; k++) pages.push(await blobToDataUrl(await finalPage(takes[k])));
  const data = { app: 'lunoo', kind: FILE_KIND, version: 1, date: new Date().toISOString(), storyId: story.id, title: storyPage(story.title, { name: childName }), voice, child: childName, pages };
  if (marks && Object.keys(marks).length) data.marks = marks; // bruitages placés au mot près
  const name = `Lunoo - ${slug(voice) || 'voix'} - ${slug(storyPage(story.title, { name: childName }))}.txt`;
  const text = JSON.stringify(data);
  return { text, file: new File([text], name, { type: 'text/plain' }), meta: { voice, storyId: story.id, title: data.title, pages: pages.length, date: data.date } };
}

/** Ajoute à la tablette une voix reçue. Renvoie le titre de l'histoire, ou lance une erreur lisible. */
export async function importVoiceFile(file) { return importVoiceText(await file.text()); }

export async function importVoiceText(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error('Ce fichier n’est pas une voix Lunoo.'); }
  if (!data || data.app !== 'lunoo') throw new Error('Ce fichier n’est pas une voix Lunoo.');
  if (data.kind !== FILE_KIND) throw new Error('C’est une sauvegarde complète : importez-la dans Tablette › Code et sauvegarde.');
  const story = BUILTIN_STORIES.find((s) => s.id === data.storyId);
  if (!story || !Array.isArray(data.pages) || data.pages.length !== story.pages.length) {
    throw new Error('Cette histoire n’existe pas dans cette version de Lunoo. Mettez la tablette à jour.');
  }
  const title = storyPage(story.title, ctx.s.child);
  const voice = (data.voice || 'Famille').trim();
  // Une même histoire peut avoir plusieurs voix ; seule la même personne remplace sa version précédente.
  const old = sameVoice(ctx.s, story.id, voice);
  if (old && !(await confirmBox(`${voice} a déjà raconté « ${title} ». Remplacer l’ancien enregistrement par celui-ci ?`, 'Remplacer'))) return null;
  const v = newVersion(ctx.s, story.id, { voice, pages: data.pages.length, date: data.date, from: 'proche', marks: data.marks });
  for (let k = 0; k < data.pages.length; k++) await audio.set(recKey(story.id, k, v.id), dataUrlToBlob(data.pages[k]));
  if (old) await removeVersion(ctx.s, story.id, old.id);
  await save();
  return { title, voice };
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

function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  const ta = document.createElement('textarea');
  ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'absolute'; ta.style.left = '-9999px';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
  document.execCommand('copy'); ta.remove();
  return Promise.resolve();
}

// Pour dormir ou pour apprendre : une étiquette visible partout où l'on choisit une histoire.
export function catTag(st, short) {
  return st.learn
    ? `<span class="cat-tag learn">${icon(ICONS.star, 13)}Apprendre${!short && st.level && LEVELS[st.level] ? ' · ' + LEVELS[st.level].label + ' ' + LEVELS[st.level].ages : ''}</span>`
    : `<span class="cat-tag sleep">${icon(ICONS.nuit, 13)}Pour dormir</span>`;
}
/** Ce que l'histoire permet d'apprendre (histoires « Apprendre » seulement). */
export function learnsLine(st) {
  return st.learn && st.learns ? `<span class="learns"><small>On apprend</small>${esc(st.learns)}</span>` : '';
}
const CAT_INFO = {
  sleep: ['Pour s’endormir', 'Des histoires douces, lues le soir au coucher.'],
  learn: ['Pour apprendre', 'En journée : des images s’affichent pendant l’histoire (couleurs, chiffres, lettres, langues…).'],
};

const step = (n, title, body) => `<div class="voix-step"><span class="voix-n">${n}</span><div class="voix-step-body"><strong>${title}</strong>${body}</div></div>`;

// ================= Côté tablette =================

// ---------- Boîte aux lettres : les histoires reçues ----------
const inbox = { state: 'idle', items: [], videos: [], error: '', at: 0 };
const itemText = {};   // item -> contenu déchiffré (évite de retélécharger)

export async function ensureBox() {
  if (!relayOn() || ctx.s.boite) return false;
  ctx.s.boite = await newBox();
  await save();
  return true;
}

export async function checkInbox(force) {
  if (!relayOn() || !ctx.s.boite || inbox.state === 'loading') return inbox;
  if (!force && Date.now() - inbox.at < 60000) return inbox;
  inbox.state = 'loading';
  try {
    // La même boîte reçoit les histoires et les vidéos de la Ludothèque (meta.kind = 'video').
    const all = await listBox(ctx.s.boite);
    inbox.items = all.filter((x) => !(x.meta && x.meta.kind === 'video'));
    inbox.videos = all.filter((x) => x.meta && x.meta.kind === 'video');
    inbox.state = 'ok'; inbox.error = '';
  } catch (e) {
    inbox.state = 'error';
    inbox.error = navigator.onLine === false ? 'La tablette n’est pas connectée à Internet (un partage de connexion suffit).' : (e.message || 'Le relais ne répond pas.');
  }
  inbox.at = Date.now();
  return inbox;
}
export const inboxCount = () => inbox.items.length;
/** Vidéos reçues pour la Ludothèque, en attente d'accord. */
export const videoInbox = () => inbox.videos;
export const inboxState = () => inbox;
/** Retire une vidéo reçue de la boîte (acceptée ou refusée). */
export async function dropVideoItem(item) {
  await deleteItem(ctx.s.boite, item);
  inbox.videos = inbox.videos.filter((x) => x.item !== item);
}

function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 2) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'hier' : `il y a ${d} jours`;
}

function receivedBlock() {
  if (!relayOn() || !ctx.s.boite) return '';
  const name = esc(ctx.s.child.name || 'votre enfant');
  const refresh = `<button type="button" class="link-btn small" data-act="voix-check" ${inbox.state === 'loading' ? 'disabled' : ''}>${inbox.state === 'loading' ? 'Vérification…' : 'Relever le courrier'}</button>`;
  if (!inbox.items.length) {
    const msg = inbox.state === 'error' ? esc(inbox.error) : (inbox.state === 'ok' ? 'Pas de nouvelle histoire pour l’instant. Elles arrivent ici dès qu’un proche touche « Envoyer ».' : 'Vérification du courrier…');
    return `<div class="card recv empty"><div class="card-row"><span class="label">Histoires reçues</span>${refresh}</div><span class="muted">${msg}</span></div>`;
  }
  return `<div class="card recv has-mail">
    <div class="card-row"><span class="label">Histoires reçues · ${inbox.items.length}</span>${refresh}</div>
    <span class="muted small">Écoutez-la si vous le souhaitez, avec sa musique et ses bruitages, puis offrez-la à ${name} quand vous voulez, même en cours d’écoute. Elle n’apparaît sur son écran qu’après votre accord.</span>
    ${inbox.items.map((it) => {
      const m = it.meta || {};
      if (m.broken) return `<div class="recv-item"><div class="grow"><strong>Message illisible</strong><span class="muted small">Envoyé avec un ancien lien</span></div><button type="button" class="mini-btn" data-act="voix-refuse" data-v="${it.item}">${icon(ICONS.trash, 16)}Supprimer</button></div>`;
      const st = BUILTIN_STORIES.find((x) => x.id === m.storyId);
      const title = st ? storyPage(st.title, ctx.s.child) : (m.title || 'Histoire');
      const on = trackOn('in:' + it.item);
      return `<div class="recv-item">
        <span class="thumb sm" style="background:${st ? st.bg : '#EEEBFB'}">${animalSVG(st ? st.animal : 'hibou', { size: 50 })}</span>
        <div class="grow"><strong>${esc(title)}</strong>
          <span class="muted small">${icon(ICONS.coeur, 14)} Racontée par ${esc(m.voice || 'un proche')} · ${ago(it.date)}${st ? ` · environ ${storyMinutes(st.pages)} min` : ''}</span>
        </div>
        <div class="recv-acts">
          <button type="button" class="mini-btn ${on ? 'on' : ''}" data-act="voix-listen" data-v="${it.item}">${icon(on ? ICONS.close : ICONS.play, 16)}${on ? 'Fermer le lecteur' : 'Écouter'}</button>
          <button type="button" class="btn primary sm" data-act="voix-accept" data-v="${it.item}">${icon(ICONS.check, 18)}L’offrir à ${name}</button>
          <button type="button" class="link-btn small" data-act="voix-refuse" data-v="${it.item}">Ne pas garder</button>
        </div>
        ${trackBar('in:' + it.item)}
      </div>`;
    }).join('')}
  </div>`;
}

// ---------- Demander une histoire : 3 étapes ----------
// inv : { step: 1|2|3, name, mode: 'proche' | 'moi', stories: [] }
let inv = null;
const NAMES = ['Maman', 'Papa', 'Mamie', 'Papi', 'Tata', 'Tonton', 'Parrain', 'Marraine'];
function newInvite(storyId, name) { inv = { step: name ? 2 : 1, name: name || '', mode: 'moi', stories: storyId ? [storyId] : [], cat: 'all' }; }

function inviteMessage() {
  const child = ctx.s.child.name || 'notre enfant';
  const who = inv.name ? `Coucou ${inv.name} ! ` : '';
  const titles = inv.mode === 'moi' ? inv.stories.map((id) => { const st = BUILTIN_STORIES.find((x) => x.id === id); return st ? '« ' + storyPage(st.title, ctx.s.child) + ' »' : ''; }).filter(Boolean) : [];
  const what = titles.length ? (titles.length > 1 ? `ces histoires : ${titles.join(', ')}` : `l’histoire ${titles[0]}`) : 'une histoire (tu choisis celle que tu préfères)';
  return `${who}${child} aimerait entendre ta voix le soir avant de dormir. Tu veux bien lui enregistrer ${what} ? Ouvre ce lien sur ton téléphone : tout est expliqué, il n’y a rien à installer, ça prend quelques minutes.`;
}
const inviteLink = () => recorderLink(ctx.s.child.name, { name: inv.name, stories: inv.mode === 'moi' ? inv.stories : [] });

function inviteBlock() {
  if (!inv) newInvite();
  const name = esc(ctx.s.child.name || 'votre enfant');
  const who = esc(inv.name || 'le proche');
  const dots = `<div class="inv-dots">${[1, 2, 3].map((n) => `<span class="${n <= inv.step ? 'on' : ''}">${n}</span>`).join('<i></i>')}</div>`;
  let body;
  if (inv.step === 1) {
    body = `<h3>Qui va raconter l’histoire ?</h3>
      <p class="muted">Son nom s’affichera sur l’histoire, pour que ${name} sache qui lui raconte.</p>
      <input id="inv-name" class="input big" type="text" maxlength="30" placeholder="Mamie, Papa, Tonton Paul…" value="${esc(inv.name)}" autocomplete="off">
      <div class="chips">${NAMES.map((n) => `<button type="button" class="chip ${inv.name === n ? 'sel' : ''}" data-act="inv-pickname" data-v="${n}">${n}</button>`).join('')}</div>
      <div class="inv-foot"><span></span><button type="button" class="btn primary" data-act="inv-next1">Suivant</button></div>`;
  } else if (inv.step === 2) {
    const lib = library(ctx.s).filter((x) => x.kind === 'builtin');
    const todo = lib.filter((x) => !x.versions.length), done = lib.filter((x) => x.versions.length);
    // Une carte par histoire : couverture, titre, durée, et une coche bien visible quand elle est choisie.
    const row = (st) => { const on = inv.stories.indexOf(st.id) >= 0; const by = st.versions.map((v) => v.voice).join(', '); return `
      <button type="button" class="inv-card ${on ? 'sel' : ''}" aria-pressed="${on}" data-act="inv-story" data-v="${st.id}">
        <span class="inv-cover" style="background:${st.bg}">${animalSVG(st.animal, { size: 60 })}<span class="inv-check">${icon(ICONS.check, 16)}</span></span>
        <span class="inv-txt"><strong>${esc(st.title)}</strong>${st.learn && st.learns ? learnsLine(st) : catTag(st, true)}<span>${st.learn ? '' : storyLength(st.minutes).label + ' · '}${st.minutes} min</span>${by ? `<em>Déjà racontée par ${esc(by)}</em>` : ''}</span>
      </button>`; };
    const section = (title, list, ico) => `<div class="inv-sec"><h4>${ico || ''}${title}<span>${list.length}</span></h4><div class="inv-grid">${list.map(row).join('')}</div></div>`;
    // Deux familles : pour s'endormir (par univers) et pour apprendre (par âge). Filtre en haut.
    const showSleep = inv.cat !== 'learn', showLearn = inv.cat !== 'sleep';
    const fam = (k, inner) => `<div class="inv-fam ${k}"><div class="inv-fam-head">${icon(k === 'learn' ? ICONS.star : ICONS.nuit, 22)}<div><strong>${CAT_INFO[k][0]}</strong><span>${CAT_INFO[k][1]}</span></div></div>${inner}</div>`;
    const sleepTodo = todo.filter((x) => !x.learn), learnTodo = todo.filter((x) => x.learn);
    const sleepPart = sleepTodo.length ? fam('sleep', WORLD_ORDER.filter((w) => w !== 'apprendre' && sleepTodo.some((x) => x.world === w)).map((w) => section(WORLDS[w].label, sleepTodo.filter((x) => x.world === w), `<span class="inv-ico">${animalSVG(WORLDS[w].animal, { size: 28 })}</span>`)).join('')) : '';
    const learnPart = learnTodo.length ? fam('learn', Object.keys(LEVELS).filter((l) => learnTodo.some((x) => x.level === l)).map((l) => section(`${LEVELS[l].label} · ${LEVELS[l].ages}`, learnTodo.filter((x) => x.level === l))).join('')
      + (learnTodo.some((x) => !LEVELS[x.level]) ? section('Autres', learnTodo.filter((x) => !LEVELS[x.level])) : '')) : '';
    const doneShown = done.filter((x) => (x.learn ? showLearn : showSleep));
    const catChip = (v, label, n) => `<button type="button" class="chip ${inv.cat === v ? 'sel' : ''}" aria-pressed="${inv.cat === v}" data-act="inv-cat" data-v="${v}">${label} <b>${n}</b></button>`;
    body = `<h3>Quelle histoire à lire ?</h3>
      <div class="wz-grid g2">
        <button type="button" class="wz-tile ${inv.mode === 'moi' ? 'sel' : ''}" data-act="inv-mode" data-v="moi">${icon(ICONS.list, 34)}<strong>Je choisis</strong><span>${who} pourra enregistrer seulement l’histoire (ou les histoires) que vous cochez</span></button>
        <button type="button" class="wz-tile ${inv.mode === 'proche' ? 'sel' : ''}" data-act="inv-mode" data-v="proche">${icon(ICONS.famille, 34)}<strong>${who} choisit librement</strong><span>toutes les histoires, autant que l’envie le dit</span></button>
      </div>
      ${inv.mode === 'moi' ? `<div class="inv-list">
        <div class="chips inv-cats">${catChip('all', 'Toutes', lib.length)}${catChip('sleep', `${icon(ICONS.nuit, 14)}Pour dormir`, lib.filter((x) => !x.learn).length)}${catChip('learn', `${icon(ICONS.star, 14)}Pour apprendre`, lib.filter((x) => x.learn).length)}</div>
        ${showSleep ? sleepPart : ''}
        ${showLearn ? learnPart : ''}
        ${doneShown.length ? section('Déjà racontées · une autre voix, c’est bien aussi', doneShown) : ''}
      </div>` : ''}
      <div class="inv-foot sticky"><button type="button" class="link-btn" data-act="inv-back">${icon(ICONS.back)}Retour</button>
        ${inv.mode === 'moi' ? `<span class="inv-count">${inv.stories.length ? `${inv.stories.length} histoire${inv.stories.length > 1 ? 's' : ''} choisie${inv.stories.length > 1 ? 's' : ''}` : 'Touchez une ou plusieurs histoires'}</span>` : ''}
        <button type="button" class="btn primary" data-act="inv-next2" ${inv.mode === 'moi' && !inv.stories.length ? 'disabled' : ''}>Suivant</button></div>`;
  } else {
    const link = inviteLink();
    body = `<h3>Envoyez le lien à ${who}</h3>
      <div class="voix-link">
        ${qrSvg(link, 196)}
        <div class="voix-link-txt">
          <span><strong>À côté de vous ?</strong> ${who} vise ce carré avec l’appareil photo de son téléphone.</span>
          <span><strong>Loin ?</strong> Envoyez-lui ce message par SMS, WhatsApp ou mail :</span>
          <p class="inv-msg">${esc(inviteMessage())}</p>
          <div class="pair"><button type="button" class="btn primary" data-act="voix-share">${icon(ICONS.upload, 20)}Envoyer le lien</button><button type="button" class="btn ghost sm" data-act="voix-copy">Copier</button></div>
        </div>
      </div>
      <div class="inv-next">
        <strong>Et ensuite ?</strong>
        <span>${who} lit l’histoire page par page sur son téléphone, se réécoute, puis touche « Envoyer ».${relayOn() ? ` L’histoire arrive ici, dans « Histoires reçues », chiffrée : personne d’autre ne peut l’écouter.` : ` Il vous envoie un fichier, que vous ajoutez ici.`} Vous l’écoutez en entier, puis vous l’offrez à ${name}.</span>
      </div>
      <div class="inv-foot"><button type="button" class="link-btn" data-act="inv-back">${icon(ICONS.back)}Retour</button>
        <button type="button" class="btn ghost" data-act="inv-new">Demander à quelqu’un d’autre</button></div>`;
  }
  return `<div class="card invite">${dots}${body}</div>`;
}

const fileImport = () => `<button type="button" class="link-btn small" data-act="voix-import">${icon(ICONS.download, 16)}J’ai reçu un fichier</button>
  <input type="file" id="voix-file" accept=".txt,.json,text/plain,application/json" hidden>`;

ctx.screens['p-voix'] = {
  render(p) {
    if (p && (p.invite || p.story) && p.fresh !== false) { newInvite(p.story, p.name); p.fresh = false; }
    if (!inv) newInvite();
    const body = `${receivedBlock()}
      ${relayOn() && !ctx.s.boite ? '<div class="card"><span class="muted">Préparation de votre lien d’invitation…</span></div>' : inviteBlock()}
      <details class="card howto"><summary>Comment ça marche ?</summary>
        <ol>
          <li><strong>Vous invitez un proche</strong> avec un lien (SMS, WhatsApp, mail) ou un QR code. Pas d’application, pas de compte.</li>
          <li><strong>Il lit l’histoire</strong> à voix haute sur son téléphone, page par page, comme au bord du lit. Il peut se réécouter et recommencer une page.</li>
          <li><strong>Il touche « Envoyer »</strong> : l’histoire arrive dans « Histoires reçues »${relayOn() ? ', chiffrée' : ''}.</li>
          <li><strong>Vous l’écoutez en entier</strong>, puis vous l’offrez à ${esc(ctx.s.child.name || 'votre enfant')}. Une même histoire peut avoir plusieurs voix.</li>
        </ol>
      </details>
      <div class="voix-more">${fileImport()}${relayOn() && ctx.s.boite ? '<button type="button" class="link-btn small" data-act="voix-newlink">Désactiver les anciens liens</button>' : ''}</div>`;
    return parentLayout('p-voix', 'Demander à un proche', body);
  },
  mount(el) {
    const f = el.querySelector('#voix-file');
    if (f) f.onchange = async () => {
      const file = f.files[0]; f.value = '';
      if (!file) return;
      toast('Ajout de la voix…');
      try {
        const r = await importVoiceFile(file);
        if (r) { toast(`« ${r.title} » est maintenant racontée par ${r.voice} !`); render(); }
      } catch (e) { toast(e.message || 'Ce fichier n’a pas pu être ajouté.'); }
    };
    const n = el.querySelector('#inv-name');
    if (n) { n.oninput = () => { inv.name = n.value; }; n.onkeydown = (e) => { if (e.key === 'Enter') ctx.actions['inv-next1'](); }; }
    if (!relayOn()) return;
    if (!ctx.s.boite) { ensureBox().then(() => { if (ctx.route === 'p-voix') render(); }); return; }
    // Relève automatique en arrivant sur l'écran (au plus une fois par minute).
    if (Date.now() - inbox.at >= 60000) checkInbox(true).then(() => { if (ctx.route === 'p-voix') render(); });
  },
  unmount() { if (ctx.route !== 'p-voix') stopTrack(); },
};

ctx.actions['inv-pickname'] = (b) => { inv.name = b.dataset.v; render(); };
ctx.actions['inv-next1'] = () => {
  const i = document.getElementById('inv-name');
  if (i) inv.name = i.value.trim();
  if (!inv.name) { toast('Écrivez qui va raconter (Mamie, Papa…)'); if (i) i.focus(); return; }
  inv.step = 2; render();
};
ctx.actions['inv-mode'] = (b) => { inv.mode = b.dataset.v; render(); };
ctx.actions['inv-cat'] = (b) => { inv.cat = b.dataset.v; render(); };
ctx.actions['inv-story'] = (b) => {
  const i = inv.stories.indexOf(b.dataset.v);
  if (i >= 0) inv.stories.splice(i, 1); else inv.stories.push(b.dataset.v);
  render();
};
ctx.actions['inv-next2'] = () => { inv.step = 3; render(); };
ctx.actions['inv-back'] = () => { inv.step = Math.max(1, inv.step - 1); render(); };
ctx.actions['inv-new'] = () => { newInvite(); render(); };

function stopListen() { stopTrack(); }
async function getItemText(item) {
  if (!itemText[item]) itemText[item] = await fetchItem(ctx.s.boite, item);
  return itemText[item];
}
function busy(b, label) { if (b) { b.disabled = true; b.dataset.old = b.innerHTML; b.textContent = label; } }
function unbusy(b) { if (b && b.dataset.old) { b.disabled = false; b.innerHTML = b.dataset.old; } }

ctx.actions['voix-check'] = (b) => { busy(b, 'Vérification…'); checkInbox(true).then(() => render()); };

// Écouter l'histoire reçue en entier (lecture / pause), avant ou pendant qu'on décide.
ctx.actions['voix-listen'] = (b) => {
  const item = b.dataset.v, key = 'in:' + item;
  if (trackOn(key)) { stopTrack(); return render(); }
  openTrack(key, async () => {
    // L'histoire reçue, jouée comme sur l'écran de l'enfant : générique, ambiance, bruitages, voix.
    const data = JSON.parse(await getItemText(item));
    const story = BUILTIN_STORIES.find((x) => x.id === data.storyId) || {};
    const blobs = data.pages.map(dataUrlToBlob);
    return { kind: 'builtin', storyId: data.storyId, amb: story.amb || null, ambs: story.ambs || null, fx: story.fx || null, cards: story.cards || null,
      marks: cleanMarks(data.marks), pageCount: blobs.length, getBlob: (k) => blobs[k] };
  }, () => { if (ctx.route === 'p-voix') render(); })
    .catch((e) => toast('Impossible d’écouter : ' + (e.message || e)));
};

ctx.actions['voix-accept'] = async (b) => {
  const item = b.dataset.v;
  stopListen();
  busy(b, 'Ajout…');
  try {
    const r = await importVoiceText(await getItemText(item));
    if (!r) { unbusy(b); return; }
    await deleteItem(ctx.s.boite, item).catch(() => {});
    delete itemText[item];
    inbox.items = inbox.items.filter((x) => x.item !== item);
    toast(`C’est fait : « ${r.title} », racontée par ${r.voice}, est sur l’écran de ${ctx.s.child.name || 'votre enfant'} !`);
    render();
  } catch (e) { toast(e.message || 'Cette histoire n’a pas pu être ajoutée.'); unbusy(b); }
};

ctx.actions['voix-refuse'] = async (b) => {
  if (!(await confirmBox('Ne pas garder cette histoire ? Elle sera effacée.', 'Effacer'))) return;
  stopListen();
  try {
    await deleteItem(ctx.s.boite, b.dataset.v);
    inbox.items = inbox.items.filter((x) => x.item !== b.dataset.v);
    render();
  } catch (e) { toast(e.message || 'Suppression impossible'); }
};

ctx.actions['voix-newlink'] = async () => {
  if (!(await confirmBox('Désactiver tous les liens déjà envoyés ? Les proches qui les ont ne pourront plus envoyer d’histoire : il faudra leur en renvoyer un.', 'Désactiver'))) return;
  const old = ctx.s.boite;
  if (inbox.items.length && !(await confirmBox(`${inbox.items.length} histoire(s) reçue(s) n’ont pas encore été ajoutées et seront perdues. Continuer ?`, 'Continuer'))) return;
  try { await closeBox(old); } catch (e) { toast('Le relais ne répond pas : réessayez avec Internet.'); return; }
  ctx.s.boite = await newBox();
  inbox.items = []; inbox.videos = []; inbox.state = 'ok'; inbox.at = Date.now();
  await save();
  toast('C’est fait : les anciens liens ne marchent plus.');
  render();
};

ctx.actions['voix-import'] = () => document.getElementById('voix-file').click();
ctx.actions['voix-copy'] = () => copyText(inviteMessage() + '\n' + inviteLink()).then(() => toast('Message et lien copiés : collez-les dans un SMS ou WhatsApp'), () => toast('Copie impossible'));
ctx.actions['voix-share'] = () => {
  const name = ctx.s.child.name || 'notre enfant';
  if (navigator.share) navigator.share({ title: 'Une histoire pour ' + name, text: inviteMessage(), url: inviteLink() }).catch(() => {});
  else ctx.actions['voix-copy']();
};

// ================= Côté téléphone : mode enregistreur =================

const remoteHead = (n) => `<div class="rv-head">${moonSVG(30)}<span class="rv-brand">lunoo</span><span class="grow"></span>${n ? `<span class="rv-step">Étape ${n} sur 3</span>` : ''}</div>`;

ctx.screens['rv-hello'] = {
  render() {
    const r = ctx.remote, child = esc(r.child || 'l’enfant');
    if (!canRecord()) {
      return `<div class="screen rv">${remoteHead(0)}<div class="rv-body">
        <h1>Ce téléphone ne peut pas enregistrer</h1>
        <p class="lead">Ouvrez ce lien sur un téléphone plus récent (iPhone sous iOS 14.3 ou plus, ou Android avec Chrome).</p></div></div>`;
    }
    const chosen = (r.stories || []).map((id) => BUILTIN_STORIES.find((x) => x.id === id)).filter(Boolean);
    const one = chosen.length === 1 ? storyPage(chosen[0].title, { name: r.child }) : '';
    return `<div class="screen rv">${remoteHead(1)}<div class="rv-body">
      <div class="rv-hero">${animalSVG('hibou', { size: 110 })}</div>
      <h1>${r.invited ? `Bonjour ${esc(r.invited)} !` : `Une histoire pour ${child}`}</h1>
      <p class="lead">${child} aimerait entendre <strong>votre voix</strong> le soir, avant de dormir.
        ${one ? `Vous allez lui lire « ${esc(one)} ».` : (chosen.length > 1 ? `On vous propose ${chosen.length} histoires : vous choisirez celle que vous voulez lire.` : 'Vous allez choisir une histoire et la lire à voix haute.')}</p>
      <div class="rv-how">
        <span>${icon(ICONS.mic, 20)} Vous lisez une page à la fois, à voix douce, comme au bord du lit.</span>
        <span>${icon(ICONS.music, 20)} La musique de l’histoire vous accompagne, et vous placez les bruitages d’un doigt.</span>
        <span>${icon(ICONS.play, 20)} Vous écoutez le rendu, exactement comme ${child} l’entendra, et refaites une page si besoin.</span>
        <span>${icon(ICONS.upload, 20)} À la fin, vous touchez « Envoyer ». C’est tout.</span>
      </div>
      <label class="label" for="rv-voice">${r.invited ? 'Votre nom sur l’histoire' : `Comment ${child} vous appelle ?`}</label>
      <input id="rv-voice" class="input" type="text" maxlength="30" placeholder="Mamie, Papi, Tonton…" value="${esc(r.voice || r.invited || '')}" autocomplete="off">
      <button type="button" class="btn primary xl" data-act="rv-hello-next">${one ? 'Commencer la lecture' : 'Continuer'}</button>
      <span class="muted small">Conseil : un endroit calme, le téléphone à une main de votre bouche, et des écouteurs si vous en avez. ${hasBox() ? 'Votre voix est chiffrée sur ce téléphone : seule la tablette de ' + child + ' pourra l’écouter.' : ''}</span>
    </div></div>`;
  },
};
ctx.actions['rv-hello-next'] = () => {
  const v = document.getElementById('rv-voice').value.trim();
  if (!v) { toast('Écrivez votre nom (Mamie, Papi…)'); return; }
  ctx.remote.voice = v;
  const ids = (ctx.remote.stories || []).filter((id) => BUILTIN_STORIES.some((x) => x.id === id));
  if (ids.length === 1 && !ctx.remote.doneIds.length) return go('p-studio', { id: ids[0] });
  go('rv-pick');
};

ctx.screens['rv-pick'] = {
  render() {
    const r = ctx.remote, child = { name: r.child };
    const only = (r.stories || []).filter((id) => BUILTIN_STORIES.some((x) => x.id === id));
    const list = (only.length ? BUILTIN_STORIES.filter((x) => only.indexOf(x.id) >= 0) : BUILTIN_STORIES.slice()).sort((a, b) => storyMinutes(a.pages) - storyMinutes(b.pages));
    const lvOrder = Object.keys(LEVELS);
    const groups = [['sleep', list.filter((x) => !x.learn)], ['learn', list.filter((x) => x.learn).sort((a, b) => lvOrder.indexOf(a.level) - lvOrder.indexOf(b.level))]].filter((g) => g[1].length);
    return `<div class="screen rv">${remoteHead(2)}<div class="rv-body top">
      <h1>${only.length ? 'Les histoires qu’on vous propose' : 'Choisissez une histoire'}</h1>
      <p class="muted">${only.length ? 'Lisez celle que vous voulez, ou plusieurs, l’une après l’autre.' : 'Ouvrez « Pour s’endormir » ou « Pour apprendre », puis touchez une histoire. Les plus courtes sont en haut.'}</p>
      ${groups.map(([k, items]) => {
        const cards = `<div class="rv-list">${items.map((s) => { const done = r.doneIds.indexOf(s.id) >= 0; return `
        <button type="button" class="rv-story ${done ? 'done' : ''}" data-go="p-studio" data-p='{"id":"${s.id}"}'>
          <span class="thumb sm" style="background:${s.bg}">${animalSVG(s.animal, { size: 56 })}</span>
          <span class="rv-story-txt"><strong>${esc(storyPage(s.title, child))}</strong>${catTag(s)}${learnsLine(s)}<span class="muted small">${done ? '✓ Envoyée, merci !' : `${s.pages.length} pages · environ ${storyMinutes(s.pages)} min`}</span></span>
          ${icon(ICONS.next, 22)}
        </button>`; }).join('')}</div>`;
        const head = `${icon(k === 'learn' ? ICONS.star : ICONS.nuit, 22)}<div><strong>${CAT_INFO[k][0]} <em>${items.length}</em></strong><span>${CAT_INFO[k][1]}</span></div>`;
        // Choix libre : deux accordéons fermés au départ ; le proche ouvre ce qu'il veut (gardé ouvert au retour).
        if (!only.length) return `<details class="rv-fam rv-acc ${k}" data-fam="${k}" ${r.openFam && r.openFam[k] ? 'open' : ''}><summary class="inv-fam-head">${head}<span class="rv-chev">${icon(ICONS.down, 22)}</span></summary>${cards}</details>`;
        return `<div class="rv-fam ${k}">${groups.length > 1 || k === 'learn' ? `<div class="inv-fam-head">${head}</div>` : ''}${cards}</div>`;
      }).join('')}
      <button type="button" class="link-btn small" data-go="rv-hello">Retour</button>
    </div></div>`;
  },
  mount(el) {
    el.querySelectorAll('details[data-fam]').forEach((d) => {
      d.addEventListener('toggle', () => { const r = ctx.remote; r.openFam = r.openFam || {}; r.openFam[d.dataset.fam] = d.open; });
    });
  },
};

// Histoires que ce lien permet encore d'enregistrer : toutes si le parent a laissé le choix, sinon celles qu'il a choisies.
function remoteLeft() {
  const only = (ctx.remote.stories || []).filter((id) => BUILTIN_STORIES.some((x) => x.id === id));
  if (!only.length) return Infinity;
  return only.filter((id) => ctx.remote.doneIds.indexOf(id) < 0).length;
}
let sendFile = null;      // { text, file, meta } prêt à partir
let sent = false;         // déjà déposé dans la boîte (évite un double envoi)
const hasBox = () => !!(ctx.remote && ctx.remote.box && relayOn());

function manualHelp(child) {
  const apple = isApple();
  return `<div class="card rv-help">
    <span class="label">Comment l’envoyer ?</span>
    ${apple ? '<span>• Vous êtes à côté de la tablette : choisissez <strong>AirDrop</strong>, puis la tablette.</span>' : ''}
    <span>• ${apple ? 'Sinon : choisissez' : 'Choisissez'} <strong>Messages, WhatsApp ou Mail</strong> et envoyez-le au parent de ${child}.</span>
    <span class="muted small">Le parent l’ajoutera ensuite dans Lunoo › Histoires › Voix d’un proche.</span>
  </div>`;
}

ctx.screens['rv-send'] = {
  render() {
    const r = ctx.remote, child = esc(r.child || 'l’enfant');
    if (hasBox()) {
      if (sent) {
        return `<div class="screen rv">${remoteHead(0)}<div class="rv-body">
          <div class="rv-hero ok">${icon(ICONS.check, 56)}</div>
          <h1>C’est envoyé, merci ${esc(r.voice)} !</h1>
          <p class="lead">${child} pourra bientôt écouter l’histoire avec votre voix. Ses parents la recevront dans Lunoo.</p>
          ${remoteLeft() ? `<button type="button" class="btn primary xl" data-act="rv-again">${remoteLeft() === Infinity ? 'Enregistrer une autre histoire' : `Lire l’histoire suivante (encore ${remoteLeft()})`}</button>` : ''}
          <span class="muted small">Vous pouvez fermer cette page.</span>
        </div></div>`;
      }
      return `<div class="screen rv">${remoteHead(3)}<div class="rv-body">
        <div class="rv-hero">${moonSVG(64)}</div>
        <h1>Envoi à la tablette de ${child}…</h1>
        <div class="rv-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span id="rv-bar"></span></div>
        <p class="lead" id="rv-status">Préparation de l’histoire…</p>
        <p class="muted small">Gardez cette page ouverte jusqu’à la fin.</p>
        <div id="rv-fail" hidden>
          <button type="button" class="btn primary xl" data-act="rv-retry">Réessayer</button>
          <button type="button" class="link-btn small" data-act="rv-manual">Envoyer plutôt un fichier par message</button>
        </div>
      </div></div>`;
    }
    return `<div class="screen rv">${remoteHead(3)}<div class="rv-body">
      <div class="rv-hero ok">${icon(ICONS.check, 56)}</div>
      <h1>Bravo ${esc(r.voice)} !</h1>
      <p class="lead">Il reste à envoyer l’histoire à la tablette de ${child}.</p>
      <button type="button" class="btn primary xl" id="rv-share" data-act="rv-share" disabled>Préparation…</button>
      ${manualHelp(child)}
      <button type="button" class="link-btn small" data-act="rv-download" id="rv-dl" disabled>Le bouton ne marche pas ? Télécharger le fichier</button>
      <button type="button" class="btn ghost" data-act="rv-again">Enregistrer une autre histoire</button>
    </div></div>`;
  },
  async mount() {
    if (hasBox()) { if (!sent) upload(); return; }
    if (sendFile) return ready();
    try {
      sendFile = await buildVoiceFile(ctx.remote.story, ctx.remote.voice, ctx.remote.child, ctx.remote.takes, ctx.remote.marks);
      ready();
    } catch (e) {
      const b = document.getElementById('rv-share');
      if (b) b.textContent = 'Erreur, réessayez';
      toast('Le fichier n’a pas pu être préparé : ' + (e.message || e));
    }
    function ready() {
      const b = document.getElementById('rv-share'), d = document.getElementById('rv-dl');
      if (b) { b.disabled = false; b.innerHTML = `${icon(ICONS.upload, 26)}Envoyer à la tablette`; }
      if (d) d.disabled = false;
    }
  },
};

const UPLOAD_ERRORS = {
  closed: 'Ce lien n’est plus actif. Demandez un nouveau lien aux parents, ou envoyez plutôt un fichier.',
  full: 'La boîte de la tablette est pleine pour l’instant. Réessayez plus tard, ou envoyez plutôt un fichier.',
  'too-big': 'L’histoire est trop longue pour être envoyée. Envoyez plutôt un fichier par message.',
  network: 'L’envoi n’a pas abouti. Vérifiez votre connexion (wifi ou 4G) et réessayez.',
};

async function upload() {
  const bar = () => document.getElementById('rv-bar');
  const status = (t) => { const el = document.getElementById('rv-status'); if (el) el.textContent = t; };
  const fail = document.getElementById('rv-fail');
  if (fail) fail.hidden = true;
  try {
    if (!sendFile) sendFile = await buildVoiceFile(ctx.remote.story, ctx.remote.voice, ctx.remote.child, ctx.remote.takes, ctx.remote.marks);
    status('Envoi en cours…');
    await sendToBox(ctx.remote.box, ctx.remote.key, sendFile.text, sendFile.meta, (p) => {
      const b = bar(); if (b) b.style.width = Math.round(p * 100) + '%';
      status(`Envoi en cours… ${Math.round(p * 100)} %`);
    });
    sent = true;
    if (ctx.remote.story && ctx.remote.doneIds.indexOf(ctx.remote.story.id) < 0) ctx.remote.doneIds.push(ctx.remote.story.id);
    render();
  } catch (e) {
    status(UPLOAD_ERRORS[e.code] || ('Le fichier n’a pas pu être préparé : ' + (e.message || e)));
    const f = document.getElementById('rv-fail');
    if (f) f.hidden = false;
  }
}

ctx.actions['rv-retry'] = () => upload();
// Secours : le parcours sans boîte (partage d'un fichier) pour cette histoire.
ctx.actions['rv-manual'] = () => { ctx.remote.box = null; render(); };
ctx.actions['rv-share'] = () => {
  if (!sendFile) return;
  const data = { files: [sendFile.file], title: 'Histoire pour ' + ctx.remote.child };
  if (navigator.canShare && navigator.canShare(data)) navigator.share(data).catch(() => {});
  else ctx.actions['rv-download']();
};
ctx.actions['rv-download'] = () => {
  if (!sendFile) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(sendFile.file); a.download = sendFile.file.name;
  document.body.appendChild(a); a.click(); a.remove();
  toast('Fichier téléchargé : envoyez-le au parent par message ou mail.');
};
ctx.actions['rv-again'] = () => {
  sendFile = null; sent = false; ctx.remote.takes = null; ctx.remote.marks = null; ctx.remote.story = null;
  if (ctx.remote.boxSaved) ctx.remote.box = ctx.remote.boxSaved; // après un envoi « par fichier », on revient à la boîte
  go('rv-pick');
};

/** Appelé par le studio quand l'histoire est finie en mode enregistreur. */
export function remoteStudioDone(story, takes, marks) {
  ctx.remote.story = story; ctx.remote.takes = takes; ctx.remote.marks = marks || null; sendFile = null; sent = false;
  go('rv-send');
}

/** Démarrage en mode enregistreur si le lien contient #voix=… */
export function remoteFromHash() {
  const m = /^#voix=?([^&]*)/.exec(location.hash);
  if (!m) return null;
  let child = '';
  try { child = decodeURIComponent(m[1]); } catch (e) { child = m[1]; }
  const b = /[#&]b=([A-Za-z0-9_-]{43})/.exec(location.hash);
  const k = /[#&]k=([A-Za-z0-9_-]{43})/.exec(location.hash);
  const box = b && k ? b[1] : null;
  const n = /[#&]n=([^&]*)/.exec(location.hash);
  const st = /[#&]s=([^&]*)/.exec(location.hash);
  const dec = (x) => { try { return decodeURIComponent(x); } catch (e) { return x; } };
  return {
    child: child.slice(0, 40), voice: '', story: null, takes: null, box, boxSaved: box, key: k ? k[1] : null,
    invited: n ? dec(n[1]).slice(0, 30) : '', stories: st ? st[1].split(',').map(dec).filter(Boolean) : [], doneIds: [],
  };
}
