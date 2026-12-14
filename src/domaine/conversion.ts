/**
 * Conversion des données de la V1 (listes de la semaine, séance du jour unique) vers le modèle
 * des listes nommées. Utilisée par la migration de la base et par l'import d'une sauvegarde v1
 * (décisions 7 et 8 du design `listes-nommees-choix-seance`).
 */
import type { DateJour } from './dates';
import type { Liste, Seance } from './types';

/** Liste telle qu'elle était enregistrée en V1. */
export interface ListeV1 {
  id?: number;
  profilId: number;
  debutSemaine: DateJour;
  statut: 'active' | 'archivee';
}

/** Séance telle qu'elle était enregistrée en V1. */
export interface SeanceV1 {
  id?: number;
  profilId: number;
  date: DateJour;
  elements: Seance['elements'];
  position: number;
  terminee: boolean;
}

const MOIS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

/** « 2026-12-14 » → « 14 décembre 2026 », sans dépendre des données de langue du navigateur. */
export function dateEnToutesLettres(j: DateJour): string {
  const [a, m, d] = j.split('-').map(Number);
  return `${d} ${MOIS[m - 1]} ${a}`;
}

export function convertirListeV1(l: ListeV1): Liste {
  const liste: Liste = {
    profilId: l.profilId,
    nom: `Semaine du ${dateEnToutesLettres(l.debutSemaine)}`,
    masquee: false,
    creeLe: l.debutSemaine,
  };
  if (l.id !== undefined) liste.id = l.id;
  return liste;
}

/**
 * Rend les noms uniques par profil (sans tenir compte des majuscules) en ajoutant « (2) », « (3) »…
 * aux suivants. L'ordre du tableau décide quelle liste garde le nom d'origine.
 */
export function dedoublonnerNoms(listes: Liste[]): Liste[] {
  const pris = new Map<number, Set<string>>();
  return listes.map((l) => {
    const noms = pris.get(l.profilId) ?? new Set<string>();
    pris.set(l.profilId, noms);
    let nom = l.nom;
    for (let n = 2; noms.has(nom.toLocaleLowerCase('fr')); n++) nom = `${l.nom} (${n})`;
    noms.add(nom.toLocaleLowerCase('fr'));
    return nom === l.nom ? l : { ...l, nom };
  });
}

/**
 * Une séance V1 terminée reste terminée. Une séance V1 inachevée est abandonnée : elle mélangeait
 * plusieurs listes et ne correspond à aucun choix possible dans le nouveau modèle.
 */
export function convertirSeanceV1(s: SeanceV1): Seance {
  const seance: Seance = {
    profilId: s.profilId,
    date: s.date,
    source: { type: 'hasard' },
    elements: s.elements,
    position: s.position,
    fautes: 0,
    repondus: s.position,
    etat: s.terminee ? 'terminee' : 'abandonnee',
  };
  if (s.id !== undefined) seance.id = s.id;
  return seance;
}

/** Convertit toutes les listes V1, triées par identifiant pour que la plus ancienne garde le nom. */
export function convertirListesV1(listes: ListeV1[]): Liste[] {
  const triees = [...listes].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  return dedoublonnerNoms(triees.map(convertirListeV1));
}
