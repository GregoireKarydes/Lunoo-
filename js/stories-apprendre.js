// Le coin « Apprendre » du pays de Lunoo : 24 petites histoires pour découvrir des choses en s'amusant.
// Deux niveaux : « petits » (3–5 ans) et « grands » (5–8 ans). Comme toutes les histoires, elles sont lues
// par un proche. Chaque page porte des « images » (cards) qui s'affichent sur l'écran pendant la lecture :
// le proche les fait apparaître au bon mot depuis le studio (sinon elles défilent d'elles-mêmes).
// Ces histoires sont interactives : elles sont faites pour la journée (pas pour s'endormir).
// L'enfant est tutoyé, au présent, sans accord au masculin ni au féminin. {P} = son prénom.

// Images : emoji + mot (+ mot étranger), couleur, forme, main (doigt), nombre, lettre, opération.
const E = (e, t, sub, lang, hint) => ({ e, t, sub, lang, hint });
const C = (color, t, sub, lang, hint) => ({ kind: 'color', color, t, sub, lang, hint });
const S = (shape, color, t) => ({ kind: 'shape', shape, color, t });
const H = (f, t) => ({ kind: 'hand', f, t });
const N = (n, e) => ({ kind: 'number', n, e });
const L = (letter, e, t) => ({ kind: 'letter', letter, e, t });
const OP = (a, op, b, e, res) => ({ kind: 'op', a, op, b, e, res: !!res });

const base = (o) => ({ world: 'apprendre', learn: true, amb: null, fx: {}, ...o });

export const STORIES_APPRENDRE = [
  // ===================== Petits (3–5 ans) =====================
  base({
    id: 'app-doigts', level: 'petits', title: 'Les cinq amis de ta main', animal: 'lapin', bg: '#FCE7EE',
    pages: [
      'Bonjour, {P} ! C’est Pompon, le petit lapin. Aujourd’hui, je te présente cinq amis qui vivent tout près de toi. Ils sont toujours avec toi, du matin au soir. Tu devines où ils habitent ? Sur ta main ! Montre-moi ta main, toute grande ouverte.',
      'Le premier, c’est le pouce. Il est court et costaud, et il se tient un peu à l’écart. C’est lui qui dit « super ! » quand tout va bien. Lève ton pouce, comme ça ! Et à côté de lui, voici l’index : c’est le doigt qui montre. Montre-moi la fenêtre avec ton index !',
      'Au milieu, il y a le majeur. C’est le plus grand de tous, il dépasse un peu, comme une petite tour. Et juste à côté, voici l’annulaire, le doigt où les grands mettent parfois une bague. Touche ton majeur, puis ton annulaire.',
      'Et le dernier, tout au bout, c’est le plus petit : l’auriculaire. On l’appelle aussi le petit doigt. Il est tout mignon. Fais-lui un petit coucou en le remuant !',
      'On compte tous ensemble : le pouce, un. L’index, deux. Le majeur, trois. L’annulaire, quatre. Et le petit doigt, cinq ! Cinq amis sur une main… et cinq autres sur l’autre main. Bravo, {P} : tu connais tous les doigts de ta main !',
    ],
    cards: {
      0: [H('all', 'Ta main')],
      1: [H(0, 'Le pouce'), H(1, 'L’index')],
      2: [H(2, 'Le majeur'), H(3, 'L’annulaire')],
      3: [H(4, 'Le petit doigt')],
      4: [N(5, '🖐️')],
    },
  }),
  base({
    id: 'app-couleurs', level: 'petits', title: 'Caramel et l’arc-en-ciel', animal: 'ours', bg: '#FFF1D6',
    pages: [
      'Après la pluie, Caramel, le petit ourson, sort de sa cabane. Et là, dans le ciel, il voit un arc-en-ciel immense ! « Oh, toutes ces couleurs ! Tu m’aides à les trouver, {P} ? »',
      'La première couleur, c’est le rouge, comme une fraise bien mûre. Puis l’orange, comme une carotte croquante. Et voici le jaune, comme le soleil qui brille. Tu vois quelque chose de jaune autour de toi ?',
      'Ensuite vient le vert, comme l’herbe du jardin et les feuilles des arbres. Puis le bleu, comme le ciel et la mer. Cherche quelque chose de bleu dans la pièce !',
      'Et tout en bas de l’arc-en-ciel, le violet, comme une petite prune. Caramel est ravi. « Rouge, orange, jaune, vert, bleu, violet ! » Tu les répètes avec lui ?',
      'Ce soir, l’arc-en-ciel s’efface tout doucement. Mais les couleurs, elles, restent partout autour de toi. Bravo, {P} : tu connais les couleurs de l’arc-en-ciel !',
    ],
    cards: {
      1: [C('#E53935', 'Rouge'), C('#FB8C00', 'Orange'), C('#FDD835', 'Jaune')],
      2: [C('#43A047', 'Vert'), C('#1E88E5', 'Bleu')],
      3: [C('#8E24AA', 'Violet')],
      4: [E('🌈', 'L’arc-en-ciel')],
    },
  }),
  base({
    id: 'app-formes', level: 'petits', title: 'Brindille construit sa maison', animal: 'castor', bg: '#E8F5E9',
    pages: [
      'Brindille, le castor, veut construire une maison pour ses amis. Il a des morceaux de bois de toutes les formes. « Tu m’aides, {P} ? Il faut bien les reconnaître ! »',
      'Pour les murs, il prend un carré : quatre côtés tous pareils. Pour le toit, un triangle : trois côtés et une pointe en haut. Dessine un triangle en l’air avec ton doigt !',
      'Pour la fenêtre, un cercle, tout rond comme un ballon. Et pour la porte, un rectangle : un peu comme un carré, mais tout en longueur.',
      'Il reste deux morceaux. Une étoile, avec ses cinq branches, que Brindille accroche sur le toit. Et un cœur, qu’il pose sur la porte, pour dire « bienvenue ».',
      'Voilà la maison terminée ! Carré, triangle, cercle, rectangle, étoile et cœur. Bravo, {P} : tu connais toutes les formes !',
    ],
    cards: {
      1: [S('carre', '#1E88E5', 'Le carré'), S('triangle', '#E53935', 'Le triangle')],
      2: [S('cercle', '#FDD835', 'Le cercle'), S('rectangle', '#43A047', 'Le rectangle')],
      3: [S('etoile', '#FB8C00', 'L’étoile'), S('coeur', '#E91E63', 'Le cœur')],
      4: [E('🏠', 'La maison')],
    },
  }),
  base({
    id: 'app-compter', level: 'petits', title: 'Cocotte compte ses œufs', animal: 'poule', bg: '#FFF8E1',
    pages: [
      'À la ferme des Tournesols, Cocotte, la poule, a pondu des œufs. Mais combien ? Elle ne s’en souvient plus ! « Tu m’aides à compter, {P} ? On compte sur nos doigts. »',
      'Un œuf, tout blanc. Deux œufs, côte à côte. Lève un doigt, puis deux doigts !',
      'Trois œufs… quatre œufs… Cocotte glousse de joie. Tu montres quatre doigts ?',
      'Cinq œufs, toute une main ! Six œufs… sept œufs… On continue !',
      'Huit œufs, neuf œufs… et dix œufs ! Toutes tes mains sont ouvertes. « Dix ! » s’écrie Cocotte. Bravo, {P} : tu sais compter jusqu’à dix !',
    ],
    cards: {
      1: [N(1, '🥚'), N(2, '🥚')],
      2: [N(3, '🥚'), N(4, '🥚')],
      3: [N(5, '🥚'), N(6, '🥚'), N(7, '🥚')],
      4: [N(8, '🥚'), N(9, '🥚'), N(10, '🥚')],
    },
  }),
  base({
    id: 'app-fruits', level: 'petits', title: 'Le panier de Patouille', animal: 'cochon', bg: '#FDE7EC',
    pages: [
      'Patouille, le petit cochon, part au marché avec son grand panier. « Je veux plein de fruits, {P} ! Tu les reconnais avec moi ? »',
      'Il prend une pomme, rouge et croquante. Puis une banane, jaune et toute courbée. Tu aimes la banane ?',
      'Ensuite, une fraise, petite et sucrée, et une poire, en forme de goutte. Patouille sent la poire : « Hmm, qu’elle sent bon ! »',
      'Il ajoute des cerises, qui vont toujours par deux, et une grappe de raisin, pleine de petites billes.',
      'Pour finir, une orange, toute ronde, et un ananas, avec sa couronne de feuilles. Le panier est plein ! Bravo, {P} : tu connais plein de fruits !',
    ],
    cards: {
      1: [E('🍎', 'La pomme'), E('🍌', 'La banane')],
      2: [E('🍓', 'La fraise'), E('🍐', 'La poire')],
      3: [E('🍒', 'Les cerises'), E('🍇', 'Le raisin')],
      4: [E('🍊', 'L’orange'), E('🍍', 'L’ananas')],
    },
  }),
  base({
    id: 'app-legumes', level: 'petits', title: 'Le potager de Marguerite', animal: 'vache', bg: '#E8F5E9',
    pages: [
      'Derrière l’étable, Marguerite, la vache, a un potager. Aujourd’hui, c’est la récolte ! « Viens, {P}, on va voir ce qui a poussé. »',
      'Dans la terre, on tire sur des feuilles… et hop, une carotte, toute orange ! Puis une pomme de terre, cachée sous la terre.',
      'Sur les tiges, il y a des tomates, rouges et rondes, et un concombre, long et vert.',
      'Au milieu du potager, un brocoli, qui ressemble à un petit arbre. Et une salade, avec ses feuilles toutes frisées.',
      'Il y a même un épi de maïs, plein de grains jaunes, et une aubergine, toute violette. Le panier déborde ! Bravo, {P} : tu connais plein de légumes !',
    ],
    cards: {
      1: [E('🥕', 'La carotte'), E('🥔', 'La pomme de terre')],
      2: [E('🍅', 'La tomate'), E('🥒', 'Le concombre')],
      3: [E('🥦', 'Le brocoli'), E('🥬', 'La salade')],
      4: [E('🌽', 'Le maïs'), E('🍆', 'L’aubergine')],
    },
  }),
  base({
    id: 'app-cris', level: 'petits', title: 'Qui fait meuh ?', animal: 'chien', bg: '#FFF1D6',
    fx: { 1: 'meuh', 3: 'poussins' },
    pages: [
      'Biscuit, le chien, se promène dans la ferme. Il entend plein de bruits. « Qui fait ces bruits, {P} ? On joue aux devinettes ! »',
      'Meuh ! C’est la vache. Et ouaf ouaf ? C’est moi, le chien ! Tu sais faire « meuh » ?',
      'Miaou… c’est le chat, qui s’étire au soleil. Bêê… c’est le mouton, tout frisé.',
      'Coin coin ! C’est le canard, qui barbote dans la mare. Et cocorico ! C’est le coq, qui chante très fort.',
      'Et groin groin ? C’est le cochon, qui se roule dans la boue ! Bravo, {P} : tu reconnais les cris des animaux de la ferme. Tu me fais ton cri préféré ?',
    ],
    cards: {
      1: [E('🐮', 'La vache', 'meuh !'), E('🐶', 'Le chien', 'ouaf !')],
      2: [E('🐱', 'Le chat', 'miaou !'), E('🐑', 'Le mouton', 'bêê !')],
      3: [E('🦆', 'Le canard', 'coin coin !'), E('🐓', 'Le coq', 'cocorico !')],
      4: [E('🐷', 'Le cochon', 'groin groin !')],
    },
  }),
  base({
    id: 'app-corps', level: 'petits', title: 'Rainette fait la gym', animal: 'grenouille', bg: '#E0F2F1',
    pages: [
      'Ce matin, Rainette, la grenouille, fait sa gymnastique. « Tu la fais avec moi, {P} ? On montre chaque partie de notre corps ! »',
      'On touche sa tête, tout en haut. Puis ses épaules, de chaque côté. Et on lève les bras, très haut !',
      'On touche ses genoux… et ses pieds, tout en bas. Tu y arrives sans plier les jambes ?',
      'Maintenant, le visage. On montre ses yeux, qui regardent. Son nez, qui sent. Sa bouche, qui parle. Et ses oreilles, qui écoutent.',
      'Rainette fait un grand saut. « Tête, épaules, genoux, pieds ! » Bravo, {P} : tu connais les parties de ton corps !',
    ],
    cards: {
      1: [E('🙂', 'La tête'), E('💪', 'Les bras')],
      2: [E('🦵', 'Les genoux'), E('🦶', 'Les pieds')],
      3: [E('👀', 'Les yeux'), E('👃', 'Le nez'), E('👄', 'La bouche'), E('👂', 'Les oreilles')],
      4: [E('🐸', 'Bravo !')],
    },
  }),
  base({
    id: 'app-contraires', level: 'petits', title: 'Grand et petit', animal: 'elephant', bg: '#ECEFF1',
    pages: [
      'Dans la Grande Savane, Baobab, le vieil éléphant, rencontre Pignon, le petit écureuil. « Tu es tout petit ! » dit Baobab. « Et toi, tu es très grand ! » répond Pignon. Ce sont des contraires, {P}.',
      'Grand et petit. Le contraire de grand, c’est petit. Fais-toi tout grand… puis tout petit !',
      'Chaud et froid. Le feu est chaud, la neige est froide. Fais semblant d’avoir froid : brrr !',
      'Le jour et la nuit. Le jour, le soleil brille. La nuit, la lune se lève. Et rapide et lent : le guépard court très vite, la tortue avance tout doucement.',
      'Baobab et Pignon rient ensemble. Grand et petit, chaud et froid, jour et nuit, rapide et lent. Bravo, {P} : tu connais les contraires !',
    ],
    cards: {
      1: [E('🐘', 'Grand'), E('🐭', 'Petit')],
      2: [E('🔥', 'Chaud'), E('❄️', 'Froid')],
      3: [E('☀️', 'Le jour'), E('🌙', 'La nuit'), E('🐆', 'Rapide'), E('🐢', 'Lent')],
    },
  }),
  base({
    id: 'app-anglais-1', level: 'petits', title: 'Hello, Flocon !', animal: 'pingouin', bg: '#E3F2FD',
    pages: [
      'Sur la banquise, Flocon, le petit pingouin, a un ami venu de très loin, qui parle anglais. « Je t’apprends quelques mots, {P} ? »',
      'Pour dire bonjour, en anglais, on dit : hello ! Et pour dire merci, on dit : thank you. Tu dis « hello » à Flocon ?',
      'Les couleurs, maintenant. Rouge, en anglais, se dit : red. Et bleu se dit : blue. Red, blue !',
      'Les animaux. Le chat, en anglais, se dit : cat. Et le chien se dit : dog. Cat, dog !',
      'Et pour compter : one, two, three. Un, deux, trois ! Flocon applaudit avec ses ailes. Bravo, {P} : tu connais déjà des mots en anglais. Goodbye !',
    ],
    cards: {
      1: [E('👋', 'Bonjour', 'hello', 'en', 'hé-lo'), E('🙏', 'Merci', 'thank you', 'en', 'fank-you')],
      2: [C('#E53935', 'Rouge', 'red', 'en', 'rède'), C('#1E88E5', 'Bleu', 'blue', 'en', 'blou')],
      3: [E('🐱', 'Le chat', 'cat', 'en', 'kat'), E('🐶', 'Le chien', 'dog', 'en', 'dog')],
      4: [N(1, '⭐'), N(2, '⭐'), N(3, '⭐'), E('👋', 'Au revoir', 'goodbye', 'en', 'goud-baï')],
    },
  }),
  base({
    id: 'app-espagnol-1', level: 'petits', title: '¡Hola, Mangue !', animal: 'singe', bg: '#FFF3E0',
    pages: [
      'Dans son grand arbre, Mangue, le petit singe, a appris l’espagnol avec un perroquet. « Tu veux l’apprendre aussi, {P} ? »',
      'Pour dire bonjour, en espagnol, on dit : hola ! Et pour dire merci : gracias. ¡Hola, Mangue !',
      'Les couleurs. Rouge, en espagnol, se dit : rojo. Et jaune se dit : amarillo. Rojo, amarillo !',
      'Les animaux. Le chat se dit : gato. Et le chien se dit : perro. Gato, perro !',
      'Et pour compter : uno, dos, tres. Un, deux, trois ! Mangue fait une pirouette. Bravo, {P} : tu parles déjà un peu espagnol. ¡Adiós !',
    ],
    cards: {
      1: [E('👋', 'Bonjour', 'hola', 'es', 'o-la'), E('🙏', 'Merci', 'gracias', 'es', 'gra-ci-as')],
      2: [C('#E53935', 'Rouge', 'rojo', 'es', 'ro-ro (r roulé)'), C('#FDD835', 'Jaune', 'amarillo', 'es', 'a-ma-ri-yo')],
      3: [E('🐱', 'Le chat', 'gato', 'es', 'ga-to'), E('🐶', 'Le chien', 'perro', 'es', 'pé-ro')],
      4: [N(1, '⭐'), N(2, '⭐'), N(3, '⭐'), E('👋', 'Au revoir', 'adiós', 'es', 'a-di-os')],
    },
  }),
  base({
    id: 'app-saisons', level: 'petits', title: 'Les quatre saisons de Lichen', animal: 'cerf', bg: '#F1F8E9',
    pages: [
      'Dans les Montagnes Bleues, Lichen, le grand cerf, a vu passer beaucoup d’années. « Chaque année, il y a quatre saisons, {P}. Je te les montre ? »',
      'Le printemps : les fleurs poussent, les oiseaux chantent, il fait doux. Puis l’été : il fait chaud, le soleil brille longtemps, on mange des glaces.',
      'L’automne : les feuilles deviennent rouges et jaunes, et tombent des arbres. On saute dans les tas de feuilles !',
      'L’hiver : il fait froid, la neige tombe, on met son bonnet et ses moufles. Brrr !',
      'Printemps, été, automne, hiver… et ça recommence ! Bravo, {P} : tu connais les quatre saisons. Et toi, quelle est ta saison préférée ?',
    ],
    cards: {
      1: [E('🌸', 'Le printemps'), E('☀️', 'L’été')],
      2: [E('🍂', 'L’automne')],
      3: [E('❄️', 'L’hiver')],
    },
  }),

  // ===================== Grands (5–8 ans) =====================
  base({
    id: 'app-voyelles', level: 'grands', title: 'Les voyelles de Noisette', animal: 'renard', bg: '#FFF3E0',
    pages: [
      'Noisette, le renard, a trouvé un trésor dans la forêt : six lettres magiques, les voyelles. « Sans elles, {P}, on ne pourrait dire aucun mot ! »',
      'La première, c’est A, comme avion. Puis E, comme escargot. Tu entends le « a » dans « avion » ?',
      'Ensuite I, comme île, et O, comme orange. Dis « o » en faisant une bouche toute ronde !',
      'Et voici U, comme usine, et Y, comme yack, un grand bœuf poilu des montagnes. Le Y est une voyelle un peu spéciale.',
      'A, E, I, O, U, Y ! Noisette les range dans son coffre. Bravo, {P} : tu connais les six voyelles. Tu sais trouver une voyelle dans ton prénom ?',
    ],
    cards: {
      1: [L('A', '✈️', 'avion'), L('E', '🐌', 'escargot')],
      2: [L('I', '🏝️', 'île'), L('O', '🍊', 'orange')],
      3: [L('U', '🏭', 'usine'), L('Y', '🐂', 'yack')],
    },
  }),
  base({
    id: 'app-abc-1', level: 'grands', title: 'L’abécédaire de la forêt (de A à M)', animal: 'ecureuil', bg: '#EFEBE9',
    pages: [
      'Pignon, l’écureuil, a décidé de ranger tous les animaux de la forêt… dans l’ordre de l’alphabet ! « Tu m’aides, {P} ? On commence par A. »',
      'A comme abeille. B comme baleine. C comme cheval. D comme dauphin.',
      'E comme éléphant. F comme fourmi. G comme girafe. H comme hérisson.',
      'I comme iguane. J comme jaguar. K comme koala. L comme lion. Et M comme mouton !',
      'De A à M, Pignon a rangé la moitié des animaux. Bravo, {P} ! La suite dans la prochaine histoire.',
    ],
    cards: {
      1: [L('A', '🐝', 'abeille'), L('B', '🐋', 'baleine'), L('C', '🐴', 'cheval'), L('D', '🐬', 'dauphin')],
      2: [L('E', '🐘', 'éléphant'), L('F', '🐜', 'fourmi'), L('G', '🦒', 'girafe'), L('H', '🦔', 'hérisson')],
      3: [L('I', '🦎', 'iguane'), L('J', '🐆', 'jaguar'), L('K', '🐨', 'koala'), L('L', '🦁', 'lion'), L('M', '🐑', 'mouton')],
    },
  }),
  base({
    id: 'app-abc-2', level: 'grands', title: 'L’abécédaire de la forêt (de N à Z)', animal: 'ecureuil', bg: '#EFEBE9',
    pages: [
      'Pignon reprend son grand rangement. « On en était à la lettre N, {P}. On continue jusqu’au bout de l’alphabet ! »',
      'N comme narval. O comme ours. P comme pingouin. Q comme quetzal, un oiseau de toutes les couleurs. R comme renard.',
      'S comme serpent. T comme tortue. U comme urubu, un grand oiseau d’Amérique. V comme vache.',
      'W comme wapiti, un grand cerf. X comme… un xylophone, pour faire de la musique. Y comme yack. Et Z comme zèbre !',
      'Toute la forêt est rangée, de A à Z ! Bravo, {P} : tu connais tout l’alphabet. On le chante ensemble ?',
    ],
    cards: {
      1: [L('N', '🐳', 'narval'), L('O', '🐻', 'ours'), L('P', '🐧', 'pingouin'), L('Q', '🦜', 'quetzal'), L('R', '🦊', 'renard')],
      2: [L('S', '🐍', 'serpent'), L('T', '🐢', 'tortue'), L('U', '🦅', 'urubu'), L('V', '🐄', 'vache')],
      3: [L('W', '🦌', 'wapiti'), L('X', '🎼', 'xylophone'), L('Y', '🐂', 'yack'), L('Z', '🦓', 'zèbre')],
    },
  }),
  base({
    id: 'app-additions', level: 'grands', title: 'Les billes de Ricochet', animal: 'dauphin', bg: '#E1F5FE',
    pages: [
      'Ricochet, le dauphin, collectionne les billes brillantes qu’il trouve au fond de la mer. « Tu m’aides à compter mes billes, {P} ? On va faire des additions ! »',
      'J’ai deux billes. J’en trouve une de plus. Deux plus un, ça fait… trois ! Tu comptes sur tes doigts ?',
      'Maintenant, j’ai trois billes, et Octave m’en donne deux. Trois plus deux… cinq ! Bravo !',
      'Quatre billes dans une main, quatre dans l’autre. Quatre plus quatre… huit ! Et cinq plus cinq ? Dix, toutes tes mains !',
      'Ricochet range ses billes dans un coquillage. Additionner, c’est mettre ensemble. Bravo, {P} : tu sais faire des additions !',
    ],
    cards: {
      1: [OP(2, '+', 1, '🔵'), OP(2, '+', 1, '🔵', true)],
      2: [OP(3, '+', 2, '🔵'), OP(3, '+', 2, '🔵', true)],
      3: [OP(4, '+', 4, '🔵', true), OP(5, '+', 5, '🔵', true)],
    },
  }),
  base({
    id: 'app-soustractions', level: 'grands', title: 'Les pommes de Pignon', animal: 'ecureuil', bg: '#FBE9E7',
    pages: [
      'Pignon, l’écureuil, a cueilli des pommes. Mais ses amis ont faim… « On va voir combien il m’en reste, {P}. Ce sont des soustractions ! »',
      'J’ai cinq pommes. J’en donne deux à Châtaigne. Cinq moins deux… il en reste trois !',
      'J’ai six pommes. J’en mange trois, miam ! Six moins trois… il en reste trois aussi !',
      'J’ai quatre pommes. J’en donne une à Lichen. Quatre moins un… trois ! Et si j’ai dix pommes et que j’en donne cinq ? Il en reste cinq.',
      'Soustraire, c’est enlever. Pignon a moins de pommes, mais beaucoup d’amis contents. Bravo, {P} : tu sais faire des soustractions !',
    ],
    cards: {
      1: [OP(5, '−', 2, '🍎'), OP(5, '−', 2, '🍎', true)],
      2: [OP(6, '−', 3, '🍎'), OP(6, '−', 3, '🍎', true)],
      3: [OP(4, '−', 1, '🍎', true), OP(10, '−', 5, '🍎', true)],
    },
  }),
  base({
    id: 'app-table-2', level: 'grands', title: 'Les chaussettes de Pacha', animal: 'lion', bg: '#FFF8E1',
    pages: [
      'Pacha, le jeune lion, a quatre pattes… mais il range ses chaussettes deux par deux ! « Compter de deux en deux, {P}, c’est la table de deux. »',
      'Une paire, c’est deux chaussettes. Une fois deux, deux. Deux paires : deux fois deux, quatre.',
      'Trois paires : trois fois deux, six. Quatre paires : quatre fois deux, huit.',
      'Cinq paires : cinq fois deux, dix ! Deux, quatre, six, huit, dix… on compte de deux en deux.',
      'Le tiroir de Pacha est bien rangé. Bravo, {P} : tu connais le début de la table de deux !',
    ],
    cards: {
      1: [OP(1, '×', 2, '🧦', true), OP(2, '×', 2, '🧦', true)],
      2: [OP(3, '×', 2, '🧦', true), OP(4, '×', 2, '🧦', true)],
      3: [OP(5, '×', 2, '🧦', true)],
    },
  }),
  base({
    id: 'app-table-5', level: 'grands', title: 'Les étoiles de mer de Crabouille', animal: 'crabe', bg: '#E0F7FA',
    pages: [
      'Sur la plage, Crabouille, le crabe, ramasse des étoiles de mer. Chacune a cinq bras ! « On compte les bras de cinq en cinq, {P} ? C’est la table de cinq. »',
      'Une étoile : une fois cinq, cinq bras. Deux étoiles : deux fois cinq, dix bras.',
      'Trois étoiles : trois fois cinq, quinze. Quatre étoiles : quatre fois cinq, vingt.',
      'Cinq étoiles : cinq fois cinq, vingt-cinq ! Cinq, dix, quinze, vingt, vingt-cinq.',
      'Crabouille remet doucement les étoiles dans l’eau. Bravo, {P} : tu connais le début de la table de cinq !',
    ],
    cards: {
      1: [OP(1, '×', 5, '⭐', true), OP(2, '×', 5, '⭐', true)],
      2: [OP(3, '×', 5, '⭐', true), OP(4, '×', 5, '⭐', true)],
      3: [OP(5, '×', 5, '⭐', true)],
    },
  }),
  base({
    id: 'app-table-10', level: 'grands', title: 'Les doigts de Baobab', animal: 'elephant', bg: '#ECEFF1',
    pages: [
      'Baobab, le vieil éléphant, réunit les enfants de la savane. « Chacun a dix doigts. Combien de doigts quand on est plusieurs, {P} ? C’est la table de dix. »',
      'Un enfant : une fois dix, dix doigts. Deux enfants : deux fois dix, vingt doigts.',
      'Trois enfants : trente doigts. Quatre enfants : quarante doigts. Cinq enfants : cinquante doigts !',
      'Dix, vingt, trente, quarante, cinquante… Pour multiplier par dix, on ajoute juste un zéro à la fin !',
      'Tous les enfants agitent leurs doigts en riant. Bravo, {P} : tu connais le secret de la table de dix !',
    ],
    cards: {
      1: [OP(1, '×', 10, '🖐️', true), OP(2, '×', 10, '🖐️', true)],
      2: [OP(3, '×', 10, '🖐️', true), OP(4, '×', 10, '🖐️', true), OP(5, '×', 10, '🖐️', true)],
      3: [E('0️⃣', '× 10 = on ajoute un zéro')],
    },
  }),
  base({
    id: 'app-anglais-2', level: 'grands', title: 'Les animaux en anglais', animal: 'baleine', bg: '#E3F2FD',
    pages: [
      'Océane, la grande baleine, a voyagé dans toutes les mers du monde. Elle a appris le nom des animaux en anglais. « Je te les apprends, {P} ? »',
      'Le chat se dit : cat. Le chien : dog. L’oiseau : bird. Le poisson : fish.',
      'Le cheval se dit : horse. La vache : cow. Le cochon : pig.',
      'Le lion se dit : lion, presque comme en français ! Et l’éléphant : elephant.',
      'Océane chante les mots en nageant : cat, dog, bird, fish, horse, cow, pig, lion, elephant ! Bravo, {P} : tu connais les animaux en anglais !',
    ],
    cards: {
      1: [E('🐱', 'Le chat', 'cat', 'en', 'kat'), E('🐶', 'Le chien', 'dog', 'en', 'dog'), E('🐦', 'L’oiseau', 'bird', 'en', 'beurd'), E('🐟', 'Le poisson', 'fish', 'en', 'fich')],
      2: [E('🐴', 'Le cheval', 'horse', 'en', 'horsse'), E('🐮', 'La vache', 'cow', 'en', 'kaou'), E('🐷', 'Le cochon', 'pig', 'en', 'pig')],
      3: [E('🦁', 'Le lion', 'lion', 'en', 'laï-eune'), E('🐘', 'L’éléphant', 'elephant', 'en', 'è-li-feunt')],
    },
  }),
  base({
    id: 'app-espagnol-2', level: 'grands', title: 'Les couleurs et les nombres en espagnol', animal: 'girafe', bg: '#FFF3E0',
    pages: [
      'Gigi, la girafe, voit très loin, jusqu’en Espagne ! « Là-bas, {P}, les couleurs et les nombres ont d’autres noms. On les apprend ? »',
      'Rouge se dit : rojo. Bleu : azul. Vert : verde. Jaune : amarillo.',
      'Orange se dit : naranja. Violet : morado. Blanc : blanco. Noir : negro.',
      'Et les nombres : uno, dos, tres, cuatro, cinco. Un, deux, trois, quatre, cinq !',
      'Gigi compte les étoiles qui s’allument : uno, dos, tres… Bravo, {P} : tu connais les couleurs et les nombres en espagnol. ¡Muy bien !',
    ],
    cards: {
      1: [C('#E53935', 'Rouge', 'rojo', 'es', 'ro-ro'), C('#1E88E5', 'Bleu', 'azul', 'es', 'a-soul'), C('#43A047', 'Vert', 'verde', 'es', 'bèr-dé'), C('#FDD835', 'Jaune', 'amarillo', 'es', 'a-ma-ri-yo')],
      2: [C('#FB8C00', 'Orange', 'naranja', 'es', 'na-ran-ra'), C('#8E24AA', 'Violet', 'morado', 'es', 'mo-ra-do'), C('#FFFFFF', 'Blanc', 'blanco', 'es', 'blan-ko'), C('#212121', 'Noir', 'negro', 'es', 'né-gro')],
      3: [N(1, '⭐'), N(2, '⭐'), N(3, '⭐'), N(4, '⭐'), N(5, '⭐')],
    },
  }),
  base({
    id: 'app-semaine', level: 'grands', title: 'La semaine de Siffleuse', animal: 'marmotte', bg: '#EDE7F6',
    pages: [
      'Siffleuse, la marmotte, a un carnet où elle note ce qu’elle fait chaque jour. « Une semaine, {P}, c’est sept jours. Je te les présente ? »',
      'Lundi, elle range son terrier. Mardi, elle cueille des fleurs. Mercredi, elle joue avec ses amis.',
      'Jeudi, elle siffle très fort pour prévenir tout le monde. Vendredi, elle fait un pique-nique.',
      'Samedi, elle se promène dans l’alpage. Et dimanche, elle se repose toute la journée !',
      'Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche… et la semaine recommence. Bravo, {P} : tu connais les jours de la semaine ! Et aujourd’hui, c’est quel jour ?',
    ],
    cards: {
      1: [E('🧹', 'Lundi', 'Monday', 'en'), E('🌼', 'Mardi', 'Tuesday', 'en'), E('⚽', 'Mercredi', 'Wednesday', 'en')],
      2: [E('📣', 'Jeudi', 'Thursday', 'en'), E('🧺', 'Vendredi', 'Friday', 'en')],
      3: [E('🥾', 'Samedi', 'Saturday', 'en'), E('😴', 'Dimanche', 'Sunday', 'en')],
    },
  }),
  base({
    id: 'app-compter-20', level: 'grands', title: 'Les coquillages jusqu’à vingt', animal: 'tortue', bg: '#E0F2F1',
    pages: [
      'Pépite, la vieille tortue, a une collection de coquillages. « Après dix, {P}, il y a d’autres nombres. On compte jusqu’à vingt ? »',
      'Dix coquillages… onze, douze, treize. Après dix, les nombres changent de nom : onze, douze, treize, quatorze, quinze, seize.',
      'Puis on dit dix-sept, dix-huit, dix-neuf : c’est dix et sept, dix et huit, dix et neuf.',
      'Et après dix-neuf… vingt ! Deux paquets de dix coquillages.',
      'Pépite aligne ses vingt coquillages au soleil. Bravo, {P} : tu sais compter jusqu’à vingt !',
    ],
    cards: {
      1: [N(10, '🐚'), N(13, '🐚'), N(16, '🐚')],
      2: [N(17, '🐚'), N(19, '🐚')],
      3: [N(20, '🐚')],
    },
  }),
];

// Ce que chaque histoire permet d'apprendre (affiché aux parents et aux proches qui choisissent).
const LEARNS = {
  'app-doigts': 'Le nom des doigts de la main',
  'app-couleurs': 'Les couleurs',
  'app-formes': 'Les formes (carré, triangle, cercle…)',
  'app-compter': 'Compter jusqu’à 10',
  'app-fruits': 'Le nom des fruits',
  'app-legumes': 'Le nom des légumes',
  'app-cris': 'Les cris des animaux',
  'app-corps': 'Les parties du corps',
  'app-contraires': 'Les contraires (grand, petit, chaud, froid…)',
  'app-anglais-1': 'Premiers mots d’anglais',
  'app-espagnol-1': 'Premiers mots d’espagnol',
  'app-saisons': 'Les quatre saisons',
  'app-voyelles': 'Les voyelles',
  'app-abc-1': 'L’alphabet, de A à M',
  'app-abc-2': 'L’alphabet, de N à Z',
  'app-additions': 'Les additions',
  'app-soustractions': 'Les soustractions',
  'app-table-2': 'La table de 2',
  'app-table-5': 'La table de 5',
  'app-table-10': 'La table de 10',
  'app-anglais-2': 'Les animaux en anglais',
  'app-espagnol-2': 'Les couleurs et les nombres en espagnol',
  'app-semaine': 'Les jours de la semaine',
  'app-compter-20': 'Compter jusqu’à 20',
};
STORIES_APPRENDRE.forEach((st) => { if (LEARNS[st.id]) st.learns = LEARNS[st.id]; });
