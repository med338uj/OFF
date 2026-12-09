# OFFmaps — voyage mystère au Maroc

Site officiel d'OFFmaps, en français : une page d'accueil animée au scroll, trois pages univers (`/atlas`, `/la-mer`, `/sahara`), l'espace membre ONMAP (`/onmaps`) et une page 404. Construit sur le template MIT « Midblock » de [8B](https://8b.com/). Les pages sont statiques, sans framework ; seuls les comptes (dossier `api/`) tournent côté serveur.

## Voir le site en local

```bash
npm install
node tools/serve.mjs
```

Puis ouvrir http://localhost:4173. `npm install` n'est nécessaire qu'une fois, pour essayer les comptes : le serveur local lance alors une petite base Postgres embarquée, gardée dans `.data/`. Sans `npm install`, le site s'affiche quand même et les comptes restent sur l'appareil.

## Où modifier quoi

| Quoi | Où |
|---|---|
| Textes, liens et photos de la page d'accueil | `index.html` (chaque section est annoncée par un commentaire) |
| Textes des pages Atlas / La Mer / Sahara, d'ONMAP et de la 404 | `content/universes.mjs`, puis `node tools/build-pages.mjs` |
| Design des pages univers et d'ONMAP | `tools/build-pages.mjs`, puis relancer la commande |
| Diaporama du premier écran (Sahara en premier, une photo toutes les 3 s) | `images/offmaps/hero/<photo>-*.avif / .webp / .jpg` : paysage en 1280, 1920, 2560 et 3840 px, portrait `-m-` en 720, 1080 et 1440 px pour les téléphones. L'ordre, les textes et les cadrages sont dans `index.html` (bloc `op__slides`) |
| Photos des villes | `images/offmaps/villes/<ville>.webp` (960×720) et `<ville>-480.webp` ; textes alternatifs et crédits dans `villes/credits.json` |
| Autres photos | `images/offmaps/` : remplacer un fichier en gardant son nom |
| Logo et favicon | le logo du site : `images/offmaps/logo.webp` (en-tête) ; favicon identique, fond transparent : `favicon-16x16.png`, `favicon-32x32.png`, `favicon.ico`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `site.webmanifest` |
| Comptes, sessions, suivi du voyage | `api/` (voir plus bas) |

Les fichiers `atlas/index.html`, `la-mer/index.html`, `sahara/index.html`, `onmaps/index.html` et `404.html` sont générés : ne pas les éditer à la main. Après un changement dans `index.html` ou `content/universes.mjs`, relancer `node tools/build-pages.mjs`. Sur Vercel, `npm run build` le fait à chaque déploiement.

Deux vérifications rapides après une modification :

```bash
node tools/check-pages.mjs
node tools/test-api.mjs
```

## Activer les comptes en ligne (à faire une fois, dans Vercel)

Tant que ces deux réglages ne sont pas faits, le site fonctionne comme avant : les comptes créés restent sur l'appareil du visiteur et le bouton Google affiche un message. Dès qu'ils sont faits, le site bascule tout seul sur les vrais comptes, sans toucher au code.

### 1. La base de données (email + mot de passe)

1. Vercel → projet du site → onglet **Storage** → **Create Database** → **Neon** (Postgres) → **Connect** au projet. Vercel ajoute lui-même la variable `DATABASE_URL`.
2. Onglet **Deployments** → **Redeploy**.
3. Ouvrir `https://<le-site>/api/auth/config` : la réponse doit contenir `"accounts":true`.

Les tables (`users`, `sessions`, `login_attempts`, `trips`, `bookings`, `gifts`) se créent toutes seules au premier appel. La colonne `users.avatar` garde l’emoji de profil choisi dans ONMAP (`POST /api/auth/profile`).

### 2. « Continuer avec Google »

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Create credentials** → **OAuth client ID** → type **Web application**.
2. Dans **Authorized JavaScript origins**, ajouter l'adresse exacte du site (par exemple `https://off-steel.vercel.app`, puis le domaine définitif) et `http://localhost:4173` pour les essais. Aucune « redirect URI » et aucun « client secret » ne sont nécessaires.
3. Copier le **Client ID** (il finit par `.apps.googleusercontent.com`).
4. Vercel → **Settings** → **Environment Variables** → ajouter `GOOGLE_CLIENT_ID` avec cette valeur → **Redeploy**.

Le bouton ouvre alors la fenêtre Google de choix du compte ; le jeton renvoyé par Google est vérifié sur le serveur avant d'ouvrir la session.

### Ce que fait le serveur

- Mots de passe : hachés avec bcrypt (coût 12, sel aléatoire par mot de passe). Jamais stockés ni journalisés en clair. 8 caractères au minimum.
- Session : cookie `offmaps_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, 30 jours. La base ne garde que l'empreinte SHA-256 du jeton.
- Erreurs : même message pour un email inconnu et un mauvais mot de passe ; 8 essais ratés bloquent l'email 15 minutes ; les requêtes venant d'un autre site sont refusées.
- Google : si une adresse a déjà un compte par mot de passe, la connexion Google le reprend et l'ancien mot de passe cesse de fonctionner (l'adresse n'ayant pas été vérifiée à l'inscription).
- Pas encore fait : réinitialisation du mot de passe par email, vérification de l'adresse à l'inscription.

## Carte cadeau (à activer une fois, dans Vercel)

La page `/carte-cadeau/` (bouton « Gift card » de l’accueil) envoie par e-mail un billet cadeau en PDF à la personne invitée, avec une copie cachée à l’agence et une confirmation à l’expéditeur. L’envoi passe par un compte Gmail de l’agence. Les identifiants se mettent **dans Vercel uniquement**, jamais dans le code :

1. Sur le compte Google qui enverra les e-mails : activer la **validation en deux étapes**, puis créer un **mot de passe d’application** (Compte Google → Sécurité → Mots de passe des applications). Google donne 16 lettres.
2. Vercel → **Settings** → **Environment Variables** :
   - `GMAIL_USER` = l’adresse Gmail (ex. `offmaps.agence@gmail.com`)
   - `GMAIL_APP_PASSWORD` = les 16 lettres du mot de passe d’application
   - `GIFT_AGENCY_EMAIL` (facultatif) = l’adresse qui reçoit la copie de chaque carte cadeau ; sinon c’est `GMAIL_USER`
3. **Redeploy**.

Sans ces variables, le formulaire répond que l’envoi n’est pas encore activé. En local (`node tools/serve.mjs`), rien n’est envoyé : les e-mails et les PDF sont écrits dans `.data/outbox/`. Protection : champ piège invisible pour les robots, temps minimum de saisie, 5 cartes par heure et par visiteur, 3 par jour pour un même destinataire (comptés en base quand elle est branchée, table `gifts`). Gmail limite à environ 500 e-mails par jour.

## Suivi du voyage (ONMAP)

ONMAP reprend le thème d'OFFmaps. Une fois connecté, il affiche une ligne de progression : point de départ, position actuelle, destination, et le temps restant (« Vous êtes à Fès — encore 3 h avant votre destination »). Le trajet d'exemple part toujours de Fès, puis Imouzzer Kandar, Ifrane, Azrou et Khénifra ; seules les deux premières villes sont affichées, les étapes suivantes montrent « ? » et leur heure d'arrivée prévue. Elle se met à jour toute seule et, si le voyageur l'accepte, se cale sur sa position GPS.

Sans voyage enregistré pour le membre, la ligne joue un trajet d'exemple (clairement indiqué). Pour ouvrir un vrai voyage, ajouter une ligne dans la table `trips` (éditeur SQL de Neon), après la première connexion du voyageur :

```sql
INSERT INTO trips (user_id, label, depart_at, arrive_at, stops)
SELECT id, 'Ticket Atlas', '2026-12-12T09:00:00+01:00', '2026-12-12T12:00:00+01:00', '[
  {"name": "Fès",             "at": "2026-12-12T09:00:00+01:00", "lat": 34.0331, "lng": -5.0003},
  {"name": "Imouzzer Kandar", "at": "2026-12-12T09:40:00+01:00", "lat": 33.7303, "lng": -5.0111},
  {"name": "Ifrane",          "at": "2026-12-12T10:10:00+01:00", "lat": 33.5228, "lng": -5.1106},
  {"name": "Azrou",           "at": "2026-12-12T10:35:00+01:00", "lat": 33.4342, "lng": -5.2213},
  {"name": "Khénifra",        "at": "2026-12-12T12:00:00+01:00", "lat": 32.9349, "lng": -5.6686}
]'::jsonb
FROM users WHERE email = 'voyageur@example.com';
```

Le premier arrêt est le départ, le dernier la destination ; `at` est l'heure de passage prévue.

Avec le code de la demande (« Demande ID », ex. `M7KQD`, donné sur la page univers et enregistré dans la table `bookings`), le voyage peut être préparé avant même que le voyageur ait un compte : remplacer `user_id` par `code`. Quand le voyageur colle ce code dans ONMAP, à côté du fil, la demande et le voyage sont reliés à son compte.

```sql
INSERT INTO trips (code, label, depart_at, arrive_at, stops)
VALUES ('M7KQD', 'Ticket Atlas', '2026-12-12T09:00:00+01:00', '2026-12-12T12:00:00+01:00', '[ … mêmes arrêts que ci-dessus … ]'::jsonb);
``` `lat` / `lng` sont facultatifs (sans eux, pas de suivi par position).

## Avant la mise en ligne

Données provisoires à remplacer par les vraies : l'email `hello@offmaps.travel`, le téléphone `+212 5 24 00 00 00`, l'adresse, les cinq noms et portraits de l'équipe (photos de stock), les trois témoignages, les numéros et statuts du tableau des départs.

- Le formulaire de la page d'accueil **n'envoie rien** : il vérifie les champs et affiche un message (voir `AGENTS.md` pour le brancher).
- `og:image` pointe vers `/og-image.png` : le remplacer par l'adresse complète (`https://votre-domaine/og-image.png`) une fois le domaine connu.
- Hébergement : Vercel (`npm run build` régénère les pages et copie le site dans `dist/` ; le dossier `api/` devient les fonctions serveur). Sur un hébergeur purement statique, le site fonctionne mais sans comptes en ligne.

## Licences

Code : MIT (`LICENSE`), crédit « Design : 8B » conservé dans le footer. Photos et polices : voir `CREDITS.md`.
