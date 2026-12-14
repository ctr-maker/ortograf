# Proposal

## Why

Après les premiers jours d'usage, trois limites gênent : une petite liste ne peut plus être retravaillée le jour même (elle est « consommée » par une séance), les mots composés comme « pomme de terre » sont refusés, et l'espace enfant a un seul style, neutre. La règle de l'animal par séance sans faute permet aussi de gagner plusieurs animaux en refaisant la même liste, alors que le parent veut récompenser chaque nouvelle liste réussie.

## What Changes

- **BREAKING** Une séance d'une liste contient **toute la liste**, quels que soient le stade des mots et le moment où ils ont été travaillés. L'enfant peut **relancer une liste** autant de fois qu'il veut, le même jour compris. La règle « un stade au plus par jour » continue de protéger la progression.
- **BREAKING** La dictée « pour le plaisir » et les messages « Tous les mots de cette liste sont acquis » et « Plus rien à travailler aujourd'hui » disparaissent : relancer la liste les remplace.
- **BREAKING** Un animal de la collection se gagne en **réussissant une liste** : une séance de cette liste, sur toute la liste, terminée sans aucune faute. Chaque liste ne donne son animal **qu'une seule fois**. Réussir trois listes différentes le même jour donne trois animaux. Le minimum de 5 mots disparaît.
- **BREAKING** Les séances « Au hasard » ne donnent plus d'animal : seulement des étoiles, et elles comptent pour la série.
- Dans le choix de l'enfant, une **liste réussie** s'affiche d'une couleur différente, avec l'animal qu'elle a rapporté.
- Les listes déjà réussies avant la mise à jour sont reconnues à partir de l'historique des séances, pour ne pas redonner un animal.
- Le parent peut saisir des **groupes de mots** (« pomme de terre », « il fait beau ») : espaces acceptés entre les mots, toujours en minuscules et sans ponctuation, jusqu'à 60 caractères. Le clavier de l'enfant gagne une **barre d'espace**. Dans les mots à trous, un espace n'est jamais masqué. Un espace en trop tapé par l'enfant n'est pas compté comme une faute.
- Chaque profil a un **thème** pour l'espace enfant, choisi par le parent : **Classique** (l'apparence actuelle, par défaut) ou **Girly** (couleurs pastel rose et lilas, cartes arrondies, petits décors, confettis en fin de séance). L'espace parent garde son apparence.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `planification-entrainement` : séance d'une liste sur toute la liste et relance libre, suppression de la dictée pour le plaisir, révisions aussi faites dans les séances de liste, couleur des listes réussies dans le choix de l'enfant.
- `recompenses` : animal gagné une seule fois par liste réussie sans faute, plus d'animal pour « Au hasard » ni de minimum de 5 mots.
- `listes-de-mots` : groupes de mots avec espaces, longueur portée à 60 caractères, collage des groupes de mots.
- `exercices-orthographe` : espaces jamais masqués dans les mots à trous, espaces en trop tolérés à la vérification.
- `clavier-integre` : barre d'espace.
- `profils-enfants` : thème Classique ou Girly de l'espace enfant, propre à chaque profil.

## Impact

- **Modèle de données** (`src/domaine/types.ts`, `src/donnees/db.ts`) : `Liste` mémorise la date de réussite et l'animal gagné ; `Profil` mémorise son thème. Nouvelle version du schéma Dexie, dont la mise à jour reconnaît les listes déjà réussies. La version du modèle de données passe à 3.
- **Domaine** : `seance.ts` (séance de toute la liste, fin de `composerSeancePlaisir`), `recompenses.ts` (règle de l'animal par liste, fin de `MOTS_MIN_POUR_COLLECTION`), `validation.ts` (espaces, 60 caractères), `verification.ts` (espaces en trop), `trous.ts` (espaces jamais masqués).
- **Accès aux données** (`src/donnees/depot.ts`) : fin de séance qui marque la liste réussie et débloque son animal.
- **Écrans et composants** : `EspaceEnfant` (couleur des listes réussies), `Seance` (fin de séance, retrait de la dictée pour le plaisir), `Collection`, `Clavier` (barre d'espace), `ExerciceMot` (affichage des groupes de mots), `EditionProfil` (choix du thème), feuille de style du thème girly.
- **Sauvegarde** : le format reste en version 2 ; les nouveaux champs sont facultatifs.
- **Tests** : composition de la séance de toute la liste, règle de l'animal par liste, reconnaissance des listes déjà réussies, validation et vérification des groupes de mots, trous.
