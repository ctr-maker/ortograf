/**
 * Collection à débloquer (décision 14) : jeu provisoire de 40 éléments en illustrations simples.
 * Pour changer de thème, remplacer ce fichier sans toucher au code.
 */
export interface ElementCollection {
  id: string;
  nom: string;
  illustration: string;
}

export const COLLECTION: ElementCollection[] = [
  ['renard', 'Renard', '🦊'], ['chouette', 'Chouette', '🦉'], ['herisson', 'Hérisson', '🦔'], ['ecureuil', 'Écureuil', '🐿️'],
  ['lapin', 'Lapin', '🐰'], ['cerf', 'Cerf', '🦌'], ['ours', 'Ours', '🐻'], ['loup', 'Loup', '🐺'],
  ['grenouille', 'Grenouille', '🐸'], ['tortue', 'Tortue', '🐢'], ['escargot', 'Escargot', '🐌'], ['papillon', 'Papillon', '🦋'],
  ['abeille', 'Abeille', '🐝'], ['coccinelle', 'Coccinelle', '🐞'], ['canard', 'Canard', '🦆'], ['cygne', 'Cygne', '🦢'],
  ['paon', 'Paon', '🦚'], ['perroquet', 'Perroquet', '🦜'], ['flamant', 'Flamant', '🦩'], ['pingouin', 'Manchot', '🐧'],
  ['baleine', 'Baleine', '🐳'], ['dauphin', 'Dauphin', '🐬'], ['poulpe', 'Poulpe', '🐙'], ['crabe', 'Crabe', '🦀'],
  ['poisson', 'Poisson-clown', '🐠'], ['requin', 'Requin', '🦈'], ['lion', 'Lion', '🦁'], ['tigre', 'Tigre', '🐯'],
  ['elephant', 'Éléphant', '🐘'], ['girafe', 'Girafe', '🦒'], ['zebre', 'Zèbre', '🦓'], ['singe', 'Singe', '🐵'],
  ['panda', 'Panda', '🐼'], ['koala', 'Koala', '🐨'], ['kangourou', 'Kangourou', '🦘'], ['chameau', 'Chameau', '🐫'],
  ['dragon', 'Dragon', '🐉'], ['licorne', 'Licorne', '🦄'], ['dinosaure', 'Dinosaure', '🦕'], ['tyrannosaure', 'Tyrannosaure', '🦖'],
].map(([id, nom, illustration]) => ({ id, nom, illustration }));

export const IDS_COLLECTION = COLLECTION.map((e) => e.id);

export function elementCollection(id: string | undefined): ElementCollection | undefined {
  return COLLECTION.find((e) => e.id === id);
}
