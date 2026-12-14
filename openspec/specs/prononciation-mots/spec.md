# prononciation-mots Specification

## Purpose

Faire entendre à l'enfant le mot à écrire et, si elle existe, sa phrase de contexte, avec la voix du parent quand elle a été enregistrée, sinon avec une synthèse vocale française.

## Requirements

### Requirement: Priorité à la voix du parent
Quand un mot doit être prononcé, l'application SHALL jouer l'enregistrement du parent s'il existe, et sinon prononcer le mot puis sa phrase de contexte avec une voix de synthèse en français.

#### Scenario: Enregistrement disponible
- **WHEN** le mot à dicter a un enregistrement du parent
- **THEN** l'enregistrement est joué et la synthèse vocale n'est pas utilisée

#### Scenario: Pas d'enregistrement, phrase de contexte présente
- **WHEN** le mot « verre » n'a pas d'enregistrement et a la phrase « un verre d'eau »
- **THEN** la synthèse vocale dit « verre », puis « un verre d'eau »

### Requirement: Réécoute à la demande
Pendant un exercice qui prononce le mot, l'enfant SHALL pouvoir le réécouter autant de fois qu'il le souhaite en touchant un bouton haut-parleur.

#### Scenario: Réécoute
- **WHEN** l'enfant touche le bouton haut-parleur
- **THEN** le mot est prononcé à nouveau, de la même manière que la première fois

### Requirement: Absence de voix française
Si aucune voix de synthèse en français n'est disponible, l'espace parent SHALL le signaler et les mots sans enregistrement SHALL ne pas être proposés en dictée.

#### Scenario: Synthèse indisponible
- **WHEN** l'appareil n'a pas de voix française et qu'un mot n'a pas d'enregistrement
- **THEN** ce mot est travaillé en copie flash et en mot à trous, mais pas en dictée, et le parent voit un avertissement

### Requirement: Le texte du mot n'est pas affiché pendant la prononciation en dictée
En dictée, la prononciation SHALL se faire sans afficher le mot écrit ni la phrase de contexte écrite.

#### Scenario: Dictée
- **WHEN** l'exercice de dictée prononce le mot
- **THEN** seuls la photo (si elle existe) et le bouton haut-parleur sont visibles, jamais le mot écrit
