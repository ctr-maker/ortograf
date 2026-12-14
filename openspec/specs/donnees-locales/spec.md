# donnees-locales Specification

## Purpose

Garantir que l'application fonctionne hors ligne une fois installée, que toutes les données de la famille restent sur l'appareil, et qu'elles peuvent être sauvegardées puis restaurées par le parent.

## Requirements

### Requirement: Aucune donnée transmise hors de l'appareil
L'application SHALL stocker toutes les données (code PIN, profils, listes, photos, enregistrements, progression, récompenses) uniquement sur l'appareil, et ne SHALL envoyer aucune de ces données sur le réseau.

#### Scenario: Utilisation normale
- **WHEN** l'enfant fait une séance avec le réseau actif
- **THEN** aucune requête réseau ne contient de donnée de profil, de mot ou de progression

### Requirement: Installation et fonctionnement hors ligne
L'application SHALL pouvoir s'installer sur l'écran d'accueil de l'appareil, s'ouvrir en plein écran en orientation portrait et fonctionner entièrement sans réseau après le premier chargement.

#### Scenario: Mode avion
- **WHEN** l'application installée est ouverte en mode avion
- **THEN** toutes les fonctions sont disponibles, synthèse vocale comprise si la voix française est installée sur l'appareil

### Requirement: Mises à jour de l'application
Quand une nouvelle version est disponible au lancement avec réseau, l'application SHALL l'appliquer au lancement suivant, sans perte de données et sans interrompre une séance en cours.

#### Scenario: Nouvelle version
- **WHEN** une nouvelle version est publiée et que l'application est ouverte avec réseau
- **THEN** la nouvelle version est utilisée au lancement suivant et les données sont intactes

### Requirement: Stockage persistant
L'application SHALL demander au navigateur un stockage persistant. Si ce stockage n'est pas accordé, l'espace parent SHALL afficher un avertissement recommandant de faire des sauvegardes régulières.

#### Scenario: Persistance refusée
- **WHEN** le navigateur refuse le stockage persistant
- **THEN** le parent voit un avertissement permanent dans l'espace parent

### Requirement: Export d'une sauvegarde
Depuis l'espace parent, le parent SHALL pouvoir exporter toutes les données dans un fichier unique, photos et enregistrements compris, nommé avec la date du jour. L'espace parent SHALL afficher la date de la dernière sauvegarde.

#### Scenario: Export
- **WHEN** le parent choisit « exporter une sauvegarde »
- **THEN** un fichier contenant toutes les données est enregistré sur l'appareil et la date de dernière sauvegarde est mise à jour

### Requirement: Import d'une sauvegarde
Le parent SHALL pouvoir importer un fichier de sauvegarde. Après confirmation explicite, l'import SHALL remplacer l'ensemble des données de l'appareil. Un fichier invalide SHALL être refusé sans modifier les données existantes.

#### Scenario: Import valide
- **WHEN** le parent importe une sauvegarde valide et confirme
- **THEN** les données de l'appareil sont remplacées par celles du fichier, code PIN compris

#### Scenario: Fichier invalide
- **WHEN** le parent importe un fichier qui n'est pas une sauvegarde Ortograf valide
- **THEN** un message d'erreur s'affiche et aucune donnée n'est modifiée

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
