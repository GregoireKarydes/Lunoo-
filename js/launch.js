// Lancer la nuit (ou la sieste) : une question à la fois, dans une petite fenêtre,
// par-dessus l'écran de l'enfant ou l'espace parent. Les choix sont gardés pour la fois suivante :
// dès la deuxième fois, un seul écran « Comme d'habitude ? » suffit.
import { ctx, esc, go, save, launchNight, launchStories, fmtDur } from './ctx.js';
import { ICONS, SOUNDS, storyLength, WORLDS, WORLD_ORDER, sleepAnimal } from './data.js';
import { animalSVG, icon } from './animal.js';
import { arrowCount, nextCount } from './ui.js';
import { playable, recordedStoryCount } from './narrator.js';
import { learnsLine } from './voix.js';
import { startAmbience, stopAmbience, ambiencePlaying, setAmbienceVolume } from './sound.js';

const LIGHTS = [['off', 'Écran noir', 'Rien ne brille'], ['faible', 'Veilleuse très faible', 'Juste une lueur'], ['on', 'Veilleuse allumée', 'Une douce lumière']];
const DURS = [[10, '10 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [0, 'Toute la nuit']];

let W = null;   // état de l'assistant
let el = null;  // fenêtre affichée

const name = () => esc(ctx.s.child.name || 'l’enfant');
const dodo = () => (W.type === 'sieste' ? 'la sieste' : 'la nuit');
// Compte à rebours avant la première histoire (le temps de s'allonger) : un toucher passe à la valeur suivante.
const CD_STEPS = [0, 10, 20, 30, 60];
const cdTxt = () => { const v = Number(ctx.s.countdown) || 0; return v ? `Compte à rebours de ${v >= 60 ? '1 min' : v + ' s'} avant l’histoire, pour s’allonger` : 'Pas de compte à rebours avant l’histoire'; };
const isFree = () => W.type === 'free' || W.type === 'learn' || W.type === 'rescue';
// Secours de la nuit : « au hasard » peut aussi être sans limite (jusqu'à ce qu'un parent arrête).
const infOk = () => W.mode === 'child' || W.type === 'rescue';
// Histoires proposées : « Apprendre » pour le moment Apprendre, sinon celles pour s'endormir.
const pool = () => (W && W.type === 'learn' ? 'learn' : 'sleep');
const COUNTS = [1, 2, 3, 4, 5];

/**
 * Ouvre l'assistant de lancement.
 * type : 'soir' | 'sieste' (histoires puis la nuit) ou 'free' (histoires seules, puis retour à l'accueil).
 */
export function openLaunch(type = 'soir') {
  type = ['sieste', 'free', 'learn', 'rescue'].includes(type) ? type : 'soir';
  const saved = (ctx.s.launch && ctx.s.launch[type]) || {};
  const known = new Set(playable(ctx.s, 'all').map((x) => x.key));
  const rescue = type === 'rescue';
  W = { type, mode: saved.mode || (rescue ? 'random' : 'child'), count: saved.count == null ? (type === 'sieste' ? 1 : (rescue ? 0 : 2)) : saved.count, ids: (saved.ids || []).filter((id) => known.has(id)), hist: [], edit: false, voice: 'all', len: 'all', world: 'all', withLearn: false };
  if (W.mode === 'pick' && !W.ids.length) W.mode = 'child';
  { const lk = new Set(playable(ctx.s, 'learn').map((x) => x.key)); W.withLearn = type !== 'learn' && W.ids.some((k) => lk.has(k)); }
  if (isFree() && W.mode === 'none') W.mode = 'child';
  if (W.mode === 'random' && !W.count && type !== 'rescue') W.count = 2;
  W.step = saved.done ? 'recap' : 'stories';
  if (!el) {
    el = document.createElement('div');
    el.className = 'modal-wrap wizard-wrap';
    el.addEventListener('click', onClick);
    document.body.appendChild(el);
  }
  draw();
}

function close() {
  if (ambiencePlaying() && !ctx.night) stopAmbience(true);
  if (el) el.remove();
  el = null; W = null;
}

function persist(done = false) {
  ctx.s.launch = ctx.s.launch || {};
  const prev = ctx.s.launch[W.type] || {};
  ctx.s.launch[W.type] = { mode: W.mode, ids: [...W.ids], count: W.count, done: done || !!prev.done };
  save();
}

// Étape suivante (ou retour au récapitulatif quand on modifie un seul choix).
function to(step) {
  if (ambiencePlaying() && !ctx.night) stopAmbience(true);
  W.hist.push(W.step);
  W.step = step;
  draw();
}
function after(step) { to(W.edit || isFree() ? 'recap' : step); }

const countLabel = (n) => (n ? `${n} histoire${n > 1 ? 's' : ''}` : 'sans limite');
function storiesTxt() {
  if (!playable(ctx.s, pool()).length) return 'Pas encore d’histoire enregistrée';
  if (W.mode === 'child') return `${name()} choisit ${W.count ? countLabel(W.count) : 'ses histoires, sans limite'}`;
  if (W.mode === 'random') return W.count ? `${countLabel(W.count)} au hasard` : 'Au hasard, sans limite (jusqu’à ce que vous arrêtiez)';
  if (W.mode === 'none' || !W.ids.length) return 'Sans histoire';
  const st = playable(ctx.s, 'all');
  const min = W.ids.reduce((t, id) => t + ((st.find((x) => x.key === id) || {}).minutes || 0), 0);
  return `${W.ids.length} histoire${W.ids.length > 1 ? 's' : ''} choisie${W.ids.length > 1 ? 's' : ''}${min ? ` · environ ${min} min` : ''}`;
}
function soundTxt() {
  const so = ctx.s.sound;
  if (so.type === 'aucun') return 'Silence';
  return `${SOUNDS[so.type].label} · ${so.dur ? so.dur + ' min' : 'toute la nuit'}`;
}
const lightTxt = () => (LIGHTS.find((l) => l[0] === ctx.s.night.mode) || LIGHTS[0])[1];

function tile(attrs, inner, sel = false, cls = '') {
  return `<button type="button" class="wz-tile ${cls} ${sel ? 'sel' : ''}" aria-pressed="${sel}" ${attrs}>${inner}</button>`;
}

// Avertissement quand il n'y a pas assez d'histoires enregistrées pour ce qui est demandé.
function stockWarning() {
  const nStories = recordedStoryCount(ctx.s, pool()), nItems = playable(ctx.s, pool()).length;
  if (W.mode === 'random' && W.count > nStories) {
    return `<p class="wz-warn">${icon(ICONS.histoire, 18)}Seulement ${nStories} histoire${nStories > 1 ? 's ont' : ' a'} une voix pour l’instant : certaines risquent de passer plusieurs fois.</p>`;
  }
  if (W.mode === 'child' && W.count && W.count > nItems) {
    return `<p class="wz-warn">${icon(ICONS.histoire, 18)}Il n’y a que ${nItems} histoire${nItems > 1 ? 's' : ''} avec une voix : ${name()} ne pourra pas en choisir ${W.count}.</p>`;
  }
  return '';
}

function noStories() {
  return `<div class="wz-empty">${animalSVG(sleepAnimal(ctx.s), { size: 90, asleep: true })}
    <strong>Aucune histoire n’a encore de voix</strong>
    <span>Dans Lunoo, les histoires sont racontées par la famille. Demandez à un proche d’en enregistrer une : il lui suffit d’un téléphone.</span>
    <button type="button" class="btn primary" data-w="ask-proche">${icon(ICONS.famille, 20)}Demander à un proche</button>
  </div>`;
}

// Pied des étapes « combien » et « lesquelles » : soit on règle le son et la lumière, soit on lance tout de suite
// avec les mêmes réglages que la dernière fois (pour aller plus vite au lit).
function fastFoot(nextAct, disabled) {
  const prev = !isFree() && ctx.s.launch && ctx.s.launch[W.type] && ctx.s.launch[W.type].done;
  if (isFree() || !prev) return `<button type="button" class="btn primary" data-w="${nextAct}" ${disabled ? 'disabled' : ''}>${isFree() ? 'Suivant' : 'Suivant'}</button>`;
  return `<div class="fast-foot">
    <button type="button" class="btn ghost" data-w="${nextAct}" ${disabled ? 'disabled' : ''}>Changer son et lumière</button>
    <button type="button" class="btn primary" data-w="go-fast" data-next="${nextAct}" ${disabled ? 'disabled' : ''}>${icon(ICONS.nuit, 22)}Comme la dernière ${W.type === 'sieste' ? 'sieste' : 'nuit'}</button>
    <span class="muted small fast-sum">${soundTxt()} · ${lightTxt()}</span>
  </div>`;
}

function body() {
  const s = ctx.s;
  const items = playable(s, pool());
  switch (W.step) {
    case 'stories': return {
      q: W.type === 'rescue' ? 'Des histoires pour se rendormir' : (isFree() ? 'Qui choisit les histoires ?' : 'Des histoires avant de dormir ?'),
      html: !items.length ? `${noStories()}${isFree() ? '' : `<div class="wz-grid g1">${tile('data-w="mode" data-v="none"', `${icon(ICONS.nuit, 34)}<strong>Pas d’histoire ce soir</strong><span>${dodo()} tout de suite</span>`, false)}</div>`}`
        : `<div class="wz-grid ${isFree() ? 'g3' : 'g4'}">
        ${tile('data-w="mode" data-v="child"', `${icon(ICONS.histoire, 40)}<strong>${name()} choisit</strong><span>sur la tablette, en touchant les images</span>`, W.mode === 'child')}
        ${tile('data-w="mode" data-v="pick"', `${icon(ICONS.list, 40)}<strong>Je choisis</strong><span>maintenant, dans l’ordre</span>`, W.mode === 'pick')}
        ${tile('data-w="mode" data-v="random"', `${icon(ICONS.star, 40)}<strong>Au hasard</strong><span>Lunoo varie les histoires et les voix</span>`, W.mode === 'random')}
        ${isFree() ? '' : tile('data-w="mode" data-v="none"', `${icon(ICONS.nuit, 40)}<strong>Pas d’histoire</strong><span>${dodo()} tout de suite</span>`, W.mode === 'none')}
      </div>`,
    };
    case 'count': {
      const child = W.mode === 'child';
      return {
        q: child ? `Combien d’histoires pour ${name()} ?` : 'Combien d’histoires au hasard ?',
        sub: child ? `${name()} les choisit sur l’écran en touchant les images. Tout en haut : « sans limite ».` : `Parmi les ${recordedStoryCount(s, pool())} histoires qui ont une voix.${W.type === 'rescue' ? ' Tout en haut : « sans limite », jusqu’à ce que vous arrêtiez.' : ''}`,
        html: `${arrowCount((d) => `data-w="count-step" data-v="${d}"`, W.count, infOk(), true)}${stockWarning()}`,
        foot: fastFoot('count-ok'),
      };
    }
    case 'pick': {
      // Le soir, les histoires « Apprendre » sont cachées : on peut les afficher, avec un avertissement.
      const learnAvail = W.type !== 'learn' && playable(s, 'learn').length > 0;
      const items = W.type !== 'learn' && W.withLearn ? playable(s, 'all') : playable(s, pool());
      const vOf = (x) => x.voice;
      const voices = {};
      items.forEach((x) => { voices[vOf(x)] = (voices[vOf(x)] || 0) + 1; });
      let list = items.filter((x) => W.voice === 'all' || vOf(x) === W.voice);
      if (W.len !== 'all') list = list.filter((x) => x.minutes && storyLength(x.minutes).id === W.len);
      if (W.world !== 'all') list = list.filter((x) => x.world === W.world);
      const worlds = WORLD_ORDER.filter((w) => items.some((x) => x.world === w));
      list = list.slice().sort((a, b) => WORLD_ORDER.indexOf(a.world) - WORLD_ORDER.indexOf(b.world));
      const total = W.ids.reduce((t, id) => t + ((playable(s, 'all').find((x) => x.key === id) || {}).minutes || 0), 0);
      const chip = (w, v, label) => `<button type="button" class="chip ${W[w] === v ? 'sel' : ''}" aria-pressed="${W[w] === v}" data-w="f-${w}" data-v="${esc(v)}">${label}</button>`;
      return {
        q: 'Quelles histoires ?',
        sub: 'Touchez-les dans l’ordre de lecture.',
        html: `<div class="wz-filters">
            ${Object.keys(voices).length ? `<div class="wz-frow"><span class="label">Qui raconte ?</span><div class="chips">
              ${chip('voice', 'all', `Toutes (${items.length})`)}
              ${Object.keys(voices).sort().map((v) => chip('voice', v, `${icon(ICONS.coeur, 14)}${esc(v)} (${voices[v]})`)).join('')}
            </div></div>` : ''}
            ${worlds.length ? `<div class="wz-frow"><span class="label">Où ?</span><div class="chips">
              ${chip('world', 'all', 'Partout')}${worlds.map((w) => chip('world', w, `<span class="chip-ico">${animalSVG(WORLDS[w].animal, { size: 26 })}</span>${WORLDS[w].short}`)).join('')}
            </div></div>` : ''}
            ${learnAvail ? `<div class="wz-frow"><span class="label">Apprendre</span><div class="chips">
              <button type="button" class="chip ${W.withLearn ? 'sel' : ''}" aria-pressed="${W.withLearn}" data-w="learn-toggle">${icon(ICONS.star, 14)}${W.withLearn ? 'Affichées' : 'Afficher les histoires pour apprendre'}</button>
            </div></div>${W.withLearn ? '<div class="warn-box small">Les histoires « Apprendre » sont interactives et stimulantes : elles conviennent mieux à la journée qu’au coucher.</div>' : ''}` : ''}
            <div class="wz-frow"><span class="label">Durée</span><div class="chips">
              ${chip('len', 'all', 'Toutes')}${chip('len', 'courte', 'Courtes')}${chip('len', 'moyenne', 'Moyennes')}${chip('len', 'longue', 'Longues')}
            </div></div>
          </div>
          ${list.length ? `<div class="wz-stories">${list.map((x) => { const i = W.ids.indexOf(x.key); return `
            <button type="button" class="wz-story ${i >= 0 ? 'sel' : ''}" aria-pressed="${i >= 0}" data-w="story" data-v="${esc(x.key)}">
              <span class="thumb sm" style="background:${x.bg}">${animalSVG(x.animal || 'hibou', { size: 64 })}${i >= 0 ? `<span class="order">${i + 1}</span>` : ''}</span>
              <span class="wz-st"><strong>${esc(x.title)}</strong>${learnsLine(x)}
                <span>${x.minutes ? `${icon(ICONS.clock, 14)} ${x.minutes} min · ${storyLength(x.minutes).label.toLowerCase()}` : 'Durée inconnue'}</span>
                <span class="wz-voice fam">${icon(ICONS.coeur, 14)} ${esc(x.voice)}</span></span>
            </button>`; }).join('')}</div>` : '<p class="muted center">Aucune histoire avec ces filtres.</p>'}`,
        foot: `<div class="wz-total">${W.ids.length ? `<strong>${W.ids.length} histoire${W.ids.length > 1 ? 's' : ''}</strong> · environ <strong>${total} min</strong> au total <button type="button" class="link-btn small" data-w="clear">tout retirer</button>` : '<span class="muted">Aucune histoire choisie</span>'}</div>
          ${fastFoot('pick-ok', !W.ids.length)}`,
      };
    }
    case 'sound': {
      const so = s.sound, playing = ambiencePlaying() && !ctx.night;
      const keys = ['aucun', ...Object.keys(SOUNDS).filter((k) => k !== 'aucun' && !SOUNDS[k].story)];
      return {
        q: `Un son pour ${dodo()} ?`,
        sub: 'Il démarre après les histoires. Touchez un son, puis « Écouter » pour l’essayer.',
        html: `<div class="wz-grid g5">${keys.map((k) => tile(`data-w="snd" data-v="${k}"`,
            `${icon(k === 'aucun' ? ICONS.close : (SOUNDS[k].music ? ICONS.music : ICONS.sound), 26)}<strong>${SOUNDS[k].label}</strong>${playing && W.preview === k ? '<span class="wz-onair">♪ en écoute</span>' : ''}`,
            so.type === k, 'xs')).join('')}</div>
          ${so.type === 'aucun' ? '<p class="muted center">Pas de son : la nuit sera silencieuse.</p>' : `
          <div class="wz-vol">
            <span class="label">Volume</span>
            <button type="button" class="round" data-w="vol" data-v="-5" aria-label="Moins fort">−</button>
            <div class="vol-track"><div class="vol-fill" style="width:${so.vol}%"></div><span class="vol-cap" style="left:${so.cap}%"></span></div>
            <button type="button" class="round" data-w="vol" data-v="5" aria-label="Plus fort">+</button>
            <strong class="wz-volv">${so.vol} %</strong>
            <button type="button" class="btn ${playing ? 'primary' : 'ghost'} wz-listen" data-w="listen" data-v="${so.type}">${icon(playing ? ICONS.close : ICONS.sound, 20)}${playing ? 'Arrêter' : 'Écouter'}</button>
          </div>
          <p class="muted small center">Maximum ${so.cap} % pour protéger ses oreilles. Posez la tablette loin du lit.</p>`}`,
        foot: `<button type="button" class="btn primary" data-w="snd-ok">Suivant</button>`,
      };
    }
    case 'dur': return {
      q: 'Le son dure combien de temps ?',
      html: `<div class="wz-grid g3">${DURS.map(([v, l]) => tile(`data-w="dur" data-v="${v}"`, `<strong>${l}</strong>${v ? '<span>puis silence</span>' : '<span>jusqu’au réveil</span>'}`, s.sound.dur === v)).join('')}</div>`,
    };
    case 'light': return {
      q: 'Et la lumière ?',
      html: `<div class="wz-grid g3">${LIGHTS.map(([v, l, d]) => tile(`data-w="light" data-v="${v}"`, `<span class="wz-light l-${v}"></span><strong>${l}</strong><span>${d}</span>`, s.night.mode === v)).join('')}</div>`,
    };
    default: { // recap
      const wake = W.type === 'sieste' ? `Réveil dans ${fmtDur(s.schedule.nap.dur)}` : `Réveil à ${s.schedule.wakeWeek}`;
      const first = !(ctx.s.launch && ctx.s.launch[W.type] && ctx.s.launch[W.type].done);
      const goLabel = isFree() ? 'Lancer les histoires' : (W.type === 'sieste' ? 'Lancer la sieste' : 'Lancer la nuit');
      return {
        q: first ? 'C’est prêt !' : 'Comme d’habitude ?',
        sub: 'Touchez une ligne pour la changer.',
        html: `<div class="wz-recap">
          <button type="button" class="wz-line" data-w="edit" data-v="stories">${icon(ICONS.histoire, 26)}<span>${storiesTxt()}</span>${icon(ICONS.next, 20)}</button>
          ${['soir', 'sieste', 'rescue'].includes(W.type) && W.mode !== 'none' ? `<button type="button" class="wz-line" data-w="cd-cycle">${icon(ICONS.clock, 26)}<span>${cdTxt()}</span><span class="wz-cycle">Changer</span></button>` : ''}
          ${isFree() ? '' : `<button type="button" class="wz-line" data-w="edit" data-v="sound">${icon(ICONS.sound, 26)}<span>${soundTxt()}</span>${icon(ICONS.next, 20)}</button>
          <button type="button" class="wz-line" data-w="edit" data-v="light">${icon(ICONS.nuit, 26)}<span>${lightTxt()}</span>${icon(ICONS.next, 20)}</button>
          <div class="wz-line static">${icon(ICONS.sun, 26)}<span>${wake}</span></div>`}
        </div>${['child', 'random'].includes(W.mode) && playable(s, pool()).length ? stockWarning() : ''}`,
        foot: `<button type="button" class="btn primary xl wz-go" data-w="go" ${isFree() && !playable(s, pool()).length ? 'disabled' : ''}>${icon(isFree() ? ICONS.play : ICONS.nuit, 26)}${goLabel}</button>`,
      };
    }
  }
}

const FLOW = ['stories', 'sound', 'light', 'recap'];
function draw() {
  if (!el || !W) return;
  // Même étape : on garde la position dans la liste (choisir une histoire ne doit pas remonter en haut).
  const prevBody = el.querySelector('.wz-body');
  const keep = prevBody && W.lastStep === W.step ? prevBody.scrollTop : 0;
  W.lastStep = W.step;
  const b = body();
  const pos = Math.max(0, FLOW.indexOf({ count: 'stories', pick: 'stories', dur: 'sound' }[W.step] || W.step));
  const showDots = W.step !== 'recap' && !W.edit && !isFree();
  el.innerHTML = `<div class="modal wizard" role="dialog" aria-modal="true" aria-labelledby="wz-q">
    <div class="wz-head">
      ${W.hist.length ? `<button type="button" class="link-btn" data-w="back">${icon(ICONS.back)}Retour</button>` : '<span></span>'}
      ${showDots ? `<div class="progress">${[0, 1, 2].map((i) => `<span class="${i <= pos ? 'done' : ''}"></span>`).join('')}</div>` : '<span></span>'}
      <button type="button" class="icon-btn" data-w="close" aria-label="Fermer">${icon(ICONS.close, 22)}</button>
    </div>
    <h2 id="wz-q" class="wz-q">${b.q}</h2>
    ${b.sub ? `<p class="muted wz-sub">${b.sub}</p>` : ''}
    <div class="wz-body">${b.html}</div>
    ${b.foot ? `<div class="wz-foot">${b.foot}</div>` : ''}
  </div>`;
  if (keep) { const nb = el.querySelector('.wz-body'); if (nb) nb.scrollTop = keep; }
}

function launchNow() {
  persist(true);
  const type = W.type, plan = { mode: W.mode, ids: [...W.ids], count: W.count };
  close();
  if (type === 'free' || type === 'learn' || type === 'rescue') launchStories(plan, type); else launchNight(type, plan);
}

function onClick(e) {
  if (e.target === el) return close(); // toucher à côté ferme
  const b = e.target.closest('[data-w]');
  if (!b || b.disabled || !W) return;
  const v = b.dataset.v, s = ctx.s;
  switch (b.dataset.w) {
    case 'close': return close();
    case 'back': {
      if (ambiencePlaying() && !ctx.night) stopAmbience(true);
      W.step = W.hist.pop() || 'stories';
      if (W.step === 'recap') W.edit = false;
      return draw();
    }
    case 'edit': W.edit = true; W.hist.push('recap'); W.step = v; return draw();
    case 'mode':
      W.mode = v;
      if (v === 'pick') return to('pick');
      if (v === 'random' && !W.count && W.type !== 'rescue') W.count = 2;
      if (v === 'child' || v === 'random') return to('count');
      persist();
      return after('sound');
    case 'count': W.count = Number(v); return draw();
    case 'count-step': W.count = nextCount(W.count, Number(v), infOk()); return draw();
    case 'go-fast': return launchNow();
    case 'count-ok': persist(); return after('sound');
    case 'story': {
      const i = W.ids.indexOf(v);
      if (i >= 0) W.ids.splice(i, 1); else if (W.ids.length < 10) W.ids.push(v);
      return draw();
    }
    case 'pick-ok': persist(); return after('sound');
    case 'f-voice': W.voice = v; return draw();
    case 'learn-toggle': W.withLearn = !W.withLearn; if (!W.withLearn) { const sl = new Set(playable(ctx.s, 'sleep').map((x) => x.key)); W.ids = W.ids.filter((k) => sl.has(k)); } return draw();
    case 'f-len': W.len = v; return draw();
    case 'f-world': W.world = v; return draw();
    case 'clear': W.ids = []; return draw();
    case 'ask-proche': close(); return go('p-voix', { invite: 1 });
    case 'listen':
      if (ambiencePlaying() && !ctx.night) { stopAmbience(); W.preview = null; }
      else { W.preview = v; startAmbience({ ...s.sound, type: v, dur: 1 }); }
      return draw();
    case 'snd':
      s.sound.type = v; save();
      if (v === 'aucun') { if (ambiencePlaying() && !ctx.night) stopAmbience(); W.preview = null; }
      else if (ambiencePlaying() && !ctx.night) { W.preview = v; startAmbience({ ...s.sound, type: v, dur: 1 }); }
      return draw();
    case 'vol': {
      const so = s.sound;
      so.vol = Math.max(5, Math.min(so.cap, so.vol + Number(v))); save();
      setAmbienceVolume(so);
      return draw();
    }
    case 'snd-ok': return s.sound.type === 'aucun' ? after('light') : to('dur');
    case 'dur': s.sound.dur = Number(v); save(); return after('light');
    case 'light': s.night.mode = v; save(); W.edit = false; return to('recap');
    case 'go': return launchNow();
    case 'cd-cycle': { const i = CD_STEPS.indexOf(Number(s.countdown) || 0); s.countdown = CD_STEPS[(i + 1) % CD_STEPS.length]; save(); return draw(); }
  }
}
