# listes-de-mots Specification

## Purpose

Permettre au parent de saisir, pour chaque enfant, la liste de mots de la semaine donnée par l'école, enrichie d'aides facultatives (photo, phrase de contexte, voix enregistrée).

## Requirements

### Requirement: Création de la liste de la semaine
Depuis l'espace parent, le parent SHALL pouvoir créer pour un profil une liste de mots datée de sa semaine de début. Un profil SHALL avoir au plus une liste active à la fois.

#### Scenario: Nouvelle liste
- **WHEN** le parent crée une liste pour un profil qui n'en a pas
- **THEN** la liste devient la liste active de ce profil

#### Scenario: Remplacement de la liste active
- **WHEN** le parent crée une nouvelle liste alors qu'une liste est active
- **THEN** la nouvelle liste devient active et l'ancienne est archivée avec la progression de ses mots

### Requirement: Saisie d'un mot
Chaque mot SHALL contenir entre 1 et 30 caractères, composés uniquement de lettres minuscules (accents compris), d'apostrophes et de traits d'union. Une liste SHALL contenir entre 1 et 20 mots, sans doublon.

#### Scenario: Mot valide
- **WHEN** le parent saisit « aujourd'hui »
- **THEN** le mot est ajouté à la liste

#### Scenario: Caractère interdit
- **WHEN** le parent saisit un mot contenant un chiffre, un espace ou une majuscule
- **THEN** le mot est refusé avec un message qui indique le caractère en cause

#### Scenario: Doublon
- **WHEN** le parent saisit un mot déjà présent dans la liste
- **THEN** le mot n'est pas ajouté une deuxième fois

### Requirement: Photo facultative
Le parent SHALL pouvoir associer à un mot une photo prise avec l'appareil photo ou choisie dans la galerie, la remplacer ou la retirer. La photo SHALL être réduite avant d'être stockée, pour que son plus grand côté ne dépasse pas 512 pixels.

#### Scenario: Ajout d'une photo
- **WHEN** le parent prend une photo pour le mot « verre »
- **THEN** la photo réduite est enregistrée et affichée en vignette à côté du mot

### Requirement: Phrase de contexte facultative
Le parent SHALL pouvoir associer à un mot une phrase de contexte de 120 caractères au plus, qui contient le mot.

#### Scenario: Phrase valide
- **WHEN** le parent saisit « un verre d'eau » pour le mot « verre »
- **THEN** la phrase est enregistrée

#### Scenario: Phrase sans le mot
- **WHEN** la phrase saisie ne contient pas le mot
- **THEN** la phrase est refusée avec un message explicatif

### Requirement: Voix du parent facultative
Le parent SHALL pouvoir enregistrer sa voix pour un mot (5 secondes au plus), l'écouter, la refaire ou la supprimer.

#### Scenario: Enregistrement
- **WHEN** le parent enregistre « verre, un verre d'eau »
- **THEN** l'enregistrement est associé au mot et peut être réécouté dans l'espace parent

#### Scenario: Micro refusé
- **WHEN** l'accès au micro est refusé
- **THEN** un message l'explique et le mot reste utilisable avec la synthèse vocale

### Requirement: Modification d'une liste active
Le parent SHALL pouvoir ajouter, corriger ou retirer un mot de la liste active. La correction de l'orthographe d'un mot SHALL remettre à zéro la progression de ce mot.

#### Scenario: Correction d'une faute de saisie
- **WHEN** le parent corrige « oizeau » en « oiseau »
- **THEN** le mot corrigé repart du premier stade d'apprentissage
