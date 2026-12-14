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
Un jour SHALL compter dans la série quand la séance du jour a été terminée. La série SHALL repartir à zéro si un jour se termine sans séance terminée, sauf les samedis et dimanches, qui ne cassent jamais la série.

#### Scenario: Séance terminée
- **WHEN** l'enfant termine sa séance mardi après avoir terminé celle de lundi
- **THEN** sa série passe à 2 jours

#### Scenario: Week-end
- **WHEN** l'enfant termine sa séance vendredi et lundi, sans séance le week-end
- **THEN** sa série continue

#### Scenario: Jour manqué
- **WHEN** l'enfant ne termine pas de séance un mercredi
- **THEN** sa série repart à zéro jeudi

### Requirement: Badges
L'application SHALL attribuer des badges définis à l'avance, au moins : première séance terminée, série de 5 jours, série de 10 jours, première liste entièrement acquise, 100 étoiles. Chaque badge SHALL n'être attribué qu'une fois par profil, avec une annonce à l'enfant au moment où il est gagné.

#### Scenario: Liste acquise
- **WHEN** le dernier mot de la liste active devient acquis pour la première fois sur ce profil
- **THEN** l'enfant reçoit le badge « première liste acquise » avec une animation

### Requirement: Collection à débloquer
Chaque séance terminée SHALL débloquer un nouvel élément d'une collection illustrée propre au profil. L'enfant SHALL pouvoir consulter sa collection, où les éléments non encore débloqués apparaissent en silhouette. Le thème graphique de la collection n'est pas fixé par cette spec.

#### Scenario: Déblocage
- **WHEN** l'enfant termine sa séance du jour
- **THEN** un nouvel élément de la collection lui est présenté et apparaît en couleur dans sa collection

#### Scenario: Une seule séance par jour
- **WHEN** l'enfant refait une dictée « pour le plaisir » après la séance terminée
- **THEN** il gagne des étoiles mais aucun nouvel élément de collection
