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

/**
 * Élément de séance pour un mot, avec l'exercice de son stade. Sans audio, un mot au stade dictée
 * est travaillé en mot à trous ; un mot acquis aussi si `acquisSansAudio` vaut 'trous', sinon il est écarté.
 */
function element(mot: Mot, revision: boolean, audio: boolean, acquisSansAudio: 'trous' | 'ecarte' = 'ecarte'): ElementSeance | null {
  let exercice = exercicePourStade(mot.stade);
  if (exercice === 'dictee' && !audio) {
    if (mot.stade === 'acquis' && acquisSansAudio === 'ecarte') return null;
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
 * Séance d'une liste : tous les mots de la liste, une fois chacun, dans un ordre mélangé, quels que
 * soient leur stade et le moment où ils ont été travaillés (décision 3). Un mot acquis sans audio
 * est proposé en mot à trous pour que la liste soit complète.
 */
export function composerSeanceListe({
  mots,
  listeId,
  audioDisponible,
  hasard,
}: Omit<EntreeComposition, 'jour'> & { listeId: number; hasard: () => number }): ElementSeance[] {
  const liste = mots.filter((m) => m.listeId === listeId).sort((a, b) => a.ordre - b.ordre);
  return melanger(liste, hasard).map((m) => element(m, m.stade === 'acquis', audioDisponible(m), 'trous')!);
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

