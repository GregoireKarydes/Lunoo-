// État partagé de l'appli, navigation, moteur du rituel et de la nuit.
import { kv, saveSettings } from './store.js';
import { startAmbience, stopAmbience, setBedMuted } from './sound.js';
import { MOMENTS } from './data.js';
import { playable, randomItems } from './narrator.js';

export const ctx = {
  s: null,            // réglages (persistés)
  route: 'home',
  params: {},
  ritual: null,       // rituel en cours (en mémoire)
  night: null,        // nuit / sieste en cours (persistée)
  screens: {},        // écrans enregistrés : { render(p), mount(el, p), unmount() }
  actions: {},        // actions des boutons [data-act] : fn(bouton, événement)
  current: null,
  root: null,
  remote: null,       // mode enregistreur (lien « voix d'un proche » ouvert sur un téléphone)
};

export const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = () => Math.random().toString(36).slice(2, 10);

export async function save() { if (!ctx.remote) await saveSettings(ctx.s); } // rien n'est gardé en mode enregistreur

export function go(route, params = {}) {
  ctx.route = route;
  ctx.params = params;
  render();
}

// Zones qui défilent : on garde leur position quand on redessine le même écran (toucher un bouton ne doit pas
// remonter en haut de la page).
const SCROLLERS = ['.pmain', '.story-grid', '.tour-body', '.inv-list', '.wz-body', '.rv-body'];
let lastKey = null;
export function render() {
  const scr = ctx.screens[ctx.route] || ctx.screens.home;
  // Même écran (et même étape du tutoriel) : on garde la position de défilement.
  const key = ctx.route + (ctx.route === 'tour' ? ':' + (ctx.params.i || 0) : '');
  const same = key === lastKey;
  lastKey = key;
  const saved = same ? { win: window.pageYOffset || 0, root: ctx.root.scrollTop, els: SCROLLERS.map((sel) => { const e = ctx.root.querySelector(sel); return e ? e.scrollTop : 0; }) } : null;
  if (ctx.current && ctx.current.unmount) ctx.current.unmount();
  ctx.current = scr;
  ctx.root.innerHTML = scr.render(ctx.params);
  if (saved) {
    ctx.root.scrollTop = saved.root;
    SCROLLERS.forEach((sel, i) => { const e = ctx.root.querySelector(sel); if (e && saved.els[i]) e.scrollTop = saved.els[i]; });
    window.scrollTo(0, saved.win);
  } else {
    ctx.root.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  if (scr.mount) scr.mount(ctx.root, ctx.params);
  const focus = !saved && ctx.root.querySelector('[autofocus]');
  if (focus) focus.focus();
}

// ---------- Heures ----------

export const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const fromMin = (m) => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return `${h}:${String(mm).padStart(2, '0')}`; };
export const pad = (hhmm) => { const [h, m] = hhmm.split(':'); return `${String(h).padStart(2, '0')}:${m}`; };
export const fmtDur = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`; };

export function sleepRange(age) {
  if (age <= 2) return [11 * 60, 14 * 60, '1 à 2 ans', '11 à 14 h'];
  if (age <= 5) return [10 * 60, 13 * 60, '3 à 5 ans', '10 à 13 h'];
  return [9 * 60, 12 * 60, '6 à 12 ans', '9 à 12 h'];
}

// Heure d'endormissement estimée = moment « Dodo » de la journée (+ ~15 min d'histoires).
export function estimatedBedtime(s) {
  const d = (s.clock.slots || []).find((x) => x.type === 'dodo');
  return toMin(d ? d.time : '20:00') + 15;
}

export function sleepCheck(s) {
  const bed = estimatedBedtime(s);
  const night = (toMin(s.schedule.wakeWeek) - bed + 1440) % 1440;
  const nap = s.schedule.nap.on ? s.schedule.nap.dur : 0;
  const total = night + nap;
  if (!s.child.age) return { bed, night, nap, total, ok: true, noAge: true };
  const [lo, hi, ageTxt, rangeTxt] = sleepRange(s.child.age);
  return { bed, night, nap, total, ok: total >= lo && total <= hi, ageTxt, rangeTxt };
}

// ---------- Écran toujours allumé, jour et nuit ----------
// 1) Wake Lock (Chrome, Safari 16.4 et plus). 2) Sinon (vieux iPad), la méthode de NoSleep.js : une petite vidéo
// avec une piste son silencieuse, lue en boucle hors de la page. Elle doit démarrer pendant un vrai toucher
// (pas un événement recréé par legacy.js), et elle avance sans cesse pour qu'iOS la considère comme active.
let wakeLock = null;
let awakeVideo = null;
export const awakeState = { method: 'aucune' };

function videoFallback(gesture) {
  if (!awakeVideo) {
    awakeVideo = document.createElement('video');
    awakeVideo.setAttribute('title', 'Lunoo');
    awakeVideo.setAttribute('playsinline', '');
    awakeVideo.setAttribute('webkit-playsinline', '');
    awakeVideo.preload = 'auto';
    awakeVideo.src = 'assets/awake.mp4';
    awakeVideo.loop = true;
    awakeVideo.addEventListener('timeupdate', () => { if (awakeVideo.currentTime > 0.5) awakeVideo.currentTime = Math.random() * 0.4; });
    awakeVideo.addEventListener('pause', () => { awakeState.method = 'aucune'; });
  }
  if (gesture && awakeVideo.muted) { awakeVideo.muted = false; awakeVideo.pause(); } // un vrai toucher : on repasse au son (silencieux), plus efficace
  if (!awakeVideo.paused) return;
  const ok = () => { awakeState.method = 'vidéo'; };
  const p = awakeVideo.play();
  if (p && p.then) {
    p.then(ok, () => {
      // Hors d'un toucher, iOS refuse une vidéo avec du son : on la relance sans son en attendant le prochain toucher.
      awakeVideo.muted = true;
      const q = awakeVideo.play(); if (q && q.then) q.then(ok, () => {});
    });
  } else ok();
}

/** Garde l'écran allumé. gesture = appelé pendant un vrai toucher de l'utilisateur. */
export async function keepAwake(gesture) {
  if (wakeLock) return;
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      awakeState.method = 'wakelock';
      wakeLock.addEventListener('release', () => { wakeLock = null; awakeState.method = 'aucune'; });
      if (awakeVideo) awakeVideo.pause();
      return;
    }
  } catch (e) { /* refusé : on passe à la vidéo */ }
  videoFallback(gesture);
}

// ---------- Rituel ----------

export function startRitual(type) {
  const steps = ctx.s.rituals[type].filter((x) => x.on).map((x) => ({ ...x }));
  ctx.ritual = { type, steps, idx: -1, chosen: [], ambience: false };
  keepAwake();
  nextStep();
}

/**
 * Les histoires d'un lancement, selon le plan { mode, ids, count } :
 * child = l'enfant choisit (count histoires, 0 = sans limite) ; pick = histoires choisies par le parent ;
 * random = count histoires au hasard (histoires et voix variées) ; none = pas d'histoire.
 * kind : 'soir' | 'sieste' (puis la nuit) ou 'free' (histoires seules, puis retour à l'accueil).
 */
function startStories(kind, plan) {
  // kind 'learn' : seulement les histoires « Apprendre » (en journée). Sinon : les histoires pour s'endormir.
  // Le parent peut choisir lui-même des histoires « Apprendre » le soir (mode « Je choisis »).
  // kind 'rescue' : secours de la nuit (histoires pour s'endormir, puis retour à la veilleuse).
  const pool = kind === 'learn' ? 'learn' : 'sleep';
  const free = kind === 'free' || kind === 'learn' || kind === 'rescue';
  const items = playable(ctx.s, plan && plan.mode === 'pick' ? 'all' : pool);
  const done = () => (free ? freeDone() : enterNight(kind));
  if (!plan || plan.mode === 'none' || !items.length) return done();
  let ids = [];
  if (plan.mode === 'child') return go('pick', { max: plan.count || 0, free, pool });
  // Au hasard « sans limite » (secours de la nuit) : les histoires s'enchaînent jusqu'à ce qu'un parent arrête.
  const endless = plan.mode === 'random' && !plan.count;
  if (plan.mode === 'random') ids = randomItems(ctx.s, endless ? 3 : plan.count, pool);
  else { const known = new Set(items.map((x) => x.key)); ids = (plan.ids || []).filter((k) => known.has(k)); }
  if (!ids.length) return done();
  if (free) ctx.free = { chosen: ids, endless, pool, rescue: kind === 'rescue' }; else ctx.ritual.chosen = ids;
  go('player', { i: 0 });
}

/** Lancé par un parent : histoires (selon le plan), puis la nuit ou la sieste. */
export async function launchNight(type, plan) {
  if (ctx.s.guide && !ctx.s.guide.night) { ctx.s.guide.night = true; save(); }
  if (ctx.night) { ctx.night = null; await kv.del('night'); } // une nuit lancée toute seule par l'horloge
  if (ctx.s.clock && ctx.s.clock.override) { delete ctx.s.clock.override; save(); }
  ctx.nightOffUntil = null; await kv.del('nightOffUntil');
  setBedMuted(false);
  ctx.ritual = { type, steps: [{ id: 'histoire', on: true, dur: 0 }, { id: 'nuit', on: true, dur: 0 }], idx: 0, chosen: [], ambience: false };
  keepAwake();
  stopAmbience(true); // le son de la nuit viendra après les histoires
  startStories(type, plan);
}

/** Histoires seules (moment « Histoire » de la journée, ou depuis l'espace parent), sans lancer la nuit. */
export function launchStories(plan, kind = 'free') {
  setBedMuted(false);
  ctx.ritual = null;
  ctx.free = { chosen: [], rescue: kind === 'rescue' };
  if (ctx.night) stopAmbience(true); // secours de la nuit : le son de la nuit reprendra après
  startStories(['learn', 'rescue'].includes(kind) ? kind : 'free', plan);
}

/**
 * Fin des histoires seules (ou des vidéos) : retour à l'accueil, ou à la veilleuse si c'est la nuit
 * (secours d'un enfant réveillé trop tôt) : le son de la nuit repart pour aider à se rendormir.
 */
export function freeDone() {
  ctx.free = null;
  if (ctx.night) {
    if (nightPhase() === 'wake') return go('wake');
    startAmbience(ctx.s.sound);
    return go('night');
  }
  go('home');
}

export function nextStep() {
  const r = ctx.ritual;
  if (!r) return go('home');
  r.idx += 1;
  const step = r.steps[r.idx];
  if (!step) return enterNight(r.type);
  // Le son de la nuit (pluie, bruit blanc…) ne démarre qu'après les histoires : enterNight s'en charge.
  if (step.id === 'histoire') return startStories(r.type, (ctx.s.launch && ctx.s.launch[r.type]) || { mode: 'child', count: 2 });
  if (step.id === 'nuit') return enterNight(r.type);
  go('moment', { id: step.id, dur: step.dur });
}

export function momentInfo(id) { return MOMENTS[id] || MOMENTS.calme; }

// ---------- Nuit et sieste ----------

export function nextWake(s) {
  const now = new Date();
  const d = new Date(now);
  for (let i = 0; i < 2; i++) {
    const day = d.getDay();
    const hhmm = (day === 0 || day === 6) ? s.schedule.wakeWeekend : s.schedule.wakeWeek;
    const [h, m] = hhmm.split(':').map(Number);
    const t = new Date(d); t.setHours(h, m, 0, 0);
    if (t > now) return t.getTime();
    d.setDate(d.getDate() + 1);
  }
  return now.getTime() + 10 * 3600e3;
}

export async function enterNight(type, opts = {}) {
  const s = ctx.s;
  if (!opts.quiet && (!ctx.ritual || !ctx.ritual.ambience)) startAmbience(s.sound);
  const wakeAt = type === 'sieste' ? Date.now() + s.schedule.nap.dur * 60000 : nextWake(s);
  ctx.night = { type, wakeAt, startedAt: opts.startedAt || Date.now(), auto: !!opts.quiet };
  ctx.ritual = null;
  await kv.set('night', ctx.night);
  keepAwake();
  go('night');
}

// Quand un parent arrête la nuit à la main, l'horloge ne la relance pas avant le prochain réveil.
export async function endNight(toHome = true, byParent = false) {
  if (byParent && ctx.night) {
    ctx.nightOffUntil = ctx.night.wakeAt;
    await kv.set('nightOffUntil', ctx.nightOffUntil);
  }
  ctx.night = null;
  stopAmbience(false, 2);
  await kv.del('night');
  if (toHome) go('home');
}

export function nightPhase() {
  const n = ctx.night;
  if (!n) return null;
  const now = Date.now();
  if (now >= n.wakeAt) return 'wake';
  if (ctx.s.wake.soon && now >= n.wakeAt - 20 * 60000) return 'soon';
  return 'night';
}
