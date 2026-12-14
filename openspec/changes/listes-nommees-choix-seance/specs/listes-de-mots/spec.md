# Spec Delta

## ADDED Requirements

### Requirement: Création d'une liste nommée
Depuis l'espace parent, le parent SHALL pouvoir créer pour un profil une liste de mots portant un nom libre de 1 à 40 caractères, par exemple le numéro donné par l'école ou un thème. Deux listes d'un même profil ne SHALL pas porter le même nom, sans tenir compte des majuscules. Toutes les listes d'un profil SHALL rester disponibles en même temps.

#### Scenario: Liste de l'école
- **WHEN** le parent crée la liste « Liste 4 » pour Léa
- **THEN** la liste apparaît parmi les listes de Léa, vide, prête à recevoir des mots

#### Scenario: Liste personnelle à côté d'une liste de l'école
- **WHEN** Léa a déjà la liste « Liste 4 » et que le parent crée la liste « Saisons »
- **THEN** les deux listes sont disponibles, et la création de « Saisons » ne modifie ni les mots ni la progression de « Liste 4 »

#### Scenario: Nom déjà utilisé
- **WHEN** le parent crée une liste « liste 4 » alors que « Liste 4 » existe pour ce profil
- **THEN** la liste n'est pas créée et un message indique que ce nom est déjà pris

#### Scenario: Nom vide
- **WHEN** le parent valide la création sans saisir de nom
- **THEN** la liste n'est pas créée et le champ du nom est signalé

### Requirement: Renommage d'une liste
Le parent SHALL pouvoir renommer une liste, avec les mêmes règles que pour la création. Le renommage ne SHALL modifier ni les mots ni leur progression.

#### Scenario: Renommage
- **WHEN** le parent renomme « Liste 4 » en « Liste 4 bis »
- **THEN** la liste porte le nouveau nom et ses mots gardent leur stade

### Requirement: Masquage d'une liste
Le parent SHALL pouvoir masquer une liste et la réafficher. Une liste masquée SHALL disparaître des listes proposées à l'enfant, mais ses mots et leur progression SHALL être conservés et rester disponibles pour les révisions.

#### Scenario: Masquer une ancienne liste
- **WHEN** le parent masque « Liste 3 »
- **THEN** l'enfant ne voit plus « Liste 3 » parmi les listes à travailler, et le parent la voit toujours, signalée comme masquée

#### Scenario: Réafficher une liste
- **WHEN** le parent réaffiche « Liste 3 »
- **THEN** l'enfant peut de nouveau la choisir, avec la progression de ses mots intacte

### Requirement: Ajout de mots par collage
Le parent SHALL pouvoir coller un texte contenant plusieurs mots séparés par des virgules, des points-virgules ou des retours à la ligne. Les espaces autour de chaque mot SHALL être ignorés et les majuscules converties en minuscules. Avant tout ajout, un aperçu SHALL présenter les mots acceptés, les mots refusés avec leur raison et les mots déjà présents dans la liste. Seuls les mots acceptés SHALL être ajoutés, après confirmation.

#### Scenario: Liste collée
- **WHEN** le parent colle « Oiseau, beaucoup ; aujourd'hui » dans la liste « Liste 4 »
- **THEN** l'aperçu propose « oiseau », « beaucoup » et « aujourd'hui », et les trois mots sont ajoutés après confirmation

#### Scenario: Mot refusé dans le collage
- **WHEN** le texte collé contient « pomme de terre » parmi d'autres mots valides
- **THEN** l'aperçu signale que « pomme de terre » contient un espace, et seuls les autres mots sont ajoutés après confirmation

#### Scenario: Mot déjà présent
- **WHEN** le texte collé contient « verre » alors que « verre » est déjà dans la liste, ou deux fois le même mot
- **THEN** l'aperçu le signale comme déjà présent et le mot n'est ajouté qu'une fois au plus

#### Scenario: Séparateurs vides
- **WHEN** le texte collé contient des virgules successives ou des lignes vides
- **THEN** les morceaux vides sont ignorés sans message d'erreur

#### Scenario: Annulation
- **WHEN** le parent ferme l'aperçu sans confirmer
- **THEN** aucun mot n'est ajouté

### Requirement: Modification d'une liste
Le parent SHALL pouvoir ajouter, corriger ou retirer un mot de n'importe laquelle de ses listes, masquée ou non. La correction de l'orthographe d'un mot SHALL remettre à zéro la progression de ce mot.

#### Scenario: Correction d'une faute de saisie
- **WHEN** le parent corrige « oizeau » en « oiseau »
- **THEN** le mot corrigé repart du premier stade d'apprentissage

#### Scenario: Ajout dans une liste masquée
- **WHEN** le parent ajoute un mot à la liste masquée « Liste 3 »
- **THEN** le mot est ajouté et la liste reste masquée

## MODIFIED Requirements

### Requirement: Saisie d'un mot
Chaque mot SHALL contenir entre 1 et 30 caractères, composés uniquement de lettres minuscules (accents compris), d'apostrophes et de traits d'union. Les majuscules saisies SHALL être converties en minuscules. Une liste SHALL contenir au moins 1 mot pour être proposée à l'enfant, sans limite du nombre de mots, et sans doublon.

#### Scenario: Mot valide
- **WHEN** le parent saisit « aujourd'hui »
- **THEN** le mot est ajouté à la liste

#### Scenario: Majuscule
- **WHEN** le parent saisit « Oiseau »
- **THEN** le mot « oiseau » est ajouté à la liste

#### Scenario: Caractère interdit
- **WHEN** le parent saisit un mot contenant un chiffre ou un espace
- **THEN** le mot est refusé avec un message qui indique le caractère en cause

#### Scenario: Doublon
- **WHEN** le parent saisit un mot déjà présent dans la liste
- **THEN** le mot n'est pas ajouté une deuxième fois

#### Scenario: Longue liste
- **WHEN** le parent ajoute un 35e mot à une liste
- **THEN** le mot est ajouté

## REMOVED Requirements

### Requirement: Création de la liste de la semaine
**Reason**: L'école donne des listes numérotées qui durent plus ou moins d'une semaine, et le parent veut ajouter ses propres listes. La notion de liste active unique et l'archivage automatique disparaissent.
**Migration**: Remplacée par « Création d'une liste nommée » et « Masquage d'une liste ». Les listes existantes sont conservées avec un nom tiré de leur date de début ; les listes archivées restent disponibles.

### Requirement: Modification d'une liste active
**Reason**: Il n'y a plus de liste active : toutes les listes d'un profil sont modifiables.
**Migration**: Remplacée par « Modification d'une liste », qui reprend la même règle de correction pour toutes les listes.
