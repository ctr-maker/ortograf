# Proposal

## Why

L'école ne donne pas une liste par semaine mais des listes numérotées (« liste 4 », « liste 5 ») qui peuvent durer plus d'une semaine, et le parent veut aussi créer ses propres listes (« Saisons »). Aujourd'hui, l'application impose une seule « liste de la semaine » de 20 mots au plus, saisis un par un, et compose seule la séance du jour : ajouter une liste est laborieux et l'enfant ne peut pas choisir ce qu'il travaille.

## What Changes

- **BREAKING** Les listes ne sont plus datées par semaine : chaque liste porte un **nom libre** choisi par le parent (« Liste 4 », « Saisons »). Il n'y a plus de liste « active » ni de liste « archivée » : toutes les listes d'un profil sont disponibles.
- Le parent peut **masquer** une liste : elle disparaît des choix de l'enfant, mais ses mots restent révisés par le mode « Au hasard ». Une liste masquée peut être réaffichée.
- **BREAKING** La limite de 20 mots par liste est supprimée : c'est le parent qui juge de la longueur.
- Le parent peut **coller une liste de mots** séparés par des virgules (ou des points-virgules, ou des retours à la ligne). Les majuscules sont converties en minuscules et un aperçu montre, avant l'ajout, les mots acceptés, les mots refusés avec leur raison et ceux déjà présents.
- **BREAKING** L'application ne compose plus une unique séance du jour : l'enfant **choisit la liste** à travailler, ou le mode **« Au hasard »**. Une séance compte toujours 10 mots au plus.
- Le mode « Au hasard » prend d'abord les mots dont la révision espacée est due, puis les mots non acquis de toutes les listes, puis complète par tirage au sort.
- L'enfant peut faire **plusieurs séances par jour**. Une seule séance est en cours à la fois ; en lancer une autre abandonne la séance en cours, sans perdre les réponses déjà données.
- **BREAKING** Un animal de la collection n'est plus gagné à chaque séance terminée, mais à chaque séance terminée **sans faute** (tous les mots réussis du premier coup) et comptant **au moins 5 mots**. L'écran de fin encourage l'enfant quand il y a eu une faute.
- Les listes existantes sont converties à la mise à jour : chacune reçoit un nom tiré de sa date de début, et les anciennes sauvegardes restent importables.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `listes-de-mots` : listes nommées au lieu de listes de la semaine, plus de liste active ni d'archivage, masquage, suppression de la limite de 20 mots, ajout de plusieurs mots par collage avec aperçu.
- `planification-entrainement` : choix de la liste par l'enfant, mode « Au hasard » porteur des révisions, plusieurs séances par jour, une seule séance en cours, suivi de progression par liste.
- `recompenses` : série comptée sur les jours avec au moins une séance terminée, animal réservé aux séances sans faute d'au moins 5 mots, badge « première liste acquise » valable pour n'importe quelle liste.
- `profils-enfants` : l'espace enfant s'ouvre sur le choix de la séance au lieu de la séance du jour.
- `donnees-locales` : conversion des données existantes et import des sauvegardes au format précédent.

## Impact

- **Modèle de données** (`src/domaine/types.ts`, `src/donnees/db.ts`) : `Liste` perd `debutSemaine` et `statut` au profit de `nom` et `masquee` ; `Seance` mémorise la liste ou le mode choisi et le nombre de fautes. Nouvelle version du schéma Dexie avec migration des données existantes.
- **Sauvegarde** (`src/donnees/sauvegarde.ts`) : format en version 2, conversion des fichiers en version 1 à l'import.
- **Domaine** (`src/domaine/seance.ts`, `recompenses.ts`, `validation.ts`) : composition d'une séance par liste et du mode « Au hasard », découpage d'un texte collé, règle de l'animal, retrait de `MOTS_MAX_PAR_LISTE`.
- **Accès aux données** (`src/donnees/depot.ts`) : création, renommage et masquage de listes, ajout de mots en lot, séance en cours, fin de séance.
- **Écrans** : `ListeMots` (liste des listes, collage avec aperçu), `EspaceEnfant` (choix de la séance), `Seance` (fin de séance), `Suivi` (progression par liste), `EspaceParent`.
- **Tests** : nouveaux tests sur le découpage, la composition « Au hasard », la règle de l'animal, la migration et l'import d'une sauvegarde en version 1.
- Aucune nouvelle dépendance. Les données restent uniquement sur l'appareil.
