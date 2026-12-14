# Tâches

## 1. Listes réussies : modèle, règle et migration

- [x] 1.1 Ajouter `reussieLe` et `animal` facultatifs à `Liste` et `theme` facultatif à `Profil` dans `types.ts` (décisions 1 et 6), et vérifier que `npm run check` passe
- [x] 1.2 Écrire `listeReussieParSeance` dans `recompenses.ts` (décision 2) et supprimer `meriteElementCollection` et `MOTS_MIN_POUR_COLLECTION`, et vérifier par des tests unitaires une séance sans faute sur toute la liste, une séance avec une faute, une séance où un mot a été passé, une séance d'une autre liste et une séance « Au hasard »
- [x] 1.3 Brancher la règle dans `Depot.avancer` : marquer la liste réussie et débloquer son animal une seule fois, renvoyer `listeDejaReussie`, ne rien débloquer pour « Au hasard », et vérifier par des tests de dépôt les scénarios « Première réussite d'une liste », « Liste déjà réussie » (même jour et autre jour), « Plusieurs listes réussies le même jour », « Petite liste », « Séance avec une faute », « Séance « Au hasard » », « Séance abandonnée » et « Collection complète »
- [x] 1.4 Écrire `listesReussiesDepuisHistorique` dans `conversion.ts` et la version 3 du schéma Dexie qui l'applique (décision 4), passer `VERSION_DONNEES` à 3, et vérifier par des tests qu'une liste dont une séance terminée sans faute couvrait tous les mots devient réussie sans animal, qu'une séance partielle ou avec une faute ne suffit pas, et qu'une base en version 2 se rouvre en version 3 avec ses données intactes

## 2. Séance de toute une liste

- [x] 2.1 Réécrire `composerSeanceListe` pour toute la liste, dans un ordre mélangé, avec un mot acquis sans audio en mot à trous, et supprimer `composerSeancePlaisir` (décision 3), et vérifier par des tests « Liste de 12 mots », « Relance le même jour », « Liste entièrement acquise », un mot acquis sans audio en mot à trous dans une liste mais toujours écarté d'« Au hasard », et « Même liste trois fois » (un seul stade gagné)
- [x] 2.2 Retirer de `Seance.svelte` et de `etat.svelte.ts` la dictée pour le plaisir et les messages « tout acquis » et « plus rien aujourd'hui », et adapter l'écran de fin aux quatre cas de la décision 7, et vérifier dans le navigateur une liste réussie pour la première fois, la même liste relancée sans faute, une séance avec une faute, et une séance « Au hasard »
- [x] 2.3 Afficher dans l'espace enfant les listes réussies d'une autre couleur avec leur animal, ou « réussie » sans animal pour une liste reconnue depuis l'historique, et vérifier dans le navigateur les scénarios « Liste déjà réussie » et « Plusieurs listes »

## 3. Groupes de mots

- [x] 3.1 Ajouter `nettoyerEspaces`, accepter l'espace et 60 caractères dans `validerMot`, et l'utiliser dans `verifierReponse` et avant `positionsRatees` (décision 5), et vérifier par des tests « Groupe de mots », « Espaces en trop », « Caractère interdit » avec un point, « Trop long », « Espace oublié », « Espace en trop » et le collage « chat, pomme de terre, il fait beau »
- [x] 3.2 Ne jamais masquer un espace dans `choisirTrous`, et vérifier par un test que « pomme de terre » a 3 trous, tous sur des lettres
- [x] 3.3 Ajouter la barre d'espace au clavier, afficher les espaces dans le mot à trous et adapter la taille des textes longs dans `ExerciceMot`, et vérifier dans le navigateur une copie flash, un mot à trous et une dictée sur « pomme de terre », ainsi que la saisie et le collage d'un groupe de mots côté parent

## 4. Thème de l'espace enfant

- [x] 4.1 Passer les couleurs des écrans enfant et du clavier par des variables CSS avec les valeurs actuelles pour le thème classique (décision 6), et vérifier dans le navigateur que l'espace enfant, une séance et la collection gardent exactement leur apparence
- [x] 4.2 Ajouter le thème « Girly » (variables, décors, confettis de fin de séance), le choix du thème dans `EditionProfil`, et `data-theme` sur l'espace enfant, la séance et la collection, et vérifier dans le navigateur les scénarios « Choix du thème », « Deux enfants, deux thèmes » et « Profil existant », avec une capture des deux thèmes à montrer au parent

## 5. Documentation et vérification d'ensemble

- [x] 5.1 Mettre à jour le README (relance d'une liste, animal par liste réussie, groupes de mots, thème par profil), et vérifier qu'il décrit le comportement observé dans l'application
- [x] 5.2 Lancer `npm test`, `npm run check` et `npm run build`, et vérifier qu'ils réussissent sans erreur ni avertissement
- [x] 5.3 Dans le navigateur, ouvrir l'application sur une base en version 2 contenant une liste déjà réussie sans faute, et vérifier qu'après la mise à jour elle s'affiche « réussie » et ne redonne pas d'animal quand elle est relancée sans faute

## Workflow follow-up

- Exporter une sauvegarde depuis l'app installée avant de pousser la mise à jour sur `main`.
- Après le déploiement, vérifier sur le Pixel la reconnaissance des listes réussies et le thème « Girly » sur le profil de Léa.
- Archiver le changement avec `/opsx:archive` une fois ces vérifications faites.
