# Quel livre lire ? — application + serveur de prix

Une page installable sur l'écran d'accueil de l'iPhone, et une petite API (`/api/prices`) qui relève prix et stock chez Fnac, Cultura, Leclerc Culture et Decitre.

## Contenu
- `public/` : l'application (index.html, manifest, service worker, icônes)
- `api/prices.js` : relève prix et stock chez les libraires
- `api/books.js` : relais vers Google Books (cache 1 h, clé API possible)
- `vercel.json`, `package.json`

## Mise en ligne (gratuit)
GitHub stocke le code mais n'exécute pas de serveur. On le branche donc sur Vercel, qui se met à jour à chaque modification du dépôt.
1. Dézippez le dossier, puis créez un dépôt sur github.com et glissez-y tous les fichiers, dossiers `api` et `public` compris.
2. Sur vercel.com, connectez-vous avec GitHub, puis « Add New… > Project », choisissez le dépôt et cliquez sur « Deploy ».
3. Vercel donne une adresse en https. Ouvrez-la.

## Éviter « trop de requêtes » (recommandé)
Sans clé, Google Books limite les requêtes par adresse IP, et sur mobile beaucoup d'utilisateurs en partagent une. Avec votre propre clé gratuite, le quota vous appartient.
1. Sur console.cloud.google.com, créez un projet, activez « Books API », puis « Identifiants > Créer des identifiants > Clé API ».
2. Sur Vercel : Project > Settings > Environment Variables, ajoutez `GOOGLE_BOOKS_KEY` avec cette clé, puis redéployez (Deployments > Redeploy).

## Sur l'iPhone
Ouvrez l'adresse dans Safari, touchez Partager, puis « Sur l'écran d'accueil ». L'icône s'ajoute et l'app s'ouvre en plein écran, sans barre Safari.

## À savoir
- Les libraires n'ont pas d'API publique : le serveur lit les données structurées de leurs pages. Certains sites bloquent les serveurs ou changent leur page : le prix manque alors et le bouton ouvre simplement la recherche chez le vendeur.
- Amazon n'est volontairement pas interrogé (blocage systématique et conditions d'utilisation).
- Les résultats sont gardés 6 h en cache côté Vercel.
- Test local : `npx vercel dev`.
