# Design

## Contexte

Le projet ne contient aucun code : c'est une création. Les motivations et le périmètre sont dans `proposal.md`, les comportements attendus dans `specs/`.

Contraintes qui orientent la conception :
- un seul appareil cible connu, un Google Pixel avec Chrome Android ;
- aucun serveur applicatif : les fichiers de l'application sont servis par un hébergement statique, et toutes les données restent dans le navigateur de l'appareil ;
- développement et tests sur un PC Windows, puis installation sur le Pixel depuis l'URL publique ;
- photos et enregistrements audio stockés localement, ce qui pèse sur le volume de stockage et la taille des sauvegardes.

## Objectifs / Non-objectifs

**Objectifs :**
- une base de code simple, qui se teste dans un navigateur de bureau sans émulateur Android ;
- une logique pédagogique (stades, séance du jour, révisions, séries, vérification, choix des trous) isolée de l'interface et couverte par des tests unitaires ;
- un format de sauvegarde versionné, pour pouvoir faire évoluer le modèle de données sans perdre les sauvegardes existantes.

**Non-objectifs :**
- la compatibilité avec iOS/Safari ou d'autres navigateurs que Chrome Android et Chrome de bureau n'est pas testée en V1 ;
- pas d'internationalisation : interface en français uniquement ;
- pas de sécurité forte sur le code PIN : il empêche un enfant d'entrer dans l'administration, il ne protège pas contre un adulte qui a l'appareil en main.

## Décisions

### 1. Svelte 5 + TypeScript + Vite
Svelte produit un bundle léger et une réactivité simple, adaptée à une petite application d'écrans. TypeScript sécurise le modèle de données et la logique de planification.
- *Alternatives :* Preact (aussi léger, mais plus de code à écrire pour l'état), React (plus lourd, sans bénéfice ici), JavaScript sans framework (trop de manipulation manuelle du DOM pour le clavier et les écrans).

### 2. PWA avec `vite-plugin-pwa` (Workbox), sans activation forcée
Le service worker met en cache tous les fichiers de l'application (y compris les illustrations de la collection et les sons de retour). Une nouvelle version s'installe en arrière-plan et ne s'active qu'au lancement suivant (pas de `skipWaiting` ni de rechargement automatique), ce qui répond à l'exigence de ne pas interrompre une séance. Le manifeste impose l'affichage `standalone` et l'orientation `portrait`.
- *Alternative :* un service worker écrit à la main, plus fragile pour une gestion de cache équivalente.

### 3. IndexedDB via Dexie
Tables prévues :
- `parametres` : empreinte du PIN, date de la dernière sauvegarde, état du stockage persistant ;
- `profils` : prénom, âge, avatar ;
- `listes` : profil, date de début de semaine, statut (active ou archivée) ;
- `mots` : profil, liste, texte, phrase de contexte, références vers les médias, stade, réussites en dictée (dates), nombre d'erreurs, positions des lettres déjà ratées, date d'acquisition, date de la prochaine révision ;
- `medias` : objets `Blob` (photos JPEG, enregistrements audio) référencés par identifiant ;
- `seances` : profil, date, liste ordonnée des mots, position courante, terminée ou non ;
- `recompenses` : étoiles, série, date de la dernière séance terminée, badges obtenus, éléments de collection débloqués.

Les médias sont dans une table séparée pour garder les lectures des mots légères. Dexie apporte des transactions et des migrations de schéma versionnées.
- *Alternatives :* `localStorage` (trop petit et incapable de stocker des Blobs), OPFS (pas nécessaire tant qu'IndexedDB suffit).

### 4. Logique pédagogique en fonctions pures, avec une horloge injectée
Les règles des specs `planification-entrainement`, `exercices-orthographe` et `recompenses` sont écrites en fonctions pures (`composerSeance`, `appliquerReponse`, `choisirTrous`, `verifierReponse`, `mettreAJourSerie`, etc.) qui reçoivent la date du jour en paramètre. Les dates sont des dates calendaires locales `AAAA-MM-JJ`, sans heure, pour éviter les pièges de fuseau horaire. Ces fonctions sont testées avec Vitest. Les composants Svelte ne font qu'appeler ces fonctions et le dépôt de données.

### 5. Vérification exacte, normalisation Unicode
La réponse de l'enfant et le mot attendu sont normalisés en NFC avant comparaison stricte, pour qu'un « é » composé et un « é » précomposé soient égaux. L'apostrophe typographique (’) est convertie en apostrophe droite (') à la saisie du parent comme à celle de l'enfant.

### 6. Clavier intégré sans champ de saisie natif
La réponse est affichée dans un élément non éditable (pas d'`<input>`), ce qui garantit que le clavier système ne s'ouvre jamais et qu'aucune autocorrection ne s'applique. Le clavier est un composant de grille en CSS, dimensionné en fonction de la largeur d'écran. Les retours sont visuels (et, plus tard, éventuellement haptiques via `navigator.vibrate`).

### 7. Synthèse vocale : Web Speech API
`speechSynthesis` avec la première voix `fr-FR` disponible (en préférant une voix Google). La liste des voix se charge de façon asynchrone (`voiceschanged`), donc la disponibilité est testée au démarrage et affichée dans l'espace parent. Débit légèrement réduit (environ 0,85) pour la dictée.
- *Alternative :* des fichiers audio pré-générés, impossibles puisque les mots sont saisis par le parent.

### 8. Enregistrement de la voix : MediaRecorder
Format `audio/webm;codecs=opus` (natif sur Chrome Android), arrêt automatique à 5 secondes, lecture via un élément `<audio>` à partir du Blob.

### 9. Photos : sélection de fichier et réduction par canvas
`<input type="file" accept="image/*" capture="environment">` permet sur Android de choisir entre l'appareil photo et la galerie. L'image est décodée avec `createImageBitmap` (orientation EXIF respectée), réduite à 512 pixels sur son plus grand côté dans un canvas, puis stockée en JPEG qualité 0,8 (environ 30 à 60 Ko par photo).

### 10. Sauvegarde : un fichier JSON versionné
Format : `{ "format": "ortograf-sauvegarde", "version": 1, "creeLe": ..., "donnees": { ...tables... } }`, médias encodés en base64. Nom : `ortograf-sauvegarde-AAAA-MM-JJ.json`. L'export passe par un lien de téléchargement sur un Blob. L'import vérifie `format` et `version`, valide la structure, puis remplace toutes les tables dans une seule transaction Dexie : en cas d'erreur, rien n'est modifié. Avec 20 mots par semaine, une photo et un enregistrement par mot, compter de l'ordre de 2 à 3 Mo par mois de listes, ce qui reste raisonnable.
- *Alternative :* une archive ZIP (plus compacte), écartée car elle ajoute une dépendance pour un gain limité.

### 11. Code PIN : empreinte salée
Le PIN est stocké sous forme d'empreinte SHA-256 salée (WebCrypto), jamais en clair. Le blocage de 60 secondes après 5 erreurs est conservé en mémoire et dans `parametres`, pour résister à un rechargement de la page.

### 12. Navigation sans routeur
Un état d'écran global dans un store Svelte (accueil, espace enfant, séance, collection, espace parent et ses sous-écrans). L'application n'a pas besoin d'URL partageables, et le bouton retour d'Android est géré via l'historique (`history.pushState` / `popstate`) pour ne pas fermer l'application par erreur.

### 13. Hébergement : GitHub Pages, déploiement par GitHub Actions
Un workflow construit l'application à chaque push sur la branche principale et publie le dossier `dist`. La configuration Vite fixe le chemin de base du dépôt. Sur un compte GitHub gratuit, Pages exige un dépôt public : le code est alors visible, ce qui ne pose pas de problème puisqu'aucune donnée n'est dans le dépôt.
- *Alternatives :* Cloudflare Pages ou Netlify (équivalents ; ils permettent un dépôt privé avec un compte gratuit).

### 14. Collection : éléments déclarés dans un fichier de données
La collection est décrite dans un fichier de données (identifiant, nom, illustration). La V1 livre un jeu provisoire d'environ 40 éléments en illustrations simples, à remplacer quand le thème sera choisi, sans modifier le code.

## Risques / Compromis

- [Effacement des données par le navigateur] → demande de stockage persistant (`navigator.storage.persist()`, généralement accordé à une PWA installée), avertissement si refusé, date de dernière sauvegarde visible, rappel de sauvegarde dans l'espace parent au-delà de 30 jours.
- [Voix française absente ou indisponible hors ligne] → détection au démarrage, avertissement parent, voix enregistrée du parent en priorité, mots sans audio exclus de la dictée (spec `prononciation-mots`). Recommander au parent d'installer la voix française hors ligne dans les réglages Android.
- [Changement de fuseau ou d'heure système] → dates calendaires locales uniquement ; un retour en arrière de l'horloge ne casse pas les données, au pire une séance de plus ou de moins.
- [Évolution du modèle de données] → migrations Dexie versionnées et numéro de version dans les sauvegardes, avec conversion des anciennes versions à l'import.
- [Taille de la base avec les médias] → réduction des photos, limite de 5 secondes par enregistrement ; volume attendu de quelques dizaines de Mo par an au plus.
- [Code PIN contournable par un adulte] → assumé : la protection vise l'enfant uniquement.

## Plan de déploiement

1. Créer le dépôt GitHub, activer Pages avec GitHub Actions comme source.
2. Pousser sur la branche principale : le workflow construit et publie.
3. Sur le Pixel, ouvrir l'URL dans Chrome, puis « Installer l'application ».
4. Retour arrière : republier un commit antérieur ; les données locales ne sont pas touchées par un changement de version tant que les migrations Dexie sont additives.

## Questions ouvertes

- Thème graphique de la collection et illustrations définitives (sans impact sur les specs ni sur le code, voir décision 14).
- Visuels définitifs des badges et des avatars.
