/**
 * Dates calendaires locales au format AAAA-MM-JJ, sans heure (décision 4 du design).
 */
export type DateJour = string;

function deux(n: number): string {
  return String(n).padStart(2, '0');
}

export function versDateJour(d: Date): DateJour {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

export function aujourdhui(): DateJour {
  return versDateJour(new Date());
}

function versDate(j: DateJour): Date {
  const [a, m, d] = j.split('-').map(Number);
  return new Date(a, m - 1, d, 12, 0, 0);
}

export function ajouterJours(j: DateJour, n: number): DateJour {
  const d = versDate(j);
  d.setDate(d.getDate() + n);
  return versDateJour(d);
}

/** Nombre de jours de `a` à `b` (positif si b est après a). */
export function ecartJours(a: DateJour, b: DateJour): number {
  return Math.round((versDate(b).getTime() - versDate(a).getTime()) / 86_400_000);
}

/** 0 = dimanche … 6 = samedi. */
export function jourDeLaSemaine(j: DateJour): number {
  return versDate(j).getDay();
}

export function estWeekEnd(j: DateJour): boolean {
  const n = jourDeLaSemaine(j);
  return n === 0 || n === 6;
}

/** Lundi de la semaine contenant `j`. */
export function debutDeSemaine(j: DateJour): DateJour {
  const n = jourDeLaSemaine(j);
  return ajouterJours(j, n === 0 ? -6 : 1 - n);
}

export function formaterDate(j: DateJour): string {
  return versDate(j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}
