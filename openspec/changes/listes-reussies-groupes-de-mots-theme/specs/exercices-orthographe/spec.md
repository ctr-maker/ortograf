# Spec Delta

## MODIFIED Requirements

### Requirement: Mot à trous
L'exercice de mot à trous SHALL afficher le mot avec des lettres masquées, que l'enfant complète au clavier. Seules des lettres SHALL être masquées, jamais une apostrophe, un trait d'union ou un espace ; dans un groupe de mots, les espaces SHALL rester visibles entre les mots. Le nombre de lettres masquées SHALL être 1 pour 1 à 4 lettres, 2 pour 5 à 7 lettres et 3 au-delà, en comptant les lettres seulement, et en masquant en priorité les lettres déjà ratées par l'enfant sur ce mot.

#### Scenario: Mot de 8 lettres
- **WHEN** l'exercice porte sur « beaucoup »
- **THEN** 3 lettres sont masquées et l'enfant les saisit dans l'ordre des trous

#### Scenario: Lettre déjà ratée
- **WHEN** l'enfant a déjà oublié le « s » final de « toujours »
- **THEN** ce « s » fait partie des lettres masquées

#### Scenario: Groupe de mots
- **WHEN** l'exercice porte sur « pomme de terre »
- **THEN** 3 lettres sont masquées, aucun des deux espaces n'est masqué, et les trois mots restent visiblement séparés

### Requirement: Vérification de la réponse
À la validation, la réponse SHALL être jugée correcte si et seulement si elle est identique au mot attendu, accents, apostrophes, traits d'union et espaces entre les mots compris. Les espaces au début et à la fin de la réponse SHALL être ignorés, et plusieurs espaces consécutifs SHALL compter comme un seul.

#### Scenario: Accent manquant
- **WHEN** le mot attendu est « élève » et l'enfant valide « eleve »
- **THEN** la réponse est jugée incorrecte

#### Scenario: Réponse exacte
- **WHEN** l'enfant valide exactement « aujourd'hui »
- **THEN** la réponse est jugée correcte

#### Scenario: Espace oublié
- **WHEN** le mot attendu est « pomme de terre » et l'enfant valide « pommede terre »
- **THEN** la réponse est jugée incorrecte

#### Scenario: Espace en trop
- **WHEN** le mot attendu est « pomme de terre » et l'enfant valide « pomme  de terre » avec deux espaces, ou ajoute un espace à la fin
- **THEN** la réponse est jugée correcte
