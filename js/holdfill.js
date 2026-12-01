// Remplissage des boutons « à garder appuyé », dessiné image par image (et non par une animation CSS).
// Sur un vieil iPad (Safari 12), l'animation CSS dont la durée vient d'une variable ne se voyait pas :
// le bouton marchait, mais rien ne se remplissait. Ici, dès qu'un élément prend la classe « holding »,
// on fait avancer son remplissage à chaque image, puis on le remet à zéro quand on lâche.
// Code lu par Safari 12 : pas de ?. ni ??.
const active = [];
let raf = 0;

const defaultSec = (el) => (el.matches('.hold-btn, .tm-holdable') ? 1.5 : el.matches('.hold-adult') ? 2 : 3);
function seconds(el) {
  const n = parseFloat(el.style.getPropertyValue('--hold'));
  return n > 0 ? n : defaultSec(el);
}
function paint(el, p) {
  el.style.setProperty('--fillp', p.toFixed(3));
  const bars = el.querySelectorAll('.hold-bar, .nh-bar, .hold-fill, .tm-fill');
  for (let i = 0; i < bars.length; i++) bars[i].style.width = (p * 100).toFixed(1) + '%';
  const rings = el.querySelectorAll('.hold-ring circle');
  for (let i = 0; i < rings.length; i++) rings[i].style.strokeDashoffset = String(214 * (1 - p));
}
function loop() {
  raf = 0;
  const now = Date.now();
  for (let i = active.length - 1; i >= 0; i--) {
    const a = active[i];
    if (!a.el.isConnected || !a.el.classList.contains('holding')) { paint(a.el, 0); active.splice(i, 1); continue; }
    paint(a.el, Math.min(1, (now - a.t0) / (a.sec * 1000)));
  }
  if (active.length) raf = requestAnimationFrame(loop);
}
function watch(el) {
  const on = el.classList.contains('holding');
  const i = active.findIndex((a) => a.el === el);
  if (on && i < 0) { active.push({ el, t0: Date.now(), sec: seconds(el) }); if (!raf) raf = requestAnimationFrame(loop); }
  else if (!on && i >= 0) { active.splice(i, 1); paint(el, 0); }
}
if (window.MutationObserver) {
  new MutationObserver((list) => {
    for (let i = 0; i < list.length; i++) { const t = list[i].target; if (t && t.classList) watch(t); }
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
