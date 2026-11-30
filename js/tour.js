// Tutoriel : une visite guidée, écran par écran, qui explique tout Lunoo.
// Affiché à la fin du premier lancement, et à revoir quand on veut (espace parent › Tutoriel).
// En bas : « Retour » / points d'étape / « Suivant ». En haut : « Passer ».
import { ctx, esc, go } from './ctx.js';
import { ICONS, PALETTES } from './data.js';
import { animalSVG, icon, moonSVG } from './animal.js';

const nm = () => esc(ctx.s.child.name || 'votre enfant');

// Petites maquettes des écrans, pour reconnaître les boutons dont on parle.
const btn = (label, cls = '', ico = '') => `<span class="tm-btn ${cls}">${ico ? icon(ico, 16) : ''}${label}</span>`;
const mockChild = () => `<div class="tm-screen" style="background:#D6EEF7">
  <span class="tm-moon">${moonSVG(16)}</span>
  <div class="tm-row"><div class="tm-animal">${animalSVG('canard', { size: 92 })}</div>
    <div class="tm-col"><span class="tm-time">18:20</span><span class="tm-say">C’est l’heure du bain !</span>${btn('C’est fait !', 'green', ICONS.check)}</div></div>
  <div class="tm-strip">${['sun', 'manger', 'ecole', 'jeu', 'bain', 'nuit'].map((k, i) => `<span class="${i === 4 ? 'now' : ''}">${icon(ICONS[k], 14)}</span>`).join('')}</div>
</div>`;
const mockNav = () => `<div class="tm-screen tm-parent">
  <div class="tm-nav">${moonSVG(14)}<b>Espace parent</b>
    ${[['home', 'Accueil'], ['clock', 'La journée'], ['histoire', 'Histoires'], ['nuit', 'La nuit'], ['lock', 'Tablette'], ['star', 'Tutoriel']].map(([k, l], i) => `<span class="${i === 2 ? 'sel' : ''}">${icon(ICONS[k], 14)}${l}</span>`).join('')}
    <span class="tm-exit">${icon(ICONS.back, 12)}Retour à l’écran de ${nm()}</span></div>
  <div class="tm-main"><b>Histoires</b><div class="tm-tabs"><span class="sel">Bibliothèque</span><span>Demander à un proche</span></div>
    <div class="tm-lines"><i></i><i></i><i></i></div></div>
</div>`;
const mockLib = () => `<div class="tm-screen tm-light">
  <b class="tm-h">${icon(ICONS.coeur, 14)} Sur l’écran de ${nm()}</b>
  <div class="tm-card fam">${animalSVG('ours', { size: 40 })}<div><b>La cabane de Caramel</b><span>${icon(ICONS.coeur, 12)} Mamie ${btn('Écouter', 'sm', ICONS.play)}</span><span>${icon(ICONS.coeur, 12)} Papa ${btn('Écouter', 'sm', ICONS.play)}</span></div></div>
  <b class="tm-h">À faire enregistrer</b>
  <div class="tm-card todo">${animalSVG('pingouin', { size: 40 })}<div><b>Flocon et la danse du ciel</b><span>${btn('Demander', 'sm rose', ICONS.famille)}</span></div></div>
</div>`;
const mockInvite = () => `<div class="tm-screen tm-light">
  <div class="tm-dots"><span class="on">1</span><i></i><span class="on">2</span><i></i><span>3</span></div>
  <b class="tm-h">Quelle histoire à lire ?</b>
  <div class="tm-tiles"><span class="sel">${icon(ICONS.list, 18)}<b>Je choisis</b><small>seulement celle-ci</small></span><span>${icon(ICONS.famille, 18)}<b>Mamie choisit librement</b><small>toutes les histoires</small></span></div>
  <div class="tm-phone"><span>${moonSVG(12)} lunoo</span><b>Bonjour Mamie !</b><small>Page 1 sur 9</small>${btn('', 'rec')}</div>
</div>`;
const mockRecv = () => `<div class="tm-screen tm-light">
  <b class="tm-h">Histoires reçues · 1</b>
  <div class="tm-card fam">${animalSVG('hibou', { size: 40 })}<div><b>Hulotte et le bisou de la lune</b><span>${icon(ICONS.coeur, 12)} Racontée par Mamie</span></div></div>
  <div class="tm-player">${btn('−15', 'sm')}<span class="tm-play">${icon(ICONS.pause, 14)}</span>${btn('+15', 'sm')}<span>1:12</span><span class="tm-bar"><i></i></span><span>3:05</span></div>
  <div class="tm-row2">${btn(`L’offrir à ${nm()}`, 'navy', ICONS.check)}<span class="tm-link">Ne pas garder</span></div>
</div>`;
const mockLaunch = () => `<div class="tm-screen tm-light">
  <b class="tm-h">Des histoires avant de dormir ?</b>
  <div class="tm-tiles four"><span class="sel">${icon(ICONS.histoire, 18)}<b>${nm()} choisit</b></span><span>${icon(ICONS.list, 18)}<b>Je choisis</b></span><span>${icon(ICONS.star, 18)}<b>Au hasard</b></span><span>${icon(ICONS.nuit, 18)}<b>Pas d’histoire</b></span></div>
  <div class="tm-foot"><span class="tm-link">${icon(ICONS.back, 12)}Retour</span><span class="tm-steps"><i class="on"></i><i></i><i></i></span>${btn('Suivant', 'navy')}</div>
</div>`;
const mockHold = () => `<div class="tm-screen" style="background:#1F2250;color:#FBF6EE">
  <div class="tm-row"><div class="tm-animal">${animalSVG('hibou', { size: 86, asleep: true })}</div>
    <div class="tm-col"><span class="tm-say">C’est l’heure de dormir</span><span class="tm-hold">${icon(ICONS.nuit, 16)}<b>Lancer la nuit</b><small>gardez le doigt appuyé</small><i></i></span></div></div>
</div>`;
const mockPlayer = () => `<div class="tm-screen" style="background:#221A30;color:#FBF6EE">
  <div class="tm-row"><div class="tm-animal">${animalSVG('mouton', { size: 80 })}</div>
    <div class="tm-col"><b>Le train de nuit des animaux</b><span class="tm-voice">${icon(ICONS.coeur, 12)} Racontée par Papa</span>
      <span class="tm-hold sm">${icon(ICONS.next, 14)}<b>Histoire suivante</b><i></i></span><span class="tm-hold sm">${icon(ICONS.nuit, 14)}<b>Dormir maintenant</b><i></i></span></div></div>
</div>`;
const mockNight = () => `<div class="tm-screen" style="background:#000;color:#FBF6EE">
  <div class="tm-row"><div class="tm-animal dim">${animalSVG('hibou', { size: 80, asleep: true })}</div>
    <div class="tm-col"><span class="tm-say">Chut… c’est encore la nuit</span><span class="tm-small">Le réveil est à 7:00</span></div>
    <div class="tm-animal">${animalSVG('coq', { size: 70 })}</div></div>
</div>`;

const SLIDES = [
  { t: () => `Bienvenue dans Lunoo`, art: mockChild, p: () => [
    `L’écran de ${nm()} suit sa journée : à chaque moment (bain, repas, dodo…), <strong>l’animal, la couleur et le message changent tout seuls</strong>.`,
    `<strong>« C’est fait ! »</strong> est le seul bouton pour ${nm()} : un toucher quand c’est fini, et voilà un bravo avec des confettis. Pas de jeux, pas de vidéos.`,
    `Toucher l’animal fait répéter le message. La frise du bas montre toute la journée en images.`,
  ] },
  { t: () => `L’espace parent : le geste de la lune`, art: mockNav, p: () => [
    `<strong>Gardez le doigt 3 secondes sur la petite lune</strong> dans le coin de l’écran : l’espace parent s’ouvre. ${nm()} ne peut pas l’ouvrir par hasard (un code à 4 chiffres est aussi possible).`,
    `<strong>Le menu à gauche</strong> : Accueil (lancer la nuit ou des histoires), La journée (moments et heures), Histoires, La nuit (veilleuse et son), Tablette (prénom, code, sauvegarde), Tutoriel (cet écran).`,
    `<strong>Les onglets en haut</strong> d’une rubrique passent d’une page à l’autre. Le bouton jaune en bas à gauche ramène à l’écran de ${nm()}.`,
  ] },
  { t: () => `Les histoires, avec la voix de la famille`, art: mockLib, p: () => [
    `Dans Lunoo, <strong>chaque histoire est lue par un proche</strong> : papa, maman, mamie, parrain… Jamais de voix de robot.`,
    `Une même histoire peut avoir <strong>plusieurs voix</strong>. Histoires › Bibliothèque montre celles qui ont une voix (écouter, supprimer) et, en gris, celles <strong>à faire enregistrer</strong> : ${nm()} ne les voit pas encore.`,
    `L’onglet « Par voix » montre ce que chaque proche a raconté. La musique du début, les bruitages et l’ambiance (pluie, forêt, vagues…) sont ajoutés automatiquement.`,
  ] },
  { t: () => `Demander une histoire à un proche`, art: mockInvite, p: () => [
    `Histoires › <strong>Demander à un proche</strong>, en 3 étapes : <strong>1.</strong> qui va raconter, <strong>2.</strong> quelle histoire, <strong>3.</strong> envoyer le lien (SMS, WhatsApp, mail, ou QR code à viser avec son téléphone).`,
    `À l’étape 2, <strong>« Je choisis »</strong> : le proche ne pourra lire que l’histoire (ou les histoires) que vous cochez. <strong>« Choisit librement »</strong> : toutes les histoires, autant que l’envie le dit.`,
    `Sur le téléphone du proche, rien à installer : son nom est déjà rempli, la lecture se fait <strong>page par page</strong>, on peut se réécouter, puis on touche « Envoyer ».`,
  ] },
  { t: () => `Recevoir et offrir l’histoire`, art: mockRecv, p: () => [
    `L’histoire arrive dans <strong>Histoires reçues</strong> (une alerte s’affiche aussi sur l’Accueil). Elle est chiffrée : personne d’autre ne peut l’écouter.`,
    `<strong>Écouter</strong> ouvre un lecteur : lecture/pause, −15 s / +15 s, et une barre pour aller où vous voulez.`,
    `<strong>« L’offrir à ${nm()} »</strong> l’ajoute sur son écran, quand vous voulez, même pendant l’écoute. « Ne pas garder » l’efface. Vous pouvez aussi enregistrer vous-même (« L’enregistrer moi-même », si la tablette a un micro).`,
  ] },
  { t: () => `Lancer les histoires et la nuit`, art: mockLaunch, p: () => [
    `À l’heure du dodo, l’écran de ${nm()} montre <strong>« Lancer la nuit »</strong> : gardez le doigt appuyé (ou passez par l’Accueil de l’espace parent). Rien ne se lance tout seul.`,
    `Puis vous choisissez : <strong>${nm()} choisit</strong> (de 1 à 5 histoires, ou sans limite), <strong>je choisis</strong>, <strong>au hasard</strong> (Lunoo varie histoires et voix) ou <strong>pas d’histoire</strong>. Ensuite le son et la lumière de la nuit.`,
    `Dans ces fenêtres : <strong>« Suivant »</strong> en bas, <strong>« Retour »</strong> en haut, les points montrent l’étape. La fois suivante, un seul écran : <strong>« Comme d’habitude ? »</strong>. Pendant le moment « Histoire » de la journée, « Lancer les histoires » lance les histoires sans la nuit.`,
  ] },
  { t: () => `Pendant l’histoire`, art: mockPlayer, p: () => [
    `${nm()} voit l’animal de l’histoire et <strong>qui la raconte</strong>. La lumière baisse doucement.`,
    `Pour les grands : <strong>gardez le doigt</strong> sur « Histoire suivante » ou « Dormir maintenant ». L’appui long sur la lune ouvre aussi un petit panneau « Pour les grands ».`,
    `Après la dernière histoire, la nuit commence toute seule, avec son doux bruit.`,
  ] },
  { t: () => `La nuit et le réveil`, art: mockNight, p: () => [
    `La nuit, l’écran devient noir (ou une veilleuse très faible, au choix). Si ${nm()} se lève trop tôt, l’écran montre que <strong>c’est encore l’heure de dormir</strong>.`,
    `À l’heure du réveil, le coq et le soleil apparaissent : on peut se lever.`,
    `Avant la première nuit : branchez la tablette, baissez la luminosité au minimum, et activez « Accès guidé » (iPad) ou « Épinglage d’écran » (Android).`,
  ] },
];

ctx.screens.tour = {
  render(p) {
    const i = Math.max(0, Math.min(SLIDES.length, p.i || 0));
    const from = p.from || 'onb';
    const last = i === SLIDES.length;
    const pal = PALETTES[ctx.s.child.color] || PALETTES.corail;
    const content = last
      ? `<div class="tour-end">${animalSVG('hibou', { size: 150 })}
          <h1>Vous savez tout !</h1>
          <p class="lead">Le plus important maintenant : <strong>une première histoire racontée par un proche</strong>. Sans elle, ${nm()} n’aura pas d’histoire ce soir.</p>
          <div class="tour-cta">
            <button type="button" class="btn primary xl" data-act="tour-ask">${icon(ICONS.famille, 24)}Demander une histoire à un proche</button>
            <button type="button" class="btn ghost" data-act="tour-done">${from === 'onb' ? `Voir l’écran de ${nm()}` : 'Revenir à l’espace parent'}</button>
          </div>
          <span class="muted small">Ce tutoriel reste disponible : espace parent › Tutoriel.</span></div>`
      : (() => { const sl = SLIDES[i]; return `<div class="tour-slide">
          <div class="tour-art">${sl.art()}</div>
          <div class="tour-txt"><span class="tour-n">${i + 1} / ${SLIDES.length}</span><h1>${sl.t()}</h1>${sl.p().map((x) => `<p>${x}</p>`).join('')}</div>
        </div>`; })();
    return `<div class="screen tour" style="--tour-bg:${pal.bg}">
      <div class="tour-head">${moonSVG(26)}<span class="rv-brand">Tutoriel</span><span class="grow"></span>${last ? '' : '<button type="button" class="link-btn small" data-act="tour-done">Passer</button>'}</div>
      <div class="tour-body">${content}</div>
      <div class="tour-foot">
        ${i > 0 ? `<button type="button" class="btn ghost" data-go="tour" data-p='{"i":${i - 1},"from":"${from}"}'>${icon(ICONS.back, 20)}Retour</button>` : '<span></span>'}
        <div class="tour-dots" aria-label="Étape ${i + 1} sur ${SLIDES.length + 1}">${SLIDES.concat([0]).map((_, k) => `<button type="button" class="${k === i ? 'on' : ''} ${k < i ? 'done' : ''}" data-go="tour" data-p='{"i":${k},"from":"${from}"}' aria-label="Étape ${k + 1}"></button>`).join('')}</div>
        ${last ? '<span></span>' : `<button type="button" class="btn primary" data-go="tour" data-p='{"i":${i + 1},"from":"${from}"}'>Suivant${icon(ICONS.next, 20)}</button>`}
      </div>
    </div>`;
  },
};

ctx.actions['tour-done'] = () => {
  const from = (ctx.params && ctx.params.from) || 'onb';
  if (ctx.s.guide) ctx.s.guide.tour = true;
  go(from === 'onb' ? 'home' : 'p-home');
};
ctx.actions['tour-ask'] = () => go('p-voix', { invite: 1 });
