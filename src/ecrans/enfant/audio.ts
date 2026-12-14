import type { Mot } from '../../domaine/types';

/** Un mot peut être dicté s'il a un enregistrement du parent ou si une voix française de synthèse existe. */
export function audioDisponible(mot: Mot, voixFr: boolean): boolean {
  return mot.voixId !== undefined || voixFr;
}
