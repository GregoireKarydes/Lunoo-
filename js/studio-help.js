// Aide au conteur : bruitages à placer au bon mot, indications de lecture, voix des personnages.
// Rien n'est écrit dans les textes des histoires : tout est retrouvé à l'affichage.

/** Bruitages : icône, petit nom, et les mots qui les déclenchent dans le texte. */
export const FX_INFO = {
  hibou: { e: '🦉', label: 'Hou-hou', re: /hou[-‑ ]?hou|hulotte|hibou|chouette/i },
  cloche: { e: '🔔', label: 'Clochette', re: /cloche|tinte|ding|lucioles|lumière|lanterne|coquillage|aurore|pâlissent|danse|brill/i },
  harpe: { e: '✨', label: 'Magie', re: /magique|brill|appara|s['’]allum|lueur|étoile|musique|valse|respir|nuage|hamac|chemin de lune|lune/i },
  etoile: { e: '⭐', label: 'Étoile', re: /étoile|s['’]allum|lumière|lueur|clignot|scintill|brill/i },
  vent: { e: '🍃', label: 'Vent', re: /\bvent\b|souffle|vol|plume|nord|vent/i },
  vague: { e: '🌊', label: 'Vague', re: /vague|chhh|mer|bateau/i },
  plouf: { e: '💦', label: 'Plouf', re: /plouf|plonge|glou|ruisseau|rivière|baignoire|eau/i },
  goutte: { e: '💧', label: 'Gouttes', re: /goutte|tic, tic|tic…/i },
  bulles: { e: '💭', label: 'Bulles', re: /blou|bulle|pop|corail|respiration|lac/i },
  pas: { e: '👣', label: 'Pas', re: /pointe des pieds|(tes|les|vos|nos|ses) pas\b|boum…|pas à pas|marche|feuilles mortes/i },
  toc: { e: '🚪', label: 'Toc toc', re: /toc, toc|toc|frapp|intérieur|porte/i },
  oiseau: { e: '🐦', label: 'Oiseau', re: /oiseau|cui|chante|coq|matin|ciel|arbre|champs|rayures/i },
  grenouille: { e: '🐸', label: 'Coâ', re: /coâ|grenouille|mare|pré/i },
  train: { e: '🚂', label: 'Train', re: /tchou|tuuut|sifflet|train/i },
  grillons: { e: '🦗', label: 'Grillons', re: /cri-cri|cri…|grillon|ronfl|nuit est tombée|chaud/i },
  crac: { e: '🔥', label: 'Crac', re: /crac|crépit|craqu|feu/i },
  tictac: { e: '🕰️', label: 'Tic-tac', re: /tic-tac|tic, tac|horloge|heure|problème/i },
  baleine: { e: '🐋', label: 'Baleine', re: /ooo+u+h|baleine|océane/i },
  mouette: { e: '🕊️', label: 'Mouette', re: /mouette|plage|baie|rocher/i },
  clapotis: { e: '🌊', label: 'Clapotis', re: /chhh|plaff|clapot|vague|tic, tic|glis|lune/i },
  meuh: { e: '🐄', label: 'Meuh', re: /meuh|vache|marguerite/i },
  cloches: { e: '🔔', label: 'Clochettes', re: /cloche|ding/i },
  tambour: { e: '🥁', label: 'Tambour', re: /tambour|boum|rugi|savane|mémoire|colline|musique|ding/i },
  elephant: { e: '🐘', label: 'Éléphant', re: /tou-tou|barri|trompe|éléphant|baobab|respire/i },
  sifflet: { e: '🎵', label: 'Sifflement', re: /fuiit|siffl/i },
  sabots: { e: '🐴', label: 'Sabots', re: /sabot|cloc|galop|clip|clop|âne|zèbre/i },
  poussins: { e: '🐥', label: 'Piou', re: /piou|poussin|pré|ferme/i },
  neige: { e: '❄️', label: 'Neige', re: /crrr|neige|flocon|glace|froid|relève/i },
};
export const fxInfo = (name) => FX_INFO[name] || { e: '🎵', label: name, re: null };

/**
 * Trouve le mot déclencheur : les mots-clés sont essayés dans l'ordre (le plus parlant d'abord :
 * « ooouuuh » avant « Océane »), et le premier qui apparaît dans le texte gagne.
 * Renvoie { index, length } ou null.
 */
export function fxMatch(text, name) {
  const re = fxInfo(name).re;
  if (!re) return null;
  const parts = []; let depth = 0, cur = '';
  for (const c of re.source) {
    if (c === '(') depth++; else if (c === ')') depth--;
    if (c === '|' && depth === 0) { parts.push(cur); cur = ''; } else cur += c;
  }
  parts.push(cur);
  for (const p of parts) { const m = new RegExp(p, 'i').exec(text); if (m) return { index: m.index, length: m[0].length }; }
  return null;
}

/**
 * Où placer l'icône d'un bruitage dans le texte d'une page : index juste après le mot déclencheur
 * (fin du mot), ou 0 si aucun mot ne correspond (l'icône se met alors au début).
 */
export function fxPosition(text, name) {
  const m = fxMatch(text, name);
  if (!m) return 0;
  let end = m.index + m.length;
  while (end < text.length && /[\wÀ-ÿ’'-]/.test(text[end])) end++;
  return end;
}

/** Comment faire la voix de chaque personnage (affiché quand il apparaît sur la page). */
export const CHARACTERS = {
  Hulotte: 'chouette sage : voix douce et posée',
  Nuage: 'mouton : voix ensommeillée, qui bâille',
  Caramel: 'ourson : grosse voix ronde et gentille',
  Pompon: 'petit lapin : voix vive et légère',
  Moustache: 'chat : voix lente qui ronronne',
  Plouf: 'petit canard : voix joyeuse, un peu nasillarde',
  Rico: 'coq : voix fière, un peu pressée',
  Brindille: 'castor : voix appliquée, sérieuse',
  Rainette: 'grenouille : petite voix timide',
  Flocon: 'pingouin : voix enthousiaste, qui frissonne',
  Biscuit: 'chien : voix chaleureuse et fidèle',
  Noisette: 'renard : voix malicieuse, tout bas',
  'Océane': 'baleine : voix très grave et très lente',
  Ricochet: 'dauphin : voix rieuse et rapide',
  'Pépite': 'vieille tortue : voix lente, sage, un peu chevrotante',
  Octave: 'poulpe : voix douce, un peu rêveuse',
  Crabouille: 'crabe : petite voix pincée et drôle',
  Bulle: 'phoque : voix tranquille et bienveillante',
  Marguerite: 'vache : grosse voix douce, très lente',
  Patouille: 'petit cochon : voix gourmande et rieuse',
  Cocotte: 'poule : voix de maman un peu inquiète',
  'Câlin': 'âne : voix timide et lente',
  Biquette: 'chèvre : petite voix espiègle',
  Pacha: 'jeune lion : voix qui veut faire le grand',
  Baobab: 'vieil éléphant : voix grave et lente',
  Gigi: 'girafe : voix douce, venue de très haut',
  Rayure: 'zèbre : voix vive de petit',
  Bouboule: 'hippopotame : voix ronde et paresseuse',
  Mangue: 'petit singe : voix vive et coquine',
  Siffleuse: 'marmotte : voix ensommeillée',
  Pignon: 'écureuil : voix rapide et pétillante',
  'Châtaigne': 'hérissonne : petite voix craintive',
  Lichen: 'cerf : voix noble et calme',
  Givre: 'ourson polaire : voix curieuse, toute douce',
};

/** Personnages présents sur la page, avec leur conseil de voix. */
export function charactersOn(text) {
  return Object.keys(CHARACTERS).filter((n) => new RegExp('(^|[^\\wÀ-ÿ])' + n + '($|[^\\wÀ-ÿ])').test(text)).map((n) => ({ name: n, tip: CHARACTERS[n] }));
}

/** Indications de lecture pour la page i (comme des didascalies au théâtre). */
export function cuesFor(pages, i) {
  const t = pages[i] || '', out = [];
  if (i === 0) out.push('Voix posée, souriante');
  if (/chuchot|murmur|tout bas|à l['’]oreille/i.test(t)) out.push('En chuchotant par moments');
  if (/inspire|respire|on souffle|tu souffles|souffle(z)? (avec|tout doucement)/i.test(t)) out.push('Respirez vraiment, avec l’enfant');
  if (/\b(blou|plouf|crac|chhh|ooou|hou|coâ|cri-cri|tic|toc|tchou|meuh|piou|ding|boum|pschhh|wiiiz|fuiit|crrr)\b/i.test(t)) out.push('Faites les bruits avec la voix');
  if (/«/.test(t)) out.push('Changez un peu de voix pour les personnages');
  if (pages.length > 2 && i === pages.length - 2) out.push('Ralentissez peu à peu');
  if (i === pages.length - 1) out.push('Très lentement, presque en murmurant');
  return out;
}

/** Nombre de mots d'une page (pour le débit). */
export const wordCount = (t) => (String(t).match(/[\wÀ-ÿ’']+/g) || []).length;

/**
 * Le « coach » après une prise : quelques conseils simples, en fonction de l'analyse du son.
 * a = analyse de master.js, words = nombre de mots de la page.
 */
export function coach(a, words) {
  if (!a) return [];
  const out = [];
  const talk = Math.max(1, a.end - a.start);
  const wpm = words / (talk / 60);
  // Le micro enregistre sans réglage automatique du téléphone : une voix normale arrive assez bas, c'est voulu
  // (le volume est remis à niveau ensuite). On ne prévient que si la voix se perd vraiment dans le bruit.
  const snr = a.floor > 0 ? a.rms / a.floor : 99;
  if (a.clip > 0.0008) out.push({ k: 'warn', t: 'Le son sature : éloignez un peu le téléphone' });
  else if (a.rms < 0.004) out.push({ k: 'warn', t: 'On vous entend à peine : rapprochez le téléphone de votre bouche' });
  if (snr < 4 && a.rms >= 0.004) out.push({ k: 'warn', t: 'Bruit de fond : cherchez un coin plus calme' });
  if (words > 12 && wpm > 165) out.push({ k: 'warn', t: 'Un peu rapide : prenez votre temps, c’est l’heure du dodo' });
  if (!out.length) out.push({ k: 'ok', t: wpm < 135 ? 'Parfait : belle voix de conteur !' : 'Parfait !' });
  return out;
}
