# Vrais sons de Lunoo

**Déjà inclus** : 13 ambiances et 20 bruitages enregistrés (voir `SOURCES.md`). Ce qui suit sert à en ajouter ou en remplacer.

Sans fichier ici, la tablette **fabrique elle-même** les ambiances et les bruitages (synthèse).
Déposez un vrai enregistrement dans ce dossier pour le remplacer : il est pris automatiquement
au prochain `node tools/deploy.mjs --site` (qui écrit la liste dans `sons.json`).
Un son absent garde sa version fabriquée : vous pouvez avancer petit à petit.

## Règles

- **Licence CC0 uniquement** (domaine public) : aucune mention obligatoire, usage commercial permis.
  Sur [Freesound](https://freesound.org), filtrez « Licence : Creative Commons 0 ».
  ⚠️ Pas la BBC Sound Effects Library (usage non commercial seulement), pas de « CC BY-NC ».
- Format **MP3**, nom **en minuscules**, exactement comme dans les tableaux ci-dessous.
- **Ambiances** (`amb-…`) : 30 à 90 s, **qui bouclent sans coupure** (même début et fin, pas de fondu),
  stéréo ou mono, 96–128 kbit/s, calmes (rien de soudain). Elles passent très bas sous la voix.
- **Bruitages** (`fx-…`) : 1 à 4 s, silence coupé au début (le son part tout de suite), mono 96 kbit/s.
- Volume : normalisé vers −16 LUFS (ambiances) et −14 LUFS (bruitages). Audacity → Effets → Normalisation de la sonie.
- Gardez une trace de la source de chaque fichier dans `SOURCES.md` (titre, auteur, lien Freesound).

## Générique et fin

| Fichier | Rôle | Idée de recherche Freesound |
|---|---|---|
| `generique.mp3` | Début de chaque histoire (≈ 4 s) | `music box lullaby short`, `celesta jingle` |
| `fin.mp3` | Fin de chaque histoire (≈ 6 s) | `music box ending`, `soft chime descending` |

## Ambiances (14 utilisées par les histoires)

| Fichier | Histoires | Ce qu'on doit entendre | Recherche Freesound (CC0) |
|---|---|---|---|
| `amb-nuit.mp3` | 17 | nuit d'été calme, grillons lointains | `summer night crickets ambience` |
| `amb-vagues.mp3` | 16 | vagues douces sur une plage | `gentle waves beach loop` |
| `amb-vent.mp3` | 14 | vent léger, sans rafale | `soft wind ambience loop` |
| `amb-ruisseau.mp3` | 12 | petit ruisseau qui coule | `small stream brook loop` |
| `amb-savane.mp3` | 12 | soir dans la savane, insectes, lointain | `african savanna night ambience` |
| `amb-foret.mp3` | 9 | forêt le soir, quelques oiseaux lointains | `forest evening ambience birds distant` |
| `amb-ferme.mp3` | 9 | ferme au crépuscule, calme | `farm evening ambience` |
| `amb-mer.mp3` | 7 | sous l'eau, sourd et bulles lentes | `underwater ambience loop` |
| `amb-neige.mp3` | 7 | vent froid très doux, silence feutré | `snow wind quiet winter ambience` |
| `amb-feu.mp3` | 3 | feu de camp qui crépite doucement | `campfire crackle loop` |
| `amb-pluie.mp3` | 2 | pluie douce sur un toit | `gentle rain on roof loop` |
| `amb-boite.mp3` | 2 | boîte à musique lente | `music box slow loop` |
| `amb-ronron.mp3` | 1 | chat qui ronronne | `cat purring loop` |
| `amb-montagne.mp3` | 1 | alpage le soir, sonnailles lointaines | `alpine meadow evening cowbells distant` |

Les ambiances du soir (hors histoires) peuvent aussi être remplacées : `amb-pluie`, `amb-vagues`,
`amb-ronron`, `amb-coeur`, `amb-vent`, `amb-ruisseau`, `amb-feu`, `amb-nuit`, `amb-foret`,
`amb-berceuse`, `amb-melodie`, `amb-ventre`, `amb-boite` (une heure de boucle doit rester douce).

## Bruitages (28)

| Fichier | Utilisé | Ce qu'on doit entendre | Recherche Freesound (CC0) |
|---|---|---|---|
| `fx-harpe.mp3` | 25 | glissando de harpe, moment magique | `harp glissando` |
| `fx-etoile.mp3` | 18 | petit scintillement | `sparkle twinkle chime` |
| `fx-vent.mp3` | 17 | souffle de vent | `wind whoosh soft` |
| `fx-plouf.mp3` | 15 | petit plongeon dans l'eau | `small splash water` |
| `fx-oiseau.mp3` | 12 | chant d'oiseau court | `bird chirp single` |
| `fx-hibou.mp3` | 11 | hou-hou de chouette hulotte | `tawny owl hoot` |
| `fx-cloche.mp3` | 11 | clochette claire | `small bell ding` |
| `fx-bulles.mp3` | 10 | bulles dans l'eau | `bubbles underwater` |
| `fx-grillons.mp3` | 10 | grillons (2–3 s) | `crickets chirping` |
| `fx-baleine.mp3` | 9 | chant de baleine | `whale song` |
| `fx-clapotis.mp3` | 9 | clapotis contre un rocher | `water lapping rocks` |
| `fx-tambour.mp3` | 8 | petit tambour à main | `hand drum djembe soft` |
| `fx-neige.mp3` | 8 | pas dans la neige | `footsteps snow` |
| `fx-crac.mp3` | 7 | brindille / bois qui craque | `twig snap`, `wood crackle` |
| `fx-mouette.mp3` | 7 | mouette au loin | `seagull distant` |
| `fx-elephant.mp3` | 7 | barrissement doux | `elephant trumpet` |
| `fx-toc.mp3` | 6 | toc-toc à une porte en bois | `knock wooden door` |
| `fx-poussins.mp3` | 6 | piou-piou de poussins | `chicks chirping` |
| `fx-pas.mp3` | 5 | pas dans l'herbe ou les feuilles | `footsteps grass leaves` |
| `fx-grenouille.mp3` | 5 | coâ de grenouille | `frog croak` |
| `fx-meuh.mp3` | 5 | meuh de vache, doux | `cow moo` |
| `fx-cloches.mp3` | 5 | sonnailles de vaches / chèvre | `cowbells` |
| `fx-sifflet.mp3` | 4 | sifflement de marmotte | `marmot whistle` |
| `fx-sabots.mp3` | 4 | sabots sur la terre | `hooves walking` |
| `fx-goutte.mp3` | 3 | gouttes qui tombent | `water drops dripping` |
| `fx-vague.mp3` | 2 | une vague qui arrive | `single wave crash soft` |
| `fx-tictac.mp3` | 2 | tic-tac d'horloge | `clock ticking` |
| `fx-train.mp3` | 2 | tchou-tchou lointain | `steam train whistle distant` |

Astuce : commencez par les plus utilisés (harpe, étoile, vent, plouf, et les 4 premières ambiances) :
ils couvrent la plupart des histoires.
