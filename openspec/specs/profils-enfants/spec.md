# profils-enfants Specification

## Purpose

Permettre à plusieurs enfants d'une même famille d'utiliser l'application sur le même appareil, chacun avec ses listes de mots, sa progression et ses récompenses.

## Requirements

### Requirement: Création d'un profil enfant
Depuis l'espace parent, le parent SHALL pouvoir créer un profil enfant avec un prénom (obligatoire, 1 à 20 caractères), un âge entre 5 et 11 ans et un avatar choisi parmi une liste prédéfinie.

#### Scenario: Création réussie
- **WHEN** le parent saisit un prénom, un âge et choisit un avatar
- **THEN** le profil apparaît sur l'écran d'accueil enfant

#### Scenario: Prénom manquant
- **WHEN** le parent valide sans prénom
- **THEN** le profil n'est pas créé et le champ prénom est signalé

### Requirement: Modification et suppression d'un profil
Le parent SHALL pouvoir modifier le prénom, l'âge et l'avatar d'un profil, et supprimer un profil après une confirmation explicite. La suppression SHALL effacer les listes, la progression et les récompenses de ce profil.

#### Scenario: Suppression confirmée
- **WHEN** le parent supprime un profil et confirme
- **THEN** le profil et toutes ses données disparaissent de l'appareil

#### Scenario: Suppression annulée
- **WHEN** le parent annule la confirmation de suppression
- **THEN** le profil et ses données restent inchangés

### Requirement: Sélection du profil par l'enfant
L'écran d'accueil SHALL afficher les profils existants sous forme d'avatars et de prénoms, et l'enfant SHALL accéder à son espace en touchant son profil, sans code.

#### Scenario: Choix du profil
- **WHEN** l'enfant touche son avatar sur l'écran d'accueil
- **THEN** son espace s'ouvre avec les listes qu'il peut travailler, la séance en cours à reprendre s'il y en a une, ses étoiles et sa collection

#### Scenario: Aucun profil
- **WHEN** aucun profil n'existe
- **THEN** l'écran d'accueil invite à ouvrir l'espace parent pour créer un profil

### Requirement: Isolation des données par profil
Les listes de mots, la progression et les récompenses SHALL être propres à chaque profil : l'activité d'un enfant ne SHALL jamais modifier les données d'un autre.

#### Scenario: Deux enfants
- **WHEN** un enfant réussit une séance sur son profil
- **THEN** les étoiles et la progression de l'autre profil restent inchangées
