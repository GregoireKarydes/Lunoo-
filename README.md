# Lunoo

Le rituel du coucher de votre enfant, sur une vieille tablette, **hors ligne et sans compte**.

Lunoo transforme une tablette (ou un ancien téléphone) en compagnon du soir : un animal choisi par l'enfant l'accompagne du bain jusqu'au dodo, des histoires racontées avec la voix de la famille, des sons doux, un écran qui s'éteint la nuit, et un réveil visuel qui indique quand il peut se lever. La sieste a son propre rituel.

## V1 : 100 % front, hébergée sur GitHub Pages

- **Aucun serveur, aucun compte.** Les réglages et les voix enregistrées restent dans le navigateur de la tablette (IndexedDB).
- **Hors ligne** : un service worker garde l'appli en cache après la première ouverture.
- **Sauvegarde** : export / import d'un fichier depuis l'espace parent.
- **Sons générés en direct** (Web Audio) : pluie, vagues, ronron, battements, bruit blanc, bruit rose. Volume plafonné, arrêt automatique.
- **Studio voix** : enregistrement page par page avec le micro de la tablette (MediaRecorder).
- **Voix d’un proche** : un proche ouvre un lien d'invitation (QR code ou SMS) sur son téléphone et enregistre une histoire. Avec la **boîte aux lettres** (relais Cloudflare, dossier `relay/`), l'histoire arrive toute seule sur la tablette, chiffrée de bout en bout ; le parent l'écoute puis l'ajoute. Sans relais, le proche envoie un fichier que la tablette importe. Indispensable sur les vieux iPad (iOS 12) qui ne savent pas enregistrer.
- **Vieilles tablettes** : `js/legacy.js` (ES5) rend Lunoo utilisable sur iPad sous iOS 12 (événements tactiles, `gap` flex, Blob.text). Le code des modules doit rester lisible par Safari 12 : pas de `?.`, `??`, `replaceAll`.
- **Histoires fournies** : 6 textes originaux personnalisés avec le prénom et l'animal de l'enfant, lus par la voix de synthèse de la tablette tant que personne ne les a enregistrés.
- **Import de sons** : un parent peut ajouter un fichier audio dont il a les droits.
- **Horloge intelligente** : le parent règle les moments de la journée (réveil, s'habiller, manger, douche, dents, jeu, école, sieste, dodo…). L'écran de l'enfant change tout seul d'image, de couleur et de message, montre ce qui vient ensuite et toute la journée en pictogrammes. Pendant « Dodo », l'écran montre que c'est l'heure de dormir (si l'enfant se lève à 5 h, il le voit) ; la nuit ne se lance jamais toute seule : un parent garde le doigt sur « Lancer la nuit » (code si besoin), puis choisit histoires, son et lumière. Le week-end, les moments du matin sont décalés avec le réveil. On glisse les moments pour changer l'ordre (l'heure s'adapte), « École » peut devenir « Crèche » ou « Nounou », et chaque moment se personnalise (nom, phrase, pictogramme, animal, couleur) ; « Autre moment » permet d'en créer un qui n'est pas proposé.

## Mettre en ligne

1. Dans le dépôt GitHub : **Settings › Pages › Build and deployment › Source : GitHub Actions**.
2. Chaque push sur `main` publie le site (workflow `.github/workflows/pages.yml`).
3. Adresse : `https://<compte>.github.io/<dépôt>/`.

À chaque nouvelle version, augmentez `VERSION` dans `sw.js` pour que les tablettes récupèrent la mise à jour.

## Installer sur la tablette

1. Ouvrir l'adresse du site dans Safari (iPad) ou Chrome (Android).
2. **Ajouter à l'écran d'accueil** (iPad : bouton Partager › « Sur l'écran d'accueil »). Indispensable sur iPad : sinon Safari peut effacer les données d'un site non installé.
3. Ouvrir Lunoo depuis son icône et suivre le premier lancement.
4. Avant la première nuit : brancher la tablette, **baisser la luminosité au minimum**, et activer l'**Accès guidé** (iPad) ou l'**Épinglage d'écran** (Android).

Pour entrer dans l'espace parent : appui long (3 s par défaut) sur la petite lune dans le coin de l'écran. Un code à 4 chiffres peut être ajouté.

## Limites connues de la V1

- L'appli doit **rester ouverte** la nuit : une web app ne peut pas se réveiller toute seule si elle est fermée.
- Une web app ne peut pas régler la luminosité : « écran éteint » = écran noir. Sur un écran LCD, un peu de lumière passe ; d'où la consigne de baisser la luminosité.
- Le son ne peut démarrer qu'après un geste sur l'écran (règle des navigateurs) : le rituel se lance d'un appui.
- La voix de synthèse dépend des voix françaises installées sur la tablette.

## Développement

Aucune étape de build : HTML, CSS et modules JavaScript natifs.

```bash
python3 -m http.server 8000   # puis ouvrir http://localhost:8000
python3 tools/make-icons.py   # régénérer les icônes
```

Structure :

```
index.html, manifest.webmanifest, sw.js
css/app.css
js/app.js         démarrage, clics, appui long
js/ctx.js         état, navigation, moteur du rituel et de la nuit
js/clock.js       horloge intelligente (créneaux de la journée, déplacement d'un moment)
js/reorder.js     glisser-déposer des moments (doigt, souris, clavier)
js/moment-edit.js personnaliser ou créer un moment
js/store.js       IndexedDB, réglages, sauvegarde
js/data.js        animaux, couleurs, moments
js/stories.js     les 16 premières histoires, assemblage des 50, anciennes histoires
js/stories-*.js   histoires par coin du pays : mer, ferme, savane, froid (montagnes et banquise), ciel, apprendre
js/cards.js       images des histoires « Apprendre » (emoji, couleurs, formes, main, nombres, lettres, opérations)
js/animal.js      dessins SVG
js/sound.js       sons générés, ou vrais sons de assets/sons/ (voir assets/sons/README.md)
js/narrator.js    lecture des histoires
js/onboarding.js  premier lancement
js/child.js       écrans de l'enfant
js/parent.js      espace parent
js/studio.js      studio voix (tutoriel du conteur, musique, bruitages au mot près, aperçu du rendu)
js/align.js       placement automatique d'un bruitage quand le conteur ne l'a pas déclenché
js/studio-help.js indications de lecture, voix des personnages, conseils après chaque page
js/master.js      « mastering » des voix (silences, filtres, compression, volume, MP3)
js/voix.js        voix d’un proche (lien, mode enregistreur sur téléphone, import, boîte aux lettres)
js/boite.js       boîte aux lettres : chiffrement AES-GCM et dialogue avec le relais
js/track.js       écoute dans l'espace parent (lecture / pause, temps), avec ambiance et bruitages
js/voice.js       lecture des voix par Web Audio (vieux iPad)
js/update.js      numéro de version, mises à jour automatiques (toutes les heures, au calme) et à la demande
js/tour.js        tutoriel (fin du premier lancement, puis espace parent › Tutoriel)
js/legacy.js      compatibilité iOS 12 (script classique ES5)
js/vendor/        qrcode.js (Kazuhiko Arase, MIT) ; lame.min.js (lamejs, LGPL-3.0, fichier séparé non modifié,
                  voir js/vendor/LICENSE-lamejs.txt et https://lame.sourceforge.io)
relay/            Cloudflare Worker de la boîte aux lettres (voir relay/README.md)
```

## Sources sur le sommeil de l'enfant

Les choix de conception s'appuient sur : Mindell et al. (Sleep, 2009 et 2015) sur les routines du coucher ; Hale et al. (J Fam Psychol, 2011) sur les routines avec lecture ; Akacem et al. (Physiol Rep, 2018) et Hartstein et al. (J Pineal Res, 2022) sur la lumière du soir ; Hugh et al. (Pediatrics, 2014) sur le volume des machines à bruit blanc ; les recommandations de durée de sommeil de l'American Academy of Sleep Medicine (Paruthi et al., 2016). Lunoo n'est pas un dispositif médical.

Polices : Fredoka et Nunito, licence SIL Open Font License (voir `fonts/`).

## Version 1.3

- **Un animal par moment** : coq au réveil, pingouin pour s'habiller, ourson au repas, renard pour l'école, chien pour jouer, lapin dehors, grenouille sous la douche, canard au bain, castor pour les dents, chat pour le calme et la sieste, mouton pour les histoires, hibou pour dormir. L'enfant ne choisit plus d'animal.
- **« C'est fait ! »** : seul bouton de l'écran de l'enfant. Confettis, animal qui saute et bravo dit au prénom, avec des phrases variées et bienveillantes. Une fois par moment et par jour, étoile sur la frise de la journée. Minuteur de 2 minutes pour les dents. Option « vérifié par un adulte » (appui long de 2 s). Le parent voit et peut annuler les validations du jour (Horloge).
- **Réservé aux parents** : passer au moment suivant, afficher un autre moment, lancer les histoires, avancer le rituel (tableau de bord de l'espace parent).
- **Heure en chiffres** sur l’écran de l’enfant (l’horloge à aiguilles a été retirée en 1.6.1).
- **Écran toujours allumé** : Wake Lock, ou vidéo muette en boucle si le navigateur le refuse (`assets/awake.mp4`).
- **Animations** dans l'espace parent : tous les moments et écrans spéciaux, en vignettes et en plein écran.
- **16 histoires** de 1 à 10 minutes, durée affichée avec 1 à 3 lunes, et une ambiance sonore générée sous la voix (pluie, vagues, grillons, vent, ruisseau, feu de bois, forêt, boîte à musique).

## Version 1.6

- **Pendant les histoires** (appui long sur la lune) : histoire suivante, couper ou remettre l'ambiance (la coupure vaut pour la soirée), arrêter les histoires et passer à la nuit. Bouton « Ambiance » aussi sur l'écran de lecture.
- **Audit UX** : bouton « C'est parti » toujours visible au choix des histoires, onglets simplifiés pour l'enfant, barre de temps sur les étapes du rituel, frise sur une ligne, mise en page portrait (accueil, lecture), titres de l'espace parent cohérents, réglages de la journée dans un ordre logique (horaires d'abord), étiquettes de voix seulement pour les voix de la famille.

## Version 1.8

- **Sons pour dormir** inspirés des veilleuses musicales : berceuse de Brahms (domaine public), mélodie douce originale, « ventre de maman », arrêt après 30 min possible. L'animal respire lentement la nuit.
- **Lancer la nuit = tout régler au même endroit** : histoires (je choisis / l'enfant choisit combien / sans), son après les histoires, durée, lumière. Les choix sont gardés pour la fois suivante : la première nuit sert d'installation.
- **Paroles de l'animal** : phrases bienveillantes et variées pour chaque moment, avec ce qui vient après ; aussi pour l'annonce vocale des moments.

## Version 1.18

- **Boîte aux lettres des voix** : le lien d'invitation envoie l'histoire du proche directement à la tablette, sans fichier à manipuler. Chiffrement de bout en bout (la clé reste dans le lien, après le #), barre de progression côté proche, écoute et validation par le parent avant que l'enfant l'entende, alerte sur l'accueil parent, « Créer un nouveau lien » pour désactiver l'ancien. Effacement automatique après 14 jours. Le partage de fichier reste en secours.

## Version 1.19

- **16 histoires réécrites** : un univers commun, le pays de Lunoo, et une troupe d'amis qu'on retrouve d'une histoire à l'autre (Hulotte le hibou, Nuage le mouton, Caramel l'ourson, Pompon le lapin…). L'enfant est tutoyé, sans accord masculin ou féminin, chaque histoire a sa ritournelle, ralentit vers la fin (respiration, bâillements) et se termine par la même phrase rituelle. 4 courtes (3 min), 6 moyennes (5 min), 6 longues (8-9 min).
- **Générique, bruitages et fin musicale** générés par la tablette (hibou, vagues, clochette, train…), désactivables (Histoires › Générique et bruitages).
- **Voix des proches mises en avant** : en premier dans le choix de l'enfant, cœur et prénom du proche, « racontée par Mamie » annoncé avant l'histoire, encart d'invitation dans l'espace parent.
- Les voix enregistrées sur les anciens textes restent jouables (« ancienne version »).

## Version 1.20

- **Uniquement des voix de proches** : plus de voix de synthèse. Une histoire n'apparaît pour l'enfant que si un proche l'a enregistrée, et une même histoire peut avoir **plusieurs voix** (Mamie, Papa…). Les anciennes voix sont migrées automatiquement.
- **Bibliothèque** : vue « par histoire » (sur l'écran de l'enfant, puis « à faire enregistrer » en gris) et vue « par voix » (ce que chaque proche a raconté, renommer, lui demander une autre histoire). Les playlists disparaissent.
- **Demander à un proche** en 3 étapes : qui, quelle histoire (« je choisis » : le proche ne peut enregistrer que celle-là ; ou « choisit librement »), envoi du lien ou QR code. Le lien ouvre directement l'histoire, nom déjà rempli.
- **Histoires reçues** : lecteur complet (lecture/pause, ±15 s, barre de temps) et « L'offrir » à tout moment, même pendant l'écoute.
- **Lancer** : l'enfant choisit (1 à 5 histoires, ou sans limite), je choisis, au hasard (histoires et voix variées) ou pas d'histoire ; derniers réglages par défaut ; avertissement s'il n'y a pas assez d'histoires enregistrées. Pendant le moment « Histoire » de la journée : bouton à maintenir « Lancer les histoires ».
- **Immersion** : générique, bruitages et ambiance toujours présents ; l'ambiance change de décor au fil de l'histoire.
- **Tutoriel** en 8 étapes illustrées, à la fin du premier lancement et dans le menu parent.

## Version 1.21

- **50 histoires** (34 nouvelles), rangées par coin du pays de Lunoo : la forêt des Noisetiers, la Ferme des Tournesols, la Baie des Coquillages, la Grande Savane, les Montagnes Bleues, la Banquise et le ciel. 14 courtes, 18 moyennes, 18 longues.
- **23 nouveaux animaux** dessinés : baleine, dauphin, tortue, poulpe, crabe, phoque, vache, cochon, poule, âne, chèvre, lion, éléphant, girafe, zèbre, hippopotame, singe, marmotte, écureuil, hérisson, cerf, ours blanc.
- **Nouvelles ambiances** (fond de la mer, soir dans la savane, ferme, alpage, neige) et **nouveaux bruitages** (baleine, mouettes, clapotis, meuh, cloches, tambour, éléphant, marmotte, sabots, poussins, pas dans la neige).
- Histoires rangées par coin du pays dans la bibliothèque, l'invitation, le lancement (« Où ? ») et le choix de l'enfant (onglets avec l'animal).

## Version 1.22

- **Tutoriel interactif** : une phrase par étape, on fait soi-même le geste sur la maquette (toucher, garder le doigt appuyé) pour avancer.
- **Animaux plus doux** : yeux brillants avec reflets, joues roses ; tortue, dauphin et phoque redessinés pour être reconnaissables.
- **Nombre d'histoires** au sélecteur à flèches « ‹ 4 › » (1 à 10, puis « sans limite »), dans l'espace parent et au lancement.
- **« Comme la dernière nuit »** : une fois les histoires choisies, on lance directement avec le son et la lumière de la dernière fois.
- **Choisir les histoires** par voix (« Qui raconte ? ») et par coin du pays (« Où ? »), filtres toujours visibles.
- **Plus de saut de défilement** quand on touche un bouton (espace parent, tutoriel, fenêtre « Lancer » dont seule la liste défile).
- **Veilleuse** : trois modes nettement différents (écran noir / lueur très faible sans texte / hibou et message visibles), lueur en dégradé fluide sur les vieux iPad, aperçu en direct et test en plein écran dans le menu.

## Version 1.23

- **Studio du conteur** pensé pour un proche qui découvre l'appli : tutoriel en 4 écrans, compte à rebours 3-2-1,
  la **musique de l'histoire démarre, se met en pause et repart avec l'enregistrement** (écouteurs conseillés).
- **Bruitages déclenchés par le conteur** : un gros bouton (🐋, 🦉…) au-dessus du bouton rouge indique le mot ;
  on le touche en lisant, le bruitage part, et l'enfant l'entendra exactement à ce moment-là (on peut retoucher pour déplacer).
- **S'il n'a pas touché**, le bruitage est placé tout seul : les pauses de la prise sont calées sur les fins de phrase
  et le mot est situé au prorata de ses syllabes (`js/align.js`, hors ligne ; 97 % à moins d'une demi-seconde en simulation).
- **Vieux iPad (iOS 12)** : le son généré (ambiance, bruitages, générique) est débloqué au toucher qui lance l'histoire.
- **Aider à lire comme un conteur** : indications par page (voix posée, chuchoter, respirer avec l'enfant,
  ralentir à la fin…), voix de chaque personnage présent, et un conseil après chaque page
  (« Parfait ! », un peu rapide, trop faible, saturé, bruit de fond) avec « Refaire la page ».
- **Écouter le rendu** : une page ou toute l'histoire, avec musique, bruitages animés et générique, comme l'enfant l'entendra.
- **Voix « masterisées » automatiquement** : silences coupés, graves parasites filtrés, compression douce,
  bruit de fond baissé entre les phrases, même volume partout, légère réverbération, puis **MP3** (lu par tous les appareils).
- **Ambiance qui s'efface sous la voix** et remonte entre les pages.
- **Vrais sons** : déposer des MP3 CC0 dans `assets/sons/` remplace les sons générés (liste et recherches dans
  `assets/sons/README.md`) ; `tools/deploy.mjs` écrit `sons.json` tout seul.

## Version 1.24

- **Vrais sons** : 13 ambiances (forêt, vagues, ruisseau, nuit d'été, pluie, feu, ferme, savane, sous l'eau…) et 20 bruitages
  (hibou, baleine, mouette, grenouille, sabots, pas dans la neige…) enregistrés, en boucles sans couture ; les sons du soir en profitent aussi.
- **Voix plus naturelle** : plus de porte de bruit (qui hachait les fins de mots), micro sans traitement du téléphone,
  MP3 en 44,1 kHz / 96 kbit/s (fini le grésillement), compression très douce.
- **Écoute dans l'espace parent** : l'histoire complète avec musique et bruitages, juste lecture / pause et le temps ;
  plus de pause toute seule entre deux pages ; en pause, l'ambiance s'arrête aussi.

## Version 1.25

- **Mises à jour sans fermer l'appli** : la tablette cherche une nouvelle version toutes les heures et l'installe
  au calme (sur l'écran de l'enfant, jamais la nuit, pendant une histoire ni dans l'espace parent).
- **Tablette › Code et sauvegarde** : numéro de version et bouton « Chercher une mise à jour » (installation immédiate).
- À chaque mise en ligne, changer ensemble `VERSION` (sw.js) et `APP_VERSION` (js/update.js) ; le déploiement prévient s'ils diffèrent.

## Version 1.27 — Apprendre

- **24 histoires « Apprendre »**, lues par un proche comme les autres : 12 pour les petits (3–5 ans : doigts, couleurs,
  formes, compter jusqu'à 10, fruits, légumes, cris des animaux, corps, contraires, anglais, espagnol, saisons) et
  12 pour les grands (5–8 ans : voyelles, alphabet, additions, soustractions, tables de 2, 5 et 10, animaux en anglais,
  couleurs et nombres en espagnol, jours de la semaine, compter jusqu'à 20).
- **Des images à l'écran pendant la lecture** (dessinées par l'appli, sans fichier) : la première au début de la page,
  les suivantes quand le conteur touche « Image suivante » au studio (sinon elles défilent toutes seules).
  Aide à la prononciation des mots anglais et espagnols dans le studio.
- **Séparées du coucher** : cachées le soir (au hasard, l'enfant choisit) ; affichables dans « Je choisis » avec un
  avertissement (interactives et stimulantes).
- **Moment « Apprendre »** dans La journée : bouton « Lancer « Apprendre » », filtres Petits / Grands, lecteur clair.

## Version 1.28 — Ludothèque et secours de la nuit

- **Ludothèque** (espace parent › Ludothèque, à activer) : une petite bibliothèque de vidéos YouTube choisies par les
  parents. On colle un lien sur la tablette, ou on l'envoie **depuis son téléphone** (QR code ou lien `#video=…`, par la
  boîte aux lettres chiffrée des histoires) : la vidéo attend dans « Vidéos reçues » jusqu'à ce qu'un parent l'accepte.
  Aperçu, renommer, retirer.
- **Lancer les vidéos** : au hasard ou dans l'ordre choisi, pendant 10, 20, 30, 45 min, 1 h ou « jusqu'à ce que
  j'arrête ». En fin de temps, le son baisse doucement, puis « C'est fini pour les vidéos ! ». Pendant la lecture, un
  voile empêche l'enfant de toucher YouTube ; Pause, Vidéo suivante et Arrêter sont à garder appuyés. Il faut Internet.
- **Moment « Vidéos »** dans La journée (proposé quand la Ludothèque est activée) : bouton à garder appuyé pour les grands.
  Aussi « Lancer des vidéos » dans l'Accueil parent.
- **Secours de la nuit** (La nuit › Veilleuse, désactivé par défaut) : si l'enfant se réveille bien trop tôt, appui long
  sur la lune puis « Lancer des histoires » (au hasard, en nombre choisi ou sans limite) ou « Lancer des vidéos ». À la
  fin, retour à la veilleuse et le son de la nuit repart. Aussi dans l'Accueil parent pendant la nuit.
- **1.28.1** : lecteur vidéo dimensionné en pixels (sur Safari 12, le cadre de la vidéo restait à 0 et l'écran restait
  vide), paramètre `origin` exigé par YouTube, messages clairs pendant le chargement et quand rien ne démarre.
  Filet de sécurité au démarrage : si l'appli ne s'affiche pas en 8 s, l'erreur s'affiche avec un bouton « Réparer »
  (vide le cache hors ligne, garde les réglages et les voix).
- **1.28.2** : les vidéos démarrent tout de suite, sans le son (seule façon pour qu'un iPad les lance seul), puis le
  son est remis automatiquement. Si l'iPad le refuse, « Mettre le son » : un toucher sur la vidéo suffit, une seule fois.

## Version 1.29 — Étapes obligatoires

- Chaque moment de La journée peut être rendu **obligatoire** (Touchez son nom › « Étape obligatoire ») : l'écran
  reste dessus tant qu'il n'est pas fait (« C'est fait ! », « Étape suivante », ou un grand qui passe à la suite),
  même si l'heure des suivants est passée. Exemple : bain, puis habits, puis repas. Une fois fait, on passe tout de
  suite à l'étape suivante, sans attendre son heure. Le moment de dormir n'est jamais retenu.
- Une étape obligatoire sans bouton « C'est fait ! » affiche « Étape suivante » pour pouvoir la valider.
  Annuler « C'est fait » dans l'Accueil parent la remet à faire.

## Version 1.30 — Pour dormir ou pour apprendre

- Quand on demande une histoire à un proche (étape « Quelle histoire à lire ? ») : filtre Toutes / Pour dormir /
  Pour apprendre, deux familles bien séparées (« Pour s'endormir » par univers, « Pour apprendre » par âge) et une
  étiquette sur chaque histoire.
- Sur le téléphone du proche : la liste est séparée de la même façon, avec l'étiquette « Pour dormir » ou
  « Apprendre · Petits/Grands » sur chaque histoire.
- Chaque histoire « Apprendre » dit ce qu'elle fait apprendre (« On apprend : les couleurs », « la table de 5 »…),
  dans l'invitation, chez le proche et dans « Je choisis » au lancement.
- **1.30.1** : lecture plus fluide sur vieil iPad. La page suivante est préparée pendant la page en cours (plus de
  trou entre deux pages), l'ambiance reste basse d'une page à l'autre au lieu de remonter puis retomber. Les sons de
  l'histoire suivante sont préparés à l'avance ; si le vrai son d'ambiance n'est pas prêt au début, il remplace en
  fondu le son fabriqué dès qu'il l'est ; un son qui n'a pas pu être chargé est réessayé plus tard.
- **1.30.2** : sur le téléphone du conteur, quand il choisit librement, « Pour s'endormir » et « Pour apprendre »
  sont deux accordéons fermés au départ (ils restent ouverts au retour du studio).
- **1.30.3** : veilleuse, l'heure en grand (lisible depuis le lit, toujours grise et sans éclat) ; bouton
  « vidéos de secours » au-dessus du bouton musique quand c'est activé (à garder appuyé, l'anneau se remplit).

## Version 1.31 — Compte à rebours avant l'histoire

- Avant la première histoire du coucher (soir, sieste, secours de la nuit) : « Installe-toi bien dans ton lit…
  l'histoire arrive », l'animal de la nuit et un grand chiffre qui descend (20 s par défaut). Les grands peuvent
  « Commencer maintenant » (à garder appuyé). Réglage dans le récapitulatif du lancement : sans, 10 s, 20 s, 30 s, 1 min.

## Version 1.32 — Volume des histoires

- Dans le lecteur d'histoire : − et + avec dix crans (10 à 100 %). Le réglage agit sur la voix, l'ambiance, les
  bruitages et le générique ensemble (le son de la nuit garde son propre réglage), et il est gardé pour les fois suivantes.
