# Spec Delta

## MODIFIED Requirements

### Requirement: Disposition des touches
Le clavier SHALL présenter les 26 lettres minuscules en disposition AZERTY, une rangée d'accents toujours visible (é, è, ê, à, ù, ç, î, ô), une touche donnant accès à â, û, ë et ï, une apostrophe, un trait d'union, une barre d'espace large, une touche d'effacement et une touche de validation.

#### Scenario: Accent courant
- **WHEN** l'enfant doit écrire « élève »
- **THEN** il trouve é et è sur la rangée d'accents sans autre manipulation

#### Scenario: Accent rare
- **WHEN** l'enfant doit écrire « maïs »
- **THEN** il obtient ï en touchant la touche des accents supplémentaires

#### Scenario: Groupe de mots
- **WHEN** l'enfant doit écrire « pomme de terre »
- **THEN** il sépare les mots en touchant la barre d'espace
