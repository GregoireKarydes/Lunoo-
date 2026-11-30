// Écoute d'une histoire dans l'espace parent : exactement comme l'enfant l'entendra
// (générique, ambiance, bruitages au bon moment, voix), avec seulement lecture / pause et le temps écoulé.
// Une seule écoute à la fois. Code lu aussi par Safari 12 : pas de ?. ni ??.
import { ctx } from './ctx.js';
import { ICONS } from './data.js';
import { icon } from './animal.js';
import { playStory } from './narrator.js';

let T = null; // { key, ctl, playing, loading, elapsed, page, total, timer, done }

const fmt = (sec) => { sec = Math.max(0, Math.floor(sec || 0)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };

function paint() {
  if (!T) return;
  const c = document.getElementById('tp-cur'), b = document.getElementById('tp-play'), p = document.getElementById('tp-page');
  if (c) c.textContent = fmt(T.elapsed);
  if (p) p.textContent = T.done ? 'Terminé' : (T.page ? `Page ${T.page} sur ${T.total}` : 'Générique');
  if (b) { b.innerHTML = icon(T.playing ? ICONS.pause : ICONS.play, 26); b.setAttribute('aria-label', T.playing ? 'Pause' : 'Lecture'); }
}

/** L'écoute en cours, si elle correspond à cette clé. */
export const trackOn = (key) => !!(T && T.key === key);

/**
 * Lance l'écoute. getItem() renvoie (une promesse de) l'histoire à jouer, au format de playable()
 * (avec getBlob(i) pour des pages en mémoire). onChange() est appelé quand il faut redessiner l'écran.
 */
export async function openTrack(key, getItem, onChange) {
  stopTrack();
  const me = T = { key, getItem, onChange, ctl: null, playing: false, loading: true, elapsed: 0, page: 0, total: 0, timer: null, done: false };
  if (onChange) onChange();
  try {
    const item = await getItem();
    if (T !== me) return;
    me.total = item.pageCount;
    me.loading = false; me.playing = true;
    me.timer = setInterval(() => { if (T === me && me.playing && !me.done) { me.elapsed += 0.25; paint(); } }, 250);
    if (onChange) onChange();
    me.ctl = await playStory(item, ctx.s, {
      onProgress: (f, page) => { if (T !== me) return; me.page = page || me.page; paint(); },
      onEnd: () => { if (T !== me) return; me.done = true; me.playing = false; paint(); if (onChange) onChange(); },
    });
    if (T !== me) me.ctl.stop();
  } catch (e) {
    if (T === me) stopTrack();
    if (onChange) onChange();
    throw e;
  }
}

export function stopTrack() {
  if (!T) return;
  clearInterval(T.timer);
  if (T.ctl) T.ctl.stop();
  T = null;
}

/** Barre du lecteur (sous l'histoire écoutée) : lecture / pause, temps écoulé, page. */
export function trackBar(key) {
  if (!trackOn(key)) return '';
  if (T.loading) return `<div class="tp"><span class="muted small">Préparation de l’écoute…</span></div>`;
  return `<div class="tp" role="group" aria-label="Lecteur">
    <button type="button" class="tp-play" id="tp-play" data-act="tp-toggle" aria-label="${T.playing ? 'Pause' : 'Lecture'}">${icon(T.playing ? ICONS.pause : ICONS.play, 26)}</button>
    <span class="tp-time" id="tp-cur">${fmt(T.elapsed)}</span>
    <span class="tp-page muted small" id="tp-page">${T.done ? 'Terminé' : (T.page ? `Page ${T.page} sur ${T.total}` : 'Générique')}</span>
  </div>`;
}

ctx.actions['tp-toggle'] = () => {
  if (!T || T.loading) return;
  if (T.done) { openTrack(T.key, T.getItem, T.onChange).catch(() => {}); return; } // terminé : on réécoute depuis le début
  if (!T.ctl) return;
  if (T.playing) { T.playing = false; T.ctl.pause(); } else { T.playing = true; T.ctl.resume(); }
  paint();
};
