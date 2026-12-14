# recompenses Specification

## Purpose

Motiver l'enfant à s'entraîner un peu chaque jour par des récompenses visibles : étoiles, badges, séries de jours et une collection qui se complète au fil des séances.

## Requirements

### Requirement: Étoiles
L'enfant SHALL gagner 2 étoiles pour une bonne réponse du premier coup et 1 étoile pour une recopie réussie après une erreur. Le total d'étoiles du profil SHALL être visible dans l'espace enfant.

#### Scenario: Bonne réponse du premier coup
- **WHEN** l'enfant réussit la dictée de « verre » du premier coup
- **THEN** son total augmente de 2 étoiles

#### Scenario: Recopie après erreur
- **WHEN** l'enfant se trompe puis recopie correctement le mot
- **THEN** son total augmente de 1 étoile

### Requirement: Série de jours
Un jour SHALL compter dans la série quand au moins une séance a été terminée ce jour-là, quelle que soit la liste ou le mode choisi. Plusieurs séances terminées le même jour SHALL compter pour un seul jour. La série SHALL repartir à zéro si un jour se termine sans séance terminée, sauf les samedis et dimanches, qui ne cassent jamais la série.

#### Scenario: Séance terminée
- **WHEN** l'enfant termine une séance mardi après en avoir terminé une lundi
- **THEN** sa série passe à 2 jours

#### Scenario: Plusieurs séances le même jour
- **WHEN** l'enfant termine trois séances le même mardi
- **THEN** sa série n'augmente que d'un jour

#### Scenario: Week-end
- **WHEN** l'enfant termine une séance vendredi et lundi, sans séance le week-end
- **THEN** sa série continue

#### Scenario: Jour manqué
- **WHEN** l'enfant ne termine pas de séance un mercredi
- **THEN** sa série repart à zéro jeudi

### Requirement: Badges
L'application SHALL attribuer des badges définis à l'avance, au moins : première séance terminée, série de 5 jours, série de 10 jours, première liste entièrement acquise, 100 étoiles. Chaque badge SHALL n'être attribué qu'une fois par profil, avec une annonce à l'enfant au moment où il est gagné.

#### Scenario: Liste acquise
- **WHEN** le dernier mot d'une liste du profil devient acquis, et qu'aucune liste de ce profil n'avait encore été entièrement acquise
- **THEN** l'enfant reçoit le badge « première liste acquise » avec une animation

### Requirement: Collection débloquée par les séances sans faute
Chaque séance terminée sans faute, c'est-à-dire dont tous les mots ont été réussis du premier coup, et comptant au moins 5 mots, SHALL débloquer un nouvel élément d'une collection illustrée propre au profil. L'enfant SHALL pouvoir consulter sa collection, où les éléments non encore débloqués apparaissent en silhouette. Le thème graphique de la collection n'est pas fixé par cette spec.

#### Scenario: Déblocage
- **WHEN** l'enfant termine une séance de 10 mots en réussissant chaque mot du premier coup
- **THEN** un nouvel élément de la collection lui est présenté et apparaît en couleur dans sa collection

#### Scenario: Séance avec une faute
- **WHEN** l'enfant termine une séance de 10 mots avec une erreur sur un mot
- **THEN** il garde les étoiles gagnées, aucun élément n'est débloqué, et l'écran de fin l'encourage à réussir une prochaine séance sans faute pour gagner un nouvel élément

#### Scenario: Séance trop courte
- **WHEN** l'enfant termine sans faute une séance de 4 mots
- **THEN** il gagne des étoiles mais aucun nouvel élément de collection

#### Scenario: Plusieurs séances sans faute le même jour
- **WHEN** l'enfant termine sans faute deux séances de 10 mots le même jour
- **THEN** il débloque un nouvel élément à chacune des deux séances

#### Scenario: Dictée pour le plaisir
- **WHEN** l'enfant fait sans faute une dictée « pour le plaisir » d'une liste entièrement acquise
- **THEN** il gagne des étoiles mais aucun nouvel élément de collection

#### Scenario: Séance abandonnée
- **WHEN** l'enfant abandonne une séance pour en lancer une autre
- **THEN** la séance abandonnée ne débloque aucun élément
