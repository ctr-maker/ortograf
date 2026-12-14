# Proposition

## Pourquoi

Chaque semaine, l'école donne à l'enfant une liste de mots à savoir écrire pour la dictée du vendredi. L'entraînement à la maison se fait aujourd'hui sur papier, sans suivi de ce qui est acquis et sans revenir sur les mots oubliés les semaines suivantes. Ortograf V1 propose un entraînement court et ludique sur téléphone, aligné sur cette liste, pour un usage strictement familial.

## Ce qui change

- Création d'une application web progressive (PWA) installée sur un Google Pixel, utilisable hors ligne, dont le code est servi par un hébergement statique et dont **toutes les données restent sur l'appareil**.
- Espace parent protégé par un code PIN :
  - gestion de plusieurs profils enfants (prénom, âge) ;
  - saisie de la liste de mots de la semaine, avec pour chaque mot une photo facultative, une phrase de contexte facultative et un enregistrement facultatif de la voix du parent ;
  - suivi de la progression de chaque enfant ;
  - export et import d'une sauvegarde complète.
- Espace enfant (l'enfant sait lire), avec trois exercices d'orthographe lexicale, **sans QCM** :
  - copie flash : le mot s'affiche quelques secondes, disparaît, l'enfant l'écrit ;
  - mot à trous : l'enfant complète les lettres manquantes ;
  - dictée de mot : l'enfant entend le mot (voix du parent ou synthèse vocale française), voit la photo si elle existe, et l'écrit.
- Progression sur la semaine (copie flash, puis mot à trous, puis dictée) et maintien en révision des mots ratés les semaines suivantes.
- Clavier intégré à grosses touches, en disposition AZERTY, avec une rangée d'accents toujours visible et sans autocorrection.
- Principe pédagogique transversal : l'application n'affiche jamais un mot mal orthographié comme modèle.
- Récompenses : étoiles, badges, séries de jours, et une collection à débloquer (thème graphique à définir plus tard).

Hors périmètre de la V1 : orthographe grammaticale (accords, homophones grammaticaux), QCM, mini-jeux, narration, comptes en ligne et serveur applicatif, publication sur un store.

## Capacités

### Nouvelles capacités

- `espace-parent` : accès protégé par code PIN à l'administration et séparation entre l'espace parent et l'espace enfant.
- `profils-enfants` : création, modification et sélection des profils enfants.
- `listes-de-mots` : saisie des listes de mots hebdomadaires par profil et des médias associés à chaque mot (photo, phrase de contexte, voix enregistrée).
- `prononciation-mots` : restitution sonore d'un mot (voix du parent en priorité, synthèse vocale française sinon) et de sa phrase de contexte.
- `clavier-integre` : saisie des réponses par un clavier propre à l'application, avec accents et sans autocorrection.
- `exercices-orthographe` : déroulement des trois exercices, vérification des réponses et retour à l'enfant, sans jamais montrer de forme fautive.
- `planification-entrainement` : choix des mots et des exercices de la séance selon le jour de la semaine, la maîtrise de chaque mot et les mots ratés des semaines précédentes.
- `recompenses` : étoiles, badges, séries de jours et collection à débloquer.
- `donnees-locales` : stockage local persistant, fonctionnement hors ligne, export et import de sauvegarde.

### Capacités modifiées

Aucune : le projet ne contient encore aucune spec.

## Impact

- Nouveau projet front-end : aucun code existant n'est modifié.
- Dépendances prévues : un outil de build web, un framework d'interface léger, une bibliothèque PWA (service worker, manifeste) et une couche d'accès à IndexedDB. Le choix précis est fait dans `design.md`.
- APIs du navigateur utilisées : IndexedDB, Storage Manager (stockage persistant), Web Speech API (synthèse vocale fr-FR), MediaRecorder (voix du parent), sélection de fichier ou appareil photo (photos), service worker.
- Système externe : un hébergement statique (GitHub Pages par défaut) qui sert uniquement les fichiers de l'application, sans aucune donnée utilisateur.
