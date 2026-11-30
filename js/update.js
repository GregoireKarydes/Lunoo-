// Mises à jour de Lunoo sur la tablette, sans avoir à fermer l'appli.
// La tablette reste allumée toute la journée : on cherche une nouvelle version toutes les heures (et à la demande).
// Quand elle est prête, on recharge seulement à un moment calme : sur l'écran de l'enfant, jamais la nuit,
// pendant une histoire, ni pendant qu'un parent utilise l'espace parent.
// Code lu par Safari 12 : pas de ?. ni ??.
import { ctx } from './ctx.js';

// Le même numéro que VERSION dans sw.js (à changer ensemble à chaque mise en ligne).
export const APP_VERSION = '1.25.0';

let reg = null;
let pending = false;     // nouvelle version installée, en attente d'un moment calme
let userAsked = false;   // le parent a touché « Chercher une mise à jour » : on recharge tout de suite
export const updateState = { status: '' }; // '', 'checking', 'uptodate', 'found', 'offline'

const calm = () => !ctx.night && !ctx.ritual && ctx.route === 'home' && document.visibilityState === 'visible';
const reloadNow = () => { location.reload(); };

/** Appelé au démarrage. */
export function initUpdates(onChange) {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((r) => { reg = r; r.update().catch(() => {}); }).catch(() => {});
  // La nouvelle version a pris la main : on recharge maintenant si c'est calme (ou demandé), sinon plus tard.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (userAsked || calm()) reloadNow(); else { pending = true; updateState.status = 'found'; if (onChange) onChange(); }
  });
  // Toutes les heures : on cherche une nouvelle version (sauf la nuit et pendant une histoire).
  setInterval(() => { if (reg && !ctx.night && !ctx.ritual && navigator.onLine !== false) reg.update().catch(() => {}); }, 3600e3);
  // Une mise à jour en attente s'applique dès qu'on revient sur l'écran de l'enfant, au calme.
  setInterval(() => { if (pending && calm()) reloadNow(); }, 20000);
}

/** Bouton « Chercher une mise à jour ». */
export function checkNow(onChange) {
  if (!reg) { updateState.status = 'offline'; if (onChange) onChange(); return; }
  userAsked = true;
  updateState.status = 'checking'; if (onChange) onChange();
  if (pending) { reloadNow(); return; }
  reg.update().then(() => {
    if (reg.installing || reg.waiting) { updateState.status = 'found'; if (reg.waiting) reloadNow(); }
    else { updateState.status = 'uptodate'; userAsked = false; }
    if (onChange) onChange();
  }, () => { updateState.status = 'offline'; userAsked = false; if (onChange) onChange(); });
}
