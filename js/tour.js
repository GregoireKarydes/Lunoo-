// Tutoriel interactif : une phrase par étape, et c'est vous qui faites le geste sur la maquette pour avancer.
// Affiché à la fin du premier lancement, et à revoir quand on veut (espace parent › Tutoriel).
// Code lu aussi par Safari 12 : pas de ?. ni ??.
import { ctx, esc, go, render } from './ctx.js';
import { ICONS, PALETTES, sleepAnimal } from './data.js';
import { animalSVG, icon, moonSVG } from './animal.js';
import { fanfare, pop } from './sound.js';

const nm = () => esc(ctx.s.child.name || 'votre enfant');
let stage = 0;       // sous-étape de l'étape en cours
let lastI = -1;
let advanceT = null;

// Une cible à toucher (anneau qui pulse) ou à maintenir (anneau qui se remplit).
const tap = (v, inner, cls = '') => `<button type="button" class="tm-target ${cls}" data-act="tour-tap" data-v="${v}">${inner}</button>`;
const hold = (v, inner, cls = '') => `<button type="button" class="tm-target tm-holdable ${cls}" data-tourhold="${v}">${inner}<i class="tm-fill"></i></button>`;
// Les consignes peuvent dépendre du prénom : on les calcule au moment de l'affichage.
const hintsOf = (sl) => (typeof sl.hint === 'function' ? sl.hint() : sl.hint);
const btn = (label, cls = '', ico = '') => `<span class="tm-btn ${cls}">${ico ? icon(ico, 16) : ''}${label}</span>`;

const STEPS = [
  {
    t: () => 'Le seul bouton de l’enfant',
    p: () => `L’écran de ${nm()} suit sa journée. Quand c’est fini, on touche « C’est fait ! ».`,
    hint: ['Touchez « C’est fait ! »', 'Bravo !'],
    art: (st) => `<div class="tm-screen" style="background:#D6EEF7">
      <div class="tm-row"><div class="tm-animal ${st ? 'hop' : ''}">${animalSVG('canard', { size: 100 })}</div>
        <div class="tm-col"><span class="tm-time">18:20</span><span class="tm-say">${st ? '★ Bravo !' : 'C’est l’heure du bain !'}</span>
        ${st ? btn('C’est fait, bravo !', 'green') : tap('done', btn('C’est fait !', 'green', ICONS.check))}</div></div>
      <div class="tm-strip">${['sun', 'manger', 'ecole', 'jeu', 'bain', 'nuit'].map((k, i) => `<span class="${i === 4 ? 'now' : ''}">${icon(ICONS[k], 14)}${i === 4 && st ? '<b class="tm-star">★</b>' : ''}</span>`).join('')}</div>
    </div>`,
    next: { done: 1 },
  },
  {
    t: () => 'L’espace parent',
    p: () => `Gardez le doigt sur la petite lune du coin : ${nm()} ne peut pas l’ouvrir par hasard.`,
    hint: ['Gardez le doigt sur la lune', 'Vous y êtes !'],
    art: (st) => (st ? mockNav(-1) : `<div class="tm-screen" style="background:#FCEBC0">
      <span class="tm-corner">${hold('moon', moonSVG(30), 'round')}</span>
      <div class="tm-row"><div class="tm-animal">${animalSVG('chien', { size: 100 })}</div><div class="tm-col"><span class="tm-time">16:05</span><span class="tm-say">On joue encore un peu !</span></div></div>
    </div>`),
    next: { moon: 1 },
  },
  {
    t: () => 'Le menu',
    p: () => 'Tout se règle ici. Les histoires sont dans « Histoires ».',
    hint: ['Touchez « Histoires »', 'C’est là !'],
    art: (st) => mockNav(st ? 2 : -1, !st),
    next: { menu: 1 },
  },
  {
    t: () => 'Demander une histoire',
    p: () => 'Un proche la lit sur son téléphone. Vous choisissez qui, et quelle histoire.',
    hint: ['Touchez « Mamie »', 'Choisissez une histoire', 'Envoyez le lien', 'Envoyé à Mamie !'],
    art: (st) => `<div class="tm-screen tm-light">
      <div class="tm-dots">${[1, 2, 3].map((n) => `<span class="${n <= st + 1 ? 'on' : ''}">${n}</span>`).join('<i></i>')}</div>
      ${st === 0 ? `<b class="tm-h">Qui va raconter ?</b><div class="tm-chips">${btn('Papa')}${tap('mamie', btn('Mamie'))}${btn('Parrain')}</div>` : ''}
      ${st === 1 ? `<b class="tm-h">Quelle histoire ?</b>${tap('story', `<span class="tm-card">${animalSVG('baleine', { size: 40 })}<b>La berceuse d’Océane</b></span>`, 'wide')}<span class="tm-card todo">${animalSVG('lion', { size: 40 })}<b>Pacha apprend à rugir</b></span>` : ''}
      ${st === 2 ? `<b class="tm-h">Envoyez le lien à Mamie</b><div class="tm-row2"><span class="tm-qr"></span>${tap('send', btn('Envoyer le lien', 'navy', ICONS.upload))}</div><small class="muted">SMS, WhatsApp, mail… ou le QR code.</small>` : ''}
      ${st === 3 ? `<div class="tm-phone big"><span>${moonSVG(12)} lunoo</span><b>Bonjour Mamie !</b><small>Page 1 sur 5</small>${btn('', 'rec')}</div>` : ''}
    </div>`,
    next: { mamie: 1, story: 2, send: 3 },
  },
  {
    t: () => 'Recevoir et offrir',
    p: () => `L’histoire arrive chiffrée dans « Histoires reçues ». Écoutez, puis offrez-la à ${nm()}.`,
    hint: ['Touchez « Écouter »', 'Touchez « L’offrir »', 'Elle est sur son écran !'],
    art: (st) => `<div class="tm-screen tm-light">
      <b class="tm-h">Histoires reçues</b>
      <span class="tm-card fam">${animalSVG('baleine', { size: 40 })}<span><b>La berceuse d’Océane</b><small>${icon(ICONS.coeur, 12)} Racontée par Mamie</small></span></span>
      ${st >= 1 ? `<div class="tm-player">${btn('−15', 'sm')}<span class="tm-play">${icon(ICONS.pause, 14)}</span>${btn('+15', 'sm')}<span>0:42</span><span class="tm-bar"><i></i></span><span>3:05</span></div>` : ''}
      <div class="tm-row2">${st === 0 ? tap('listen', btn('Écouter', '', ICONS.play)) : ''}${st === 1 ? tap('offer', btn(`L’offrir à ${nm()}`, 'navy', ICONS.check)) : ''}${st === 2 ? `<span class="tm-ok">${icon(ICONS.check, 18)} Sur l’écran de ${nm()}</span>` : ''}</div>
    </div>`,
    next: { listen: 1, offer: 2 },
  },
  {
    t: () => 'Lancer la nuit',
    p: () => 'À l’heure du dodo : on garde le doigt appuyé, on choisit, et c’est parti.',
    hint: () => ['Gardez le doigt sur « Lancer la nuit »', `Touchez « ${nm()} choisit »`, 'Touchez « Comme la dernière nuit »', 'Bonne nuit !'],
    art: (st) => (st === 0 ? `<div class="tm-screen" style="background:#1F2250;color:#FBF6EE">
        <div class="tm-row"><div class="tm-animal">${animalSVG(sleepAnimal(ctx.s), { size: 92, asleep: true })}</div>
        <div class="tm-col"><span class="tm-say">C’est l’heure de dormir</span>${hold('night', `<span class="tm-hold">${icon(ICONS.nuit, 16)}<b>Lancer la nuit</b></span>`)}</div></div></div>`
      : st === 3 ? `<div class="tm-screen" style="background:#000;color:#FBF6EE"><div class="tm-row"><div class="tm-animal dim">${animalSVG(sleepAnimal(ctx.s), { size: 92, asleep: true })}</div><div class="tm-col"><span class="tm-say">Bonne nuit, ${nm()}</span></div></div></div>`
      : `<div class="tm-screen tm-light">
        <b class="tm-h">${st === 1 ? 'Des histoires avant de dormir ?' : `Combien d’histoires pour ${nm()} ?`}</b>
        ${st === 1 ? `<div class="tm-tiles four">${tap('child', `<span class="tm-tile">${icon(ICONS.histoire, 18)}<b>${nm()} choisit</b></span>`)}<span class="tm-tile">${icon(ICONS.list, 18)}<b>Je choisis</b></span><span class="tm-tile">${icon(ICONS.star, 18)}<b>Au hasard</b></span><span class="tm-tile">${icon(ICONS.nuit, 18)}<b>Pas d’histoire</b></span></div>`
          : `<div class="tm-arrows"><span>‹</span><b>2</b><span>›</span></div><div class="tm-row2">${btn('Son et lumière')}${tap('fast', btn('Comme la dernière nuit', 'navy', ICONS.nuit))}</div>`}
      </div>`),
    next: { night: 1, child: 2, fast: 3 },
  },
];

function mockNav(sel, target) {
  const items = [['home', 'Accueil'], ['clock', 'La journée'], ['histoire', 'Histoires'], ['nuit', 'La nuit'], ['lock', 'Tablette']];
  return `<div class="tm-screen tm-parent">
    <div class="tm-nav">${moonSVG(14)}<b>Espace parent</b>
      ${items.map(([k, l], i) => ((i === 2 && target) ? tap('menu', `<span class="tm-navitem">${icon(ICONS[k], 14)}${l}</span>`, 'nav') : `<span class="tm-navitem ${i === sel ? 'sel' : ''}">${icon(ICONS[k], 14)}${l}</span>`)).join('')}
      <span class="tm-exit">${icon(ICONS.back, 12)}Retour à l’écran de ${nm()}</span></div>
    <div class="tm-main">${sel === 2 ? `<b>Histoires</b><div class="tm-tabs"><span class="sel">Bibliothèque</span><span>Demander à un proche</span></div>
      <span class="tm-card fam">${animalSVG('ours', { size: 34 })}<b>La cabane de Caramel</b></span><span class="tm-card todo">${animalSVG('lion', { size: 34 })}<b>Pacha apprend à rugir</b></span>`
      : `<b>Bonsoir !</b><span class="tm-big">${icon(ICONS.nuit, 18)} Lancer la nuit</span><div class="tm-lines"><i></i><i></i></div>`}</div>
  </div>`;
}

ctx.screens.tour = {
  render(p) {
    const i = Math.max(0, Math.min(STEPS.length, p.i || 0));
    if (i !== lastI) { stage = 0; lastI = i; clearTimeout(advanceT); }
    const from = p.from || 'onb';
    const last = i === STEPS.length;
    const pal = PALETTES[ctx.s.child.color] || PALETTES.corail;
    let content;
    if (last) {
      content = `<div class="tour-end">${animalSVG(sleepAnimal(ctx.s), { size: 140 })}
        <h1>À vous de jouer !</h1>
        <p class="lead">Sans voix de la famille, pas d’histoire : commencez par en demander une.</p>
        <div class="tour-cta">
          <button type="button" class="btn primary xl" data-act="tour-ask">${icon(ICONS.famille, 24)}Demander une histoire</button>
          <button type="button" class="btn ghost" data-act="tour-done">${from === 'onb' ? `Voir l’écran de ${nm()}` : 'Revenir à l’espace parent'}</button>
        </div>
        <span class="muted small">Ce tutoriel reste dans le menu parent › Tutoriel.</span></div>`;
    } else {
      const sl = STEPS[i], hints = hintsOf(sl), done = stage >= hints.length - 1;
      content = `<div class="tour-slide">
        <div class="tour-art">${sl.art(stage)}</div>
        <div class="tour-txt"><span class="tour-n">${i + 1} / ${STEPS.length}</span><h1>${sl.t()}</h1><p>${sl.p()}</p>
          <span class="tour-hint ${done ? 'ok' : ''}">${done ? icon(ICONS.check, 18) : '👆'} ${hints[Math.min(stage, hints.length - 1)]}</span></div>
      </div>`;
    }
    return `<div class="screen tour" style="--tour-bg:${pal.bg}">
      <div class="tour-head">${moonSVG(26)}<span class="rv-brand">Tutoriel</span><span class="grow"></span>${last ? '' : '<button type="button" class="link-btn small" data-act="tour-done">Passer</button>'}</div>
      <div class="tour-body">${content}</div>
      <div class="tour-foot">
        ${i > 0 ? `<button type="button" class="btn ghost sm" data-go="tour" data-p='{"i":${i - 1},"from":"${from}"}'>${icon(ICONS.back, 18)}Retour</button>` : '<span></span>'}
        <div class="tour-dots" aria-label="Étape ${i + 1} sur ${STEPS.length + 1}">${STEPS.concat([0]).map((_, k) => `<span class="${k === i ? 'on' : ''} ${k < i ? 'done' : ''}"></span>`).join('')}</div>
        ${last ? '<span></span>' : `<button type="button" class="link-btn small" data-go="tour" data-p='{"i":${i + 1},"from":"${from}"}'>Étape suivante ›</button>`}
      </div>
    </div>`;
  },
  unmount() { clearTimeout(advanceT); },
};

// Le geste fait sur la maquette fait avancer : sous-étape suivante, puis étape suivante toute seule.
function advance(v) {
  const i = (ctx.params && ctx.params.i) || 0;
  const sl = STEPS[i];
  if (!sl || sl.next[v] == null || sl.next[v] <= stage) return;
  stage = sl.next[v];
  const end = stage >= hintsOf(sl).length - 1;
  try { if (end) fanfare(); else pop(); } catch (e) { /* pas de son */ }
  render();
  if (end) {
    clearTimeout(advanceT);
    advanceT = setTimeout(() => { if (ctx.route === 'tour' && ((ctx.params && ctx.params.i) || 0) === i) go('tour', { i: i + 1, from: ctx.params.from || 'onb' }); }, 1400);
  }
}
ctx.actions['tour-tap'] = (b) => advance(b.dataset.v);

// Cibles « à maintenir » : l'anneau se remplit pendant 1,5 s.
let holdT = null, holdB = null;
const holdStop = () => { clearTimeout(holdT); holdT = null; if (holdB) holdB.classList.remove('holding'); holdB = null; };
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest && e.target.closest('[data-tourhold]');
  if (!b) return;
  e.preventDefault(); holdStop(); holdB = b; b.classList.add('holding');
  try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
  holdT = setTimeout(() => { const v = b.dataset.tourhold; holdStop(); if (navigator.vibrate) navigator.vibrate(30); advance(v); }, 1500);
});
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { if (holdB) holdStop(); }, true));
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-tourhold]')) e.preventDefault(); });

ctx.actions['tour-done'] = () => {
  const from = (ctx.params && ctx.params.from) || 'onb';
  if (ctx.s.guide) ctx.s.guide.tour = true;
  go(from === 'onb' ? 'home' : 'p-home');
};
ctx.actions['tour-ask'] = () => go('p-voix', { invite: 1 });
