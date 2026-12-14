import type { DateJour } from './dates';
import { revisionDue } from './progression';
import { exercicePourStade, type ElementSeance, type Mot } from './types';

export const MOTS_PAR_SEANCE = 10;

export interface EntreeComposition {
  /** Tous les mots du profil. */
  mots: Mot[];
  /** Identifiant de la liste active du profil, s'il y en a une. */
  listeActiveId?: number;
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

/**
 * Compose la séance du jour : au plus 10 mots, d'abord ceux de la liste active non acquis
 * et non travaillés ce jour, puis les révisions. Liste vide si rien n'est à travailler.
 */
export function composerSeance({ mots, listeActiveId, jour, audioDisponible }: EntreeComposition): ElementSeance[] {
  const pasEncoreCeJour = (m: Mot) => m.derniereFois !== jour;

  const actifs = mots
    .filter((m) => m.listeId === listeActiveId && m.stade !== 'acquis' && pasEncoreCeJour(m))
    .sort(parAnciennete);

  const revisions = mots
    .filter(
      (m) =>
        pasEncoreCeJour(m) &&
        ((m.listeId !== listeActiveId && m.stade !== 'acquis') || revisionDue(m, jour)),
    )
    .sort(parAnciennete);

  const resultat: ElementSeance[] = [];
  const vus = new Set<number>();
  const ajouter = (m: Mot, revision: boolean) => {
    if (resultat.length >= MOTS_PAR_SEANCE || vus.has(m.id!)) return;
    const e = element(m, revision, audioDisponible(m));
    if (!e) return;
    vus.add(m.id!);
    resultat.push(e);
  };
  actifs.forEach((m) => ajouter(m, false));
  revisions.forEach((m) => ajouter(m, true));
  return resultat;
}

/** Vrai si la liste active existe, n'est pas vide et que tous ses mots sont acquis. */
export function listeEntierementAcquise(mots: Mot[], listeActiveId?: number): boolean {
  if (listeActiveId === undefined) return false;
  const liste = mots.filter((m) => m.listeId === listeActiveId);
  return liste.length > 0 && liste.every((m) => m.stade === 'acquis');
}

/** Dictée « pour le plaisir » de toute la liste active (mots sans audio en mot à trous). */
export function composerSeancePlaisir(
  mots: Mot[],
  listeActiveId: number | undefined,
  audioDisponible: (mot: Mot) => boolean,
): ElementSeance[] {
  return mots
    .filter((m) => m.listeId === listeActiveId)
    .sort((a, b) => a.ordre - b.ordre)
    .map((m) => ({ motId: m.id!, exercice: audioDisponible(m) ? 'dictee' : 'trous', revision: false }));
}
