# Spec Delta

## ADDED Requirements

### Requirement: Conversion des listes existantes
À la première ouverture de la version qui introduit les listes nommées, l'application SHALL convertir les listes déjà enregistrées sans perte : chaque liste reçoit un nom tiré de sa date de début, reste visible pour l'enfant, et ses mots gardent leur stade, leurs erreurs, leurs aides et leurs dates de révision.

#### Scenario: Mise à jour de l'application
- **WHEN** l'appareil contient la liste de la semaine du 14 décembre 2026, avec des mots en cours d'apprentissage
- **THEN** après la mise à jour, la liste porte le nom « Semaine du 14 décembre 2026 », et ses mots ont le même stade, les mêmes photos et les mêmes enregistrements qu'avant

#### Scenario: Ancienne liste archivée
- **WHEN** l'appareil contient une liste archivée avant la mise à jour
- **THEN** cette liste est disponible comme les autres, et ses mots non acquis peuvent être travaillés

### Requirement: Import d'une sauvegarde au format précédent
Une sauvegarde exportée par la version précédente de l'application SHALL rester importable : ses listes SHALL être converties comme lors de la mise à jour de l'application, sans perte de mots, d'aides, de progression ni de récompenses.

#### Scenario: Ancienne sauvegarde
- **WHEN** le parent importe une sauvegarde exportée avant l'arrivée des listes nommées, et confirme
- **THEN** les données sont restaurées, chaque liste porte un nom tiré de sa date de début et ses mots gardent leur progression
