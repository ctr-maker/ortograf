import type { DateJour } from './dates';
import { revisionDue } from './progression';
import { exercicePourStade, type ElementSeance, type Mot } from './types';

export const MOTS_PAR_SEANCE = 10;

export interface EntreeComposition {
  /** Tous les mots du profil. */
  mots: Mot[];
  jour: DateJour;
  /** Vrai si le mot peut être prononcé (voix du parent ou synthèse française). */
  audioDisponible: (mot: Mot) => boolean;
}

/** Les mots jamais travaillés passent d'abord, puis ceux travaillés il y a le plus longtemps. */
function parAnciennete(a: Mot, b: Mot): number {
  const da = a.derniereFois ?? '';
  const db = b.derniereFois ?? '';
  if (da !== db) return da < db ? -1 : 1;
  return a.ordre - b.ordre;
}

function element(mot: Mot, revision: boolean, audio: boolean): ElementSeance | null {
  let exercice = exercicePourStade(mot.stade);
  if (exercice === 'dictee' && !audio) {
    // Un mot acquis sans audio n'a pas de révision possible en dictée.
    if (mot.stade === 'acquis') return null;
    // Sans audio, un mot au stade dictée est travaillé en mot à trous.
    exercice = 'trous';
  }
  return { motId: mot.id!, exercice, revision };
}

/** Ajoute des mots à une séance, dans l'ordre donné, sans doublon, jusqu'à 10. */
function remplir(groupes: { mots: Mot[]; revision: boolean }[], audioDisponible: (m: Mot) => boolean): ElementSeance[] {
  const resultat: ElementSeance[] = [];
  const vus = new Set<number>();
  for (const { mots, revision } of groupes) {
    for (const m of mots) {
      if (resultat.length >= MOTS_PAR_SEANCE) return resultat;
      if (vus.has(m.id!)) continue;
      const e = element(m, revision, audioDisponible(m));
      if (!e) continue;
      vus.add(m.id!);
      resultat.push(e);
    }
  }
  return resultat;
}

/**
 * Séance d'une liste : au plus 10 mots de la liste, non acquis et pas encore travaillés ce jour,
 * les jamais travaillés d'abord puis les plus anciens. Liste vide si rien n'est à travailler.
 */
export function composerSeanceListe({ mots, listeId, jour, audioDisponible }: EntreeComposition & { listeId: number }): ElementSeance[] {
  const aTravailler = mots
    .filter((m) => m.listeId === listeId && m.stade !== 'acquis' && m.derniereFois !== jour)
    .sort(parAnciennete);
  return remplir([{ mots: aTravailler, revision: false }], audioDisponible);
}

/** Mélange de Fisher-Yates ; `hasard` renvoie un nombre dans [0, 1[. */
export function melanger<T>(valeurs: readonly T[], hasard: () => number): T[] {
  const r = [...valeurs];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/**
 * Séance « Au hasard » : au plus 10 mots de toutes les listes, masquées comprises, pas encore
 * travaillés ce jour. D'abord les révisions dues (les plus en retard d'abord), puis des mots non
 * acquis tirés au sort, puis des mots acquis tirés au sort pour compléter.
 */
export function composerSeanceHasard({ mots, jour, audioDisponible, hasard }: EntreeComposition & { hasard: () => number }): ElementSeance[] {
  const libres = mots.filter((m) => m.derniereFois !== jour);
  const dues = libres
    .filter((m) => revisionDue(m, jour))
    .sort((a, b) => ((a.prochaineRevision ?? '') < (b.prochaineRevision ?? '') ? -1 : (a.prochaineRevision ?? '') > (b.prochaineRevision ?? '') ? 1 : a.ordre - b.ordre));
  const nonAcquis = libres.filter((m) => m.stade !== 'acquis');
  const acquis = libres.filter((m) => m.stade === 'acquis' && !revisionDue(m, jour));
  return remplir(
    [
      { mots: dues, revision: true },
      { mots: melanger(nonAcquis, hasard), revision: false },
      { mots: melanger(acquis, hasard), revision: true },
    ],
    audioDisponible,
  );
}

/** Vrai si la liste a des mots et qu'ils sont tous acquis. */
export function listeEntierementAcquise(mots: Mot[], listeId?: number): boolean {
  if (listeId === undefined) return false;
  const liste = mots.filter((m) => m.listeId === listeId);
  return liste.length > 0 && liste.every((m) => m.stade === 'acquis');
}

/** Vrai si au moins une liste du profil, masquée ou non, a des mots et qu'ils sont tous acquis. */
export function uneListeAcquise(mots: Mot[]): boolean {
  const listes = new Set(mots.map((m) => m.listeId));
  return [...listes].some((id) => listeEntierementAcquise(mots, id));
}

/** Dictée « pour le plaisir » de toute une liste (mots sans audio en mot à trous). */
export function composerSeancePlaisir(mots: Mot[], listeId: number, audioDisponible: (mot: Mot) => boolean): ElementSeance[] {
  return mots
    .filter((m) => m.listeId === listeId)
    .sort((a, b) => a.ordre - b.ordre)
    .map((m) => ({ motId: m.id!, exercice: audioDisponible(m) ? 'dictee' : 'trous', revision: false }));
}
