# Spec Delta

## ADDED Requirements

### Requirement: Choix de la séance par l'enfant
L'espace enfant SHALL proposer chaque liste non masquée du profil qui contient au moins un mot, avec son nom et l'indication qu'elle est entièrement acquise le cas échéant, ainsi qu'un mode « Au hasard ». L'enfant SHALL lancer une séance en choisissant une liste ou le mode « Au hasard ».

#### Scenario: Plusieurs listes
- **WHEN** Léa a les listes « Liste 4 », « Liste 5 » et « Saisons », et que « Liste 3 » est masquée
- **THEN** son espace propose « Liste 4 », « Liste 5 », « Saisons » et « Au hasard », mais pas « Liste 3 »

#### Scenario: Aucune liste
- **WHEN** aucune liste du profil ne contient de mot
- **THEN** l'espace enfant invite à demander à un parent d'ajouter une liste de mots

### Requirement: Séance d'une liste
Une séance d'une liste SHALL contenir au plus 10 mots de cette liste, non acquis et pas encore travaillés ce jour, en commençant par les mots jamais travaillés puis par ceux travaillés il y a le plus longtemps. Un mot SHALL apparaître au plus une fois par séance.

#### Scenario: Liste de 12 mots
- **WHEN** l'enfant choisit une liste de 12 mots non acquis
- **THEN** la séance en propose 10, et les 2 autres passent en priorité à la séance suivante de cette liste

#### Scenario: Deuxième séance de la même liste le même jour
- **WHEN** l'enfant a travaillé 10 des 25 mots de « Liste 5 » le matin et choisit de nouveau « Liste 5 » le soir
- **THEN** la séance propose des mots qui n'ont pas encore été travaillés ce jour

#### Scenario: Tout est acquis
- **WHEN** l'enfant choisit une liste dont tous les mots sont acquis
- **THEN** l'application indique que tous les mots de cette liste sont acquis et propose une dictée de toute la liste pour le plaisir

#### Scenario: Plus rien à travailler aujourd'hui
- **WHEN** l'enfant choisit une liste dont tous les mots non acquis ont déjà été travaillés ce jour
- **THEN** l'application l'indique et propose une dictée de toute la liste pour le plaisir

### Requirement: Séance « Au hasard »
Une séance « Au hasard » SHALL contenir au plus 10 mots du profil, pris dans toutes ses listes, masquées comprises, parmi les mots pas encore travaillés ce jour : d'abord les mots dont la révision espacée est due, puis des mots non acquis tirés au sort, puis des mots acquis tirés au sort pour compléter. Un mot SHALL apparaître au plus une fois par séance.

#### Scenario: Révision due
- **WHEN** « oiseau » est devenu acquis il y a 7 jours et que l'enfant lance une séance « Au hasard »
- **THEN** « oiseau » fait partie de la séance, en dictée

#### Scenario: Mots de plusieurs listes
- **WHEN** aucune révision n'est due et que des mots non acquis existent dans « Liste 4 », « Liste 5 » et « Saisons »
- **THEN** la séance contient des mots non acquis tirés au sort parmi ces listes

#### Scenario: Liste masquée
- **WHEN** « Liste 3 » est masquée et que « toujours », de cette liste, n'est pas acquis
- **THEN** « toujours » peut être proposé dans une séance « Au hasard »

#### Scenario: Peu de mots
- **WHEN** le profil n'a que 6 mots pas encore travaillés ce jour
- **THEN** la séance « Au hasard » contient ces 6 mots

### Requirement: Plusieurs séances par jour
L'enfant SHALL pouvoir faire plusieurs séances le même jour, sur la même liste ou sur des listes différentes. Un mot ne SHALL progresser que d'un stade par jour, quel que soit le nombre de séances.

#### Scenario: Deux séances différentes
- **WHEN** l'enfant termine une séance de « Liste 5 » puis lance une séance « Saisons » le même jour
- **THEN** la séance « Saisons » démarre normalement

### Requirement: Révisions espacées
Un mot acquis SHALL devenir à réviser 7 jours après être devenu acquis, puis 21 jours après la révision suivante réussie. Ces révisions SHALL être proposées par le mode « Au hasard ». Une erreur en révision SHALL remettre le mot au stade trous.

#### Scenario: Révision réussie
- **WHEN** l'enfant réussit du premier coup la révision de « oiseau » 7 jours après son acquisition
- **THEN** la révision suivante de « oiseau » est prévue 21 jours plus tard

#### Scenario: Révision ratée
- **WHEN** l'enfant se trompe lors de la révision de « oiseau »
- **THEN** « oiseau » revient au stade trous et sera de nouveau proposé dans les séances de sa liste

## MODIFIED Requirements

### Requirement: Suivi de progression pour le parent
Dans l'espace parent, l'application SHALL afficher pour chaque profil : pour chaque liste, masquées comprises, le stade et le nombre d'erreurs de chacun de ses mots ; les mots dont la révision est due ; la date de la dernière séance et la série de jours en cours.

#### Scenario: Consultation
- **WHEN** le parent ouvre le suivi d'un profil
- **THEN** il voit chaque liste avec, pour chaque mot, son stade et son nombre d'erreurs, puis les mots dont la révision est due

### Requirement: Séance interrompue
Un profil SHALL avoir au plus une séance en cours. Si l'enfant quitte une séance en cours, les réponses déjà données SHALL être conservées et l'espace enfant SHALL proposer de la reprendre au mot suivant le même jour. Lancer une autre séance SHALL abandonner la séance en cours, sans annuler les progrès et les étoiles déjà gagnés.

#### Scenario: Reprise
- **WHEN** l'enfant quitte une séance de « Liste 5 » après 4 mots et revient le même jour
- **THEN** l'espace enfant propose de reprendre « Liste 5 », et la séance reprend au cinquième mot

#### Scenario: Autre séance choisie
- **WHEN** une séance de « Liste 5 » est en cours après 4 mots et que l'enfant choisit « Saisons »
- **THEN** la séance de « Liste 5 » est abandonnée, les progrès des 4 mots sont conservés, et la séance « Saisons » démarre

#### Scenario: Le lendemain
- **WHEN** une séance est restée inachevée la veille
- **THEN** elle n'est plus proposée à la reprise et l'enfant choisit une nouvelle séance

## REMOVED Requirements

### Requirement: Composition de la séance du jour
**Reason**: L'application ne compose plus une unique séance du jour : l'enfant choisit la liste à travailler ou le mode « Au hasard ».
**Migration**: Remplacée par « Choix de la séance par l'enfant », « Séance d'une liste », « Séance « Au hasard » » et « Plusieurs séances par jour ».

### Requirement: Révision des mots des semaines précédentes
**Reason**: Il n'y a plus de liste archivée ; les mots non acquis restent dans leur liste, que l'enfant peut choisir, et les révisions espacées passent par le mode « Au hasard ».
**Migration**: Remplacée par « Révisions espacées » ; les mots non acquis des anciennes listes sont proposés par « Au hasard » et par les séances de leur liste.
