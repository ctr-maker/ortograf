# Ortograf

Application web progressive (PWA) d'entraînement à l'orthographe des listes de mots de l'école, pour un usage familial sur téléphone Android.
Toutes les données (code parent, profils, listes, photos, voix, progression) restent dans le navigateur de l'appareil.

## Utilisation

- **Listes nommées** : dans l'espace parent, « Listes de mots » d'un profil. Chaque liste a un nom libre (« Liste 4 », « Saisons »), sans limite de nombre de mots. Une liste peut être renommée ou masquée : l'enfant ne la voit plus, mais ses mots restent proposés dans les séances « Au hasard ».
- **Coller une liste** : dans une liste, « Coller une liste de mots » accepte des mots séparés par des virgules, des points-virgules ou des retours à la ligne. Les majuscules sont mises en minuscules. Un aperçu montre les mots ajoutés, refusés (avec la raison) et déjà présents, avant de confirmer.
- **Choix de la séance** : l'enfant choisit une liste ou « Au hasard » (révisions dues d'abord, puis mots non acquis, puis mots acquis, 10 mots au plus). Plusieurs séances par jour sont possibles ; une seule est en cours à la fois, et en choisir une autre abandonne la précédente sans perdre les progrès.
- **Collection** : un animal est gagné à chaque séance terminée sans faute d'au moins 5 mots.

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

- `src/domaine` : logique pédagogique en fonctions pures (vérification, trous, stades, composition des séances, collage, récompenses, PIN), testée par Vitest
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

**Avant de pousser une mise à jour qui change le modèle de données** (comme le passage aux listes nommées), exporter une sauvegarde depuis l'application installée (espace parent → Sauvegarde). Les données existantes sont converties automatiquement au premier lancement de la nouvelle version, et une sauvegarde de l'ancien format reste importable.

Les icônes provisoires sont générées par `node scripts/generer-icones.mjs`.
