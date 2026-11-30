# CORRECTION FINALE — Logo + Module de réservation (OFFmaps)

Ce dossier corrige les 2 problèmes vus sur https://off-steel.vercel.app :

1. **Logo cassé** : le code HTML demande bien `images/offmaps/logo.webp`, mais ce fichier
   n'a jamais été envoyé sur GitHub → il manque. Ce dossier contient le fichier, déjà
   placé au bon endroit avec le bon nom.
2. **Module de réservation absent** sur les 3 pages univers : votre site Vercel régénère
   les pages à chaque déploiement à partir des fichiers sources `content/universes.mjs`
   et `tools/build-pages.mjs`. Ces 2 fichiers sources n'ont pas été remplacés → les
   compteurs Adultes / Enfants n'apparaissent pas. Ce dossier contient les 2 fichiers
   sources corrigés, plus les 3 pages déjà générées (atlas, la-mer, sahara).

## La méthode : glisser-déposer, SANS renommer, SANS supprimer

Cette fois les fichiers sont **déjà au bon endroit avec le bon nom** : vous n'avez
rien à renommer et rien à effacer. GitHub remplacera automatiquement les anciens
fichiers portant le même nom, et ajoutera logo.webp comme nouveau fichier.

### Étapes

1. Dézippez ce dossier sur votre PC (clic droit → Extraire tout).

2. Ouvrez https://github.com/med338uj/OFF (ou le dépôt lié à off-steel.vercel.app),
   connecté à votre compte.

3. Cliquez sur **Add file → Upload files** (page d'accueil du dépôt, à la racine).

4. Dans le dossier dézippé, **sélectionnez les 6 dossiers ET les 2 fichiers** en même
   temps : `atlas`, `content`, `images`, `la-mer`, `sahara`, `tools`, `404.html`,
   `index.html` — puis **glissez-les tous ensemble** dans la zone de dépôt.

   → GitHub conserve automatiquement la structure des dossiers
   (par ex. `atlas/index.html` va dans le dossier `atlas`).

5. En bas de page, cliquez **Commit changes** (message laissé tel quel, ou écrivez :
   « Logo + module de réservation »). Un seul commit suffit.

   *Si votre navigateur refuse le glisser de plusieurs dossiers : répétez l'opération
   un dossier à la fois (étapes 3-5 pour chaque dossier), toujours en glissant le
   dossier entier, jamais un fichier seul de ces dossiers.*

6. Attendez 1 à 2 minutes : Vercel redéploie automatiquement (vous pouvez suivre le
   build dans l'onglet Deployments de Vercel).

### Pourquoi glisser les DOSSIERS entiers ?

Chaque dossier ne contient ici que les fichiers à corriger. En glissant le dossier
`images`, seul `images/offmaps/logo.webp` est ajouté — vos autres images ne bougent
pas. En glissant le dossier `content`, seul `content/universes.mjs` est remplacé.
Rien d'autre n'est touché.

## Vérification après déploiement

Ouvrez https://off-steel.vercel.app avec **Ctrl + Shift + R** (rafraîchissement forcé) :

- [ ] Le logo « billet d'aventure » s'affiche en haut à gauche (plus de petite icône cassée).
- [ ] Sur https://off-steel.vercel.app/sahara , après l'encart « Le mystère reste entier »,
      le bloc **« Réservez votre départ »** apparaît.
- [ ] Les boutons **−** et **+** font varier **Adultes** (minimum 1) et **Enfants** (minimum 0).
- [ ] Le bouton **« Réserver ce ticket »** affiche un récapitulatif
      (ex. « Ticket Sahara — 2 adultes, 1 enfant ») et un lien **« Envoyer par email »**.
- [ ] Idem sur /atlas et /la-mer.

## Contenu de ce dossier (8 fichiers)

| Fichier dans ce dossier | Emplacement sur GitHub après le glisser |
|---|---|
| `index.html` | `index.html` (racine) — remplace |
| `404.html` | `404.html` (racine) — remplace |
| `atlas/index.html` | `atlas/index.html` — remplace |
| `la-mer/index.html` | `la-mer/index.html` — remplace |
| `sahara/index.html` | `sahara/index.html` — remplace |
| `content/universes.mjs` | `content/universes.mjs` — remplace |
| `tools/build-pages.mjs` | `tools/build-pages.mjs` — remplace |
| `images/offmaps/logo.webp` | `images/offmaps/logo.webp` — **NOUVEAU fichier** |

Ce fichier GUIDE-CORRECTION.md n'a pas besoin d'être envoyé sur GitHub.
