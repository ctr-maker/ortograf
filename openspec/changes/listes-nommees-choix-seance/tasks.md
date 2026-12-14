# Tâches

## 1. Modèle, migration et sauvegarde

- [x] 1.1 Remplacer dans `types.ts` le modèle `Liste` (`nom`, `masquee`, `creeLe`) et `Seance` (`source`, `fautes`, `repondus`, `etat`) selon les décisions 1 et 2 du design, et vérifier que `npm run check` ne signale plus que les usages à adapter dans les étapes suivantes
- [x] 1.2 Écrire dans le domaine `convertirListeV1`, `dedoublonnerNoms` et `convertirSeanceV1` (décision 7), avec un format de date « 14 décembre 2026 » sans jour de la semaine, et vérifier par des tests unitaires le nom « Semaine du 14 décembre 2026 », le suffixe « (2) » des doublons et l'état d'une séance V1 terminée ou inachevée
- [x] 1.3 Déclarer la version 2 du schéma Dexie avec son `upgrade()` utilisant ces fonctions, et vérifier par un test (fake-indexeddb) qu'une base remplie en version 1 se rouvre en version 2 avec les listes renommées et visibles, et les mots, médias, récompenses et collection inchangés
- [x] 1.4 Passer la sauvegarde en version 2 et convertir les fichiers en version 1 à la lecture (décision 8), et vérifier par des tests qu'un export puis un import v2 redonnent les mêmes données, qu'une sauvegarde v1 s'importe avec ses listes converties, et qu'une version 3 est refusée sans toucher à la base
- [x] 1.5 Enregistrer au démarrage la version du modèle de données (paramètre `versionDonnees`) et, si elle est plus récente que l'application, afficher un message avec un bouton « Recharger » sans toucher aux données (Dexie 4 ouvre une base plus récente sans `VersionError`), et vérifier par un test et dans le navigateur avec `versionDonnees = 3` que le message et le bouton apparaissent

## 2. Listes nommées et collage

- [x] 2.1 Ajouter `validerNomListe` (1 à 40 caractères, nom unique sans tenir compte des majuscules), faire passer les majuscules en minuscules dans `validerMot` et retirer `MOTS_MAX_PAR_LISTE`, et vérifier par des tests « Oiseau » devenu « oiseau », un 35e mot accepté, « liste 4 » refusé à côté de « Liste 4 » et un nom vide refusé
- [x] 2.2 Ajouter `analyserCollage` (décision 5), et vérifier par des tests les séparateurs virgule, point-virgule et retour à la ligne, les morceaux vides ignorés, « pomme de terre » refusé avec le message sur l'espace, un mot déjà dans la liste et un doublon à l'intérieur du collage
- [x] 2.3 Remplacer dans `Depot` les fonctions de liste active par `listesDuProfil`, `creerListe(profilId, nom)`, `renommerListe`, `definirMasquage` et `ajouterMots` (une transaction, revalidation des mots), et vérifier par des tests que créer une liste ne modifie pas les autres, que le renommage garde les stades et qu'un ajout en lot respecte l'ordre
- [x] 2.4 Créer l'écran « Listes » d'un profil (listes de la plus récente à la plus ancienne, nombre de mots, mention « masquée », création avec message d'erreur), et recentrer `ListeMots` sur une liste (renommer, masquer ou réafficher, ajouter un mot), et vérifier dans le navigateur les scénarios « Liste de l'école », « Liste personnelle à côté d'une liste de l'école », « Nom déjà utilisé », « Nom vide », « Renommage », « Masquer une ancienne liste » et « Ajout dans une liste masquée »
- [x] 2.5 Ajouter à l'écran d'une liste le bouton « Coller une liste » avec l'aperçu (acceptés, refusés avec leur raison, déjà présents) et la confirmation, et vérifier dans le navigateur, sur un téléphone émulé, les scénarios « Liste collée », « Mot refusé dans le collage », « Mot déjà présent », « Séparateurs vides » et « Annulation »

## 3. Choix et composition des séances

- [x] 3.1 Remplacer `composerSeance` par `composerSeanceListe` et `composerSeanceHasard` (hasard injecté), et adapter `composerSeancePlaisir` à un `listeId` (décision 4), et vérifier par des tests « Liste de 12 mots », « Deuxième séance de la même liste le même jour », l'ordre « révisions dues, puis non acquis, puis acquis » d'« Au hasard », une liste masquée incluse, « Peu de mots » et un mot acquis sans audio écarté
- [x] 3.2 Ajouter dans `Depot` `seanceEnCours`, `demarrerSeance` (abandon de la séance en cours dans la même transaction) et le comptage `fautes` et `repondus` dans `avancer`, et vérifier par des tests qu'une seule séance est en cours, qu'une séance abandonnée garde les progrès de ses mots et qu'une séance de la veille n'est pas proposée à la reprise
- [x] 3.3 Refaire l'espace enfant : reprise de la séance en cours en tête, une carte par liste visible non vide (avec « acquise » le cas échéant), « Au hasard », et le message quand aucune liste n'a de mot, et vérifier dans le navigateur les scénarios « Plusieurs listes », « Aucune liste » et « Choix du profil »
- [x] 3.4 Adapter l'écran de séance aux trois démarrages (liste, « Au hasard », reprise) et à la dictée pour le plaisir d'une liste, avec les messages « tous les mots de cette liste sont acquis » et « plus rien à travailler aujourd'hui », et vérifier dans le navigateur les scénarios « Tout est acquis », « Plus rien à travailler aujourd'hui », « Reprise », « Autre séance choisie » et « Deux séances différentes »
- [x] 3.5 Refaire le suivi du parent par liste (masquées comprises), avec la section des révisions dues, la dernière séance et la série, et vérifier dans le navigateur le scénario « Consultation »

## 4. Récompenses

- [x] 4.1 Ajouter `MOTS_MIN_POUR_COLLECTION` et `meriteElementCollection`, débloquer l'animal seulement si la séance est sans faute et compte au moins 5 réponses, et remplacer `listeActiveAcquise` par « une liste du profil entièrement acquise » (décision 9), et vérifier par des tests « Déblocage », « Séance avec une faute », « Séance trop courte », « Plusieurs séances sans faute le même jour », « Séance abandonnée », « Plusieurs séances le même jour » pour la série et « Liste acquise » pour le badge
- [x] 4.2 Adapter l'écran de fin de séance : animal présenté après une séance sans faute, message d'encouragement sans récompense perdue après une faute ou une séance trop courte, et vérifier dans le navigateur une séance sans faute, une séance avec une faute et une dictée pour le plaisir sans animal

## 5. Documentation et vérification d'ensemble

- [x] 5.1 Mettre à jour le README (listes nommées, collage, choix de la séance, conseil d'exporter une sauvegarde avant la mise à jour), et vérifier que les commandes qu'il cite fonctionnent telles qu'écrites
- [x] 5.2 Lancer `npm test`, `npm run check` et `npm run build`, et vérifier qu'ils réussissent sans erreur ni avertissement
- [x] 5.3 Dans le navigateur, ouvrir l'application sur une base remplie par la V1 (listes, mots en cours, séance du jour, collection), et vérifier la conversion de bout en bout : listes nommées « Semaine du … », progression intacte, séance lancée sur une ancienne liste et « Au hasard » proposant les mots non acquis

## Workflow follow-up

- Exporter une sauvegarde depuis l'app en ligne avant de pousser la mise à jour sur `main`.
- Après le déploiement, vérifier sur le Pixel la conversion des vraies données et l'import d'une sauvegarde v1.
- Archiver le changement avec `/opsx:archive` une fois ces vérifications faites.
