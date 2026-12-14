# Spec Delta

## MODIFIED Requirements

### Requirement: Sélection du profil par l'enfant
L'écran d'accueil SHALL afficher les profils existants sous forme d'avatars et de prénoms, et l'enfant SHALL accéder à son espace en touchant son profil, sans code.

#### Scenario: Choix du profil
- **WHEN** l'enfant touche son avatar sur l'écran d'accueil
- **THEN** son espace s'ouvre avec les listes qu'il peut travailler, la séance en cours à reprendre s'il y en a une, ses étoiles et sa collection

#### Scenario: Aucun profil
- **WHEN** aucun profil n'existe
- **THEN** l'écran d'accueil invite à ouvrir l'espace parent pour créer un profil
