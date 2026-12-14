# Spec Delta

## ADDED Requirements

### Requirement: Séance de toute une liste
Une séance d'une liste SHALL contenir tous les mots de cette liste, une fois chacun, quels que soient leur stade et le moment où ils ont été travaillés. Chaque mot SHALL être proposé avec l'exercice de son stade ; un mot acquis SHALL être proposé en dictée, ou en mot à trous si aucun audio n'est disponible pour lui.

#### Scenario: Liste de 12 mots
- **WHEN** l'enfant choisit une liste de 12 mots
- **THEN** la séance propose les 12 mots

#### Scenario: Relance le même jour
- **WHEN** l'enfant a terminé une séance de « Saisons » le matin et choisit de nouveau « Saisons » le soir
- **THEN** une nouvelle séance démarre avec tous les mots de « Saisons »

#### Scenario: Liste entièrement acquise
- **WHEN** l'enfant choisit une liste dont tous les mots sont acquis
- **THEN** la séance propose tous les mots de la liste en dictée

## MODIFIED Requirements

### Requirement: Choix de la séance par l'enfant
L'espace enfant SHALL proposer chaque liste non masquée du profil qui contient au moins un mot, avec son nom, l'indication qu'elle est entièrement acquise le cas échéant, ainsi qu'un mode « Au hasard ». Une liste déjà réussie SHALL s'afficher d'une couleur différente des autres, avec l'animal de la collection qu'elle a rapporté. L'enfant SHALL lancer une séance en choisissant une liste ou le mode « Au hasard ».

#### Scenario: Plusieurs listes
- **WHEN** Léa a les listes « Liste 4 », « Liste 5 » et « Saisons », et que « Liste 3 » est masquée
- **THEN** son espace propose « Liste 4 », « Liste 5 », « Saisons » et « Au hasard », mais pas « Liste 3 »

#### Scenario: Liste déjà réussie
- **WHEN** Léa a réussi « Saisons », qui lui a rapporté la chouette, mais pas encore « Liste 5 »
- **THEN** « Saisons » s'affiche d'une autre couleur que « Liste 5 », avec la chouette

#### Scenario: Aucune liste
- **WHEN** aucune liste du profil ne contient de mot
- **THEN** l'espace enfant invite à demander à un parent d'ajouter une liste de mots

### Requirement: Plusieurs séances par jour
L'enfant SHALL pouvoir faire plusieurs séances le même jour, sur la même liste ou sur des listes différentes. Un mot ne SHALL progresser que d'un stade par jour, quel que soit le nombre de séances ; une erreur SHALL toujours le faire reculer comme dans n'importe quelle séance.

#### Scenario: Deux séances différentes
- **WHEN** l'enfant termine une séance de « Liste 5 » puis lance une séance « Saisons » le même jour
- **THEN** la séance « Saisons » démarre normalement

#### Scenario: Même liste trois fois
- **WHEN** l'enfant réussit du premier coup la copie flash de « oiseau » dans trois séances de la même liste le même lundi
- **THEN** « oiseau » passe au stade trous une seule fois, et ne sera proposé au stade dictée qu'à partir de mardi

#### Scenario: Erreur lors d'une relance
- **WHEN** lors de la deuxième séance de la journée, l'enfant se trompe en dictée sur « beaucoup »
- **THEN** « beaucoup » revient au stade trous

### Requirement: Révisions espacées
Un mot acquis SHALL devenir à réviser 7 jours après être devenu acquis, puis 21 jours après la révision suivante réussie. Ces révisions SHALL être proposées en priorité par le mode « Au hasard », et une révision due SHALL aussi compter quand le mot est réussi dans une séance de sa liste. Une erreur en révision SHALL remettre le mot au stade trous.

#### Scenario: Révision réussie
- **WHEN** l'enfant réussit du premier coup la révision de « oiseau » 7 jours après son acquisition
- **THEN** la révision suivante de « oiseau » est prévue 21 jours plus tard

#### Scenario: Révision dans une séance de liste
- **WHEN** la révision de « oiseau » est due et que l'enfant réussit « oiseau » du premier coup dans une séance de sa liste
- **THEN** la révision compte comme réussie et la suivante est prévue 21 jours plus tard

#### Scenario: Révision ratée
- **WHEN** l'enfant se trompe lors de la révision de « oiseau »
- **THEN** « oiseau » revient au stade trous et sera de nouveau travaillé dans les séances de sa liste

## REMOVED Requirements

### Requirement: Séance d'une liste
**Reason**: Une séance de liste ne se limite plus à 10 mots non acquis et pas encore travaillés ce jour : elle reprend toute la liste, pour que l'enfant puisse la relancer et la réussir en entier. La dictée « pour le plaisir » et les messages « Tout est acquis » et « Plus rien à travailler aujourd'hui » disparaissent.
**Migration**: Remplacée par « Séance de toute une liste ».
