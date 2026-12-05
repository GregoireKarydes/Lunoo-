// Histoires et voix : une histoire n'est jouable que si un proche l'a enregistrée.
// Une même histoire peut avoir plusieurs voix (Mamie, Papa…) : chacune est une « version ».
// Aucune voix de synthèse : sans enregistrement, l'histoire n'apparaît pas pour l'enfant.
import { audio } from './store.js';
import { decodeBlob, bufferPlayer, voiceElement } from './voice.js';
import { BUILTIN_STORIES, LEGACY_STORIES, storyPage, storyMinutes } from './data.js';
import { unlockAudio, startBed, stopBed, duckBed, jingle, outro, storyFx, preloadSounds, storySoundNames, bedCanUpgrade, setStoryVolume } from './sound.js';

// Clé d'une page enregistrée. La version 'v0' garde l'ancien format (voix enregistrées avant les versions).
export const recKey = (storyId, page, verId = 'v0') => (verId === 'v0' ? `rec:${storyId}:${page}` : `rec:${storyId}:${verId}:${page}`);
export const impKey = (storyId) => `imp:${storyId}`;
export const itemKey = (storyId, verId) => `${storyId}~${verId}`;

// ---------- Versions (voix) ----------

/** Anciennes données { storyId: { voice, pages } } -> { storyId: [ { id: 'v0', voice, pages } ] }. */
export function migrateVoices(s) {
  let changed = false;
  if (!s.voices) { s.voices = {}; changed = true; }
  const old = s.recordings || {};
  Object.keys(old).forEach((id) => {
    const r = old[id];
    if (r && !Array.isArray(r) && !s.voices[id]) { s.voices[id] = [{ id: 'v0', voice: r.voice || 'Famille', pages: r.pages || 0, date: r.date || '', from: r.from || '' }]; changed = true; }
  });
  if (Object.keys(old).length) { s.recordings = {}; changed = true; }
  if (s.playlists) { delete s.playlists; changed = true; }
  return changed;
}

export const versionsOf = (s, storyId) => (s.voices && s.voices[storyId]) || [];

/** Ajoute une version (les pages audio doivent être écrites ensuite avec recKey(storyId, k, id)). */
export function newVersion(s, storyId, data) {
  const v = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), voice: String(data.voice || 'Famille').trim(), pages: data.pages, date: data.date || new Date().toISOString(), from: data.from || '' };
  // Bruitages placés au mot près pendant l'enregistrement : { page: [ { fx, t } ] } (t en secondes dans la page).
  const marks = cleanMarks(data.marks);
  if (marks) v.marks = marks;
  s.voices = s.voices || {};
  s.voices[storyId] = versionsOf(s, storyId).concat([v]);
  return v;
}
/** Garde uniquement des repères de bruitage valides. */
export function cleanMarks(m) {
  if (!m || typeof m !== 'object') return null;
  const out = {};
  Object.keys(m).forEach((k) => {
    // Repères de bruitage { fx, t } et d'image { img, t } (histoires « Apprendre »).
    const l = (Array.isArray(m[k]) ? m[k] : []).filter((x) => x && isFinite(x.t) && x.t >= 0 && x.t < 900
        && ((typeof x.fx === 'string' && /^[a-z]{2,20}$/.test(x.fx)) || (x.img === +x.img && x.img >= 0 && x.img < 20)))
      .map((x) => (x.fx ? { fx: x.fx, t: Math.round(x.t * 100) / 100 } : { img: x.img, t: Math.round(x.t * 100) / 100 }));
    if (l.length && /^\d{1,3}$/.test(k)) out[k] = l.slice(0, 16);
  });
  return Object.keys(out).length ? out : null;
}
/** Version de la même personne déjà présente (pour proposer de la remplacer). */
export const sameVoice = (s, storyId, voice) => versionsOf(s, storyId).find((v) => v.voice.toLowerCase() === String(voice || '').trim().toLowerCase());

export async function removeVersion(s, storyId, verId) {
  const v = versionsOf(s, storyId).find((x) => x.id === verId);
  if (!v) return;
  for (let k = 0; k < (v.pages || 0); k++) await audio.del(recKey(storyId, k, verId));
  s.voices[storyId] = versionsOf(s, storyId).filter((x) => x.id !== verId);
  if (!s.voices[storyId].length) delete s.voices[storyId];
}

// ---------- Bibliothèque ----------

/** Toutes les histoires (avec ou sans voix), pour l'espace parent. */
export function library(s) {
  const child = s.child;
  const out = BUILTIN_STORIES.map((st) => ({
    id: st.id, kind: 'builtin', world: st.world || 'bois', title: storyPage(st.title, child), animal: st.animal, bg: st.bg, amb: st.amb || null,
    ambs: st.ambs || null, fx: st.fx || null, cards: st.cards || null, learn: !!st.learn, level: st.level || null, learns: st.learns || '',
    pages: st.pages, minutes: storyMinutes(st.pages), versions: versionsOf(s, st.id),
  }));
  // Voix enregistrées sur les anciens textes (avant la réécriture des histoires) : toujours jouables.
  Object.keys(s.voices || {}).forEach((id) => {
    const L = LEGACY_STORIES[id];
    if (!L || BUILTIN_STORIES.some((b) => b.id === id)) return;
    const vs = versionsOf(s, id);
    out.push({ id, kind: 'legacy', world: 'bois', title: L.title, animal: L.animal, bg: L.bg, amb: L.amb, ambs: null, fx: null, pages: Array((vs[0] && vs[0].pages) || 1).fill(''), minutes: null, versions: vs });
  });
  return out;
}

/**
 * Ce que l'enfant peut écouter : une entrée par voix (une histoire racontée par Mamie, la même par Papa…).
 * pool : 'sleep' (par défaut : histoires pour s'endormir), 'learn' (histoires « Apprendre ») ou 'all'.
 */
export function playable(s, pool = 'sleep') {
  const items = [];
  library(s).forEach((st) => st.versions.forEach((v) => items.push({
    key: itemKey(st.id, v.id), storyId: st.id, verId: v.id, kind: st.kind, world: st.world, title: st.title, animal: st.animal, bg: st.bg,
    amb: st.amb, ambs: st.ambs, fx: st.fx, cards: st.cards, learn: st.learn, level: st.level, learns: st.learns || '', marks: v.marks || null, minutes: st.minutes, pageCount: v.pages || st.pages.length, voice: v.voice,
  })));
  (s.customStories || []).forEach((c) => items.push({ key: c.id, storyId: c.id, verId: null, kind: 'import', title: c.title, animal: c.animal || 'hibou', bg: c.bg || '#ECE7DD', amb: null, ambs: null, fx: null, minutes: c.minutes || null, pageCount: 1, voice: c.voice || 'Famille' }));
  return pool === 'all' ? items : items.filter((x) => (pool === 'learn' ? !!x.learn : !x.learn));
}
export const findItem = (s, key) => playable(s, 'all').find((x) => x.key === key) || null;
/** Nombre d'histoires différentes qui ont au moins une voix. */
export const recordedStoryCount = (s, pool = 'sleep') => new Set(playable(s, pool).map((x) => x.storyId)).size;

/** Tirage au hasard : n entrées, en variant les histoires puis les voix. */
export function randomItems(s, n, pool = 'sleep') {
  const all = playable(s, pool);
  if (!all.length) return [];
  const byStory = {};
  all.forEach((x) => { (byStory[x.storyId] = byStory[x.storyId] || []).push(x); });
  const nStories = Object.keys(byStory).length;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const out = [];
  let bag = [];
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    if (!bag.length) bag = shuffle(Object.keys(byStory));
    const sid = bag.shift();
    // Jamais deux fois la même histoire d'affilée (s'il y a le choix).
    if (out.length && out[out.length - 1].storyId === sid && nStories > 1) { bag.push(sid); continue; }
    const vs = byStory[sid];
    out.push(vs[Math.floor(Math.random() * vs.length)]);
  }
  return out.map((x) => x.key);
}

/** Migre les voix et retire des derniers choix les histoires qui n'existent plus. Renvoie true si quelque chose a changé. */
export function cleanStoryRefs(s) {
  let changed = migrateVoices(s);
  const known = new Set(playable(s, 'all').map((x) => x.key));
  ['soir', 'sieste', 'free', 'learn', 'rescue'].forEach((k) => {
    const l = s.launch && s.launch[k];
    if (l && l.ids) { const ids = l.ids.filter((id) => known.has(id)); if (ids.length !== l.ids.length) { l.ids = ids; changed = true; } }
  });
  return changed;
}

// ---------- Lecture ----------

/** Les pages audio d'une version enregistrée. */
export async function versionBlobs(storyId, ver) {
  const out = [];
  for (let k = 0; k < (ver.pages || 0); k++) { const b = await audio.get(recKey(storyId, k, ver.id)); if (b) out.push(b); }
  return out;
}

/** L'ambiance en cours à la page i (la dernière qui a changé avant ou à cette page). */
export function bedAt(item, i) {
  let t = item.amb || null;
  Object.keys(item.ambs || {}).map(Number).sort((a, b) => a - b).forEach((k) => { if (k <= i) t = item.ambs[k]; });
  return t;
}

/**
 * Joue une histoire (une entrée de playable()). Renvoie un contrôleur { pause, resume, stop, paused }.
 * cb: { onProgress(fraction, page, total), onTime(fractionDeLaPage), onFx(nom), onEnd() }
 * Options de l'entrée (aperçu du studio) : getBlob(i) pour des pages en mémoire, from / to (pages), bare (sans générique).
 */
export async function playStory(item, settings, cb = {}) {
  // Tout de suite, pendant le toucher qui lance l'histoire : sinon un vieil iPad joue la voix sans ambiance ni bruitages.
  try { unlockAudio(); } catch (e) { /* rien */ }
  setStoryVolume(settings && settings.storyVol != null ? settings.storyVol : 1);
  let stopped = false, paused = false, current = null, url = null, clearMarks = null, curPage = item.from || 0;
  const ctl = {
    get paused() { return paused; },
    // En pause, l'ambiance s'arrête aussi ; elle repart avec la voix.
    pause() { paused = true; if (current) current.pause(); try { stopBed(0.6); } catch (e) { /* rien */ } },
    resume() {
      paused = false;
      if (item.kind !== 'import') { try { startBed(bedAt(item, curPage), settings.sound.cap, 0.8); duckBed(!!current); } catch (e) { /* rien */ } }
      if (current) { const p = current.play(); if (p && p.catch) p.catch(() => {}); }
    },
    stop() { stopped = true; stopBed(2); duckBed(false); if (clearMarks) clearMarks(); if (current) { if (current.stop) current.stop(); else current.pause(); } if (url) URL.revokeObjectURL(url); },
  };
  const cap = settings.sound.cap;
  const fire = (name) => { let d = 0; try { d = storyFx(name, cap); } catch (e) { d = 0; } if (d && cb.onFx) cb.onFx(name); return d; };
  const wait = (sec) => new Promise((r) => setTimeout(r, sec * 1000));
  // Joue une page de voix ; les bruitages placés au mot près partent au bon moment (même après une pause).
  // Par Web Audio (débloqué au toucher, joue ensuite tout seul) ; un élément <audio> seulement en secours.
  // pre : décodage déjà lancé pendant la page précédente (pas de trou entre deux pages sur un vieil iPad).
  const playBlob = (blob, marks, page, autoCards, pre) => new Promise((resolve) => {
    let timers = [], tick = null; const fired = {};
    let spread = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; clearInterval(tick); tick = null; };
    clearMarks = clear;
    const arm = (a) => {
      clear();
      // Images sans repère placé par le conteur : elles défilent régulièrement pendant la page.
      if (autoCards > 1 && !spread && a.duration) {
        spread = true; marks = (marks || []).slice();
        for (let c = 1; c < autoCards; c++) marks.push({ img: c, t: (a.duration * c) / autoCards });
      }
      (marks || []).forEach((m, k) => {
        if (fired[k]) return;
        const dt = (m.t - a.currentTime) * 1000;
        if (dt < -400) { fired[k] = true; return; }
        timers.push(setTimeout(() => {
          if (stopped || fired[k] || a.paused) return;
          fired[k] = true;
          if (m.img != null) { if (cb.onCard) cb.onCard(page, m.img); } else fire(m.fx);
        }, Math.max(0, dt)));
      });
      if (cb.onTime) tick = setInterval(() => { if (a.duration) cb.onTime(a.currentTime / a.duration); }, 250);
    };
    const done = () => { clear(); resolve(); };
    const viaElement = () => {
      // Secours : format que Web Audio ne sait pas lire ici.
      if (stopped) return done();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      const a = voiceElement();
      a.onplaying = null; a.onended = null; a.onerror = null; a.onpause = null;
      a.src = url;
      current = a;
      a.onplaying = () => arm(a); a.onpause = clear; a.onseeked = () => { if (!a.paused) arm(a); };
      a.onended = done; a.onerror = done;
      // Refusé (rare) : on attend un peu avant de passer, plutôt que de sauter toute l'histoire d'un coup.
      a.play().catch(() => setTimeout(done, 800));
    };
    (pre || decodeBlob(blob)).then((buf) => {
      if (!buf) return viaElement();
      if (stopped) return done();
      const pl = bufferPlayer(buf, done);
      pl.onplay = () => arm(pl); pl.onpause = clear;
      current = pl;
      if (!paused) pl.play();
    }, viaElement);
  });

  // Générique, bruitages et ambiance font partie de l'histoire : toujours là (sauf pour un son importé).
  const dressed = item.kind !== 'import';
  const intro = dressed && !item.bare;
  const from = item.from || 0;
  const to = Math.min(item.pageCount, item.to != null ? item.to : item.pageCount);

  (async () => {
    // Les vrais sons (s'il y en a) sont chargés avant de commencer, sans jamais faire attendre longtemps.
    if (dressed) { try { await preloadSounds(storySoundNames(item), 3000); } catch (e) { /* sons générés */ } }
    if (stopped) return;
    if (dressed) {
      const t0 = bedAt(item, from);
      try { duckBed(false); startBed(t0, cap); } catch (e) { /* son indisponible */ }
      // Le vrai son d'ambiance n'était pas encore prêt (vieil iPad lent à le décoder) : dès qu'il l'est, on passe
      // du son fabriqué au vrai, en fondu, au lieu de garder une ambiance faible ou absente toute l'histoire.
      preloadSounds(storySoundNames(item), 30000).then(() => {
        if (!stopped && !paused && bedAt(item, curPage) === t0 && bedCanUpgrade(t0)) { try { startBed(t0, cap, 2.5); } catch (e) { /* rien */ } }
      });
    }
    // Générique Lunoo : l'enfant reconnaît qu'une histoire commence.
    if (intro) { let d = 0; try { d = jingle(cap); } catch (e) { d = 0; } await wait(Math.max(0, d - 1)); }
    if (stopped) return;
    if (item.kind === 'import') {
      const blob = await audio.get(impKey(item.storyId));
      if (blob && !stopped) { cb.onProgress && cb.onProgress(0, 1, 1); await playBlob(blob); }
    } else {
      const total = item.pageCount;
      // Page suivante lue et décodée pendant que la page en cours joue.
      const getB = (k) => Promise.resolve(item.getBlob ? item.getBlob(k) : audio.get(recKey(item.storyId, k, item.verId)));
      const prep = (k) => { const bp = getB(k); return { k, blob: bp, buf: bp.then((b) => (b ? decodeBlob(b) : null)).catch(() => null) }; };
      let pre = null;
      for (let i = from; i < to && !stopped; i++) {
        curPage = i;
        while (paused && !stopped) await wait(0.3); // en pause entre deux pages : on attend
        if (stopped) break;
        cb.onProgress && cb.onProgress(i / total, i + 1, total);
        // Changement de décor sonore au fil de l'histoire (la forêt, puis le lac…).
        if (dressed && i > from && item.ambs && item.ambs[i]) { try { startBed(item.ambs[i], cap); } catch (e) { /* rien */ } }
        const marks = dressed && item.marks && item.marks[i] && item.marks[i].length ? item.marks[i] : null;
        const hasFx = !!(marks && marks.some((m) => m.fx)), hasImg = !!(marks && marks.some((m) => m.img != null));
        // Histoire « Apprendre » : la première image de la page s'affiche tout de suite.
        const nCards = item.cards && item.cards[i] ? item.cards[i].length : 0;
        if (nCards && cb.onCard) cb.onCard(i, 0);
        // Sans repère placé par le conteur : le bruitage ouvre la page, puis la voix démarre pendant qu'il s'éteint.
        const fxName = dressed && !hasFx && item.fx && item.fx[i];
        if (fxName) { const d = fire(fxName); if (d) await wait(d * 0.7); }
        if (stopped) break;
        const p = pre && pre.k === i ? pre : prep(i);
        const blob = await p.blob;
        if (stopped) break;
        if (i + 1 < to) pre = prep(i + 1);
        // L'ambiance reste basse d'une page à l'autre (sinon elle remonte puis retombe : on entend comme une coupure) ;
        // elle ne remonte qu'à la fin de l'histoire.
        if (blob) { if (dressed) duckBed(true); await playBlob(blob, marks, i, hasImg ? 0 : nCards, p.buf); current = null; }
        while (paused && !stopped) await wait(0.3);
        if (!stopped && i < to - 1) await wait(0.6);
      }
    }
    if (dressed) duckBed(false);
    if (!stopped && intro && to >= item.pageCount) {
      stopBed(6);
      let d = 0;
      try { d = outro(cap); } catch (e) { d = 0; }
      cb.onProgress && cb.onProgress(1, 0, 0);
      await wait(d);
    }
    if (!stopped) { stopBed(intro ? 4 : 2.5); cb.onProgress && cb.onProgress(1, 0, 0); cb.onEnd && cb.onEnd(); }
  })();
  return ctl;
}
