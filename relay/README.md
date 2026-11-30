# Relais « boîte aux lettres » de Lunoo

Petit Cloudflare Worker qui transporte les histoires enregistrées par un proche jusqu'à la tablette.
Il ne voit jamais une voix en clair : tout est chiffré sur le téléphone du proche avec une clé qui reste dans le lien.
Les histoires sont effacées dès que la tablette les a récupérées (au plus tard après 14 jours).

Sans relais, Lunoo marche quand même : le proche envoie un fichier à la main.

## Mise en service : tout passe par GitHub Actions

Le workflow `.github/workflows/pages.yml` fait tout à chaque push sur `main` : il crée le bucket R2 et sa règle
d'effacement, déploie le Worker, trouve son adresse et la branche dans `js/boite.js` du site publié.
Il suffit de lui donner deux secrets, une seule fois.

### 1. Dans Cloudflare (une fois)

- Activez **R2** (menu R2, accepter les conditions ; l'offre gratuite suffit) et ouvrez une fois **Workers & Pages**
  pour que votre sous-domaine `xxx.workers.dev` existe.
- Notez l'**Account ID** (dans la colonne de droite de la page d'accueil du compte, ou dans Workers & Pages).
- Créez un jeton : **Mon profil › Jetons d'API › Créer un jeton ›** modèle « Modifier les Cloudflare Workers »,
  puis ajoutez la permission **Compte › Workers R2 Storage › Modifier**. Limitez-le à votre compte.

### 2. Dans GitHub (une fois)

Dépôt › **Settings › Secrets and variables › Actions › New repository secret** :

| Nom | Valeur |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | le jeton créé ci-dessus |
| `CLOUDFLARE_ACCOUNT_ID` | l'Account ID |

### 3. C'est tout

Poussez sur `main` (ou relancez le workflow dans l'onglet Actions). Le journal de l'étape « relay » affiche
`Relais : https://lunoo-relay.<vous>.workers.dev`. Les tablettes récupèrent la mise à jour d'elles-mêmes.

Le code du dépôt garde `RELAY_URL = ''` : l'adresse n'est injectée que dans le site publié.
Pour tester en local, mettez-la à la main dans `js/boite.js` sans la committer (le relais accepte `http://localhost`).

## Limites

- 80 Mo par histoire, 20 histoires en attente par boîte.
- « Créer un nouveau lien » dans Lunoo ferme l'ancienne boîte : les anciens liens affichent « ce lien n'est plus actif ».
- Le relais n'accepte que le site `https://<propriétaire>.github.io` (réglé par le workflow) et `localhost`.

## Sans GitHub Actions : tout publier depuis son ordinateur

`tools/deploy.mjs` fait la même chose que le workflow, et publie le site sur **Cloudflare Pages** (`lunoo.pages.dev`)
au lieu de GitHub Pages. Il faut Node.js 20+ et un fichier `.env` à la racine (ignoré par git) :

```
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
```

Le jeton a besoin, en plus du modèle « Edit Cloudflare Workers » : **Workers R2 Storage : Edit** et **Cloudflare Pages : Edit**.

```bash
node tools/deploy.mjs          # tout : stockage, relais, site
node tools/deploy.mjs --site   # seulement le site (après une modification de l'appli)
```
