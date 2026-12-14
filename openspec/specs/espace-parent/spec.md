# espace-parent Specification

## Purpose

Réserver l'administration de l'application (profils, listes de mots, suivi, sauvegardes) au parent, grâce à un code PIN, et la séparer de l'espace enfant.

## Requirements

### Requirement: Définition du code PIN au premier lancement
Au premier lancement, l'application SHALL demander au parent de définir un code PIN de 4 chiffres, saisi deux fois, avant de donner accès à toute autre fonction.

#### Scenario: Création du PIN
- **WHEN** l'application est lancée pour la première fois et le parent saisit deux fois le même code de 4 chiffres
- **THEN** le code est enregistré et l'espace parent s'ouvre

#### Scenario: Confirmation différente
- **WHEN** les deux saisies du code ne sont pas identiques
- **THEN** le code n'est pas enregistré et le parent doit recommencer

### Requirement: Accès protégé à l'espace parent
L'espace parent SHALL être accessible depuis l'écran d'accueil par une entrée discrète, et uniquement après la saisie du bon code PIN.

#### Scenario: Code correct
- **WHEN** le parent saisit le bon code PIN
- **THEN** l'espace parent s'ouvre

#### Scenario: Code incorrect
- **WHEN** un code incorrect est saisi
- **THEN** l'accès est refusé, le champ est vidé et l'espace enfant reste affiché

#### Scenario: Tentatives répétées
- **WHEN** un code incorrect est saisi 5 fois de suite
- **THEN** une nouvelle saisie est impossible pendant 60 secondes

### Requirement: Fermeture automatique de l'espace parent
L'espace parent SHALL se refermer quand le parent le quitte ou après 5 minutes sans interaction, et un nouvel accès SHALL redemander le code PIN.

#### Scenario: Inactivité
- **WHEN** l'espace parent reste ouvert 5 minutes sans interaction
- **THEN** l'application revient à l'écran d'accueil enfant

### Requirement: Changement et réinitialisation du code PIN
Depuis l'espace parent, le parent SHALL pouvoir changer le code PIN. En cas d'oubli, l'application SHALL permettre de définir un nouveau code après la résolution d'une multiplication de deux nombres à deux chiffres, sans effacer les données.

#### Scenario: Changement du PIN
- **WHEN** le parent, dans l'espace parent, saisit un nouveau code deux fois à l'identique
- **THEN** le nouveau code remplace l'ancien

#### Scenario: PIN oublié
- **WHEN** le parent choisit « code oublié » et donne le bon résultat de la multiplication proposée
- **THEN** il peut définir un nouveau code et toutes les données sont conservées
