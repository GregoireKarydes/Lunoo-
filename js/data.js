// Données de l'appli : animaux, couleurs, moments du rituel, histoires fournies.

export const PALETTES = {
  lavande: { label: 'Lavande', body: '#7D74E6', belly: '#C9C3F2', bg: '#EEEBFB' },
  corail: { label: 'Corail', body: '#F07A4A', belly: '#FBE3D3', bg: '#FDEEE4' },
  ciel: { label: 'Ciel', body: '#4FA3E8', belly: '#D3E6F7', bg: '#E8F2FB' },
  miel: { label: 'Miel', body: '#F2B01E', belly: '#F8E6B8', bg: '#FCF3DC' },
  menthe: { label: 'Menthe', body: '#3DB58A', belly: '#CFEDE1', bg: '#E7F6EF' },
  rose: { label: 'Rose', body: '#EE6FA0', belly: '#FAD9E6', bg: '#FCEDF3' },
};

export const ANIMALS = {
  hibou: { label: 'Hibou', art: 'le hibou', de: 'du hibou', palette: 'lavande' },
  renard: { label: 'Renard', art: 'le renard', de: 'du renard', palette: 'corail' },
  lapin: { label: 'Lapin', art: 'le lapin', de: 'du lapin', palette: 'ciel' },
  ours: { label: 'Ourson', art: "l'ourson", de: "de l'ourson", palette: 'miel' },
  chat: { label: 'Chat', art: 'le chat', de: 'du chat', palette: 'menthe' },
  canard: { label: 'Canard', art: 'le canard', de: 'du canard', colors: { body: '#F7C948', belly: '#F2994A' } },
  coq: { label: 'Coq', art: 'le coq', de: 'du coq', colors: { body: '#F08A4B', belly: '#FFE9D6' } },
  grenouille: { label: 'Grenouille', art: 'la grenouille', de: 'de la grenouille', colors: { body: '#5FB85A', belly: '#C8EBB0' } },
  castor: { label: 'Castor', art: 'le castor', de: 'du castor', colors: { body: '#A0673F', belly: '#E8C9A6' } },
  pingouin: { label: 'Pingouin', art: 'le pingouin', de: 'du pingouin', colors: { body: '#2F3550', belly: '#F4F1EA' } },
  chien: { label: 'Chien', art: 'le chien', de: 'du chien', colors: { body: '#D9A066', belly: '#F6E3C8' } },
  mouton: { label: 'Mouton', art: 'le mouton', de: 'du mouton', colors: { body: '#5B4B45', belly: '#F7F3EC' }, lid: '#F7F3EC', eyePatch: '#F7F3EC' },
  // La Baie des Coquillages
  baleine: { label: 'Baleine', art: 'la baleine', de: 'de la baleine', colors: { body: '#4F7FD1', belly: '#CFE0F7' } },
  dauphin: { label: 'Dauphin', art: 'le dauphin', de: 'du dauphin', colors: { body: '#6FA8C9', belly: '#E3F1F8' } },
  tortue: { label: 'Tortue', art: 'la tortue', de: 'de la tortue', colors: { body: '#7CB86A', belly: '#B98A4E' } },
  poulpe: { label: 'Poulpe', art: 'le poulpe', de: 'du poulpe', colors: { body: '#E8738A', belly: '#F9C7D1' } },
  crabe: { label: 'Crabe', art: 'le crabe', de: 'du crabe', colors: { body: '#EE6A4C', belly: '#FDD9C9' } },
  phoque: { label: 'Phoque', art: 'le phoque', de: 'du phoque', colors: { body: '#9AA3B4', belly: '#E6E9EF' } },
  // La Ferme des Tournesols
  vache: { label: 'Vache', art: 'la vache', de: 'de la vache', colors: { body: '#F7F3EC', belly: '#F4B6C2' }, lid: '#1F2250' },
  cochon: { label: 'Cochon', art: 'le cochon', de: 'du cochon', colors: { body: '#F4A9B8', belly: '#F9D2DA' } },
  poule: { label: 'Poule', art: 'la poule', de: 'de la poule', colors: { body: '#E6B07A', belly: '#FBE6CF' } },
  ane: { label: 'Âne', art: 'l’âne', de: 'de l’âne', colors: { body: '#9C9A9F', belly: '#E7E3DE' } },
  chevre: { label: 'Chèvre', art: 'la chèvre', de: 'de la chèvre', colors: { body: '#EDE4D3', belly: '#FFFFFF' } },
  // La Grande Savane
  lion: { label: 'Lion', art: 'le lion', de: 'du lion', colors: { body: '#F2B84B', belly: '#FCE6B5' } },
  elephant: { label: 'Éléphant', art: 'l’éléphant', de: 'de l’éléphant', colors: { body: '#A3A9C2', belly: '#E4C6CF' } },
  girafe: { label: 'Girafe', art: 'la girafe', de: 'de la girafe', colors: { body: '#F5CF6B', belly: '#FBEBC0' } },
  zebre: { label: 'Zèbre', art: 'le zèbre', de: 'du zèbre', colors: { body: '#FAFAF7', belly: '#B8B8C2' } },
  hippo: { label: 'Hippopotame', art: 'l’hippopotame', de: 'de l’hippopotame', colors: { body: '#9A8FC2', belly: '#D9C6E6' } },
  singe: { label: 'Singe', art: 'le singe', de: 'du singe', colors: { body: '#A86B45', belly: '#F2D3B3' } },
  // Les Montagnes Bleues et la Banquise
  marmotte: { label: 'Marmotte', art: 'la marmotte', de: 'de la marmotte', colors: { body: '#B78755', belly: '#EBD3B2' } },
  ecureuil: { label: 'Écureuil', art: 'l’écureuil', de: 'de l’écureuil', colors: { body: '#D9773E', belly: '#F8DCC2' } },
  herisson: { label: 'Hérisson', art: 'le hérisson', de: 'du hérisson', colors: { body: '#7A5B48', belly: '#EFD8BF' } },
  cerf: { label: 'Cerf', art: 'le cerf', de: 'du cerf', colors: { body: '#B57A4E', belly: '#F0DCC4' } },
  oursblanc: { label: 'Ours blanc', art: 'l’ours blanc', de: 'de l’ours blanc', colors: { body: '#F3F6F9', belly: '#D6E2EC' }, lid: '#1F2250' },
};

// Chaque moment a son animal : l'enfant le reconnaît d'un coup d'œil, même sans lire.
export const MOMENT_ANIMALS = {
  reveil: 'coq', manger: 'ours', douche: 'grenouille', bain: 'canard', dents: 'castor',
  habiller: 'pingouin', jeu: 'chien', ecole: 'renard', creche: 'lapin', nounou: 'ours', sortie: 'lapin', calme: 'chat',
  perso: 'renard',
  histoire: 'mouton', apprendre: 'singe', video: 'lapin', sieste: 'chat', dodo: 'hibou', nuit: 'hibou', soon: 'hibou', libre: 'renard',
};
export const momentAnimal = (kind) => MOMENT_ANIMALS[kind] || 'renard';

// Quand le moment est fait, en attendant le suivant : animal par défaut et « temps libre ».
export const DONE_SAY = {
  habiller: 'Les habits sont mis !', manger: 'Le repas, c’est fini !', douche: 'La douche, c’est fait !', bain: 'Le bain, c’est fait !',
  dents: 'Les dents sont toutes propres !', ecole: 'Le cartable est prêt !', creche: 'Le sac est prêt !', nounou: 'Le sac est prêt !', sortie: 'Les chaussures sont mises !', calme: 'Pause calme réussie !',
};

export const MOMENTS = {
  jeu: { label: 'Jeu', bg: '#FCEBC0', dark: false, light: 1, text: 'On joue encore un peu !', icon: 'jeu' },
  bain: { label: 'Bain', bg: '#D6EEF7', dark: false, light: 0.85, text: "C'est l'heure du bain", icon: 'bain' },
  calme: { label: 'Temps calme', bg: '#D7EFE3', dark: false, light: 0.6, text: 'On se pose tout doucement', icon: 'calme' },
  histoire: { label: 'Histoires', bg: '#2E2850', dark: true, light: 0.35, text: 'Il était une fois…', icon: 'histoire' },
  nuit: { label: 'Nuit', bg: '#000000', dark: true, light: 0, text: 'Bonne nuit', icon: 'nuit' },
};

// Horloge intelligente : types de créneaux de la journée.
// reveil et sieste suivent les réglages du réveil ; dodo ouvre la période de sommeil.
export const CLOCK_TYPES = {
  reveil: { label: 'Réveil', say: "C'est l'heure de se lever !", bg: '#FDE7B0', icon: 'sun' },
  manger: { label: 'Manger', say: "C'est l'heure de manger !", bg: '#FFE0CC', icon: 'manger' },
  douche: { label: 'Douche', say: "C'est l'heure de la douche !", bg: '#D6EEF7', icon: 'douche' },
  bain: { label: 'Bain', say: "C'est l'heure du bain !", bg: '#D6EEF7', icon: 'bain' },
  dents: { label: 'Dents', say: "On se brosse les dents !", bg: '#E8F2FB', icon: 'dents' },
  habiller: { label: "S'habiller", say: "C'est l'heure de s'habiller !", bg: '#FCEDF3', icon: 'habiller' },
  jeu: { label: 'Jeu', say: "C'est l'heure de jouer !", bg: '#FCEBC0', icon: 'jeu' },
  ecole: { label: 'École', say: "C'est l'heure de partir à l'école !", bg: '#E6E3FA', icon: 'ecole' },
  creche: { label: 'Crèche', say: "C'est l'heure d'aller à la crèche !", bg: '#E6E3FA', icon: 'creche' },
  nounou: { label: 'Nounou', say: "C'est l'heure d'aller chez nounou !", bg: '#E6E3FA', icon: 'nounou' },
  sortie: { label: 'Dehors', say: "On va se promener !", bg: '#D7EFE3', icon: 'sortie' },
  calme: { label: 'Calme', say: 'Un moment tout calme', bg: '#D7EFE3', icon: 'calme' },
  histoire: { label: 'Histoire', say: "C'est l'heure de l'histoire", bg: '#E6E3FA', icon: 'histoire' },
  apprendre: { label: 'Apprendre', say: "C'est l'heure d'apprendre en s'amusant !", bg: '#FFF3E0', icon: 'star' },
  // Ludothèque : les vidéos choisies par les parents (ce moment n'est proposé que si la Ludothèque est activée).
  video: { label: 'Vidéos', say: "C'est l'heure des vidéos !", bg: '#E3ECFB', icon: 'tv' },
  sieste: { label: 'Sieste', say: "C'est l'heure de la sieste", bg: '#2E3270', dark: true, asleep: true, icon: 'nuit' },
  dodo: { label: 'Dodo', say: "C'est l'heure de dormir", bg: '#1F2250', dark: true, asleep: true, icon: 'nuit' },
  // Moment inventé par le parent : son nom, sa phrase, son pictogramme, son animal et sa couleur.
  perso: { label: 'Autre moment', say: "C'est l'heure !", bg: '#EDE7F6', icon: 'star' },
};

// École, crèche ou nounou : le même moment de la journée, selon où va l'enfant.
export const GARDE_TYPES = ['ecole', 'creche', 'nounou'];

// Ce que le parent peut choisir pour personnaliser un moment.
export const PICTOS = ['sun', 'habiller', 'manger', 'douche', 'bain', 'dents', 'jeu', 'ecole', 'creche', 'nounou', 'sortie', 'calme',
  'histoire', 'nuit', 'music', 'star', 'coeur', 'famille', 'piscine', 'velo', 'voiture', 'ballon', 'peinture', 'medecin', 'home'];
export const MOMENT_COLORS = ['#FCEBC0', '#FDE7B0', '#FFE0CC', '#FCEDF3', '#EDE7F6', '#E6E3FA', '#E8F2FB', '#D6EEF7', '#D7EFE3', '#F3E8D8'];

/**
 * Apparence d'un moment : celle de son type, puis ce que le parent a personnalisé
 * (label, say, icon, animal, bg). Ajoute « animal », l'animal à afficher.
 */
/**
 * L'animal de la nuit : celui que la famille a choisi pour le moment « Dodo » (par exemple le mouton
 * pour un enfant qui a peur du hibou). Il sert pour la veilleuse, l'écran « bientôt le matin » et tout ce qui dort.
 */
export function sleepAnimal(s) {
  const slots = (s && s.clock && s.clock.slots) || [];
  const d = slots.find((x) => x.type === 'dodo' && x.animal && ANIMALS[x.animal]);
  return d ? d.animal : momentAnimal('dodo');
}

export function slotInfo(sl) {
  const base = CLOCK_TYPES[sl.type] || CLOCK_TYPES.jeu;
  const o = { ...base, animal: momentAnimal(sl.type) };
  const label = (sl.label || '').trim(), say = (sl.say || '').trim();
  if (label) o.label = label;
  if (say) o.say = say;
  else if (label && sl.type === 'perso') o.say = `C'est l'heure : ${label} !`;
  if (sl.icon && ICONS[sl.icon]) o.icon = sl.icon;
  if (sl.animal && ANIMALS[sl.animal]) o.animal = sl.animal;
  if (sl.bg && !base.asleep) { o.bg = sl.bg; o.dark = false; }
  return o;
}

export const SOUNDS = {
  berceuse: { label: 'Berceuse de Brahms', music: true },
  melodie: { label: 'Mélodie douce', music: true },
  ventre: { label: 'Ventre de maman' },
  pluie: { label: 'Pluie douce' },
  vagues: { label: 'Vagues' },
  ronron: { label: 'Ronron' },
  coeur: { label: 'Battements' },
  blanc: { label: 'Bruit blanc' },
  rose: { label: 'Bruit rose' },
  nuit: { label: 'Grillons' },
  vent: { label: 'Vent doux' },
  ruisseau: { label: 'Ruisseau' },
  feu: { label: 'Feu de bois' },
  boite: { label: 'Boîte à musique' },
  // Ambiances réservées aux histoires (n'apparaissent pas dans les sons pour dormir)
  mer: { label: 'Fond de la mer', story: true },
  savane: { label: 'Soir dans la savane', story: true },
  ferme: { label: 'Soir à la ferme', story: true },
  montagne: { label: 'Alpage', story: true },
  neige: { label: 'Neige', story: true },
  aucun: { label: 'Silence' },
};

export const ICONS = {
  jeu: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.1-1.5h7l1.1 1.5A3 3 0 0 0 22 15l-.7-6.4A4 4 0 0 0 17.3 5z',
  bain: 'M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3zM6 12V5a2 2 0 0 1 4 0',
  calme: 'M2 12h20M6 8h12M9 4h6M6 16h12',
  histoire: 'M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z',
  nuit: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  back: 'M15 18l-6-6 6-6',
  next: 'M9 6l6 6-6 6',
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  mic: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM5 10a7 7 0 0 0 14 0M12 17v5',
  check: 'M20 6 9 17l-5-5',
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  sound: 'M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  close: 'M6 6l12 12M18 6L6 18',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  manger: 'M7 2v8a2 2 0 0 0 4 0V2M9 2v20M17 2c-1.7 0-3 2.2-3 5s1.3 4 3 4v11M17 2v9',
  douche: 'M4 20V8a5 5 0 0 1 10 0M11 8h6l-1 3h-4zM12 14v1M15 14v1M18 14v1M12 18v1M15 18v1M18 18v1',
  dents: 'M2 15h11M13 13h8v4h-8zM14 13V9M17 13V9M20 13V9',
  habiller: 'M8 3l4 3 4-3 5 4-3 4-2-1v11H8V10l-2 1-3-4z',
  ecole: 'M6 8a6 6 0 0 1 12 0v12H6zM9 14h6M9 4.5V3h6v1.5',
  sortie: 'M12 22v-6M8 16h8l-4-6 3 0-3-6-3 6h3z',
  creche: 'M3 14h8v7H3zM13 14h8v7h-8zM8 3h8v8H8z',
  nounou: 'M3 11l9-8 9 8M5 10v10h14V10M12 18s-3.2-1.9-3.2-3.9a1.7 1.7 0 0 1 3.2-.8 1.7 1.7 0 0 1 3.2.8c0 2-3.2 3.9-3.2 3.9z',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z',
  coeur: 'M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z',
  famille: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2 20a6 6 0 0 1 12 0M14.5 15.5A4.5 4.5 0 0 1 22 20',
  piscine: 'M2 17c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 21c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 14V5a2 2 0 0 1 4 0M16 14V5a2 2 0 0 0-4 0M8 9h8',
  velo: 'M5.5 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18.5 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 14.5l4-7h5l4 7M9.5 7.5l3 7h-7M14 5h2.5',
  voiture: 'M3 16v-4l2-5h14l2 5v4zM5 16v2.5h3V16M16 16v2.5h3V16M3 12h18M7 14h.01M17 14h.01',
  ballon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M3 12h18M5.6 5.6c3.5 3.5 9.3 3.5 12.8 0M5.6 18.4c3.5-3.5 9.3-3.5 12.8 0',
  peinture: 'M18 3l3 3-9 9-3-3zM9 12l-3 3c-2 2-1 4-3 6 3 0 5-.5 6.5-2l2.5-2.5',
  medecin: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  tv: 'M3 7h18v12H3zM8 3l4 4 4-4M10.5 10.5v5l4-2.5z',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
};

// Les histoires fournies sont dans stories.js.
export { BUILTIN_STORIES, LEGACY_STORIES } from './stories.js';

// Les coins du pays de Lunoo (pour ranger les histoires).
export const WORLDS = {
  bois: { short: 'Forêt', label: 'La forêt des Noisetiers', animal: 'ours' },
  ferme: { short: 'Ferme', label: 'La Ferme des Tournesols', animal: 'vache' },
  mer: { short: 'Mer', label: 'La Baie des Coquillages', animal: 'baleine' },
  savane: { short: 'Savane', label: 'La Grande Savane', animal: 'lion' },
  montagne: { short: 'Montagne', label: 'Les Montagnes Bleues', animal: 'marmotte' },
  banquise: { short: 'Banquise', label: 'La Banquise', animal: 'pingouin' },
  ciel: { short: 'Ciel', label: 'Le ciel de Lunoo', animal: 'hibou' },
  // Histoires pour apprendre (en journée) : couleurs, chiffres, lettres, langues…
  apprendre: { short: 'Apprendre', label: 'Apprendre en s’amusant', animal: 'singe' },
};
export const WORLD_ORDER = ['bois', 'ferme', 'mer', 'savane', 'montagne', 'banquise', 'ciel', 'apprendre'];
// Niveaux des histoires « Apprendre ».
export const LEVELS = { petits: { label: 'Petits', ages: '3–5 ans' }, grands: { label: 'Grands', ages: '5–8 ans' } };

export function storyText(t, child) {
  const a = ANIMALS.hibou;
  return t
    .split('{P}').join(child.name || 'mon petit')
    .split('{AL}').join(a.label)
    .split('{A}').join(a.art);
}

// Durée estimée (voix de la tablette, débit lent) et catégorie de longueur.
export function storyMinutes(pages) {
  const words = pages.join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 100 + pages.length * 1.2 / 60));
}
export function storyLength(min) {
  return min <= 3 ? { id: 'courte', label: 'Courte' } : (min <= 6 ? { id: 'moyenne', label: 'Moyenne' } : { id: 'longue', label: 'Longue' });
}

// Met une majuscule en début de phrase après remplacement.
export function storyPage(t, child) {
  const s = storyText(t, child);
  return s.replace(/(^|[.!?]\s+|«\s)([a-zàâçéèêëîïôûùüÿñæœ])/g, (m, p, c) => p + c.toUpperCase());
}

// ---------- Ce que dit l'animal quand l'enfant le touche ----------
// Phrases bienveillantes, variées, qui conviennent à une fille comme à un garçon. {P} = prénom.
const TALK = {
  reveil: [
    'Bonjour {P} ! Le soleil est levé, une nouvelle journée commence.',
    'Coucou {P} ! Tu as bien dormi ? Le coq te souhaite une très belle journée.',
    'Debout, petit soleil ! Étire-toi bien, tout doucement, comme le coq.',
  ],
  habiller: [
    '{P}, c’est le moment de s’habiller. Qu’est-ce que tu choisis aujourd’hui ?',
    'On met ses habits, {P}. Un bras, puis l’autre, tranquillement. Tu sais faire !',
    'Le pingouin a mis son nœud papillon. Et toi, {P}, tu mets quoi aujourd’hui ?',
    'C’est l’heure de s’habiller. Prends ton temps, tu y arrives très bien.',
  ],
  manger: [
    'À table, {P} ! Manger, ça donne de l’énergie pour jouer et grandir.',
    'C’est l’heure de manger. L’ourson a hâte de se régaler avec toi.',
    '{P}, on va manger. Tu peux goûter un petit peu de tout, c’est courageux.',
    'Miam, c’est l’heure du repas ! On se lave les mains avant ?',
  ],
  ecole: [
    '{P}, c’est l’heure de l’école. Tu vas apprendre plein de belles choses aujourd’hui.',
    'Le renard a préparé son cartable. On se prépare pour l’école ?',
    'C’est l’heure de partir à l’école. Passe une très belle journée, {P} !',
  ],
  creche: [
    '{P}, c’est l’heure d’aller à la crèche. Tes copains t’attendent pour jouer !',
    'Le lapin a préparé son sac. On y va, à la crèche ?',
    'C’est l’heure de la crèche. Passe une très belle journée, {P} !',
  ],
  nounou: [
    '{P}, c’est l’heure d’aller chez nounou. Elle sera contente de te voir !',
    'L’ourson a préparé son sac. On part chez nounou ?',
    'C’est l’heure d’aller chez nounou. Passe une très belle journée, {P} !',
  ],
  jeu: [
    'C’est l’heure de jouer, {P} ! À quoi as-tu envie de jouer ?',
    'Le chien veut jouer avec toi ! Amuse-toi bien.',
    'Temps de jeu ! Construis, dessine, invente : c’est toi qui choisis.',
  ],
  sortie: [
    'On va dehors, {P} ! N’oublie pas tes chaussures.',
    'C’est l’heure de prendre l’air. Le lapin adore sauter dans l’herbe.',
    'Dehors, on peut courir, regarder les nuages et écouter les oiseaux.',
  ],
  douche: [
    '{P}, c’est l’heure de la douche. L’eau toute chaude va te faire du bien.',
    'Hop, à la douche ! Après, tu sentiras tout bon.',
    'La grenouille adore l’eau. On y va, {P} ?',
  ],
  bain: [
    'C’est l’heure du bain, {P}. Le canard t’attend avec plein de bulles !',
    'Un bon bain tout chaud, ça fait du bien après une belle journée.',
    'Plouf ! C’est l’heure du bain. On joue un peu avec les bulles ?',
  ],
  dents: [
    '{P}, c’est l’heure de se brosser les dents. Deux minutes, et ton sourire va briller !',
    'Le castor prend bien soin de ses dents. On fait comme lui ?',
    'On brosse en haut, en bas, partout, avec des petits cercles. Tu sais faire !',
  ],
  calme: [
    'C’est un moment tout calme, {P}. On respire doucement, comme le chat.',
    'Pose-toi un peu. Inspire… et souffle tout doucement.',
    'Un moment calme pour se reposer. Tu peux regarder un livre ou faire un câlin.',
  ],
  histoire: [
    'C’est l’heure de l’histoire, {P}. Installe-toi bien confortablement.',
    'Le mouton connaît plein d’histoires. Tout le monde est bien installé ?',
  ],
  video: [
    'C’est l’heure des vidéos, {P} ! Un grand va les lancer pour toi.',
    'Le lapin adore les vidéos. Tu t’installes bien confortablement ?',
  ],
  apprendre: [
    'C’est l’heure d’apprendre, {P} ! On va découvrir plein de choses en s’amusant.',
    'Le singe adore apprendre. Tu viens découvrir quelque chose de nouveau avec lui ?',
  ],
  sieste: [
    'C’est l’heure de la sieste, {P}. Une petite pause pour reprendre des forces.',
    'Chut… le chat fait la sieste. Toi aussi, tu peux te reposer un peu.',
  ],
  dodo: [
    'C’est l’heure de dormir, {P}. {A} te souhaite une très douce nuit.',
    'La journée est finie. Tu as fait plein de belles choses aujourd’hui. Bonne nuit, {P}.',
    'Ferme les yeux tout doucement. {A} veille sur toi.',
  ],
};
const DONE_TALK = [
  'Bravo {P} ! Tu as du temps libre : tu peux jouer, dessiner ou te reposer.',
  'Tu as très bien fait ça. Profite de ton temps libre, {P}.',
  'Tu as bien travaillé. En attendant, joue tranquillement.',
  'Super, {P} ! Maintenant, un peu de temps libre rien que pour toi.',
];
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

/**
 * Phrase dite par l'animal du moment (ou le renard en temps libre), avec ce qui vient ensuite.
 * cur et next : un créneau de la journée (avec ses personnalisations) ou simplement son type.
 */
export function momentTalk(cur, name, next, waiting = false) {
  const sl = typeof cur === 'string' ? { type: cur } : (cur || {});
  const type = sl.type, info = slotInfo(sl), custom = !!((sl.say || '').trim() || (type === 'perso'));
  const n = name || '';
  const art = (ANIMALS[info.animal] && ANIMALS[info.animal].art) || 'ton ami';
  const fill = (t) => t.split('{P}').join(n).split('{A}').join(art.charAt(0).toUpperCase() + art.slice(1)).replace(/\s+,/g, ',').replace(/^,\s*/, '');
  let main;
  if (waiting) main = `${DONE_SAY[type] || 'C’est fait !'} ${fill(pickOne(DONE_TALK))}`;
  else if (custom) main = n ? `${n}, ${info.say.charAt(0).toLowerCase()}${info.say.slice(1)}` : info.say;
  else {
    // Si la famille a choisi un autre animal pour ce moment, on ne parle pas de l'animal par défaut.
    const def = ANIMALS[momentAnimal(type)];
    let lines = TALK[type] || ['Coucou {P} !'];
    if (info.animal !== momentAnimal(type) && def) { const f = lines.filter((l) => l.toLowerCase().indexOf(def.label.toLowerCase()) < 0); if (f.length) lines = f; }
    main = fill(pickOne(lines));
  }
  // On n'annonce plus le moment suivant : « après, ce sera l'heure de dormir » à 8 h du matin troublait l'enfant.
  const nx = '';
  return (main + nx).replace(/de le /g, 'du ').replace(/de les /g, 'des ');
}
