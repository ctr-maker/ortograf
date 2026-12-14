# Spec Delta

## ADDED Requirements

### Requirement: Collection débloquée par les listes réussies
Une liste SHALL devenir réussie quand l'enfant termine, sans aucune faute, une séance de cette liste qui comprend tous ses mots. Sa première réussite SHALL débloquer un nouvel élément de la collection illustrée du profil, associé à la liste ; une liste déjà réussie ne SHALL plus jamais en débloquer, et les séances « Au hasard » non plus. Les éléments non débloqués SHALL apparaître en silhouette dans la collection.

#### Scenario: Première réussite d'une liste
- **WHEN** l'enfant termine une séance de « Saisons », qu'il n'avait jamais réussie, en réussissant ses 6 mots du premier coup
- **THEN** un nouvel élément de la collection lui est présenté, apparaît en couleur dans sa collection, et « Saisons » devient réussie

#### Scenario: Liste déjà réussie
- **WHEN** l'enfant réussit de nouveau « Saisons » sans faute, le même jour ou un autre jour
- **THEN** il gagne des étoiles, aucun nouvel élément n'est débloqué, et l'écran de fin lui rappelle qu'il a déjà gagné l'animal de cette liste

#### Scenario: Plusieurs listes réussies le même jour
- **WHEN** l'enfant réussit sans faute, le même jour, trois listes qu'il n'avait jamais réussies
- **THEN** il débloque trois nouveaux éléments, un par liste

#### Scenario: Petite liste
- **WHEN** l'enfant réussit sans faute une liste de 2 mots qu'il n'avait jamais réussie
- **THEN** un nouvel élément est débloqué

#### Scenario: Séance avec une faute
- **WHEN** l'enfant termine une séance d'une liste non encore réussie avec une erreur sur un mot
- **THEN** il garde les étoiles gagnées, aucun élément n'est débloqué, la liste n'est pas réussie, et l'écran de fin l'encourage à réussir toute la liste sans faute pour gagner son animal

#### Scenario: Séance « Au hasard »
- **WHEN** l'enfant termine sans faute une séance « Au hasard » de 10 mots
- **THEN** il gagne des étoiles, la journée compte pour la série, et aucun élément n'est débloqué

#### Scenario: Séance abandonnée
- **WHEN** l'enfant abandonne une séance pour en lancer une autre
- **THEN** la séance abandonnée ne débloque aucun élément et ne rend pas la liste réussie

#### Scenario: Liste réussie avant la mise à jour
- **WHEN** l'enfant avait terminé sans faute, avant cette mise à jour, une séance de « Saisons » qui comprenait tous ses mots
- **THEN** « Saisons » est déjà réussie après la mise à jour et ne débloque pas d'élément supplémentaire

#### Scenario: Collection complète
- **WHEN** l'enfant réussit une nouvelle liste alors que tous les éléments de la collection sont déjà débloqués
- **THEN** la liste devient réussie et aucun élément n'est débloqué

## REMOVED Requirements

### Requirement: Collection débloquée par les séances sans faute
**Reason**: L'animal récompense désormais la première réussite de chaque liste, et non chaque séance sans faute ; refaire la même liste ou une séance « Au hasard » ne donne plus d'animal, et le minimum de 5 mots disparaît.
**Migration**: Remplacée par « Collection débloquée par les listes réussies ». Les éléments déjà débloqués restent dans la collection, et les listes déjà réussies sont reconnues à la mise à jour.
