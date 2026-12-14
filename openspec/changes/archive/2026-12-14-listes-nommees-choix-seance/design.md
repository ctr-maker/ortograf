# Design

## Context

La V1 (archivée dans `openspec/changes/archive/2026-12-14-ortograf-v1-dictee-semaine/`) repose sur trois hypothèses que ce changement abandonne (voir proposal.md, « Why ») :

- **une liste active par profil** : `Liste { debutSemaine, statut: 'active' | 'archivee' }`, avec l'index Dexie `[profilId+statut]`. `listeActive()` est lu par `ListeMots`, `Suivi`, `EspaceEnfant`, `Seance` et par `Depot.avancer` pour le badge « première liste acquise » ;
- **une séance par jour, composée par l'application** : `composerSeance()` mélange les mots de la liste active et les révisions, et `seanceDuJour(profilId, jour)` retrouve la séance du jour avec l'index `[profilId+date]` ;
- **un animal par séance terminée** : `Depot.avancer` appelle `debloquerElement()` dès que la dernière réponse est enregistrée.

La logique pédagogique est faite de fonctions pures, avec la date injectée et le hasard injecté (`choisirTrous` reçoit déjà une fonction de hasard). Les écrans appellent le singleton `depot`. La sauvegarde est un fichier JSON en version 1, qui reprend les tables telles quelles. L'application est en ligne et utilisée : la base IndexedDB d'un appareil réel contient déjà des données en version 1 du schéma.

## Goals / Non-Goals

**Goals:**
- Garder la progression des mots (stades, erreurs, lettres ratées, révisions) strictement inchangée : seules les règles de choix des mots, de séance et de collection changent.
- Mettre toutes les nouvelles règles (découpage d'un collage, composition par liste et « Au hasard », règle de l'animal, conversion v1) dans des fonctions pures testées, comme en V1.
- Utiliser une seule conversion des listes, partagée par la mise à jour de la base et par l'import d'une ancienne sauvegarde.

**Non-Goals:**
- Reconnaître les puces, les numéros ou les déterminants dans un texte collé (« 1. le chat »). Le parent sépare les mots par des virgules ; un morceau invalide est simplement montré comme refusé dans l'aperçu.
- Supprimer une liste entière. Le masquage suffit pour cette évolution.
- Ordonner les listes à la main : elles sont triées de la plus récente à la plus ancienne.
- Limiter la longueur de la dictée « pour le plaisir » d'une longue liste (voir Open Questions).

## Decisions

### 1. Modèle `Liste` : un nom, un indicateur de masquage, une date de création

`Liste { id, profilId, nom, masquee: boolean, creeLe: DateJour }`. Index Dexie : `listes: '++id, profilId'`. L'index `[profilId+statut]` disparaît. L'unicité du nom (sans tenir compte des majuscules) est vérifiée par une fonction pure `validerNomListe(nom, nomsExistants)`, sur le modèle de `validerMot`, et pas par un index unique : l'index ne gérerait ni les majuscules ni un message lisible.

*Alternative écartée* : garder `statut` avec une valeur `masquee`. Il n'y a plus d'état « active », et un booléen se lit plus clairement qu'un statut à deux valeurs dont l'une a perdu son sens.

### 2. Séance : une source, un compteur de fautes, un état

```
Seance {
  id, profilId, date,
  source: { type: 'liste', listeId } | { type: 'hasard' },
  elements, position,
  fautes: number,        // réponses fausses au premier essai
  repondus: number,      // éléments réellement répondus (hors mots retirés pendant la séance)
  etat: 'en-cours' | 'terminee' | 'abandonnee'
}
```

- **Séance en cours** : `seanceEnCours(profilId, jour)` cherche avec `[profilId+date]` une séance du jour à l'état `en-cours`. Une séance inachevée d'un autre jour n'est jamais reprise, comme l'exige « Le lendemain ».
- **Lancement** : `Depot.demarrerSeance(profilId, jour, source, elements)` passe à l'état `abandonnee`, dans la même transaction, toute séance `en-cours` du profil, puis crée la nouvelle. Les progrès déjà enregistrés ne sont pas touchés : ils ont été écrits mot par mot.
- **Fin** : quand la dernière réponse est enregistrée, `Depot.avancer` met à jour la série (déjà sans effet si la journée compte déjà) et appelle `meriteElementCollection({ fautes, repondus })`, qui renvoie vrai si `fautes === 0 && repondus >= 5`. La constante `MOTS_MIN_POUR_COLLECTION = 5` est dans `recompenses.ts`.
- Le booléen `terminee` est remplacé par `etat`, parce qu'une séance abandonnée doit se distinguer d'une séance en cours pour la reprise.

*Alternative écartée* : calculer les fautes à partir des mots. Un mot peut être retravaillé dans une autre séance le même jour, ou corrigé par le parent. Un compteur sur la séance est exact et simple.

### 3. La dictée « pour le plaisir » reste en mémoire

Comme en V1, elle n'est pas enregistrée en base : elle ne fait pas progresser les mots, et ne donne que des étoiles par `gagnerEtoiles`. Lancer une dictée pour le plaisir passe tout de même par l'abandon de la séance en cours, pour respecter la règle d'une seule séance en cours, sans créer de ligne `Seance`.

### 4. Composition : deux fonctions pures, le hasard injecté

Dans `seance.ts`, `composerSeance` est remplacée par :

- `composerSeanceListe({ mots, listeId, jour, audioDisponible })` : les mots de la liste non acquis et pas travaillés ce jour, triés avec `parAnciennete` (inchangé), 10 au plus ;
- `composerSeanceHasard({ mots, jour, audioDisponible, hasard })` : parmi les mots pas travaillés ce jour, trois groupes pris dans l'ordre : révisions dues (triées par date de révision), non acquis mélangés, acquis non dus mélangés. On complète jusqu'à 10. Le mélange est un Fisher-Yates qui reçoit `hasard: () => number`, pour que les tests soient déterministes.

La fonction `element()` existante est réutilisée : un mot au stade dictée sans audio passe en mot à trous, et un mot acquis sans audio est ignoré. `composerSeancePlaisir` reçoit un `listeId` au lieu de la liste active.

Un mot acquis non dû peut être tiré pour compléter « Au hasard ». `appliquerReponse` le traite déjà correctement : une bonne réponse ne change rien, une erreur le renvoie au stade trous, comme l'exige « Recul après une erreur ».

### 5. Collage : découpage pur, puis ajout en une transaction

- `analyserCollage(texte, motsExistants)` dans `validation.ts` découpe sur `/[,;\r\n]+/`, enlève les espaces aux bords, ignore les morceaux vides, puis applique `validerMot` à chaque morceau. Elle renvoie `{ acceptes: string[], refuses: { saisie, message }[], dejaPresents: string[] }`. Un doublon à l'intérieur du collage compte comme déjà présent à sa deuxième occurrence.
- `validerMot` met en minuscules (`toLocaleLowerCase('fr')`) après la normalisation, et la vérification « plus de 20 mots » disparaît avec `MOTS_MAX_PAR_LISTE`. Le passage en minuscules se fait dans `validerMot`, pas dans `normaliser`, parce que `normaliser` sert aussi à vérifier les réponses de l'enfant, qui doivent rester exactes.
- `Depot.ajouterMots(listeId, mots)` ajoute les mots acceptés dans une seule transaction, avec des `ordre` qui se suivent. Il revalide chaque mot contre la liste au moment de l'écriture, au cas où elle aurait changé entre l'aperçu et la confirmation.

### 6. Écrans et navigation

```
 Espace parent                         Espace enfant
 +-------------------------+           +------------------------------+
 | Léa  [Listes] [Suivi]   |           | > Reprendre : Liste 5 (4/10) |
 +-----------+-------------+           | [Liste 5] [Liste 4 v]        |
             v                         | [Saisons] [Au hasard]        |
 +-------------------------+           +---------------+--------------+
 | Listes de Léa           |                           v
 |  Liste 5        12 mots |           Seance { source } ou
 |  Saisons         4 mots |           Seance plaisir { listeId }
 |  Liste 3 (masquée)      |
 |  [+ Nouvelle liste]     |
 +-----------+-------------+
             v
 +-------------------------+
 | Liste 5    [Renommer]   |
 | [Ajouter un mot]        |
 | [Coller une liste]  --> aperçu --> confirmer
 | mots... [Masquer]       |
 +-------------------------+
```

- `Ecran` : `{ nom: 'listes', profilId }` (nouvel écran, toutes les listes d'un profil), `{ nom: 'liste', listeId }` (l'écran actuel `ListeMots`, recentré sur une liste), `{ nom: 'seance', profilId, demarrage: { source } | { reprise: true } | { plaisir: listeId } }`.
- `EspaceEnfant` calcule pour chaque liste visible si elle est entièrement acquise, avec `listeEntierementAcquise(mots, listeId)`, qui existe déjà. « Au hasard » est toujours proposé dès que le profil a au moins un mot.
- L'aperçu du collage est une boîte de dialogue dans l'écran de la liste, comme `Confirmation`.

### 7. Migration de la base : version 2 du schéma Dexie

`db.version(2).stores({ listes: '++id, profilId', ... }).upgrade(tx => ...)` :

- **Listes** : `convertirListeV1(liste)`, une fonction pure du domaine, donne `nom = "Semaine du " + date sans jour de la semaine` (« Semaine du 14 décembre 2026 »), `masquee = false` et `creeLe = debutSemaine`, puis retire `debutSemaine` et `statut`. Les noms en double, quand deux listes ont été créées la même semaine, reçoivent un suffixe « (2) », « (3) » par `dedoublonnerNoms`.
- **Séances** : `etat = terminee ? 'terminee' : 'abandonnee'`, `fautes = 0`, `repondus = position`, `source = { type: 'hasard' }`. On choisit « abandonnée » pour une séance V1 inachevée parce que sa composition mélangeait plusieurs listes et ne correspond à aucune source de la V2.
- Mots, médias et récompenses sont inchangés. Les animaux déjà gagnés restent dans la collection.

### 8. Sauvegarde : format en version 2, conversion de la version 1

`VERSION_SAUVEGARDE = 2`. `lireSauvegarde` accepte les versions 1 et 2. Pour une version 1, il applique aux tableaux `listes` et `seances` les mêmes fonctions `convertirListeV1`, `dedoublonnerNoms` et `convertirSeanceV1` que la migration, à l'endroit déjà prévu par le commentaire « Les futures versions du format seront converties ici ». L'import reste une seule transaction.

### 9. Badge « première liste acquise »

Dans `Depot.avancer` et `gagnerEtoiles`, `listeActiveAcquise` devient `uneListeAcquise` : vrai si au moins une liste du profil, masquée ou non, a au moins un mot et que tous ses mots sont acquis.

## Risks / Trade-offs

- [Une version de l'application plus ancienne que les données (deux onglets, version en cache)] → Dexie 4 ouvre sans erreur une base créée par une version plus récente : il relance l'ouverture sans numéro de version, et aucune `VersionError` n'arrive à l'application. Le paramètre `versionDonnees` (valeur 2) sert donc de garde-fou : au démarrage, l'application l'enregistre s'il est absent ou plus ancien, et s'il est plus récent elle affiche un message avec un bouton « Recharger » sans toucher aux données. Le code V1 n'a pas ce garde-fou, mais le service worker n'active la nouvelle version qu'au lancement suivant, et la migration n'a lieu qu'avec le nouveau code.
- [Une migration ratée laisserait la base dans un état intermédiaire] → `upgrade()` de Dexie s'exécute dans la transaction de changement de version : une exception annule tout. Un test ouvre une base en version 1 remplie (fake-indexeddb), puis la rouvre en version 2 et vérifie chaque champ.
- [Pas de retour arrière : une base en version 2 ne se rouvre pas avec la V1] → L'espace parent rappelle déjà de faire des sauvegardes. Les notes de version demandent d'exporter une sauvegarde avant de mettre à jour. Une sauvegarde v1 reste importable dans la V2.
- [Avec 40 animaux et plusieurs séances sans faute par jour, la collection peut se remplir en quelques semaines] → C'est accepté : c'est le choix du parent. Une fois le catalogue complet, `debloquerElement` ne débloque plus rien. L'agrandir est une évolution indépendante.
- [« Sans faute » peut décourager un jeune enfant sur une séance de 10 mots] → L'écran de fin ne montre jamais de récompense perdue ; il annonce ce qu'il faut pour gagner le prochain animal. La règle tient dans une seule fonction pure, facile à ajuster.
- [L'écran enfant devient long avec beaucoup de listes] → C'est le parent qui masque les vieilles listes. Les listes visibles sont triées de la plus récente à la plus ancienne.

## Migration Plan

1. Exporter une sauvegarde depuis l'app en ligne avant le déploiement (à rappeler dans le message de commit et le README).
2. Déployer par un push sur `main`. La nouvelle version est prise au lancement suivant ; Dexie passe alors la base en version 2 à la première ouverture.
3. Vérifier sur le Pixel que les listes existantes s'appellent « Semaine du … », que la progression est intacte, et qu'une sauvegarde v1 s'importe.
4. Retour arrière : revenir au commit précédent ne suffit pas, car la base reste en version 2. Il faut effacer les données du site, puis importer la sauvegarde v1 exportée à l'étape 1.

## Open Questions

- Faut-il plafonner la dictée « pour le plaisir » d'une longue liste (par exemple à 20 mots tirés au sort) ? La règle actuelle reprend toute la liste. On pourra trancher à l'usage sans changer le reste.
