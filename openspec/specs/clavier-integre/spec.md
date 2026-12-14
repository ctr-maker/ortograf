# clavier-integre Specification

## Purpose

Offrir à l'enfant un clavier adapté pour écrire ses réponses, avec des touches larges et des accents toujours accessibles, et sans aucune aide qui écrirait le mot à sa place.

## Requirements

### Requirement: Saisie exclusivement par le clavier intégré
Dans les exercices, les réponses de l'enfant SHALL se saisir uniquement avec le clavier de l'application : le clavier du système ne SHALL jamais s'ouvrir dans l'espace enfant.

#### Scenario: Début de saisie
- **WHEN** un exercice attend une réponse
- **THEN** le clavier intégré est affiché et le clavier du système reste fermé

### Requirement: Disposition des touches
Le clavier SHALL présenter les 26 lettres minuscules en disposition AZERTY, une rangée d'accents toujours visible (é, è, ê, à, ù, ç, î, ô), une touche donnant accès à â, û, ë et ï, une apostrophe, un trait d'union, une touche d'effacement et une touche de validation.

#### Scenario: Accent courant
- **WHEN** l'enfant doit écrire « élève »
- **THEN** il trouve é et è sur la rangée d'accents sans autre manipulation

#### Scenario: Accent rare
- **WHEN** l'enfant doit écrire « maïs »
- **THEN** il obtient ï en touchant la touche des accents supplémentaires

### Requirement: Aucune assistance à l'écriture
Le clavier SHALL n'offrir ni autocorrection, ni suggestion de mot, ni complétion automatique.

#### Scenario: Faute de frappe
- **WHEN** l'enfant tape « bocou »
- **THEN** sa saisie reste « bocou » jusqu'à la validation, sans correction ni suggestion

### Requirement: Taille et retour des touches
Chaque touche SHALL mesurer au moins 32 points de large et 48 points de haut en orientation portrait sur l'appareil cible, et SHALL donner un retour visuel à chaque appui.

#### Scenario: Appui sur une touche
- **WHEN** l'enfant appuie sur une lettre
- **THEN** la touche change d'aspect pendant l'appui et la lettre s'ajoute à la réponse
