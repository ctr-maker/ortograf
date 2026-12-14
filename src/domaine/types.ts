import type { DateJour } from './dates';

export type Stade = 'decouverte' | 'trous' | 'dictee' | 'acquis';
export type Exercice = 'flash' | 'trous' | 'dictee';

export interface Profil {
  id?: number;
  prenom: string;
  age: number;
  avatar: string;
  creeLe: DateJour;
}

export interface Liste {
  id?: number;
  profilId: number;
  debutSemaine: DateJour;
  statut: 'active' | 'archivee';
}

export interface Mot {
  id?: number;
  profilId: number;
  listeId: number;
  /** Position du mot dans sa liste, pour l'affichage. */
  ordre: number;
  texte: string;
  phrase?: string;
  photoId?: number;
  voixId?: number;
  stade: Stade;
  /** Dates des dictées réussies du premier coup au stade dictée. */
  reussitesDictee: DateJour[];
  erreurs: number;
  /** Positions (dans `texte`) des lettres que l'enfant a déjà ratées. */
  lettresRatees: number[];
  /** Dernier jour où le mot a changé de stade vers le haut. */
  dernierProgres?: DateJour;
  /** Dernier jour où le mot a été travaillé dans une séance. */
  derniereFois?: DateJour;
  acquisLe?: DateJour;
  /** Date de la prochaine révision d'un mot acquis. */
  prochaineRevision?: DateJour;
  /** Nombre de révisions espacées déjà réussies depuis l'acquisition. */
  revisionsReussies?: number;
}

export interface Media {
  id?: number;
  profilId: number;
  type: 'photo' | 'voix';
  blob: Blob;
}

export interface ElementSeance {
  motId: number;
  exercice: Exercice;
  revision: boolean;
}

export interface Seance {
  id?: number;
  profilId: number;
  date: DateJour;
  elements: ElementSeance[];
  /** Nombre d'éléments déjà répondus. */
  position: number;
  terminee: boolean;
}

export interface Recompenses {
  profilId: number;
  etoiles: number;
  serie: number;
  derniereSeanceTerminee?: DateJour;
  badges: string[];
  collection: string[];
}

export interface Parametre {
  cle: string;
  valeur: unknown;
}

export function recompensesInitiales(profilId: number): Recompenses {
  return { profilId, etoiles: 0, serie: 0, badges: [], collection: [] };
}

export function nouveauMot(profilId: number, listeId: number, texte: string, ordre: number): Mot {
  return {
    profilId,
    listeId,
    ordre,
    texte,
    stade: 'decouverte',
    reussitesDictee: [],
    erreurs: 0,
    lettresRatees: [],
  };
}

export function exercicePourStade(stade: Stade): Exercice {
  switch (stade) {
    case 'decouverte':
      return 'flash';
    case 'trous':
      return 'trous';
    default:
      return 'dictee';
  }
}
