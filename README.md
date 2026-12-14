# Ortograf

Application web progressive (PWA) d'entraînement aux mots de la dictée de la semaine, pour un usage familial sur téléphone Android.
Toutes les données (code parent, profils, listes, photos, voix, progression) restent dans le navigateur de l'appareil.

## Prérequis

- Node.js 24 et npm

## Commandes

```sh
npm install        # installer les dépendances
npm run dev        # serveur de développement : http://localhost:5173
npm test           # tests unitaires (Vitest)
npm run check      # vérification des types (svelte-check)
npm run build      # build de production dans dist/
npm run preview    # servir le build de production : http://localhost:4173
```

Pour tester le build avec le chemin de base de GitHub Pages (dépôt `ortograf`), sous PowerShell :

```powershell
$env:BASE_PATH='/ortograf/'
npm run build
npm run preview    # puis ouvrir http://localhost:4173/ortograf/
```

`BASE_PATH` doit rester défini pour `npm run preview`. Sous Git Bash, préfixer par `MSYS_NO_PATHCONV=1` pour que le chemin ne soit pas converti en chemin Windows.

En développement, `http://localhost:5173/?persistance=refusee` simule un refus du stockage persistant (avertissement dans l'espace parent).

En développement, `?voix=aucune` simule un appareil sans voix française : avertissement dans l'espace parent, et les mots sans enregistrement ne sont pas proposés en dictée.

## Structure

- `src/domaine` : logique pédagogique en fonctions pures (vérification, trous, stades, séance du jour, récompenses, PIN), testée par Vitest
- `src/donnees` : base IndexedDB (Dexie), dépôt de données, sauvegarde, collection
- `src/medias` : synthèse vocale, photos, enregistrement de la voix, sons
- `src/composants` : clavier intégré, exercice, pavé PIN…
- `src/ecrans` : écrans de l'espace enfant et de l'espace parent
- `tests` : tests unitaires
- `openspec` : proposition, specs, design et tâches

## Déploiement

Le workflow `.github/workflows/deploiement.yml` construit et publie sur GitHub Pages à chaque push sur `main`.
Dans les réglages du dépôt GitHub, choisir **Pages → Source : GitHub Actions**. Sur le téléphone, ouvrir l'URL publiée dans Chrome puis « Installer l'application ».

Une nouvelle version s'installe en arrière-plan et n'est utilisée qu'au lancement suivant de l'application.

Les icônes provisoires sont générées par `node scripts/generer-icones.mjs`.
