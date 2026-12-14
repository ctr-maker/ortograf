import { ajouterJours, type DateJour } from './dates';
import type { Exercice, Mot, Stade } from './types';

const ORDRE: Stade[] = ['decouverte', 'trous', 'dictee', 'acquis'];

/** Délai avant la première révision d'un mot acquis, puis avant la suivante. */
export const DELAIS_REVISION = [7, 21] as const;

export interface Reponse {
  /** Bonne réponse du premier coup. */
  correcte: boolean;
  exercice: Exercice;
  /** Positions des lettres ratées en cas d'erreur. */
  positionsRatees?: number[];
}

export function estEnRevisionEspacee(mot: Mot): boolean {
  return mot.stade === 'acquis';
}

export function revisionDue(mot: Mot, jour: DateJour): boolean {
  return mot.stade === 'acquis' && mot.prochaineRevision !== undefined && mot.prochaineRevision <= jour;
}

function stadePrecedent(stade: Stade): Stade {
  const i = ORDRE.indexOf(stade);
  return ORDRE[Math.max(0, i - 1)];
}

function devenirAcquis(mot: Mot, jour: DateJour): Mot {
  return {
    ...mot,
    stade: 'acquis',
    acquisLe: jour,
    dernierProgres: jour,
    prochaineRevision: ajouterJours(jour, DELAIS_REVISION[0]),
    revisionsReussies: 0,
  };
}

/**
 * Applique une réponse donnée lors de la séance du jour et renvoie le mot mis à jour
 * (spec planification-entrainement : progression, recul, révisions).
 */
export function appliquerReponse(mot: Mot, reponse: Reponse, jour: DateJour): Mot {
  const base: Mot = { ...mot, derniereFois: jour };

  if (!reponse.correcte) {
    const ratees = new Set([...mot.lettresRatees, ...(reponse.positionsRatees ?? [])]);
    // Une erreur en révision d'un mot acquis le ramène au stade trous.
    const stade: Stade = mot.stade === 'acquis' ? 'trous' : stadePrecedent(mot.stade);
    return {
      ...base,
      stade,
      erreurs: mot.erreurs + 1,
      reussitesDictee: [],
      lettresRatees: [...ratees].sort((a, b) => a - b),
      acquisLe: undefined,
      prochaineRevision: undefined,
      revisionsReussies: undefined,
    };
  }

  // Révision espacée réussie d'un mot acquis.
  if (mot.stade === 'acquis') {
    if (!revisionDue(mot, jour)) return base;
    const faites = (mot.revisionsReussies ?? 0) + 1;
    const delai = DELAIS_REVISION[faites];
    return {
      ...base,
      revisionsReussies: faites,
      // Après la révision à J+21 réussie, le mot n'est plus reproposé.
      prochaineRevision: delai === undefined ? undefined : ajouterJours(jour, delai),
    };
  }

  // Un mot ne progresse que d'un stade par jour.
  if (mot.dernierProgres === jour) return base;

  if (mot.stade === 'dictee') {
    // Seule une vraie dictée compte pour l'acquisition (pas un mot à trous de repli sans audio).
    if (reponse.exercice !== 'dictee') return base;
    const reussites = mot.reussitesDictee.includes(jour) ? mot.reussitesDictee : [...mot.reussitesDictee, jour];
    if (reussites.length >= 2) return devenirAcquis({ ...base, reussitesDictee: reussites }, jour);
    return { ...base, reussitesDictee: reussites };
  }

  const suivant = mot.stade === 'decouverte' ? 'trous' : 'dictee';
  return { ...base, stade: suivant, dernierProgres: jour };
}

/** Remet à zéro la progression d'un mot dont l'orthographe a été corrigée par le parent. */
export function reinitialiserProgression(mot: Mot, nouveauTexte: string): Mot {
  return {
    ...mot,
    texte: nouveauTexte,
    stade: 'decouverte',
    reussitesDictee: [],
    erreurs: 0,
    lettresRatees: [],
    dernierProgres: undefined,
    derniereFois: undefined,
    acquisLe: undefined,
    prochaineRevision: undefined,
    revisionsReussies: undefined,
  };
}
