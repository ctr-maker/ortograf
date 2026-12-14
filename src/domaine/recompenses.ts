import { ajouterJours, ecartJours, estWeekEnd, type DateJour } from './dates';
import type { Mot, Recompenses, Seance } from './types';

export const ETOILES_PREMIER_COUP = 2;
export const ETOILES_RECOPIE = 1;

export interface Badge {
  id: string;
  nom: string;
  emoji: string;
}

export const BADGES: Badge[] = [
  { id: 'premiere-seance', nom: 'Première séance terminée', emoji: '🎉' },
  { id: 'serie-5', nom: 'Série de 5 jours', emoji: '🔥' },
  { id: 'serie-10', nom: 'Série de 10 jours', emoji: '🚀' },
  { id: 'premiere-liste-acquise', nom: 'Première liste acquise', emoji: '🏆' },
  { id: 'etoiles-100', nom: '100 étoiles', emoji: '🌟' },
];

export function ajouterEtoiles(r: Recompenses, n: number): Recompenses {
  return { ...r, etoiles: r.etoiles + n };
}

/** Vrai si aucun jour de semaine (lundi à vendredi) n'est passé sans séance entre `derniere` et `jour` (exclus). */
function serieIntacte(derniere: DateJour, jour: DateJour): boolean {
  const ecart = ecartJours(derniere, jour);
  for (let k = 1; k < ecart; k++) {
    if (!estWeekEnd(ajouterJours(derniere, k))) return false;
  }
  return true;
}

/** Série à afficher le jour `jour` : 0 si un jour de semaine s'est terminé sans séance terminée. */
export function serieCourante(r: Recompenses, jour: DateJour): number {
  if (!r.derniereSeanceTerminee) return 0;
  return serieIntacte(r.derniereSeanceTerminee, jour) ? r.serie : 0;
}

/** Met à jour la série quand la séance du jour `jour` est terminée. */
export function mettreAJourSerie(r: Recompenses, jour: DateJour): Recompenses {
  if (r.derniereSeanceTerminee === jour) return r;
  const serie = r.derniereSeanceTerminee && serieIntacte(r.derniereSeanceTerminee, jour) ? r.serie + 1 : 1;
  return { ...r, serie, derniereSeanceTerminee: jour };
}

export interface ContexteBadges {
  /** Vrai si au moins une liste du profil est entièrement acquise. */
  uneListeAcquise: boolean;
}

/** Renvoie les récompenses avec les nouveaux badges mérités, et la liste de ces nouveaux badges. */
export function attribuerBadges(r: Recompenses, ctx: ContexteBadges): { recompenses: Recompenses; nouveaux: Badge[] } {
  const merites: Record<string, boolean> = {
    'premiere-seance': r.derniereSeanceTerminee !== undefined,
    'serie-5': r.serie >= 5,
    'serie-10': r.serie >= 10,
    'premiere-liste-acquise': ctx.uneListeAcquise,
    'etoiles-100': r.etoiles >= 100,
  };
  const nouveaux = BADGES.filter((b) => merites[b.id] && !r.badges.includes(b.id));
  if (nouveaux.length === 0) return { recompenses: r, nouveaux };
  return { recompenses: { ...r, badges: [...r.badges, ...nouveaux.map((b) => b.id)] }, nouveaux };
}

/**
 * Vrai si la séance rend la liste réussie : c'est une séance de cette liste, terminée sans faute,
 * dont chaque élément a été répondu, et qui comprend chaque mot actuel de la liste.
 */
export function listeReussieParSeance(
  seance: Pick<Seance, 'source' | 'elements' | 'etat' | 'fautes' | 'repondus'>,
  listeId: number,
  motsDeLaListe: readonly Pick<Mot, 'id'>[],
): boolean {
  if (seance.source.type !== 'liste' || seance.source.listeId !== listeId) return false;
  if (seance.etat !== 'terminee' || seance.fautes !== 0) return false;
  if (seance.repondus !== seance.elements.length || motsDeLaListe.length === 0) return false;
  const vus = new Set(seance.elements.map((e) => e.motId));
  return motsDeLaListe.every((m) => vus.has(m.id!));
}

/** Débloque le prochain élément de la collection non encore obtenu, s'il en reste. */
export function debloquerElement(r: Recompenses, catalogue: readonly string[]): { recompenses: Recompenses; element?: string } {
  const element = catalogue.find((id) => !r.collection.includes(id));
  if (!element) return { recompenses: r };
  return { recompenses: { ...r, collection: [...r.collection, element] }, element };
}
