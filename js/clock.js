// Horloge intelligente : quel créneau de la journée est en cours ?
import { slotInfo } from './data.js';

const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
const dayStamp = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- Étapes obligatoires ----------
// Un moment marqué « obligatoire » (sl.must) doit être validé avant que l'écran passe aux suivants :
// bouton « C'est fait ! », « Étape suivante », ou un grand qui passe à la suite. Exemple : bain, puis habits,
// puis repas : « Manger » n'apparaît pas tant que le bain et les habits ne sont pas faits.
// Le moment de dormir (dodo, sieste) n'est jamais bloqué.
function stepOk(s, sl, k) {
  if (!sl.must) return true;
  const c = s.clock.cleared;
  if (c && c.day === k && c.ids.indexOf(sl.id) >= 0) return true;
  const r = s.rewards && s.rewards.done && s.rewards.done[k];
  return !!(r && r[sl.id]);
}
/** Valide une étape obligatoire pour aujourd'hui. */
export function clearStep(s, id, now = new Date()) {
  const k = dayStamp(now);
  if (!s.clock.cleared || s.clock.cleared.day !== k) s.clock.cleared = { day: k, ids: [] };
  if (s.clock.cleared.ids.indexOf(id) < 0) s.clock.cleared.ids.push(id);
}
/** Annule la validation (le parent a annulé « C'est fait ! »). */
export function unclearStep(s, id, now = new Date()) {
  const c = s.clock.cleared;
  if (c && c.day === dayStamp(now)) c.ids = c.ids.filter((x) => x !== id);
}

/** Créneaux d'une journée donnée, triés : réveil (selon semaine / week-end), sieste, et ceux du parent. */
export function daySlots(s, date = new Date()) {
  const wake = isWeekend(date) ? s.schedule.wakeWeekend : s.schedule.wakeWeek;
  // Le réveil et la sieste sont réglés ailleurs (heures), mais on peut aussi les personnaliser (animal, boutons…).
  const fx = (s.clock && s.clock.fixedEdit) || {};
  const list = [{ ...(fx.wake || {}), id: 'wake', type: 'reveil', time: wake, fixed: 'wake' }];
  if (s.schedule.nap.on) list.push({ ...(fx.nap || {}), id: 'nap', type: 'sieste', time: s.schedule.nap.start, fixed: 'nap' });
  // Le week-end, si le réveil est plus tard, les moments du matin sont décalés d'autant.
  const delta = toMin(wake) - toMin(s.schedule.wakeWeek);
  const fmt = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
  for (const sl of s.clock.slots) {
    let m = toMin(sl.time);
    if (delta && m < 12 * 60 && sl.type !== 'dodo') m += delta;
    // Rien avant le réveil : la nuit dure jusqu'à l'heure du réveil.
    if (m <= toMin(wake) && sl.type !== 'dodo') continue;
    list.push({ ...sl, time: fmt(m) });
  }
  // Après la sieste, retour au jeu par défaut si rien n'est prévu juste après.
  if (s.schedule.nap.on) {
    const end = toMin(s.schedule.nap.start) + s.schedule.nap.dur;
    const after = list.filter((x) => toMin(x.time) > toMin(s.schedule.nap.start) && toMin(x.time) <= end + 5);
    if (!after.length) {
      const h = Math.floor(end / 60) % 24, m = end % 60;
      list.push({ id: 'napend', type: 'jeu', time: `${h}:${String(m).padStart(2, '0')}`, fixed: 'napend' });
    }
  }
  return list
    .map((x) => ({ ...x, min: toMin(x.time), info: slotInfo(x) }))
    .sort((a, b) => a.min - b.min);
}

/**
 * Créneau en cours à l'instant `now`.
 * Avant le premier créneau du jour (ex. 5 h du matin), on est encore dans le dernier créneau de la veille (dodo).
 */
export function currentSlot(s, now = new Date()) {
  const today = daySlots(s, now);
  const t = now.getHours() * 60 + now.getMinutes();
  let idx = -1;
  for (let i = 0; i < today.length; i++) if (today[i].min <= t) idx = i;
  let cur, start, next, nextStart;
  if (idx === -1) {
    const yest = new Date(now); yest.setDate(now.getDate() - 1);
    const y = daySlots(s, yest);
    cur = y[y.length - 1];
    start = cur.min - 1440;
    next = today[0]; nextStart = today[0].min;
  } else {
    cur = today[idx];
    start = cur.min;
    if (idx + 1 < today.length) { next = today[idx + 1]; nextStart = next.min; }
    else {
      const tom = new Date(now); tom.setDate(now.getDate() + 1);
      next = daySlots(s, tom)[0]; nextStart = next.min + 1440;
    }
  }
  // Un parent a choisi un autre moment (« passer au moment suivant ») : il reste affiché
  // jusqu'au prochain changement prévu, une heure au plus.
  const ov = s.clock && s.clock.override;
  if (ov && now.getTime() < ov.until) {
    const oi = today.findIndex((x) => x.id === ov.id);
    if (oi >= 0) {
      const nx = today[oi + 1] || next;
      const p = Math.max(0, Math.min(1, (now.getTime() - ov.at) / Math.max(1, ov.until - ov.at)));
      return { cur: today[oi], next: nx, today, idx: oi, progress: p, minutesLeft: Math.round((ov.until - now.getTime()) / 60000), override: true };
    }
  }
  // Étapes obligatoires : on reste sur la première non validée ; après une étape validée, on peut aussi être
  // passé en avance à la suivante (reach), sans attendre son heure.
  if (idx >= 0) {
    const k = dayStamp(now);
    const reach = s.clock.reach && s.clock.reach.day === k ? today.findIndex((x) => x.id === s.clock.reach.id) : -1;
    let ci = Math.max(idx, reach);
    if (!today[ci].info.asleep) for (let j = 0; j < ci; j++) if (!stepOk(s, today[j], k)) { ci = j; break; }
    if (ci !== idx) {
      const c = today[ci];
      let nx = today[ci + 1];
      if (!nx) { const tom = new Date(now); tom.setDate(now.getDate() + 1); nx = daySlots(s, tom)[0]; }
      return { cur: c, next: nx, today, idx: ci, progress: ci < idx ? 1 : 0, minutesLeft: Math.max(5, (ci + 1 < today.length ? today[ci + 1].min : 1440) - t), held: ci < idx };
    }
  }
  const progress = Math.max(0, Math.min(1, (t - start) / Math.max(1, nextStart - start)));
  return { cur, next, today, idx, progress, minutesLeft: nextStart - t };
}

/** Le parent affiche un autre moment maintenant (jusqu'au prochain changement prévu, 1 h au plus). */
export function setOverride(s, slotId, now = new Date()) {
  if (s.clock.override) delete s.clock.override;
  const nat = currentSlot(s, now);
  // Passer en avant par-dessus une étape obligatoire la valide (c'est un grand, ou le bouton « Étape suivante »),
  // et l'écran reste ensuite sur le moment choisi, sans revenir en arrière.
  const ti = nat.today.findIndex((x) => x.id === slotId);
  if (nat.idx >= 0 && ti > nat.idx) {
    let skipped = false;
    for (let j = 0; j < ti; j++) if (nat.today[j].must) { clearStep(s, nat.today[j].id, now); if (j >= nat.idx) skipped = true; }
    if (skipped) s.clock.reach = { day: dayStamp(now), id: slotId };
  }
  const until = now.getTime() + Math.max(5, Math.min(60, nat.minutesLeft)) * 60000;
  s.clock.override = { id: slotId, at: now.getTime(), until };
}

/** Heure (ms) à laquelle la période de sommeil en cours a commencé. */
export function sleepStartedAt(s, now = new Date()) {
  const { cur, today } = currentSlot(s, now);
  const t = now.getHours() * 60 + now.getMinutes();
  const d = new Date(now);
  if (t < today[0].min) d.setDate(d.getDate() - 1);
  d.setHours(Math.floor(cur.min / 60), cur.min % 60, 0, 0);
  return d.getTime();
}

/** Vrai pendant la période de sommeil de la nuit (du créneau « dodo » jusqu'au réveil). */
export function isSleepTime(s, now = new Date()) {
  if (!s.clock.on) return false;
  return currentSlot(s, now).cur.type === 'dodo';
}

/**
 * Glisser-déposer : le moment `id` est posé entre `prevId` et `nextId` (ids de la liste affichée).
 * Il prend une heure entre ses deux voisins ; s'il n'y a pas la place, les moments suivants sont
 * poussés de 5 minutes. On règle la journée type de la semaine (`ref`). Renvoie la nouvelle heure.
 */
export function moveSlot(s, id, prevId, nextId, ref) {
  const list = daySlots(s, ref);
  const moved = list.find((x) => x.id === id);
  if (!moved || moved.fixed === 'wake' || moved.fixed === 'napend') return null;
  const all = list.filter((x) => x.id !== id);
  const others = all.filter((x) => x.fixed !== 'napend');
  let prev = all.find((x) => x.id === prevId);
  let next = all.find((x) => x.id === nextId);
  // Rien ne passe avant le réveil.
  if (!prev) { prev = all[0]; next = all[1]; }
  const p = prev.min;
  let t;
  if (!next) t = Math.min(p + 30, 23 * 60 + 45);
  else {
    const gap = next.min - p;
    t = gap >= 10 ? p + Math.max(5, Math.round(gap / 2 / 5) * 5) : p + 5;
    if (t >= next.min) t = p + 5;
  }
  const setTime = (sl, m) => {
    const v = fmt(m);
    if (sl.fixed === 'nap') s.schedule.nap.start = v;
    else { const raw = s.clock.slots.find((x) => x.id === sl.id); if (raw) raw.time = v; }
  };
  setTime(moved, t);
  // Pousse les suivants s'ils se retrouvent avant ou à la même heure.
  let last = t;
  for (const sl of others.filter((x) => x.min >= p && x !== prev)) {
    if (sl.fixed === 'wake') continue;
    if (sl.min > last) break;
    last += 5; setTime(sl, last);
  }
  return fmt(t);
}
const fmt = (m) => { m = Math.max(0, Math.min(1439, m)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
