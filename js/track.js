// Lecteur « comme un lecteur MP3 » pour écouter une histoire enregistrée (pages audio mises bout à bout) :
// lecture / pause, ±15 s, barre de temps qu'on peut faire glisser, temps écoulé / durée totale.
// Une seule écoute à la fois. Code lu aussi par Safari 12 : pas de ?. ni ??.
import { ctx } from './ctx.js';
import { ICONS } from './data.js';
import { icon } from './animal.js';
import { decodeBlob, blobDuration, bufferPlayer } from './voice.js';

let T = null; // { key, blobs, durs, total, i, a (lecteur de la page), off, seq, done, playing, timer, onEnd, loading }

const fmt = (sec) => { sec = Math.max(0, Math.round(sec || 0)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };

// Lecture par Web Audio (voir voice.js) : un vieil iPad refuse un élément <audio> lancé après un chargement.
const start = (i) => { let t = 0; for (let k = 0; k < i; k++) t += T.durs[k]; return t; };
const pos = () => (T ? start(T.i) + (T.a ? T.a.currentTime : (T.off || 0)) : 0);

function loadPage(i, offset, autoplay) {
  if (!T) return;
  if (T.a) T.a.stop();
  T.a = null; T.i = i; T.off = offset || 0;
  const key = T.key, n = ++T.seq;
  decodeBlob(T.blobs[i]).then((buf) => {
    if (!T || T.key !== key || T.seq !== n) return;
    const a = bufferPlayer(buf, () => {
      if (!T || T.a !== a) return;
      if (T.i + 1 < T.blobs.length) loadPage(T.i + 1, 0, true);
      else { T.playing = false; T.done = true; paint(); const cb = T.onEnd; if (cb) cb(); }
    });
    T.a = a;
    if (autoplay && T.playing) a.play(T.off); else a.seek(T.off);
  }, () => {
    // Page illisible : on passe à la suivante.
    if (!T || T.key !== key || T.seq !== n) return;
    if (T.i + 1 < T.blobs.length) loadPage(T.i + 1, 0, autoplay);
    else { T.playing = false; paint(); }
  });
}

function seek(t) {
  if (!T) return;
  t = Math.max(0, Math.min(T.total - 0.1, t));
  let i = 0;
  while (i < T.blobs.length - 1 && t >= start(i + 1)) i++;
  const off = t - start(i);
  T.done = false;
  if (i === T.i && T.a) T.a.seek(off);
  else loadPage(i, off, T.playing);
  paint();
}

// Met à jour l'affichage sans tout redessiner.
function paint() {
  if (!T) return;
  const p = pos();
  const r = document.getElementById('tp-range'), c = document.getElementById('tp-cur'), b = document.getElementById('tp-play');
  if (r && !T.dragging) { r.max = String(Math.round(T.total * 10)); r.value = String(Math.round(p * 10)); r.style.setProperty('--pct', (T.total ? p / T.total * 100 : 0) + '%'); }
  if (c) c.textContent = fmt(p);
  if (b) { b.innerHTML = icon(T.playing ? ICONS.pause : ICONS.play, 26); b.setAttribute('aria-label', T.playing ? 'Pause' : 'Lecture'); }
}

/** L'écoute en cours, si elle correspond à cette clé. */
export const trackOn = (key) => !!(T && T.key === key);

/**
 * Lance l'écoute. getBlobs() renvoie (une promesse de) la liste des pages audio.
 * onChange() est appelé quand il faut redessiner l'écran (début, fin).
 */
export async function openTrack(key, getBlobs, onChange) {
  stopTrack();
  T = { key, loading: true, blobs: [], durs: [], total: 0, i: 0, a: null, off: 0, seq: 0, done: false, playing: false, onEnd: null, dragging: false };
  if (onChange) onChange();
  try {
    const blobs = await getBlobs();
    if (!T || T.key !== key) return;
    if (!blobs.length) throw new Error('Enregistrement introuvable');
    T.blobs = blobs;
    const durs = [];
    for (let k = 0; k < blobs.length; k++) { durs.push(await blobDuration(blobs[k])); if (!T || T.key !== key) return; }
    T.durs = durs;
    if (!T || T.key !== key) return;
    T.total = T.durs.reduce((x, y) => x + y, 0);
    T.loading = false;
    T.playing = true;
    T.onEnd = () => { if (onChange) onChange(); };
    T.timer = setInterval(paint, 250);
    loadPage(0, 0, true);
    if (onChange) onChange();
  } catch (e) {
    stopTrack();
    if (onChange) onChange();
    throw e;
  }
}

export function stopTrack() {
  if (!T) return;
  clearInterval(T.timer);
  if (T.a) T.a.stop();
  T = null;
}

/** Barre du lecteur (à placer sous l'histoire écoutée). */
export function trackBar(key) {
  if (!trackOn(key)) return '';
  if (T.loading) return `<div class="tp"><span class="muted small">Préparation de l’écoute…</span></div>`;
  const p = pos();
  return `<div class="tp" role="group" aria-label="Lecteur">
    <button type="button" class="tp-btn" data-act="tp-skip" data-d="-15" aria-label="Reculer de 15 secondes">−15</button>
    <button type="button" class="tp-play" id="tp-play" data-act="tp-toggle" aria-label="${T.playing ? 'Pause' : 'Lecture'}">${icon(T.playing ? ICONS.pause : ICONS.play, 26)}</button>
    <button type="button" class="tp-btn" data-act="tp-skip" data-d="15" aria-label="Avancer de 15 secondes">+15</button>
    <span class="tp-time" id="tp-cur">${fmt(p)}</span>
    <input type="range" class="tp-range" id="tp-range" min="0" max="${Math.round(T.total * 10)}" value="${Math.round(p * 10)}" step="1" aria-label="Position dans l’histoire" style="--pct:${T.total ? p / T.total * 100 : 0}%">
    <span class="tp-time">${fmt(T.total)}</span>
  </div>`;
}

ctx.actions['tp-toggle'] = () => {
  if (!T || T.loading) return;
  if (T.playing) { T.playing = false; if (T.a) T.a.pause(); }
  else {
    T.playing = true;
    if (T.done) { T.done = false; loadPage(0, 0, true); } else if (T.a) T.a.play(); // sinon : la page en cours de chargement démarrera seule
  }
  paint();
};
ctx.actions['tp-skip'] = (b) => { if (T && !T.loading) seek(pos() + Number(b.dataset.d)); };

// La barre de temps : on la fait glisser, la lecture reprend à l'endroit choisi.
document.addEventListener('input', (e) => {
  if (!T || !e.target || e.target.id !== 'tp-range') return;
  T.dragging = true;
  const v = Number(e.target.value) / 10;
  e.target.style.setProperty('--pct', (T.total ? v / T.total * 100 : 0) + '%');
  const c = document.getElementById('tp-cur'); if (c) c.textContent = fmt(v);
});
document.addEventListener('change', (e) => {
  if (!T || !e.target || e.target.id !== 'tp-range') return;
  T.dragging = false;
  seek(Number(e.target.value) / 10);
});
