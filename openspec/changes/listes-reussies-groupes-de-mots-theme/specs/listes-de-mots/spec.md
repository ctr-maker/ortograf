# Spec Delta

## MODIFIED Requirements

### Requirement: Saisie d'un mot
Chaque mot SHALL contenir entre 1 et 60 caractères, composés uniquement de lettres minuscules (accents compris), d'apostrophes, de traits d'union et d'espaces séparant les mots d'un groupe de mots, comme « pomme de terre ». Les majuscules saisies SHALL être converties en minuscules, les espaces au début et à la fin SHALL être retirés, et plusieurs espaces consécutifs SHALL être réduits à un seul. Une liste SHALL contenir au moins 1 mot pour être proposée à l'enfant, sans limite du nombre de mots, et sans doublon.

#### Scenario: Mot valide
- **WHEN** le parent saisit « aujourd'hui »
- **THEN** le mot est ajouté à la liste

#### Scenario: Groupe de mots
- **WHEN** le parent saisit « pomme de terre »
- **THEN** « pomme de terre » est ajouté à la liste

#### Scenario: Espaces en trop
- **WHEN** le parent saisit « il  fait beau  » avec deux espaces au milieu et un espace à la fin
- **THEN** « il fait beau » est ajouté à la liste

#### Scenario: Majuscule
- **WHEN** le parent saisit « Oiseau »
- **THEN** le mot « oiseau » est ajouté à la liste

#### Scenario: Caractère interdit
- **WHEN** le parent saisit un mot contenant un chiffre ou un signe de ponctuation, comme « il fait beau. »
- **THEN** le mot est refusé avec un message qui indique le caractère en cause

#### Scenario: Trop long
- **WHEN** le parent saisit un groupe de mots de 61 caractères
- **THEN** il est refusé avec un message qui indique la longueur maximale

#### Scenario: Doublon
- **WHEN** le parent saisit un mot déjà présent dans la liste
- **THEN** le mot n'est pas ajouté une deuxième fois

#### Scenario: Longue liste
- **WHEN** le parent ajoute un 35e mot à une liste
- **THEN** le mot est ajouté

### Requirement: Ajout de mots par collage
Le parent SHALL pouvoir coller un texte contenant plusieurs mots ou groupes de mots séparés par des virgules, des points-virgules ou des retours à la ligne. Les espaces autour de chaque mot SHALL être ignorés, les espaces à l'intérieur d'un groupe de mots conservés, et les majuscules converties en minuscules. Avant tout ajout, un aperçu SHALL présenter les mots acceptés, les mots refusés avec leur raison et les mots déjà présents dans la liste. Seuls les mots acceptés SHALL être ajoutés, après confirmation.

#### Scenario: Liste collée
- **WHEN** le parent colle « Oiseau, beaucoup ; aujourd'hui » dans la liste « Liste 4 »
- **THEN** l'aperçu propose « oiseau », « beaucoup » et « aujourd'hui », et les trois mots sont ajoutés après confirmation

#### Scenario: Groupe de mots dans le collage
- **WHEN** le texte collé est « chat, pomme de terre, il fait beau »
- **THEN** l'aperçu propose « chat », « pomme de terre » et « il fait beau »

#### Scenario: Mot refusé dans le collage
- **WHEN** le texte collé contient « liste2 » parmi d'autres mots valides
- **THEN** l'aperçu signale que « liste2 » contient le chiffre « 2 », et seuls les autres mots sont ajoutés après confirmation

#### Scenario: Mot déjà présent
- **WHEN** le texte collé contient « verre » alors que « verre » est déjà dans la liste, ou deux fois le même mot
- **THEN** l'aperçu le signale comme déjà présent et le mot n'est ajouté qu'une fois au plus

#### Scenario: Séparateurs vides
- **WHEN** le texte collé contient des virgules successives ou des lignes vides
- **THEN** les morceaux vides sont ignorés sans message d'erreur

#### Scenario: Annulation
- **WHEN** le parent ferme l'aperçu sans confirmer
- **THEN** aucun mot n'est ajouté
