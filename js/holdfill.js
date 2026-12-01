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
// Safari 12 : on écrit la valeur en attribut SVG et en style (avec unité), pour être lu partout.
function setDash(c, v) { const x = v.toFixed(1); c.setAttribute('stroke-dashoffset', x); c.style.strokeDashoffset = x + 'px'; }
function paint(el, p) {
  el.style.setProperty('--fillp', p.toFixed(3));
  const bars = el.querySelectorAll('.hold-bar, .nh-bar, .hold-fill, .tm-fill');
  for (let i = 0; i < bars.length; i++) bars[i].style.width = (p * 100).toFixed(1) + '%';
  const rings = el.querySelectorAll('.hold-ring circle');
  for (let i = 0; i < rings.length; i++) setDash(rings[i], 214 * (1 - p));
}
// Le doigt cache le bouton : on montre aussi l'avancée en grand, au milieu de l'écran (anneau qui se remplit)
// et en haut (barre), pour savoir qu'il faut garder le doigt appuyé et quand ça va se lancer.
let big = null;
function bigShow(p) {
  if (!big) {
    big = document.createElement('div');
    big.className = 'hold-big';
    big.setAttribute('aria-hidden', 'true');
    big.innerHTML = '<span class="hb-bar"><i></i></span><svg class="hb-ring" viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52"/></svg><span class="hb-txt">Gardez le doigt appuyé…</span>';
    document.body.appendChild(big);
  }
  big.classList.add('on');
  big.querySelector('.hb-bar i').style.width = (p * 100).toFixed(1) + '%';
  setDash(big.querySelector('.fg'), 327 * (1 - p));
  big.classList.toggle('done', p >= 1);
  big.classList.toggle('dark', !!document.querySelector('.screen.night, .screen.soon, .screen.player, .screen.ludo-play, .studio'));
}
function bigHide() { if (big) big.classList.remove('on', 'done'); }

function loop() {
  raf = 0;
  const now = Date.now();
  let maxP = -1;
  for (let i = active.length - 1; i >= 0; i--) {
    const a = active[i];
    if (!a.el.isConnected || !a.el.classList.contains('holding')) { paint(a.el, 0); active.splice(i, 1); continue; }
    const p = Math.min(1, (now - a.t0) / (a.sec * 1000));
    paint(a.el, p);
    if (p > maxP) maxP = p;
  }
  // Pas pour un appui très court (le grand anneau n'apparaît qu'après 0,2 s).
  if (maxP >= 0 && active.some((a) => now - a.t0 > 200)) bigShow(maxP); else bigHide();
  if (active.length) raf = requestAnimationFrame(loop);
}
function watch(el) {
  const on = el.classList.contains('holding');
  const i = active.findIndex((a) => a.el === el);
  if (on && i < 0) { active.push({ el, t0: Date.now(), sec: seconds(el) }); if (!raf) raf = requestAnimationFrame(loop); }
  else if (!on && i >= 0) { active.splice(i, 1); paint(el, 0); if (!active.length) bigHide(); }
}
if (window.MutationObserver) {
  new MutationObserver((list) => {
    for (let i = 0; i < list.length; i++) { const t = list[i].target; if (t && t.classList) watch(t); }
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
