# Design

## Context

Voir proposal.md pour les raisons. État actuel du code qui compte ici :

- `composerSeanceListe` (`src/domaine/seance.ts`) limite une séance de liste à 10 mots non acquis et pas travaillés ce jour. `composerSeancePlaisir` compose la dictée « pour le plaisir », tenue en mémoire dans `Seance.svelte`.
- `Depot.avancer` (`src/donnees/depot.ts`) débloque un animal en fin de séance si `meriteElementCollection({ fautes, repondus })`, c'est-à-dire sans faute avec au moins 5 réponses. Aucune trace ne relie un animal à une liste.
- `appliquerReponse` (`src/domaine/progression.ts`) empêche déjà un mot de monter de plus d'un stade par jour (`dernierProgres`) et compte une révision due quand un mot acquis est réussi, quelle que soit la séance.
- `validerMot` refuse l'espace, `LONGUEUR_MAX_MOT = 30`. `choisirTrous` exclut déjà l'apostrophe et le trait d'union des positions masquables. `verifierReponse` compare après `normaliser` (NFC et apostrophes).
- Le clavier (`Clavier.svelte`) a trois rangées de lettres, sans espace. `ExerciceMot` affiche les mots à trous lettre par lettre, chaque lettre dans un `<span>`.
- Les couleurs sont écrites en dur dans `app.css` et dans les blocs `<style>` des écrans enfant.
- Dexie est en version 2 du schéma, et `VERSION_DONNEES = 2` protège contre une version plus ancienne de l'application.

## Goals / Non-Goals

**Goals:**
- Garder la règle de l'animal et la reconnaissance des listes réussies dans des fonctions pures, testées.
- Ne pas redonner d'animal pour une liste déjà réussie avant la mise à jour.
- Pouvoir ajouter un troisième thème plus tard sans toucher aux écrans.

**Non-Goals:**
- Phrases avec majuscules et ponctuation (clavier et correction inchangés sur ces points).
- Nouveaux éléments de collection propres au thème « Girly » : la collection reste la même pour les deux thèmes.
- Changer le format du fichier de sauvegarde.

## Decisions

### 1. Une liste réussie porte sa date de réussite et son animal

```
Liste { id, profilId, nom, masquee, creeLe,
        reussieLe?: DateJour,     // présent = liste réussie
        animal?: string }         // id de l'élément de collection gagné
```

Un champ facultatif suffit : une liste sans `reussieLe` n'est pas réussie. `animal` peut manquer sur une liste réussie, quand la collection était complète ou que la liste a été reconnue réussie à partir de l'historique (décision 4).

*Alternative écartée* : retrouver la liste réussie à partir des séances à chaque affichage. Une marque sur la liste est plus simple à lire, et elle reste vraie si des mots sont ajoutés plus tard, comme l'exige la spec.

### 2. Règle de l'animal : une fonction pure appelée en fin de séance

`listeReussieParSeance({ seance, motsDeLaListe, liste })` dans `recompenses.ts` renvoie vrai si :
- la source de la séance est cette liste ;
- la séance est terminée, sans faute (`fautes === 0`) ;
- chaque mot actuel de la liste figure parmi les éléments de la séance, et a été répondu (`repondus === elements.length`, aucun mot passé car retiré).

En fin de séance, `Depot.avancer` appelle cette fonction quand la source est une liste. Si elle est vraie et que la liste n'a pas encore `reussieLe`, la liste reçoit `reussieLe = jour` et le prochain élément de la collection, dans la même transaction que les récompenses. `meriteElementCollection` et `MOTS_MIN_POUR_COLLECTION` sont supprimés. Une séance « Au hasard » n'entre jamais dans cette branche.

La table `listes` rejoint la transaction de `avancer`.

### 3. Séance de toute une liste

`composerSeanceListe({ mots, listeId, audioDisponible, hasard })` renvoie un élément par mot de la liste, dans un ordre mélangé (Fisher-Yates existant, hasard injecté), pour que l'enfant ne retienne pas l'ordre en relançant. Le paramètre `jour` disparaît : il ne sert plus à filtrer.

La fonction `element()` change pour les séances de liste : un mot acquis sans audio est proposé en mot à trous au lieu d'être écarté, sinon « toute la liste » ne serait pas complète. Pour « Au hasard », le comportement actuel (mot acquis sans audio écarté) est gardé, par une option de `element()`.

`composerSeancePlaisir`, le `Demarrage { plaisir }`, `lancerPlaisir` et les états « tout-acquis » et « déjà fait » de `Seance.svelte` sont supprimés. Une liste vide n'est pas proposée à l'enfant, donc une séance de liste a toujours au moins un mot.

La progression n'a pas besoin de changer : `appliquerReponse` limite déjà à un stade par jour et compte les révisions dues partout.

### 4. Reconnaître les listes déjà réussies : version 3 du schéma Dexie

`this.version(3).stores({...même schéma}).upgrade(tx => ...)` lit les listes, les mots et les séances, et appelle une fonction pure `listesReussiesDepuisHistorique(listes, mots, seances)` (`src/domaine/conversion.ts`). Elle renvoie, pour chaque liste, la date de la première séance terminée de cette liste, sans faute, dont les éléments couvrent tous les mots actuels de la liste, sans mot passé. `animal` reste vide pour ces listes, car rien ne relie les animaux déjà gagnés à une séance. Leur carte affiche « réussie », sans animal.

`VERSION_DONNEES` passe à 3 dans le même temps, pour qu'une version 2 de l'application encore en cache refuse d'utiliser des données qu'elle ne sait pas écrire correctement.

*Alternative écartée* : attribuer rétroactivement les animaux de la collection aux listes, dans l'ordre. Depuis la version 2, des animaux ont pu venir de séances « Au hasard » ou de séances partielles d'une liste : l'association serait fausse.

### 5. Groupes de mots

- `validerMot` : l'espace rejoint les caractères autorisés ; la saisie est d'abord nettoyée (`trim`, plusieurs espaces réduits à un), puis validée. `LONGUEUR_MAX_MOT = 60`. Le message pour un caractère interdit reste celui d'aujourd'hui, l'espace n'y figurant plus.
- `analyserCollage` découpe toujours sur `, ; \n`, et passe chaque morceau à `validerMot` : les espaces intérieurs sont donc gardés sans autre changement.
- `verifierReponse` compare des textes nettoyés de la même façon (`trim` et espaces consécutifs réduits). Ce nettoyage est fait dans une fonction `nettoyerEspaces` appelée par `validerMot` et `verifierReponse`, et pas dans `normaliser`, qui sert aussi à indexer les positions des lettres.
- `positionsRatees` reçoit la réponse nettoyée, pour que les positions restent celles du mot attendu.
- `choisirTrous` : l'espace rejoint l'apostrophe et le trait d'union dans les caractères jamais masqués. Le nombre de trous dépend déjà du nombre de positions masquables, donc des lettres seules.
- `ExerciceMot` : dans le mot à trous, un espace est rendu par un `<span class="espace">` de largeur fixe, pour rester visible. Les zones d'affichage passent en `overflow-wrap: anywhere` avec une taille de police réduite quand le texte dépasse 15 caractères. La barre d'espace est ignorée pendant un mot à trous, puisqu'aucun trou n'est un espace.
- `Clavier` : une quatrième rangée avec une barre d'espace large, entre l'effacement et la validation.

### 6. Thème par profil, par variables CSS

`Profil.theme?: 'classique' | 'girly'`, absent équivaut à `'classique'`, donc aucune conversion n'est nécessaire. `EditionProfil` propose les deux thèmes en boutons radio, avec un petit aperçu de couleur.

Les couleurs des écrans enfant passent par des variables CSS (`--fond`, `--carte`, `--accent`, `--accent-ombre`, `--succes`, `--texte`, `--rayon`), définies dans `app.css` pour le thème classique avec les valeurs d'aujourd'hui, et redéfinies sous `[data-theme='girly']`. `EspaceEnfant`, `Seance` et `Collection` posent `data-theme` sur leur élément racine, à partir du profil. L'écran d'accueil et l'espace parent n'utilisent pas `data-theme` et gardent leur apparence.

Le thème « Girly » : fond rose très pâle, cartes blanches à rayon plus grand, accent rose framboise, cartes de liste lilas, succès menthe, petits décors (✿, ♡, ✦) en pseudo-éléments sur l'en-tête, et une pluie de confettis en CSS seul sur l'écran de fin de séance. Le clavier prend les couleurs par les mêmes variables.

La couleur d'une liste réussie (`.carte-liste.reussie`) existe dans les deux thèmes : or pâle en classique, menthe en girly.

*Alternative écartée* : une feuille de style par thème chargée à la demande. Les variables CSS gardent un seul jeu de règles et un thème se résume à une liste de valeurs.

### 7. Écran de fin de séance

Selon le résultat renvoyé par `avancer` (`elementDebloque`, et un nouveau champ `listeDejaReussie`), l'écran de fin affiche :
- un animal gagné : « Liste réussie ! Nouveau dans ta collection : … » ;
- une liste déjà réussie, sans faute : « Bravo ! Tu as déjà gagné l'animal de cette liste », avec l'animal s'il est connu ;
- une faute sur une liste non réussie : « Réussis toute la liste sans faute pour gagner son animal » ;
- « Au hasard » : les étoiles et la série seulement.

## Risks / Trade-offs

- [Une grande liste donne une longue séance] → C'est le choix du parent (proposal) ; la séance reste reprenable après une interruption.
- [Les animaux déjà gagnés ne sont reliés à aucune liste] → Les listes reconnues réussies affichent « réussie » sans animal ; les animaux restent dans la collection.
- [Un ancien fichier de sauvegarde importé ne connaît pas les listes réussies] → Le fichier est importé tel quel ; l'import ne rejoue pas la reconnaissance, et une liste déjà réussie pourrait redonner un animal. Risque accepté : l'import d'un ancien fichier est rare.
- [Mélanger l'ordre change les habitudes] → L'ordre n'est pas une aide pédagogique ; le mélange évite d'apprendre la liste par cœur dans l'ordre.
- [La relance permet d'enchaîner les étoiles] → Accepté : les étoiles récompensent l'entraînement ; la progression reste limitée à un stade par jour.

## Migration Plan

1. Exporter une sauvegarde depuis l'application installée avant de pousser.
2. Au premier lancement de la nouvelle version, Dexie passe en version 3 et marque les listes déjà réussies ; `versionDonnees` passe à 3.
3. Retour arrière : réinstaller la version précédente ne suffit pas (elle refusera des données en version 3) ; il faut alors effacer les données du site et importer la sauvegarde exportée à l'étape 1.
