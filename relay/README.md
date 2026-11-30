# Relais « boîte aux lettres » de Lunoo

Petit Cloudflare Worker qui transporte les histoires enregistrées par un proche jusqu'à la tablette.
Il ne voit jamais une voix en clair : tout est chiffré sur le téléphone du proche avec une clé qui reste dans le lien.
Les histoires sont effacées dès que la tablette les a récupérées (au plus tard après 14 jours).

Sans relais, Lunoo marche quand même : le proche envoie un fichier à la main (ancien parcours).

## Mise en service (une fois, 10 minutes)

Il faut Node.js sur l'ordinateur.

```bash
cd relay
npx wrangler login                          # ouvre Cloudflare dans le navigateur
npx wrangler r2 bucket create lunoo-voix    # R2 doit être activé une fois dans le tableau de bord Cloudflare
npx wrangler r2 bucket lifecycle add lunoo-voix efface-14j --expire-days 14   # filet de sécurité
npx wrangler deploy
```

`deploy` affiche l'adresse du relais, par exemple `https://lunoo-relay.<compte>.workers.dev`.
Copiez-la dans `js/boite.js` (`RELAY_URL`), augmentez `VERSION` dans `sw.js`, puis poussez sur `main`.

Si le site n'est pas à `https://gregoirekarydes.github.io`, changez `ALLOWED_ORIGINS` dans `wrangler.toml`
(le développement en `http://localhost` est toujours accepté).

## Limites

- 80 Mo par histoire, 20 histoires en attente par boîte.
- « Créer un nouveau lien » dans Lunoo ferme l'ancienne boîte : les anciens liens affichent « ce lien n'est plus actif ».
- L'offre gratuite de Cloudflare (Workers + R2) suffit largement à cet usage.
