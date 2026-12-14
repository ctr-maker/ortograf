# planification-entrainement Specification

## Purpose

Composer chaque jour une séance courte qui fait passer chaque mot de la découverte à la dictée, et qui ramène en révision les mots ratés ou anciens, pour que l'enfant soit prêt le jour de la dictée en classe.

## Requirements

### Requirement: Stades d'apprentissage d'un mot
Chaque mot d'un profil SHALL avoir un stade parmi : découverte, trous, dictée, acquis. Un nouveau mot SHALL commencer au stade découverte. Le stade détermine l'exercice proposé : copie flash en découverte, mot à trous en trous, dictée en dictée et en acquis.

#### Scenario: Nouveau mot
- **WHEN** le parent ajoute « oiseau » à la liste
- **THEN** le mot est au stade découverte et sera proposé en copie flash

### Requirement: Progression d'un stade au suivant
Une bonne réponse du premier coup SHALL faire passer le mot au stade suivant. Au stade dictée, le mot SHALL devenir acquis après deux bonnes réponses du premier coup obtenues deux jours différents. Un mot ne SHALL progresser que d'un stade par jour.

#### Scenario: Réussite en copie flash
- **WHEN** l'enfant réussit du premier coup la copie flash de « oiseau » lundi
- **THEN** le mot passe au stade trous et sera proposé en mot à trous au plus tôt mardi

#### Scenario: Passage à acquis
- **WHEN** l'enfant réussit la dictée de « oiseau » mercredi puis jeudi
- **THEN** le mot devient acquis

### Requirement: Recul après une erreur
Une réponse incorrecte SHALL faire reculer le mot d'un stade, sans descendre sous le stade découverte, et SHALL annuler les réussites en dictée déjà comptées pour ce mot.

#### Scenario: Erreur en dictée
- **WHEN** l'enfant se trompe en dictée sur « beaucoup »
- **THEN** le mot revient au stade trous

#### Scenario: Erreur en découverte
- **WHEN** l'enfant se trompe en copie flash sur un mot au stade découverte
- **THEN** le mot reste au stade découverte

### Requirement: Composition de la séance du jour
La séance du jour SHALL contenir au plus 10 mots : d'abord les mots de la liste active non acquis qui n'ont pas encore été travaillés ce jour, puis les mots en révision. Un mot SHALL apparaître au plus une fois par séance.

#### Scenario: Liste de 12 mots
- **WHEN** la liste active contient 12 mots non acquis
- **THEN** la séance du jour en propose 10, et les 2 autres passent en priorité le lendemain

#### Scenario: Tout est acquis
- **WHEN** tous les mots de la liste active sont acquis et qu'aucune révision n'est due
- **THEN** l'espace enfant indique que la séance du jour est terminée et propose une dictée de toute la liste pour le plaisir

### Requirement: Révision des mots des semaines précédentes
Quand une liste est archivée, ses mots non acquis SHALL rester en révision. Un mot acquis SHALL revenir en révision en dictée 7 jours après être devenu acquis, puis 21 jours après la révision suivante réussie. Une erreur en révision SHALL remettre le mot au stade trous.

#### Scenario: Mot non acquis en fin de semaine
- **WHEN** le parent crée la liste de la semaine suivante alors que « toujours » n'était pas acquis
- **THEN** « toujours » continue d'apparaître dans les séances jusqu'à être acquis

#### Scenario: Révision espacée
- **WHEN** « oiseau » est devenu acquis il y a 7 jours
- **THEN** il est proposé en dictée dans la séance du jour

### Requirement: Suivi de progression pour le parent
Dans l'espace parent, l'application SHALL afficher pour chaque profil : le stade de chaque mot de la liste active, le nombre d'erreurs par mot, les mots en révision, la date de la dernière séance et la série de jours en cours.

#### Scenario: Consultation
- **WHEN** le parent ouvre le suivi d'un profil
- **THEN** il voit chaque mot de la liste active avec son stade et son nombre d'erreurs, puis la liste des mots en révision

### Requirement: Séance interrompue
Si l'enfant quitte une séance en cours, les réponses déjà données SHALL être conservées et la séance SHALL reprendre au mot suivant lors du retour le même jour.

#### Scenario: Reprise
- **WHEN** l'enfant quitte la séance après 4 mots et revient le même jour
- **THEN** la séance reprend au cinquième mot
