# exercices-orthographe Specification

## Purpose

Faire travailler l'orthographe d'usage des mots de la liste par trois exercices sans QCM (copie flash, mot à trous, dictée de mot), en vérifiant chaque réponse sans jamais présenter de forme fautive comme modèle.

## Requirements

### Requirement: Copie flash
L'exercice de copie flash SHALL afficher le mot en grand pendant 3 secondes, avec sa photo si elle existe, puis le masquer et demander à l'enfant de l'écrire. Le mot ne SHALL plus être visible pendant la saisie.

#### Scenario: Déroulement
- **WHEN** une copie flash commence pour « oiseau »
- **THEN** « oiseau » s'affiche 3 secondes, disparaît, puis le clavier s'affiche avec une zone de réponse vide

### Requirement: Mot à trous
L'exercice de mot à trous SHALL afficher le mot avec des lettres masquées, que l'enfant complète au clavier. Le nombre de lettres masquées SHALL être 1 pour un mot de 1 à 4 lettres, 2 pour 5 à 7 lettres et 3 au-delà, en masquant en priorité les lettres déjà ratées par l'enfant sur ce mot.

#### Scenario: Mot de 8 lettres
- **WHEN** l'exercice porte sur « beaucoup »
- **THEN** 3 lettres sont masquées et l'enfant les saisit dans l'ordre des trous

#### Scenario: Lettre déjà ratée
- **WHEN** l'enfant a déjà oublié le « s » final de « toujours »
- **THEN** ce « s » fait partie des lettres masquées

### Requirement: Dictée de mot
L'exercice de dictée SHALL prononcer le mot, afficher sa photo si elle existe, et demander à l'enfant d'écrire le mot entier, sans jamais l'afficher avant la validation.

#### Scenario: Déroulement
- **WHEN** une dictée commence pour « verre »
- **THEN** le mot est prononcé, la photo du verre est affichée et la zone de réponse est vide

### Requirement: Vérification de la réponse
À la validation, la réponse SHALL être jugée correcte si et seulement si elle est identique au mot attendu, accents, apostrophes et traits d'union compris.

#### Scenario: Accent manquant
- **WHEN** le mot attendu est « élève » et l'enfant valide « eleve »
- **THEN** la réponse est jugée incorrecte

#### Scenario: Réponse exacte
- **WHEN** l'enfant valide exactement « aujourd'hui »
- **THEN** la réponse est jugée correcte

### Requirement: Retour sur une bonne réponse
Une bonne réponse SHALL déclencher un retour positif visuel et sonore, et l'attribution des étoiles prévues.

#### Scenario: Réussite
- **WHEN** la réponse est correcte
- **THEN** une animation de réussite s'affiche et l'exercice suivant commence après validation de l'enfant

### Requirement: Retour sur une erreur sans forme fautive
Après une réponse incorrecte, l'application SHALL effacer la saisie de l'enfant, afficher le mot correctement écrit, puis demander à l'enfant de le recopier jusqu'à une copie exacte. Aucune forme fautive ne SHALL rester affichée ni être montrée comme modèle.

#### Scenario: Erreur en dictée
- **WHEN** l'enfant valide « bocou » pour « beaucoup »
- **THEN** « bocou » disparaît, « beaucoup » s'affiche, et l'enfant le recopie, mot visible, jusqu'à l'écrire exactement

#### Scenario: Erreur de recopie
- **WHEN** la recopie elle-même est incorrecte
- **THEN** la saisie est effacée et l'enfant recommence, le mot correct restant affiché

### Requirement: Absence de QCM
Aucun exercice ne SHALL proposer de choix entre plusieurs graphies d'un même mot.

#### Scenario: Tous les exercices
- **WHEN** un exercice quelconque est affiché
- **THEN** l'enfant produit lui-même l'écriture du mot, sans liste de propositions
