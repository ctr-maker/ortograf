# Tâches

## 1. Mise en place du projet

- [x] 1.1 Initialiser un projet Vite + Svelte 5 + TypeScript à la racine, et vérifier que `npm run dev` affiche une page vide et que `npm run build` réussit
- [x] 1.2 Ajouter Dexie, `vite-plugin-pwa` et Vitest, avec un script `npm test`, et vérifier qu'un test d'exemple passe
- [ ] 1.3 Configurer le manifeste PWA (nom, icônes, `standalone`, `portrait`, langue `fr`) et le service worker sans `skipWaiting`, et vérifier dans les outils de développement de Chrome que l'application est installable et se recharge hors ligne
- [x] 1.4 Créer la structure de dossiers (`src/domaine`, `src/donnees`, `src/ecrans`, `src/composants`, `src/medias`) et un `README.md` décrivant les commandes de développement, de test et de build, et vérifier que les commandes du README fonctionnent telles qu'écrites

## 2. Modèle de données et stockage local

- [x] 2.1 Définir les types du modèle (profil, liste, mot, média, séance, récompenses, paramètres) et le schéma Dexie version 1 selon la décision 3 du design, et vérifier par un test que la base s'ouvre et que chaque table accepte un enregistrement
- [x] 2.2 Écrire le dépôt de données (lecture/écriture par profil, suppression en cascade d'un profil) et vérifier par un test que supprimer un profil efface ses listes, mots, médias, séances et récompenses sans toucher un autre profil
- [x] 2.3 Demander le stockage persistant au démarrage et mémoriser le résultat dans `parametres`, et vérifier dans Chrome que `navigator.storage.persisted()` est consulté et que l'état est enregistré

## 3. Logique pédagogique (fonctions pures)

- [x] 3.1 Implémenter `verifierReponse` (normalisation NFC, apostrophes, comparaison stricte) et vérifier par des tests les scénarios « accent manquant » et « réponse exacte » de la spec `exercices-orthographe`
- [x] 3.2 Implémenter `choisirTrous` (1/2/3 lettres selon la longueur, priorité aux lettres déjà ratées) et vérifier par des tests les scénarios « mot de 8 lettres » et « lettre déjà ratée »
- [x] 3.3 Implémenter `appliquerReponse` (passage de stade, un stade par jour au plus, acquis après deux dictées réussies deux jours différents, recul d'un stade sur erreur, mémorisation des lettres ratées) et vérifier par des tests tous les scénarios des exigences « Progression » et « Recul » de `planification-entrainement`
- [x] 3.4 Implémenter le calendrier de révision (archivage d'une liste, révision à J+7 puis J+21, retour au stade trous sur erreur) et vérifier par des tests les scénarios « Révision des mots des semaines précédentes »
- [x] 3.5 Implémenter `composerSeance` (10 mots au plus, liste active puis révisions, un mot une fois, mots sans audio exclus de la dictée, cas « tout est acquis ») et vérifier par des tests les scénarios « Composition de la séance du jour » et « Absence de voix française »
- [x] 3.6 Implémenter les récompenses (étoiles 2/1, série avec week-ends neutres, badges attribués une seule fois, déblocage d'un élément de collection par séance terminée) et vérifier par des tests tous les scénarios de la spec `recompenses`

## 4. Espace parent : accès et profils

- [x] 4.1 Implémenter la création du PIN au premier lancement (empreinte SHA-256 salée) et vérifier dans le navigateur les scénarios « Création du PIN » et « Confirmation différente »
- [x] 4.2 Implémenter l'accès par PIN (refus, blocage de 60 s après 5 erreurs conservé au rechargement, fermeture après 5 minutes d'inactivité), le changement de PIN et la procédure « code oublié », avec des tests sur la logique de blocage, et vérifier dans le navigateur tous les scénarios de la spec `espace-parent`
- [x] 4.3 Implémenter la gestion des profils (création, modification, suppression confirmée, choix d'avatar) et l'écran d'accueil enfant, et vérifier dans le navigateur les scénarios de la spec `profils-enfants`

## 5. Espace parent : listes de mots et médias

- [x] 5.1 Implémenter la création de la liste de la semaine (archivage de l'ancienne) et la saisie des mots avec validation (caractères, longueur, doublons, 20 mots au plus), avec des tests sur la validation, et vérifier les scénarios « Création de la liste » et « Saisie d'un mot »
- [x] 5.2 Implémenter l'ajout de photo (appareil photo ou galerie, réduction à 512 px en JPEG 0,8) et vérifier qu'une photo de grande taille est stockée à moins de 100 Ko et affichée en vignette
- [x] 5.3 Implémenter la phrase de contexte (120 caractères, doit contenir le mot) et vérifier les scénarios « Phrase valide » et « Phrase sans le mot »
- [x] 5.4 Implémenter l'enregistrement de la voix (MediaRecorder, arrêt à 5 s, réécoute, suppression, micro refusé) et vérifier les scénarios de l'exigence « Voix du parent facultative »
- [x] 5.5 Implémenter la modification de la liste active (ajout, correction avec remise à zéro de la progression, retrait) et vérifier le scénario « Correction d'une faute de saisie »

## 6. Prononciation et clavier

- [x] 6.1 Implémenter le service de prononciation (voix du parent en priorité, sinon synthèse `fr-FR` du mot puis de la phrase, détection de la voix française et avertissement dans l'espace parent) et vérifier les scénarios de la spec `prononciation-mots` dans Chrome de bureau
- [x] 6.2 Implémenter le composant clavier intégré (AZERTY, rangée d'accents, accents supplémentaires, apostrophe, trait d'union, effacement, validation, taille minimale des touches, retour visuel) et vérifier qu'aucun clavier système ne s'ouvre et que les scénarios de la spec `clavier-integre` sont respectés

## 7. Espace enfant : exercices et séance

- [x] 7.1 Implémenter l'exercice de copie flash (affichage 3 s, masquage, saisie) et vérifier le scénario « Copie flash / Déroulement »
- [x] 7.2 Implémenter l'exercice de mot à trous en s'appuyant sur `choisirTrous` et vérifier dans le navigateur la saisie des trous dans l'ordre
- [x] 7.3 Implémenter l'exercice de dictée (prononciation, photo, réécoute, mot jamais affiché avant validation) et vérifier les scénarios « Dictée de mot » et « Le texte du mot n'est pas affiché »
- [x] 7.4 Implémenter les retours de réussite et d'erreur (effacement de la saisie fautive, affichage du mot correct, recopie obligatoire jusqu'à exactitude) et vérifier les scénarios « Erreur en dictée » et « Erreur de recopie »
- [x] 7.5 Implémenter le déroulement de la séance du jour (enchaînement des mots, enregistrement de chaque réponse, reprise après interruption, fin de séance, dictée « pour le plaisir ») et vérifier les scénarios « Séance interrompue » et « Tout est acquis »

## 8. Récompenses et suivi

- [x] 8.1 Afficher dans l'espace enfant les étoiles, la série en cours, les annonces de badges et l'élément de collection débloqué en fin de séance, et vérifier ces affichages en terminant une séance dans le navigateur
- [x] 8.2 Créer le fichier de données de la collection avec environ 40 éléments provisoires et l'écran de collection (éléments débloqués en couleur, autres en silhouette), et vérifier les scénarios « Déblocage » et « Une seule séance par jour »
- [x] 8.3 Implémenter l'écran de suivi de progression du parent et vérifier le scénario « Suivi de progression pour le parent / Consultation »

## 9. Sauvegarde et import

- [x] 9.1 Implémenter l'export JSON versionné (toutes les tables, médias en base64, nom daté, date de dernière sauvegarde, rappel après 30 jours) et vérifier par un test qu'un aller-retour export puis import restitue des données identiques, médias compris
- [x] 9.2 Implémenter l'import (vérification du format et de la version, confirmation, remplacement en une seule transaction) et vérifier par des tests qu'un fichier invalide est refusé sans modifier la base
- [x] 9.3 Afficher l'avertissement de stockage non persistant dans l'espace parent et vérifier le scénario « Persistance refusée » en simulant un refus

## 10. Déploiement et vérification sur l'appareil

- [x] 10.1 Ajouter le workflow GitHub Actions de build et de publication sur GitHub Pages et le chemin de base dans la configuration Vite, et vérifier qu'un build local avec ce chemin de base fonctionne via `npm run preview`
- [ ] 10.2 Une fois le dépôt GitHub créé par l'utilisateur et le premier déploiement fait, installer l'application sur le Pixel et vérifier : installation sur l'écran d'accueil, plein écran en portrait, fonctionnement complet en mode avion, synthèse vocale française, photo, enregistrement de voix
- [ ] 10.3 Publier une nouvelle version pendant qu'une séance est ouverte sur le Pixel et vérifier que la séance n'est pas interrompue, que la nouvelle version est active au lancement suivant et que les données sont intactes
- [ ] 10.4 Vérifier sur le Pixel, avec les outils réseau de Chrome à distance, qu'aucune requête ne transmet de donnée de profil, de mot ou de progression pendant une séance complète

## Suite du workflow

- Après la vérification sur le Pixel, archiver le change avec `/opsx:archive` pour créer les specs principales.
- Choisir plus tard le thème de la collection et remplacer les illustrations provisoires (aucun changement de spec nécessaire).
