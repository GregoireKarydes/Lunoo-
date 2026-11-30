// Lecteur « comme un lecteur MP3 » pour écouter une histoire enregistrée (pages audio mises bout à bout) :
// lecture / pause, ±15 s, barre de temps qu'on peut faire glisser, temps écoulé / durée totale.
// Une seule écoute à la fois. Code lu aussi par Safari 12 : pas de ?. ni ??.
import { ctx } from './ctx.js';
import { ICONS } from './data.js';
import { icon } from './animal.js';
import { audioContext } from './sound.js';

let T = null; // { key, durs, total, i, a, url, playing, timer, onEnd, loading }

const fmt = (sec) => { sec = Math.max(0, Math.round(sec || 0)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };

// Durée d'un fichier audio. Les enregistrements WebM de Chrome n'annoncent pas leur durée : on les décode.
function blobDuration(blob) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio();
    a.preload = 'metadata';
    const done = (d) => { URL.revokeObjectURL(url); resolve(d); };
    const decode = () => {
      new Response(blob).arrayBuffer().then((buf) => {
        audioContext().decodeAudioData(buf, (b) => done(b.duration), () => done(0));
      }).catch(() => done(0));
    };
    a.onloadedmetadata = () => { if (isFinite(a.duration) && a.duration > 0) done(a.duration); else decode(); };
    a.onerror = decode;
    a.src = url;
  });
}

const start = (i) => { let t = 0; for (let k = 0; k < i; k++) t += T.durs[k]; return t; };
const pos = () => (T ? start(T.i) + (T.a ? T.a.currentTime || 0 : 0) : 0);

function loadPage(i, offset, autoplay) {
  if (!T) return;
  if (T.a) { T.a.onended = null; T.a.pause(); }
  if (T.url) URL.revokeObjectURL(T.url);
  T.i = i;
  T.url = URL.createObjectURL(T.blobs[i]);
  const a = new Audio(T.url);
  T.a = a;
  a.onloadedmetadata = () => { if (offset > 0) { try { a.currentTime = Math.min(offset, (T.durs[i] || offset) - 0.05); } catch (e) { /* rien */ } } };
  a.onended = () => {
    if (!T || T.a !== a) return;
    if (T.i + 1 < T.blobs.length) loadPage(T.i + 1, 0, true);
    else { T.playing = false; paint(); const cb = T.onEnd; if (cb) cb(); }
  };
  if (autoplay) a.play().catch(() => { T.playing = false; paint(); });
}

function seek(t) {
  if (!T) return;
  t = Math.max(0, Math.min(T.total - 0.1, t));
  let i = 0;
  while (i < T.blobs.length - 1 && t >= start(i + 1)) i++;
  const off = t - start(i);
  if (i === T.i && T.a && T.a.readyState > 0) { try { T.a.currentTime = off; } catch (e) { loadPage(i, off, T.playing); } }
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
  T = { key, loading: true, blobs: [], durs: [], total: 0, i: 0, a: null, url: null, playing: false, onEnd: null, dragging: false };
  if (onChange) onChange();
  try {
    const blobs = await getBlobs();
    if (!T || T.key !== key) return;
    if (!blobs.length) throw new Error('Enregistrement introuvable');
    T.blobs = blobs;
    T.durs = await Promise.all(blobs.map(blobDuration));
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
  if (T.a) { T.a.onended = null; T.a.pause(); }
  if (T.url) URL.revokeObjectURL(T.url);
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
    if (!T.a || (T.i === T.blobs.length - 1 && T.a.ended)) loadPage(0, 0, true); else T.a.play().catch(() => {});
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
