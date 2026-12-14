# Spec Delta

## ADDED Requirements

### Requirement: Thème de l'espace enfant
Chaque profil SHALL avoir un thème pour l'espace enfant, « Classique » ou « Girly », choisi par le parent à la création ou à la modification du profil ; « Classique » SHALL être le thème par défaut. Le thème SHALL s'appliquer à l'espace de l'enfant, à ses séances et à sa collection, sans changer l'écran d'accueil ni l'espace parent. « Girly » SHALL utiliser des tons pastel rose et lilas et des confettis en fin de séance.

#### Scenario: Choix du thème
- **WHEN** le parent choisit le thème « Girly » pour Léa et l'enregistre
- **THEN** l'espace de Léa, ses séances et sa collection s'affichent avec le thème « Girly »

#### Scenario: Deux enfants, deux thèmes
- **WHEN** Léa a le thème « Girly » et Tom le thème « Classique »
- **THEN** chacun voit son espace avec son propre thème, et l'espace parent garde la même apparence

#### Scenario: Profil existant
- **WHEN** l'application est mise à jour avec un profil créé auparavant
- **THEN** ce profil a le thème « Classique » jusqu'à ce que le parent le change
