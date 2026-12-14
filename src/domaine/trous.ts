import { normaliser } from './verification';

/** Nombre de lettres masquées selon la longueur du mot (spec exercices-orthographe). */
export function nombreDeTrous(nbLettres: number): number {
  if (nbLettres <= 4) return 1;
  if (nbLettres <= 7) return 2;
  return 3;
}

/** Seules les lettres sont masquables : jamais une apostrophe, un trait d'union ou un espace. */
function estLettre(c: string): boolean {
  return c !== "'" && c !== '-' && c !== ' ';
}

/**
 * Choisit les positions à masquer, triées dans l'ordre du mot.
 * Les lettres déjà ratées sont masquées en priorité, le reste est tiré au hasard.
 */
export function choisirTrous(
  mot: string,
  lettresRatees: readonly number[] = [],
  hasard: () => number = Math.random,
): number[] {
  const lettres = [...normaliser(mot)];
  const candidates = lettres.map((c, i) => (estLettre(c) ? i : -1)).filter((i) => i >= 0);
  const voulu = Math.min(nombreDeTrous(candidates.length), candidates.length);

  const choisies: number[] = [];
  for (const p of lettresRatees) {
    if (choisies.length >= voulu) break;
    if (candidates.includes(p) && !choisies.includes(p)) choisies.push(p);
  }
  const restantes = candidates.filter((p) => !choisies.includes(p));
  while (choisies.length < voulu && restantes.length > 0) {
    const k = Math.floor(hasard() * restantes.length);
    choisies.push(restantes.splice(k, 1)[0]);
  }
  return choisies.sort((x, y) => x - y);
}
