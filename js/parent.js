// Espace parent : code, tableau de bord et réglages.
import { ctx, esc, go, render, save, uid, fmtDur, sleepCheck, nextStep, launchNight, endNight, toMin, fromMin, awakeState } from './ctx.js';
import { checkInbox, inboxCount, videoInbox } from './voix.js';
import { openVideoLaunch, ludoReady, ludoOn, rescueVideos, rescueStories } from './ludo.js';
import { daySlots, currentSlot, setOverride, moveSlot, unclearStep } from './clock.js';
import { editMoment } from './moment-edit.js';
import { ANIMALS, PALETTES, ICONS, MOMENTS, SOUNDS, CLOCK_TYPES, momentAnimal, storyMinutes, storyLength, WORLDS, WORLD_ORDER, sleepAnimal } from './data.js';
import { animalSVG, icon } from './animal.js';
import { canDo, dayKey } from './rewards.js';
import { parentLayout, toggle, chips, stepper, toast, ask, confirmBox, arrowCount, nextCount } from './ui.js';
import { skipStory, toggleStoryAmbience, sleepNow } from './child.js';
import { bedPlaying } from './sound.js';
import { library, impKey, versionsOf, removeVersion, playable, findItem, itemKey } from './narrator.js';
import { openTrack, stopTrack, trackOn, trackBar } from './track.js';
import { APP_VERSION, updateState, checkNow } from './update.js';
import { audio, exportBackup, importBackup } from './store.js';
import { openLaunch } from './launch.js';
import { startAmbience, stopAmbience, ambiencePlaying, setAmbienceVolume } from './sound.js';

const childName = () => esc(ctx.s.child.name || 'l’enfant');

// ---------- Code parent ----------
let pin = '';
let pinMode = 'enter'; // enter | set | confirm
let pinFirst = '';
let pinThen = null; // après le code : ouvrir « Lancer la nuit » (soir | sieste)
ctx.screens.pin = {
  render(p) {
    pinMode = p.mode || 'enter';
    const title = { enter: 'Code parent', set: 'Choisissez un code à 4 chiffres', confirm: 'Retapez le code' }[pinMode];
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
    return `<div class="screen pin-screen">
      <div class="pin-box" id="pin-box">
        <h1>${title}</h1>
        <div class="pin-dots" aria-label="${pin.length} chiffres sur 4">${[0, 1, 2, 3].map((i) => `<span class="${i < pin.length ? 'on' : ''}"></span>`).join('')}</div>
        <div class="keypad">${keys.map((k) => k === '' ? '<span></span>' : `<button type="button" class="key ${k === '⌫' ? 'bare' : ''}" data-act="pin-key" data-v="${k}" aria-label="${k === '⌫' ? 'Effacer' : k}">${k}</button>`).join('')}</div>
        <button type="button" class="link-btn" data-act="pin-cancel">Annuler</button>
      </div>
    </div>`;
  },
  unmount() { if (ctx.route !== 'pin') pin = ''; },
};
ctx.actions['pin-key'] = async (b) => {
  const v = b.dataset.v;
  if (v === '⌫') pin = pin.slice(0, -1); else if (pin.length < 4) pin += v;
  if (pin.length < 4) return render();
  if (pinMode === 'enter') {
    if (pin === ctx.s.access.pin) { pin = ''; if (pinThen) { const t = pinThen; pinThen = null; go(ctx.night ? 'night' : 'home'); openAny(t); } else go('p-home'); }
    else { pin = ''; render(); document.getElementById('pin-box').classList.add('shake'); }
  } else if (pinMode === 'set') { pinFirst = pin; pin = ''; go('pin', { mode: 'confirm' }); }
  else {
    if (pin === pinFirst) { ctx.s.access.pin = pin; await save(); pin = ''; toast('Code parent enregistré'); go('p-access'); }
    else { pin = ''; toast('Les deux codes ne sont pas identiques'); go('pin', { mode: 'set' }); }
  }
};
ctx.actions['pin-cancel'] = () => { pin = ''; pinThen = null; go(pinMode === 'enter' ? (ctx.night ? 'night' : 'home') : 'p-access'); };

function enterParentSpace() {
  if (ctx.s.access.pin) go('pin', { mode: 'enter' }); else go('p-home');
}

// Appui long sur la lune depuis l'écran de l'enfant : un petit panneau « pour les grands »
// avec l'action du moment (passer à la suite), sans entrer dans l'espace parent.
export function openParent() {
  const child = !ctx.route.startsWith('p-') && ctx.route !== 'pin';
  if (!child) return enterParentSpace();
  document.querySelectorAll('.quick-sheet').forEach((x) => x.remove());
  const acts = [];
  if (ctx.route === 'player') {
    acts.push(['qs-skip', ICONS.next, 'Histoire suivante']);
    if (!ctx.ritual) acts.push(['qs-sleep', ICONS.nuit, 'Dormir maintenant']);
  }
  if (ctx.ritual) acts.push(['qs-ritual', ctx.route === 'player' ? ICONS.nuit : ICONS.next, ctx.route === 'player' ? 'Arrêter les histoires, passer à la nuit' : 'Passer à la nuit']);
  else if (!ctx.night && ctx.s.clock.on) {
    const { next } = currentSlot(ctx.s);
    acts.push(['qs-next', ICONS.next, `Passer à « ${esc(next.info.label)} »`, next.id]);
  }
  if (!ctx.night && !ctx.ritual) acts.push(['qs-night', ICONS.nuit, sleepTypeNow(ctx.s) === 'sieste' ? 'Lancer la sieste' : 'Lancer la nuit']);
  // Secours de la nuit (enfant réveillé bien trop tôt), si les parents l'ont activé.
  if (ctx.night && ['night', 'wake'].includes(ctx.route)) {
    if (rescueStories() && playable(ctx.s, 'sleep').length) acts.push(['qs-rescue', ICONS.histoire, 'Lancer des histoires']);
    if (rescueVideos()) acts.push(['qs-videos', ICONS.tv, 'Lancer des vidéos']);
  }
  const el = document.createElement('div');
  el.className = 'modal-wrap quick-sheet';
  el.innerHTML = `<div class="modal qs">
    <p class="modal-q">Pour les grands</p>
    ${acts.map(([act, ic, label, v]) => `<button type="button" class="qs-btn" data-qs="${act}" data-v="${v || ''}">${icon(ic, 26)}<span>${label}</span></button>`).join('')}
    <button type="button" class="qs-btn ghost" data-qs="qs-parent">${icon(ICONS.lock, 24)}<span>Espace parent${ctx.s.access.pin ? ' (code)' : ''}</span></button>
    <button type="button" class="link-btn" data-qs="qs-close">Fermer</button>
  </div>`;
  document.body.appendChild(el);
  const t = setTimeout(() => el.remove(), 15000);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qs]');
    if (!b && e.target !== el) return;
    clearTimeout(t); el.remove();
    const a = b ? b.dataset.qs : 'qs-close';
    if (a === 'qs-next') { setOverride(ctx.s, b.dataset.v); save(); go('home'); }
    else if (a === 'qs-ritual') { if (ctx.route === 'player') sleepNow(); else nextStep(); }
    else if (a === 'qs-sleep') sleepNow();
    else if (a === 'qs-skip') skipStory();
    else if (a === 'qs-night') askLaunch(sleepTypeNow(ctx.s));
    else if (a === 'qs-rescue') askLaunch('rescue');
    else if (a === 'qs-videos') askLaunch('video-night');
    else if (a === 'qs-parent') enterParentSpace();
  });
}
ctx.actions['exit-parent'] = () => {
  if (ctx.night) go('night');
  else if (ctx.ritual) { ctx.ritual.idx -= 1; nextStep(); } // reprend l'étape en cours
  else go('home');
};

// ---------- Premiers pas : un guide en 3 étapes, jusqu'à ce que tout soit fait ----------
function guideCard(s) {
  const g = s.guide || {};
  const story = g.story || playable(s).length > 0;
  const items = [
    ['clock', g.clock, 'Réglez sa journée', 'Heure du réveil, des repas, du dodo…', 'p-clock', ''],
    ['story', story, 'Demandez une première histoire à un proche', 'Dans Lunoo, c’est la famille qui raconte', 'p-voix', `data-p='{"invite":1}'`],
    ['night', g.night, 'Lancez la première nuit', 'Ce soir, au moment du coucher', '', 'data-act="open-launch" data-v="soir"'],
  ];
  if (g.hidden || items.every((x) => x[1])) return '';
  const next = items.find((x) => !x[1]);
  return `<div class="guide">
    <div class="guide-head"><strong>Premiers pas</strong><span class="muted small">${items.filter((x) => x[1]).length} / 3</span>
      <button type="button" class="link-btn small" data-act="guide-hide">Masquer</button></div>
    ${items.map(([id, done, t, d, route, p], i) => `<button type="button" class="guide-item ${done ? 'done' : ''} ${next && next[0] === id ? 'next' : ''}" ${route ? `data-go="${route}"` : ''} ${p}>
      <span class="guide-n">${done ? icon(ICONS.check, 20) : i + 1}</span>
      <span class="guide-t"><strong>${t}</strong><span>${d}</span></span>
      ${!done ? icon(ICONS.next, 22) : ''}</button>`).join('')}
  </div>`;
}
ctx.actions['guide-hide'] = () => { ctx.s.guide = { ...(ctx.s.guide || {}), hidden: true }; save(); render(); };
function guideDone(k) { const g = ctx.s.guide || (ctx.s.guide = {}); if (!g[k]) { g[k] = true; save(); } }

// ---------- Accueil parent : seulement les actions du quotidien ----------
const sleepTypeNow = (s) => { const { cur } = currentSlot(s); return cur.type === 'sieste' && s.schedule.nap.on ? 'sieste' : 'soir'; };
ctx.screens['p-home'] = {
  render() {
    const s = ctx.s, name = childName();
    let main;
    if (ctx.night) {
      main = `<div class="big-status night">${icon(ICONS.nuit, 40)}<div><strong>${ctx.night.type === 'sieste' ? 'Sieste' : 'Nuit'} en cours</strong><span>Réveil à ${new Date(ctx.night.wakeAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span></div></div>
        <div class="home-actions-grid">
          <button type="button" class="home-act" data-act="go-night">${icon(ICONS.nuit, 34)}<strong>Revenir à la nuit</strong></button>
          <button type="button" class="home-act" data-act="open-launch" data-v="${ctx.night.type === 'sieste' ? 'sieste' : 'soir'}">${icon(ICONS.histoire, 34)}<strong>Histoires puis nuit</strong></button>
          ${rescueStories() && playable(s, 'sleep').length ? `<button type="button" class="home-act" data-act="open-launch" data-v="rescue">${icon(ICONS.histoire, 34)}<strong>Histoires de secours</strong></button>` : ''}
          ${rescueVideos() ? `<button type="button" class="home-act" data-act="open-video" data-v="night">${icon(ICONS.tv, 34)}<strong>Vidéos de secours</strong></button>` : ''}
          <button type="button" class="home-act warn" data-act="stop-night">${icon(ICONS.sun, 34)}<strong>Arrêter la nuit</strong></button>
        </div>`;
    } else if (ctx.ritual) {
      main = `<div class="big-status">${icon(ICONS.histoire, 40)}<div><strong>Histoires en cours</strong><span>Ensuite, ${ctx.ritual.type === 'sieste' ? 'la sieste' : 'la nuit'} commence toute seule</span></div></div>
        <div class="home-actions-grid">
          <button type="button" class="home-act" data-act="rit-next">${icon(ICONS.nuit, 34)}<strong>Passer à ${ctx.ritual.type === 'sieste' ? 'la sieste' : 'la nuit'}</strong></button>
          <button type="button" class="home-act" data-act="exit-parent">${icon(ICONS.back, 34)}<strong>Revenir aux histoires</strong></button>
        </div>`;
    } else {
      const type = sleepTypeNow(s);
      const clock = s.clock.on ? currentSlot(s) : null;
      const stars = Object.keys((s.rewards && s.rewards.done[dayKey()]) || {}).length;
      const mail = inboxCount();
      const vmail = ludoOn() ? videoInbox().length : 0;
      main = `${vmail ? `<button type="button" class="home-mail" data-go="p-ludo">${icon(ICONS.tv, 30)}<span><strong>${vmail > 1 ? vmail + ' vidéos reçues' : 'Une vidéo reçue'} pour la Ludothèque</strong><span>Acceptez-la (ou non) pour ${name}</span></span>${icon(ICONS.next, 24)}</button>` : ''}${mail ? `<button type="button" class="home-mail" data-go="p-voix">${icon(ICONS.coeur, 30)}<span><strong>${mail > 1 ? mail + ' nouvelles histoires' : 'Une nouvelle histoire'} enregistrée${mail > 1 ? 's' : ''} par un proche</strong><span>Écoutez-la, puis ajoutez-la pour ${name}</span></span>${icon(ICONS.next, 24)}</button>` : ''}${guideCard(s)}<button type="button" class="home-big" data-act="open-launch" data-v="${type}">${icon(ICONS.nuit, 46)}<span><strong>${type === 'sieste' ? 'Lancer la sieste' : 'Lancer la nuit'}</strong><span>Quelques questions, puis ${type === 'sieste' ? 'la sieste' : 'la nuit'} commence toute seule</span></span></button>
        <div class="home-actions-grid">
          ${clock ? `<button type="button" class="home-act" data-act="ov-next" data-v="${esc(clock.next.id)}">${icon(ICONS.next, 34)}<strong>Passer à « ${esc(clock.next.info.label)} »</strong></button>` : ''}
          <button type="button" class="home-act" data-act="free-stories">${icon(ICONS.histoire, 34)}<strong>Lancer des histoires</strong></button>
          ${ludoReady() ? `<button type="button" class="home-act" data-act="open-video" data-v="day">${icon(ICONS.tv, 34)}<strong>Lancer des vidéos</strong></button>` : ''}
        </div>
        ${clock ? `<div class="home-now"><span>L’écran de ${name} : <strong>${esc(clock.cur.info.label)}</strong>${clock.override ? ' (choisi par vous)' : ''}${stars ? ` · ${'★'.repeat(Math.min(stars, 8))} aujourd’hui` : ''}</span>
          ${clock.override ? '<button type="button" class="link-btn small" data-act="ov-clear">Revenir à l’horaire</button>' : ''}
          <details><summary>Afficher un autre moment</summary>${chips('ov-pick', clock.today.filter((x) => x.type !== 'reveil').map((x) => [x.id, `${x.time} ${esc(x.info.label)}`]), clock.cur.id)}</details></div>` : ''}
        ${doneList(s, clock)}`;
    }
    return parentLayout('p-home', new Date().getHours() < 17 ? 'Bonjour !' : 'Bonsoir !', main);
  },
  mount() {
    // Courrier des proches : relevé discret (au plus une fois par minute), sans rien afficher si hors ligne.
    const before = inboxCount(), vbefore = videoInbox().length;
    checkInbox(false).then(() => { if (ctx.route === 'p-home' && (inboxCount() !== before || videoInbox().length !== vbefore)) render(); });
  },
};
// « Fait aujourd'hui » : le parent peut annuler un moment marqué fait par erreur (le bouton revient pour l'enfant).
function doneList(s, clock) {
  const today = (s.rewards && s.rewards.done[dayKey()]) || {};
  const ids = Object.keys(today);
  if (!ids.length) return '';
  const label = (id) => { const sl = clock && clock.today.find((x) => x.id === id); return sl ? sl.info.label : 'Moment'; };
  return `<div class="card done-list"><strong>Fait aujourd’hui</strong>
    ${ids.sort((a, b) => String(today[a]).localeCompare(String(today[b]))).map((id) => `<div class="done-row"><span>★ ${esc(label(id))}<small>à ${esc(String(today[id]))}</small></span>
      <button type="button" class="btn ghost sm" data-act="undo-done" data-v="${esc(id)}">Annuler</button></div>`).join('')}
    <span class="muted small">Annuler remet le bouton « C’est fait ! » sur l’écran de ${esc(s.child.name || 'l’enfant')}.</span></div>`;
}
ctx.actions['undo-done'] = (b) => {
  const r = ctx.s.rewards, k = dayKey();
  if (r && r.done[k]) { delete r.done[k][b.dataset.v]; if (!Object.keys(r.done[k]).length) delete r.done[k]; }
  unclearStep(ctx.s, b.dataset.v); // une étape obligatoire redevient à faire
  save(); render();
};
ctx.actions['ov-next'] = (b) => { setOverride(ctx.s, b.dataset.v); save(); go('home'); };
ctx.actions['ov-pick'] = (b) => { setOverride(ctx.s, b.dataset.v); save(); go('home'); };
ctx.actions['ov-clear'] = () => { delete ctx.s.clock.override; save(); render(); };
ctx.actions['rit-next'] = () => sleepNow();
ctx.actions['go-night'] = () => go('night');
ctx.actions['stop-night'] = () => confirmBox('Arrêter la nuit ? L’écran revient à la journée.', 'Arrêter').then((ok) => ok && endNight(false, true).then(() => render()));

// ---------- Lancer la nuit : assistant pas à pas (js/launch.js) ----------
ctx.actions['open-launch'] = (b) => openLaunch(b.dataset.v);
ctx.actions['open-video'] = (b) => openVideoLaunch(b.dataset.v);
// Vidéos (moment « Vidéos », ou secours la nuit) ou histoires.
function openAny(type) {
  if (type === 'video') return openVideoLaunch('day');
  if (type === 'video-night') return openVideoLaunch('night');
  openLaunch(type);
}
// Depuis l'écran de l'enfant : code parent d'abord s'il y en a un.
export function askLaunch(type) {
  if (ctx.s.access.pin) { pinThen = type; go('pin', { mode: 'enter' }); } else openAny(type);
}
ctx.actions['ask-launch'] = (b) => askLaunch(b.dataset.v);

// ---------- Enfant ----------
ctx.screens['p-child'] = {
  render() {
    const c = ctx.s.child, p = PALETTES[c.color];
    const body = `<div class="split">
      <div class="col">
        <div class="field-row">
          <div class="field grow2"><label for="pc-name">Prénom</label><input id="pc-name" class="input" type="text" value="${esc(c.name)}" maxlength="20" data-change="child-name"></div>
          <div class="field"><label for="pc-age">Âge</label><select id="pc-age" class="input" data-change="child-age"><option value="" ${c.age ? '' : 'selected'}>Non précisé</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((a) => `<option value="${a}" ${a === c.age ? 'selected' : ''}>${a} an${a > 1 ? 's' : ''}</option>`).join('')}</select></div>
        </div>
        <span class="label">Couleur</span>
        <div class="swatches">${Object.entries(PALETTES).map(([id, pp]) => `<button type="button" class="swatch ${c.color === id ? 'sel' : ''}" aria-pressed="${c.color === id}" aria-label="${pp.label}" data-act="pc-color" data-v="${id}" style="background:${pp.body}"></button>`).join('')}</div>
        <span class="muted">Un animal différent accompagne chaque moment de la journée (coq au réveil, hibou pour dormir… et vous pouvez le changer dans La journée) : il n'y a rien à choisir.</span>
      </div>
      <div class="side-preview"><span class="label">Aperçu</span>
        <div class="preview sm" style="background:${p.bg}">${animalSVG(sleepAnimal(ctx.s), { size: 180 })}<span class="preview-hi">Coucou ${childName()} !</span></div>
        <span class="muted">Les changements sont enregistrés tout de suite.</span></div>
    </div>`;
    return parentLayout('p-child', `Le profil de ${childName()}`, body);
  },
};
ctx.actions['pc-color'] = (b) => { ctx.s.child.color = b.dataset.v; save(); render(); };
ctx.changes = ctx.changes || {};
ctx.changes['child-name'] = (el) => { const v = el.value.trim(); if (v) { ctx.s.child.name = v; save(); } };
ctx.changes['child-age'] = (el) => { ctx.s.child.age = el.value ? Number(el.value) : null; save(); render(); };

// ---------- Histoires ----------
// Une histoire n'existe pour l'enfant que si un proche l'a enregistrée (plusieurs voix possibles).
// Deux vues : par histoire (avec ou sans voix) et par voix (ce que chaque proche a raconté).
// Celles sans voix sont grisées ici, et invisibles au moment de lancer.
let libView = 'stories';
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
const countChips = (act, cur) => arrowCount((d) => `data-act="${act}" data-d="${d}"`, cur, true);
const libKey = (sid, vid) => 'lib:' + sid + '~' + vid;
// Une ligne « voix » : écouter (lecteur complet), supprimer.
function verRow(st, v, label) {
  const key = libKey(st.id, v.id), on = trackOn(key);
  return `<div class="ver-row ${on ? 'on' : ''}">
    <span class="ver-name">${label}</span>
    <button type="button" class="mini-btn ${on ? 'on' : ''}" data-act="st-listen" data-v="${esc(st.id)}" data-ver="${esc(v.id)}">${icon(on ? ICONS.close : ICONS.play, 16)}${on ? 'Fermer' : 'Écouter'}</button>
    <button type="button" class="icon-btn" data-act="st-del-ver" data-v="${esc(st.id)}" data-ver="${esc(v.id)}" aria-label="Supprimer cet enregistrement">${icon(ICONS.trash, 18)}</button>
    ${trackBar(key)}
  </div>`;
}
ctx.screens['p-stories'] = {
  render() {
    const s = ctx.s, name = childName();
    const lib = library(s);
    const byWorld = (a, b) => WORLD_ORDER.indexOf(a.world) - WORLD_ORDER.indexOf(b.world);
    const withVoice = lib.filter((x) => x.versions.length).sort(byWorld);
    const todo = lib.filter((x) => !x.versions.length && x.kind === 'builtin');
    const nBuiltin = lib.filter((x) => x.kind === 'builtin').length;
    const nDone = withVoice.filter((x) => x.kind === 'builtin').length;
    const mail = inboxCount();
    const canRec = !!window.MediaRecorder;
    // Les voix de la famille : qui a raconté quoi.
    const byVoice = {};
    withVoice.forEach((st) => st.versions.forEach((v) => { (byVoice[v.voice] = byVoice[v.voice] || []).push({ st, v }); }));
    const voiceNames = Object.keys(byVoice).sort((x, y) => byVoice[y].length - byVoice[x].length);
    const head = (st) => `<div class="thumb sm" style="background:${st.bg}">${animalSVG(st.animal || 'hibou', { size: 72 })}</div>
      <div class="pstory-head"><span class="story-title sm">${esc(st.title)}</span>
      ${st.minutes ? `<span class="muted small">${storyLength(st.minutes).label} · ${st.minutes} min</span>` : '<span class="muted small">Ancienne version du texte</span>'}</div>`;

    const storiesView = `
      ${withVoice.length ? `<h2 class="sec-title">${icon(ICONS.coeur, 20)} Sur l’écran de ${name} <span class="muted">(${withVoice.length})</span></h2>
      <div class="pstory-grid">${withVoice.map((st) => `
        <div class="pstory fam">
          <div class="pstory-top">${head(st)}</div>
          <div class="ver-list">${st.versions.map((v) => verRow(st, v, `${icon(ICONS.coeur, 15)}<strong>${esc(v.voice)}</strong>`)).join('')}</div>
          ${st.kind === 'builtin' ? `<button type="button" class="link-btn small" data-go="p-voix" data-p='{"invite":1,"story":"${st.id}"}'>${icon(ICONS.plus, 16)}Demander une autre voix</button>` : ''}
        </div>`).join('')}</div>` : ''}
      ${todo.length ? `<h2 class="sec-title">À faire enregistrer <span class="muted">(${todo.length})</span></h2>
      <p class="muted small sec-sub">Invisibles pour ${name} tant que personne ne les a lues. Touchez « Demander » : vous choisirez à qui envoyer le lien.</p>
      ${WORLD_ORDER.filter((w) => todo.some((x) => x.world === w)).map((w) => `
        <h3 class="world-title"><span class="world-ico">${animalSVG(WORLDS[w].animal, { size: 34 })}</span>${WORLDS[w].label} <span class="muted">(${todo.filter((x) => x.world === w).length})</span></h3>
        <div class="pstory-grid">${todo.filter((x) => x.world === w).map((st) => `
          <div class="pstory todo">
            <div class="pstory-top">${head(st)}</div>
            <div class="pstory-actions">
              <button type="button" class="mini-btn rec" data-go="p-voix" data-p='{"invite":1,"story":"${st.id}"}'>${icon(ICONS.famille, 16)}Demander</button>
              ${canRec ? `<button type="button" class="mini-btn" data-go="p-studio" data-p='{"id":"${st.id}"}'>${icon(ICONS.mic, 16)}L’enregistrer moi-même</button>` : ''}
            </div>
          </div>`).join('')}</div>`).join('')}` : ''}
      ${(s.customStories || []).length ? `<h2 class="sec-title">Sons importés</h2>
      <div class="pstory-grid">${s.customStories.map((st) => `
        <div class="pstory fam"><div class="pstory-top"><div class="thumb sm" style="background:${st.bg || '#FFE0CC'}">${animalSVG(st.animal || 'hibou', { size: 72 })}</div>
          <div class="pstory-head"><span class="story-title sm">${esc(st.title)}</span><span class="muted small">${icon(ICONS.coeur, 14)} ${esc(st.voice || 'Famille')}</span></div></div>
          <div class="pstory-actions"><button type="button" class="mini-btn" data-act="st-del-imp" data-v="${esc(st.id)}">${icon(ICONS.trash, 16)}Supprimer</button></div></div>`).join('')}</div>` : ''}`;

    const voicesView = voiceNames.length ? `<div class="voice-grid">${voiceNames.map((vn) => `
        <div class="voice-card">
          <div class="voice-top">
            <span class="voice-avatar">${esc(vn.charAt(0).toUpperCase())}</span>
            <div class="grow"><strong>${esc(vn)}</strong><span class="muted small">${byVoice[vn].length} histoire${byVoice[vn].length > 1 ? 's' : ''} racontée${byVoice[vn].length > 1 ? 's' : ''}</span></div>
            <button type="button" class="link-btn small" data-act="st-rename" data-v="${esc(vn)}">Renommer</button>
          </div>
          <div class="ver-list">${byVoice[vn].map(({ st, v }) => verRow(st, v, `<span class="ver-thumb" style="background:${st.bg}">${animalSVG(st.animal || 'hibou', { size: 30 })}</span><strong>${esc(st.title)}</strong>`)).join('')}</div>
          <button type="button" class="btn ghost sm" data-go="p-voix" data-p='${JSON.stringify({ invite: 1, name: vn }).replace(/'/g, '&#39;')}'>${icon(ICONS.plus, 18)}Demander une autre histoire à ${esc(vn)}</button>
        </div>`).join('')}</div>`
      : `<div class="card center"><span class="muted">Aucune voix pour l’instant. Les proches apparaîtront ici dès leur première histoire.</span></div>`;

    const body = `<div class="split">
      <div class="col grow">
        ${mail ? `<button type="button" class="home-mail" data-go="p-voix">${icon(ICONS.coeur, 28)}<span><strong>${mail > 1 ? mail + ' histoires reçues' : 'Une histoire reçue'} à écouter</strong><span>Écoutez-la, puis offrez-la à ${name}</span></span>${icon(ICONS.next, 22)}</button>` : ''}
        <div class="fam-hero">
          <div class="fam-hero-txt">
            <strong>${nDone ? `${nDone} histoire${nDone > 1 ? 's' : ''} sur ${nBuiltin} ${nDone > 1 ? 'ont' : 'a'} une voix` : 'Ici, c’est la famille qui raconte'}</strong>
            <span>${nDone ? `${voiceNames.length} voix de la famille. Une même histoire peut être racontée par plusieurs proches : Lunoo les fait alterner.` : `Chaque histoire est lue par un proche (papa, maman, mamie, parrain…). Commencez par en demander une : il suffit d’un téléphone.`}</span>
            <div class="fam-prog" aria-label="${nDone} sur ${nBuiltin}"><span style="width:${Math.round(nDone / nBuiltin * 100)}%"></span></div>
          </div>
          <div class="fam-hero-acts"><button type="button" class="btn primary" data-go="p-voix" data-p='{"invite":1}'>${icon(ICONS.famille, 20)}Demander une histoire</button></div>
        </div>
        <div class="seg lib-seg">
          <button type="button" class="${libView === 'stories' ? 'sel' : ''}" data-act="lib-view" data-v="stories">Par histoire</button>
          <button type="button" class="${libView === 'voices' ? 'sel' : ''}" data-act="lib-view" data-v="voices">Par voix (${voiceNames.length})</button>
        </div>
        ${libView === 'voices' ? voicesView : storiesView}
      </div>
      <aside class="aside">
        <span class="label">Quand ${name} choisit, combien d’histoires ?</span>
        <span class="muted small">Le soir</span>
        ${countChips('st-count-soir', (s.launch.soir || {}).count == null ? 2 : s.launch.soir.count)}
        <span class="muted small">À la sieste</span>
        ${countChips('st-count-sieste', (s.launch.sieste || {}).count == null ? 1 : s.launch.sieste.count)}
        <span class="muted small">Modifiable aussi au moment de lancer, où vous pouvez choisir vous-même ou « au hasard ».</span>
        <hr>
        <button type="button" class="btn ghost sm" data-act="st-import">${icon(ICONS.upload, 18)}Importer un son</button>
        <span class="muted small">Un enregistrement fait ailleurs (fichier audio dont vous avez les droits).</span>
        <input type="file" id="import-audio" accept="audio/*" hidden>
      </aside>
    </div>`;
    return parentLayout('p-stories', 'Histoires', body);
  },
  mount(el) {
    const f = el.querySelector('#import-audio');
    f.onchange = async () => {
      const file = f.files[0]; if (!file) return;
      if (file.size > 60 * 1024 * 1024) { toast('Fichier trop lourd (60 Mo maximum)'); return; }
      const title = await ask('Titre de l’histoire', file.name.replace(/\.[^.]+$/, ''));
      if (!title) return;
      const voice = await ask('Qui raconte ?', 'Maman');
      const id = 'imp-' + uid();
      await audio.set(impKey(id), file);
      ctx.s.customStories.push({ id, title, animal: 'hibou', voice: voice || 'Famille', kind: 'import', bg: '#FFE0CC' });
      await save(); toast('Histoire ajoutée'); render();
    };
  },
  unmount() { if (ctx.route !== 'p-stories') stopTrack(); },
};
ctx.actions['a-update'] = () => checkNow(() => { if (ctx.route === 'p-access') render(); });
ctx.actions['st-import'] = () => {
  toast('Importez uniquement des sons dont vous avez les droits (votre voix, un ami…)');
  document.getElementById('import-audio').click();
};
ctx.actions['st-count-soir'] = (b) => { const l = ctx.s.launch.soir || {}; ctx.s.launch.soir = { ...l, count: nextCount(l.count == null ? 2 : l.count, Number(b.dataset.d), true) }; save(); render(); };
ctx.actions['st-count-sieste'] = (b) => { const l = ctx.s.launch.sieste || {}; ctx.s.launch.sieste = { ...l, count: nextCount(l.count == null ? 1 : l.count, Number(b.dataset.d), true) }; save(); render(); };
ctx.actions['lib-view'] = (b) => { stopTrack(); libView = b.dataset.v; render(); };
ctx.actions['st-listen'] = (b) => {
  const id = b.dataset.v, verId = b.dataset.ver, key = libKey(id, verId);
  if (trackOn(key)) { stopTrack(); return render(); }
  const it = findItem(ctx.s, itemKey(id, verId));
  if (!it) return;
  openTrack(key, () => it, () => { if (ctx.route === 'p-stories') render(); })
    .catch((e) => toast(e.message || 'Écoute impossible'));
};
ctx.actions['st-del-ver'] = async (b) => {
  const id = b.dataset.v, verId = b.dataset.ver;
  const v = versionsOf(ctx.s, id).find((x) => x.id === verId);
  if (!v || !(await confirmBox(`Supprimer l’enregistrement de ${v.voice} ? Il ne pourra pas être récupéré.`, 'Supprimer'))) return;
  stopTrack();
  await removeVersion(ctx.s, id, verId);
  await save(); render();
};
ctx.actions['st-rename'] = async (b) => {
  const old = b.dataset.v;
  const nv = await ask(`Nouveau nom pour « ${old} »`, old, 'Mamie Jeanne, Papi…');
  if (!nv || nv === old) return;
  Object.keys(ctx.s.voices || {}).forEach((sid) => ctx.s.voices[sid].forEach((v) => { if (v.voice === old) v.voice = nv; }));
  await save(); render();
};
ctx.actions['st-del-imp'] = async (b) => {
  const id = b.dataset.v;
  if (!(await confirmBox('Supprimer ce son importé ?', 'Supprimer'))) return;
  await audio.del(impKey(id));
  ctx.s.customStories = ctx.s.customStories.filter((x) => x.id !== id);
  await save(); render();
};

// ---------- Veilleuse et nuit ----------
ctx.screens['p-night'] = {
  render() {
    const n = ctx.s.night;
    const modes = [
      ['off', 'Tout noir', 'Écran noir. Le plus favorable au sommeil.', 'Recommandé', 'good', 0],
      ['faible', 'À moitié', 'L’animal endormi, à demi-lumière, toute la nuit.', 'Pour les peurs du noir', '', 0.5],
      ['on', 'Tout allumé', 'L’animal endormi, bien visible toute la nuit.', 'Déconseillé', 'bad', 1],
    ];
    const desc = { off: 'Écran noir : rien ne brille. Si l’enfant touche l’écran, son animal endormi apparaît 10 secondes.', faible: 'Seulement l’animal endormi, à moitié lumineux. Pas de texte.', on: 'Seulement l’animal endormi, bien lumineux. Pas de texte.' }[n.mode] || '';
    const body = `
      <div class="night-preview">
        <div class="nm-frame" aria-label="Aperçu de l’écran la nuit"><div class="nm-inner">${ctx.screens.night.render({ phase: 'night', preview: true })}</div></div>
        <div class="nm-side"><span class="label">Aperçu</span><span>${desc}</span>
          <button type="button" class="btn ghost sm" data-go="anim-preview" data-p='{"k":"nuit","back":"p-night","exact":1}'>${icon(ICONS.nuit, 18)}Voir en plein écran</button>
          <span class="muted small">Pour bien juger, baissez la lumière de la pièce.</span></div>
      </div>
      <div class="grid3" role="radiogroup" aria-label="Mode de nuit">${modes.map(([id, l, d, tag, cls, op]) => `
        <button type="button" role="radio" aria-checked="${n.mode === id}" class="mode-card ${n.mode === id ? 'sel' : ''}" data-act="n-mode" data-v="${id}">
          <span class="mode-preview"><span style="opacity:${op || 0.08}">${animalSVG(sleepAnimal(ctx.s), { size: 76, asleep: true })}</span></span>
          <strong>${l}</strong><span class="muted">${d}</span><span class="tag ${cls}">${tag}</span>
        </button>`).join('')}</div>
      ${n.mode === 'on' ? '<div class="warn-box">Les jeunes enfants sont très sensibles à la lumière du soir, même faible. Si vous laissez l’écran allumé, baissez la luminosité de la tablette au minimum et tournez-la vers le mur.</div>' : ''}
      <div class="card list">
        ${toggle('night.touchShow', n.touchShow, `Si ${childName()} touche l’écran la nuit`, 'Son compagnon apparaît endormi pendant 10 s : « on reste au lit »')}
        ${toggle('night.showClock', n.showClock !== false, 'Afficher l’heure', 'Toute petite et discrète sous l’animal, pour les parents (en mode tout noir : seulement quand on touche l’écran)')}
        ${toggle('night.fade', n.fade, 'Extinction progressive', 'La lumière baisse doucement pendant les histoires')}
      </div>
      <div class="card list"><strong class="card-head">Secours de la nuit</strong>
        <span class="muted small">Si ${childName()} se réveille bien trop tôt et que rien n’y fait : appui long sur la lune, puis lancez des histoires ou des vidéos. À la fin, la veilleuse et le son de la nuit reviennent.</span>
        ${toggle('rescue.stories', !!ctx.s.rescue.stories, 'Histoires de secours', 'Au hasard, en nombre choisi ou sans limite')}
        ${ludoOn() ? toggle('rescue.videos', !!ctx.s.rescue.videos, 'Vidéos de secours', ludoReady() ? 'Les vidéos de la Ludothèque, avec la durée de votre choix' : 'Ajoutez d’abord des vidéos dans la Ludothèque') : '<span class="muted small">Vidéos de secours : activez d’abord la <button type="button" class="link-btn small" data-go="p-ludo">Ludothèque</button>.</span>'}
      </div>
      <div class="card"><strong>Écran toujours allumé, jour et nuit</strong>
        <span>Lunoo empêche la tablette de se mettre en veille tant que l’appli est ouverte${awakeState.method === 'wakelock' ? ' (actif)' : (awakeState.method === 'vidéo' ? ' (actif, méthode de secours)' : ' (s’active au premier toucher)')}.</span>
        <span class="muted small">Pour être tranquille : laissez la tablette branchée. Sur iPad, réglez aussi Réglages › Luminosité et affichage › Verrouillage automatique sur « Jamais ». Sur Android, mettez la mise en veille de l’écran au maximum.</span></div>
      <p class="muted small">Une appli web ne peut pas régler la luminosité de la tablette : baissez-la au minimum dans les réglages de l’appareil. Sur un écran LCD, le noir laisse passer un peu de lumière.</p>`;
    return parentLayout('p-night', 'La nuit, l’écran…', body);
  },
};
ctx.actions['n-mode'] = (b) => { ctx.s.night.mode = b.dataset.v; save(); render(); };
ctx.actions['n-tint'] = (b) => { ctx.s.night.tint = b.dataset.v; save(); render(); };
ctx.actions['n-level'] = (b) => { const n = ctx.s.night; const max = n.mode === 'faible' ? 15 : 40; n.level = Math.max(1, Math.min(max, n.level + Number(b.dataset.d) * (n.level < 5 ? 1 : 5))); save(); render(); };
ctx.actions.toggle = (b) => {
  const [a, k] = b.dataset.key.split('.');
  ctx.s[a][k] = !b.classList.contains('on'); save(); render(); // d'après ce qui est affiché (réglages par défaut absents compris)
};

// ---------- Sons ----------
ctx.screens['p-sounds'] = {
  render() {
    const so = ctx.s.sound;
    const playing = ambiencePlaying();
    const body = `
      <div class="sound-grid" role="radiogroup" aria-label="Son">${Object.entries(SOUNDS).filter(([, x]) => !x.story).map(([id, x]) => `
        <button type="button" role="radio" aria-checked="${so.type === id}" class="sound-card ${so.type === id ? 'sel' : ''}" data-act="so-type" data-v="${id}">${icon(id === 'aucun' ? ICONS.close : (x.music ? ICONS.music : ICONS.sound), 30)}<span>${x.label}</span></button>`).join('')}</div>
      <div class="card">
        <div class="card-row"><strong>Volume</strong><strong class="h2">${so.vol} %</strong></div>
        <div class="vol-row">
          <button type="button" class="round" data-act="so-vol" data-d="-5" aria-label="Moins fort">−</button>
          <div class="vol-track"><div class="vol-fill" style="width:${so.vol}%"></div><span class="vol-cap" style="left:${so.cap}%"></span></div>
          <button type="button" class="round" data-act="so-vol" data-d="5" aria-label="Plus fort">+</button>
          <button type="button" class="btn ghost sm" data-act="so-test">${playing ? 'Arrêter l’essai' : 'Écouter'}</button>
        </div>
        <span class="muted small">Plafonné à ${so.cap} % (modifiable dans Tablette › Code et sauvegarde). Posez la tablette loin du lit, à 2 m si possible.</span>
      </div>
      <div class="card">
        <strong>S'arrête après</strong>
        ${chips('so-dur', [[10, '10 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [0, 'Toute la nuit']], so.dur)}
        <span class="muted small">${so.dur ? 'Le son s’arrête une fois l’enfant endormi.' : 'Toute la nuit : gardez un volume bas et la tablette éloignée du lit.'}</span>
      </div>
      <div class="card list">${toggle('sound.fade', so.fade, 'Fondu de fin', 'Le son baisse sur 3 minutes avant de s’arrêter')}</div>`;
    return parentLayout('p-sounds', 'Sons pour s’endormir', body);
  },
  unmount() { if (ctx.route !== 'p-sounds' && !ctx.night && !ctx.ritual) stopAmbience(true); },
};
ctx.actions['so-type'] = (b) => { ctx.s.sound.type = b.dataset.v; save(); if (ambiencePlaying()) startAmbience({ ...ctx.s.sound, dur: 1 }); render(); };
ctx.actions['so-vol'] = (b) => { const so = ctx.s.sound; so.vol = Math.max(0, Math.min(so.cap, so.vol + Number(b.dataset.d))); save(); setAmbienceVolume(so); render(); };
ctx.actions['so-dur'] = (b) => { ctx.s.sound.dur = Number(b.dataset.v); save(); render(); };
ctx.actions['so-test'] = () => { if (ambiencePlaying()) stopAmbience(); else startAmbience({ ...ctx.s.sound, dur: 1 }); setTimeout(render, 50); };

// ---------- Réveil ----------
ctx.actions['w-anim'] = (b) => { ctx.s.wake.anim = b.dataset.v; save(); render(); };
ctx.actions['w-off'] = (b) => { const w = ctx.s.wake; w.offAfter = Math.max(5, Math.min(60, w.offAfter + 5 * Number(b.dataset.d))); save(); render(); };

// ---------- Accès et sauvegarde ----------
ctx.screens['p-access'] = {
  render() {
    const a = ctx.s.access;
    const corners = [['hg', 'en haut à gauche'], ['hd', 'en haut à droite'], ['bg', 'en bas à gauche'], ['bd', 'en bas à droite']];
    const body = `<div class="grid2">
      <div class="card">
        <strong>Le geste des grands : appui long sur la lune</strong><span class="muted small">Depuis l’écran de l’enfant, il ouvre « Pour les grands » : passer au moment suivant, histoire suivante, lancer la nuit, espace parent.</span>
        <div class="corner-pick">${corners.map(([id, l]) => `<button type="button" class="cp corner-${id} ${a.corner === id ? 'sel' : ''}" aria-pressed="${a.corner === id}" aria-label="Coin ${l}" data-act="a-corner" data-v="${id}"></button>`).join('')}</div>
        <span class="label">Durée de l'appui</span>
        ${chips('a-hold', [[2, '2 s'], [3, '3 s'], [5, '5 s']], a.hold)}
      </div>
      <div class="col">
        <div class="card">
          <div class="card-row"><div><strong>Code parent à 4 chiffres</strong><span class="muted small">Facultatif, demandé après l'appui long</span></div>
            <button type="button" class="switch ${a.pin ? 'on' : ''}" role="switch" aria-checked="${!!a.pin}" aria-label="Code parent" data-act="a-pin"><span></span></button></div>
          ${a.pin ? '<button type="button" class="btn ghost sm" data-act="a-pin-change">Changer le code</button>' : ''}
        </div>
        <div class="card">
          <strong>Volume maximum des sons</strong>
          ${chips('a-cap', [[30, '30 %'], [40, '40 %'], [60, '60 %']], ctx.s.sound.cap)}
        </div>
        <div class="card">
          <strong>Garder l'enfant dans Lunoo</strong>
          <span class="small"><b>iPad :</b> Réglages › Accessibilité › Accès guidé, puis triple-clic sur le bouton latéral.</span>
          <span class="small"><b>Android :</b> Paramètres › Sécurité › Épinglage d'écran.</span>
        </div>
      </div>
      <div class="card dark span2">
        <div class="grow"><strong>Sauvegarde, sans compte</strong><span>Tout est enregistré sur cette tablette. Exportez un fichier pour garder les voix enregistrées si vous changez d'appareil.</span></div>
        <button type="button" class="btn primary" data-act="a-export">${icon(ICONS.download, 20)}Exporter</button>
        <button type="button" class="btn ghost-dark" data-act="a-import">${icon(ICONS.upload, 20)}Importer</button>
        <input type="file" id="import-backup" accept="application/json,.json" hidden>
      </div>
      <div class="card span2 upd">
        <div class="grow"><strong>Version ${APP_VERSION}</strong><span>${{ checking: 'Recherche d’une nouvelle version…', uptodate: 'Lunoo est à jour.', found: 'Nouvelle version trouvée : elle s’installe, l’écran va se recharger.', offline: 'Impossible de vérifier : la tablette est-elle connectée au wifi ?' }[updateState.status] || 'Lunoo cherche les mises à jour toute seule, toutes les heures, et les installe quand personne n’utilise la tablette (jamais la nuit ni pendant une histoire).'}</span></div>
        <button type="button" class="btn ghost" data-act="a-update" ${updateState.status === 'checking' ? 'disabled' : ''}>Chercher une mise à jour</button>
      </div>
      <div class="span2 muted small">Toutes les données restent sur l'appareil · <button type="button" class="link-btn small" data-act="a-reset">Tout effacer</button></div>
    </div>`;
    return parentLayout('p-access', 'Code et sauvegarde', body);
  },
  mount(el) {
    const f = el.querySelector('#import-backup');
    f.onchange = async () => {
      if (!f.files[0]) return;
      if (!(await confirmBox('Remplacer les réglages et les voix de cette tablette par ceux du fichier ?', 'Remplacer'))) return;
      try { ctx.s = await importBackup(f.files[0]); toast('Sauvegarde restaurée'); render(); }
      catch (e) { toast(e.message); }
    };
  },
};
ctx.actions['a-corner'] = (b) => { ctx.s.access.corner = b.dataset.v; save(); render(); };
ctx.actions['a-hold'] = (b) => { ctx.s.access.hold = Number(b.dataset.v); save(); render(); };
ctx.actions['a-cap'] = (b) => { const so = ctx.s.sound; so.cap = Number(b.dataset.v); so.vol = Math.min(so.vol, so.cap); save(); render(); };
ctx.actions['a-pin'] = async () => {
  if (ctx.s.access.pin) { ctx.s.access.pin = null; await save(); render(); }
  else go('pin', { mode: 'set' });
};
ctx.actions['a-pin-change'] = () => go('pin', { mode: 'set' });
ctx.actions['a-export'] = async () => {
  toast('Préparation de la sauvegarde…');
  const blob = await exportBackup(ctx.s);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lunoo-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
ctx.actions['a-import'] = () => document.getElementById('import-backup').click();
ctx.actions['a-reset'] = async () => {
  if (!(await confirmBox('Effacer tous les réglages et toutes les voix enregistrées de cette tablette ? C’est définitif.', 'Tout effacer'))) return;
  indexedDB.deleteDatabase('lunoo');
  location.reload();
};

// ---------- Horloge intelligente ----------
// Ce que l'enfant a validé aujourd'hui, avec l'heure. On peut annuler une validation.
function rewardsToday(s) {
  const today = daySlots(s, new Date()).filter((sl) => canDo(sl));
  if (!today.length) return '';
  const d = s.rewards.done[dayKey()] || {};
  return `<div class="card"><strong>Aujourd'hui</strong>
    <div class="mini-chips">${today.map((sl) => `<span class="mini-chip rw ${d[sl.id] ? 'ok' : ''}" style="background:${sl.info.bg}">${sl.info.label} ${sl.time} : ${d[sl.id] ? `★ fait à ${d[sl.id]} <button type="button" class="link-btn small" data-act="rw-undo" data-v="${esc(sl.id)}">annuler</button>` : 'pas encore'}</span>`).join('')}</div>
    <span class="muted small">Pas de points ni de classement : juste un bravo et une étoile sur la journée. Si ${childName()} appuie sans l’avoir fait, parlez-en simplement et annulez ici.</span></div>`;
}
ctx.actions['rw-undo'] = (b) => { const d = ctx.s.rewards.done[dayKey()]; if (d) delete d[b.dataset.v]; save(); render(); };

ctx.screens['p-clock'] = {
  render() {
    guideDone('clock');
    const s = ctx.s, ck = s.clock, sc = s.schedule;
    const ref = new Date(); while (ref.getDay() === 0 || ref.getDay() === 6) ref.setDate(ref.getDate() + 1);
    const slots = daySlots(s, ref); // on règle la journée type de la semaine
    const { cur } = currentSlot(s);
    const grip = (sl, name) => `<button type="button" class="drag-handle" data-drag aria-label="Déplacer « ${esc(name)} » (glisser, ou flèches haut et bas)">${icon(ICONS.grip, 22)}</button>`;
    const rows = slots.map((sl) => {
      const info = sl.info;
      const locked = sl.fixed === 'napend';
      let timeCtl;
      if (sl.fixed === 'wake') timeCtl = `<div class="pair"><button type="button" class="round sm" data-act="time" data-k="wakeWeek" data-d="-15" aria-label="Réveil plus tôt">−</button><span class="ck-time">${sc.wakeWeek}</span><button type="button" class="round sm" data-act="time" data-k="wakeWeek" data-d="15" aria-label="Réveil plus tard">+</button></div>`;
      else if (sl.fixed === 'nap') timeCtl = `<div class="pair"><button type="button" class="round sm" data-act="time" data-k="nap.start" data-d="-15" aria-label="Sieste plus tôt">−</button><span class="ck-time">${sc.nap.start}</span><button type="button" class="round sm" data-act="time" data-k="nap.start" data-d="15" aria-label="Sieste plus tard">+</button></div>`;
      else if (locked) timeCtl = `<div class="pair"><span class="ck-time">${sl.time}</span></div>`;
      else timeCtl = `<div class="pair"><button type="button" class="round sm" data-act="ck-time" data-id="${sl.id}" data-d="-15" aria-label="Plus tôt">−</button><span class="ck-time">${sl.time}</span><button type="button" class="round sm" data-act="ck-time" data-id="${sl.id}" data-d="15" aria-label="Plus tard">+</button></div>`;
      const label = sl.fixed === 'wake' ? `<button type="button" class="ck-name" data-act="ck-edit" data-id="wake"><strong>${esc(info.label)}</strong>${icon(ICONS.edit, 16)}</button><span class="muted small">Week-end : ${sc.wakeWeekend} · voir plus bas</span>`
        : sl.fixed === 'nap' ? `<button type="button" class="ck-name" data-act="ck-edit" data-id="nap"><strong>${esc(info.label)}</strong>${icon(ICONS.edit, 16)}</button><span class="muted small">${fmtDur(sc.nap.dur)} · voir plus bas</span>`
        : locked ? `<strong>Après la sieste : ${info.label}</strong><span class="muted small">Ajoutez un moment juste après la sieste pour changer</span>`
        : `<button type="button" class="ck-name" data-act="ck-edit" data-id="${esc(sl.id)}"><strong>${esc(info.label)}</strong>${icon(ICONS.edit, 16)}</button>
          <span class="muted small ck-say">${sl.must ? '<span class="ck-must">Obligatoire</span>' : ''}${esc(info.say)}</span>`;
      const name = sl.fixed === 'nap' ? 'Sieste' : info.label;
      return `<div class="ck-row ${sl.id === cur.id ? 'now' : ''}" data-row="${esc(sl.id)}">
        ${sl.fixed === 'wake' || locked ? '<span class="drag-handle off" aria-hidden="true"></span>' : grip(sl, name)}
        ${timeCtl}
        <span class="ck-ico" style="background:${info.bg};${info.dark ? 'color:#F5C451' : ''}">${icon(ICONS[info.icon] || ICONS.clock, 26)}</span>
        <div class="ck-label">${label}</div>
        ${sl.fixed ? '<span class="ck-del"></span>' : `<button type="button" class="icon-btn" data-act="ck-del" data-id="${sl.id}" aria-label="Supprimer ${esc(info.label)}">${icon(ICONS.trash, 18)}</button>`}
      </div>`;
    }).join('');
    const hasDodo = ck.slots.some((x) => x.type === 'dodo');
    const body = `
      ${ck.on ? '' : '<div class="warn-box">L’horloge est désactivée : l’écran de l’enfant affiche seulement son animal. Activez-la dans les options ci-dessous.</div>'}
      ${ck.on ? `
      <div class="split">
        <div class="col">
          <span class="muted small">${icon(ICONS.grip, 16)} Glissez un moment pour changer l’ordre : son heure s’adapte, ajustez ensuite avec − et +. Touchez son nom pour le personnaliser.</span>
          <div class="ck-list" data-reorder="day">${rows}</div>
          ${sc.wakeWeekend !== sc.wakeWeek ? `<span class="muted small">Le week-end, les moments du matin sont décalés avec le réveil (${sc.wakeWeekend}).</span>` : ''}
          <span class="label">Ajouter un moment</span>
          <div class="chips">${Object.entries(CLOCK_TYPES).filter(([id]) => id !== 'reveil' && id !== 'sieste' && id !== 'perso' && (id !== 'video' || ludoOn())).map(([id, t]) => `<button type="button" class="chip dashed" data-act="ck-add" data-v="${id}">${icon(ICONS[t.icon] || ICONS.clock, 18)}${t.label}</button>`).join('')}
            <button type="button" class="chip dashed strong" data-act="ck-add" data-v="perso">${icon(ICONS.plus, 18)}Autre : je crée le mien</button></div>
        </div>
        <div class="side-preview"><span class="label">En ce moment</span>
          <div class="preview sm" style="background:${cur.info.bg};${cur.info.dark ? 'color:#FBF6EE' : ''}">${animalSVG(cur.info.animal, { size: 140, asleep: !!cur.info.asleep })}<span class="preview-say">${esc(cur.info.say)}</span></div>
          ${hasDodo
            ? `<span class="muted small">Pendant « Dodo », l'écran montre que c'est l'heure de dormir et un bouton à maintenir lance la nuit (jamais toute seule). Réveil : (${sc.wakeWeek} en semaine, ${sc.wakeWeekend} le week-end). Si ${childName()} se lève avant, il voit que c'est encore l'heure de dormir.</span>`
            : '<div class="warn-box small">Ajoutez un moment « Dodo » : l’écran montrera que c’est l’heure de dormir, avec le bouton pour lancer la nuit.</div>'}
        </div>
      </div>` : ''}
      ${ck.on ? wakeNapBlock() : ''}
      <span class="label">Options de l’écran</span>
      <div class="card list">
        ${toggle('clock.on', ck.on, 'Horloge de la journée', `L’écran de ${childName()} montre le moment en cours : image, couleur et message changent tout seuls`)}
        ${toggle('clock.chime', ck.chime, 'Petit carillon à chaque changement', 'Un son très doux quand on passe au moment suivant')}
        ${toggle('clock.voice', ck.voice !== false, 'Annoncer chaque moment à voix haute', `« ${childName()}, c’est l’heure de manger ! » (jamais pendant le dodo ou la sieste). En touchant l’animal, ${childName()} réentend le message.`)}
        ${toggle('rewards.on', s.rewards.on, 'Bouton « C’est fait ! »', `${childName()} touche le bouton quand il a fini (s’habiller, manger, les dents…) : confettis et bravo à voix haute`)}
        ${s.rewards.on ? toggle('rewards.adult', s.rewards.adult, 'Vérifié par un adulte', 'Avant la fête, un adulte regarde puis garde le doigt appuyé 2 secondes') : ''}
      </div>
      ${s.rewards.on ? rewardsToday(s) : ''}`;
    return parentLayout('p-clock', 'La journée', body);
  },
};
// Réveil et sieste, sur le même écran que les moments.
function wakeNapBlock() {
  const w = ctx.s.wake, sc = ctx.s.schedule;
  const anims = [['soleil', 'Lever de soleil', 'Le soleil monte doucement, puis l’animal ouvre les yeux.'], ['etire', 'Il s’étire', 'L’animal bâille, s’étire et fait coucou.'], ['coucou', 'Petit coucou', 'Juste l’animal qui sourit, sans animation.']];
  const c = sleepCheck(ctx.s);
  return `<div class="grid2">
    <div class="card">
      <strong>${icon(ICONS.sun, 22)} Le réveil</strong>
      <div class="row-setting"><div class="row-text"><span class="row-title">Semaine</span></div><div class="pair"><button type="button" class="round sm" data-act="time" data-k="wakeWeek" data-d="-15" aria-label="Plus tôt">−</button><span class="ck-time">${sc.wakeWeek}</span><button type="button" class="round sm" data-act="time" data-k="wakeWeek" data-d="15" aria-label="Plus tard">+</button></div></div>
      <div class="row-setting"><div class="row-text"><span class="row-title">Week-end</span></div><div class="pair"><button type="button" class="round sm" data-act="time" data-k="wakeWeekend" data-d="-15" aria-label="Plus tôt">−</button><span class="ck-time">${sc.wakeWeekend}</span><button type="button" class="round sm" data-act="time" data-k="wakeWeekend" data-d="15" aria-label="Plus tard">+</button></div></div>
      <details><summary>Animation et options du réveil</summary>
        ${chips('w-anim', anims.map(([id, l]) => [id, l]), w.anim)}
        <span class="muted small">${anims.find((x) => x[0] === w.anim)[2]}</span>
        ${toggle('wake.soon', w.soon, 'Annonce « bientôt » 20 min avant', 'Le ciel s’éclaircit, mais l’animal dort encore')}
        <div class="row-setting"><div class="row-text"><span class="row-title">Revenir à la journée</span><span class="row-desc">${w.offAfter} min après le réveil</span></div>${stepper('w-off', w.offAfter + ' min', 'Délai')}</div>
      </details>
    </div>
    <div class="card">
      <div class="row-setting"><div class="row-text"><span class="row-title"><strong>${icon(ICONS.nuit, 22)} La sieste</strong></span></div>
        <button type="button" class="switch ${sc.nap.on ? 'on' : ''}" role="switch" aria-checked="${sc.nap.on}" aria-label="Sieste" data-act="nap-toggle"><span></span></button></div>
      ${sc.nap.on ? `<div class="row-setting"><div class="row-text"><span class="row-title">Début</span></div><div class="pair"><button type="button" class="round sm" data-act="time" data-k="nap.start" data-d="-15" aria-label="Plus tôt">−</button><span class="ck-time">${sc.nap.start}</span><button type="button" class="round sm" data-act="time" data-k="nap.start" data-d="15" aria-label="Plus tard">+</button></div></div>
      <div class="row-setting"><div class="row-text"><span class="row-title">Durée</span></div><div class="pair"><button type="button" class="round sm" data-act="nap-dur" data-d="-15" aria-label="Plus courte">−</button><span class="ck-time">${fmtDur(sc.nap.dur)}</span><button type="button" class="round sm" data-act="nap-dur" data-d="15" aria-label="Plus longue">+</button></div></div>`
        : '<span class="muted small">Pas de sieste. Activez-la si votre enfant en fait une.</span>'}
    </div>
  </div>
  <div class="check ${c.ok ? 'ok' : 'warn'}">${icon(c.ok ? ICONS.check : ICONS.sun, 24)}<div><strong>${fmtDur(c.night)} de nuit${c.nap ? ' + ' + fmtDur(c.nap) + ' de sieste' : ''} en semaine</strong><span>${c.noAge ? 'Indiquez l’âge dans Tablette › Enfant pour savoir si c’est adapté.' : `${c.ok ? 'Dans' : 'En dehors de'} la plage conseillée pour ${c.ageTxt} (${c.rangeTxt} par 24 h).`}</span></div></div>
  <p class="muted small">Le réveil est visuel et silencieux : il ne réveille pas l'enfant, il lui montre quand il peut se lever.</p>`;
}

ctx.actions['ck-time'] = (b) => {
  const sl = ctx.s.clock.slots.find((x) => x.id === b.dataset.id); if (!sl) return;
  sl.time = fromMin(toMin(sl.time) + Number(b.dataset.d)); save(); render();
};
ctx.actions['ck-del'] = (b) => { ctx.s.clock.slots = ctx.s.clock.slots.filter((x) => x.id !== b.dataset.id); save(); render(); };
ctx.actions['ck-add'] = async (b) => {
  const now = new Date();
  const m = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15;
  let sl = { id: uid(), type: b.dataset.v, time: fromMin(m) };
  if (sl.type === 'perso') { sl = await editMoment(sl, { isNew: true }); if (!sl) return; }
  ctx.s.clock.slots.push(sl);
  save(); render();
  toast(`« ${slotLabel(sl)} » ajouté à ${fromMin(m)} : glissez-le à sa place ou réglez l’heure avec − et +`);
};
const slotLabel = (sl) => (sl.label || (CLOCK_TYPES[sl.type] || CLOCK_TYPES.jeu).label);
const OVERRIDES = ['label', 'say', 'icon', 'animal', 'bg', 'done', 'next', 'must'];
ctx.actions['ck-edit'] = async (b) => {
  // Réveil et sieste : leurs personnalisations sont gardées à part (leurs heures se règlent plus bas).
  if (b.dataset.id === 'wake' || b.dataset.id === 'nap') {
    const id = b.dataset.id, ck = ctx.s.clock;
    ck.fixedEdit = ck.fixedEdit || {};
    const r = await editMoment({ ...(ck.fixedEdit[id] || {}), id, type: id === 'wake' ? 'reveil' : 'sieste' });
    if (!r || r === 'delete') return;
    const keep = {}; OVERRIDES.forEach((k) => { if (r[k] !== undefined) keep[k] = r[k]; });
    ck.fixedEdit[id] = keep;
    save(); render(); return;
  }
  const sl = ctx.s.clock.slots.find((x) => x.id === b.dataset.id); if (!sl) return;
  const r = await editMoment({ ...sl }, { canDelete: true });
  if (!r) return;
  if (r === 'delete') ctx.s.clock.slots = ctx.s.clock.slots.filter((x) => x !== sl);
  else { OVERRIDES.forEach((k) => delete sl[k]); Object.assign(sl, r); }
  save(); render();
};
// Glisser-déposer : on règle la journée type de la semaine.
const weekdayRef = () => { const ref = new Date(); while (ref.getDay() === 0 || ref.getDay() === 6) ref.setDate(ref.getDate() + 1); return ref; };
ctx.reorders = ctx.reorders || {};
ctx.reorders.day = (id, prev, next) => {
  const t = moveSlot(ctx.s, id, prev, next, weekdayRef());
  if (!t) return;
  save(); render();
  const sl = daySlots(ctx.s, weekdayRef()).find((x) => x.id === id);
  toast(`« ${sl ? sl.info.label : 'Moment'} » passe à ${t}. Ajustez avec − et + si besoin`);
};
