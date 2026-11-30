# GUIDE DE MISE À JOUR — Logo + Module de réservation (OFFmaps)

Ce dossier contient les fichiers modifiés du site OFFmaps. Vous devez les envoyer sur GitHub (`med338uj/OFF`) pour que Vercel redéploie le site automatiquement.

## Ce qui change

1. **Nouveau logo** dans l'en-tête de toutes les pages (accueil, Atlas, La Mer, Sahara, 404) : votre logo « billet d'aventure » avec le fond crème supprimé (fichier optimisé `logo.webp`).
2. **Module de réservation style hôtel** sur les 3 pages univers (après l'encart « Le mystère reste entier ») :
   - compteurs **Adultes** (1 à 12) et **Enfants** (0 à 8) avec boutons − et + ;
   - champ « Dates souhaitées — optionnel » ;
   - bouton **« Réserver ce ticket »** qui affiche un récapitulatif (ex. « Ticket Sahara — 2 adultes, 2 enfants, dates souhaitées : … ») et un lien **« Envoyer par email »** qui ouvre un email pré-rempli vers `hello@offmaps.travel` + le numéro de téléphone.

## Fichiers à remplacer (9 fichiers)

| Fichier dans ce dossier | Emplacement sur GitHub |
|---|---|
| `index.html` | `index.html` (racine du dépôt) |
| `404.html` | `404.html` (racine du dépôt) |
| `atlas-index.html` | `atlas/index.html` |
| `la-mer-index.html` | `la-mer/index.html` |
| `sahara-index.html` | `sahara/index.html` |
| `tools-build-pages.mjs` | `tools/build-pages.mjs` |
| `content-universes.mjs` | `content/universes.mjs` |
| `images-offmaps-logo.webp` | `images/offmaps/logo.webp` (nouveau fichier) |
| `GUIDE-MAJ.md` | facultatif : peut servir de note, ou ne pas être envoyé |

## Méthode A — Upload web sur GitHub (la plus simple)

1. Ouvrez https://github.com/med338uj/OFF dans votre navigateur, connecté à votre compte.
2. **Fichiers à la racine** : sur la page d'accueil du dépôt, cliquez **Add file → Upload files**, glissez `index.html` et `404.html`, puis en bas cliquez **Commit changes** (message : « Logo + module de réservation »).
3. **Fichier du dossier atlas** : entrez dans le dossier `atlas`, cliquez **Add file → Upload files**, glissez `atlas-index.html` — avant de valider, renommez-le `index.html` (champ « nom du fichier » au-dessus de la zone de dépôt). **Commit changes**.
4. Refaites la même chose dans `la-mer` (fichier renommé `index.html`) et `sahara` (fichier renommé `index.html`).
5. **Dossier tools** : entrez dans `tools`, **Add file → Upload files**, glissez `tools-build-pages.mjs`, renommez-le `build-pages.mjs`. **Commit changes**.
6. **Dossier content** : entrez dans `content`, uploadez `content-universes.mjs`, renommez-le `universes.mjs`. **Commit changes**.
7. **Dossier images/offmaps** : entrez dans `images` puis `offmaps`, **Add file → Upload files**, glissez `images-offmaps-logo.webp`, renommez-le `logo.webp`. **Commit changes**.

Astuce : vous pouvez aussi tout envoyer en un seul commit si votre navigateur garde les chemins — mais la méthode « un dossier à la fois » ci-dessus est la plus sûre.

## Méthode B — Avec git sur votre PC (si le dossier du site existe déjà en local)

Copiez les fichiers du zip dans votre dossier local en respectant les emplacements du tableau ci-dessus, puis :

```bash
cd chemin/vers/dossier-du-site
git add .
git commit -m "Logo officiel + module de réservation sur les pages univers"
git push
```

Rappelez-vous : tapez le `cd` à la main dans PowerShell et collez les commandes git **une par une**.

## Après le push

1. Attendez 1 à 2 minutes : Vercel redéploie automatiquement.
2. Ouvrez https://offmaps-ashy.vercel.app et faites un **rafraîchissement forcé** (Ctrl + Shift + R) pour voir le nouveau logo.
3. Vérifiez une page univers, par exemple https://offmaps-ashy.vercel.app/sahara : le module « Réservez votre départ » doit apparaître après l'encart mystère.
4. Si rien ne change après 5 minutes : sur votre PC, dans le dossier du site, lancez `npx vercel deploy --prod`.

## Liste de vérification

- [ ] Le logo « billet d'aventure » apparaît en haut à gauche de l'accueil et des 3 pages univers.
- [ ] Sur `/sahara`, `/atlas` et `/la-mer`, le bloc « Réservez votre départ » s'affiche après l'encart mystère.
- [ ] Les boutons − et + changent les nombres d'adultes (min. 1) et d'enfants (min. 0).
- [ ] « Réserver ce ticket » affiche le récapitulatif et le lien email pré-rempli.
- [ ] Le site en ligne reste en français, sans erreur.
