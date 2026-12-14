/** Logique du code PIN : format, empreinte salée et blocage après erreurs (décision 11 du design). */

export const ESSAIS_MAX = 5;
export const DUREE_BLOCAGE_MS = 60_000;
export const INACTIVITE_MAX_MS = 5 * 60_000;

export interface EtatBlocage {
  echecs: number;
  /** Horodatage (ms) jusqu'auquel la saisie est bloquée. */
  bloqueJusqua?: number;
}

export interface EmpreintePin {
  sel: string;
  empreinte: string;
}

export function pinValide(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

function hex(octets: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(octets)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function calculerEmpreinte(pin: string, sel: string): Promise<string> {
  const donnees = new TextEncoder().encode(`${sel}:${pin}`);
  return hex(await crypto.subtle.digest('SHA-256', donnees));
}

export async function creerEmpreinte(pin: string): Promise<EmpreintePin> {
  const sel = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { sel, empreinte: await calculerEmpreinte(pin, sel) };
}

export async function verifierPin(pin: string, e: EmpreintePin): Promise<boolean> {
  return (await calculerEmpreinte(pin, e.sel)) === e.empreinte;
}

export function estBloque(etat: EtatBlocage, maintenant: number): boolean {
  return etat.bloqueJusqua !== undefined && maintenant < etat.bloqueJusqua;
}

export function secondesRestantes(etat: EtatBlocage, maintenant: number): number {
  if (!estBloque(etat, maintenant)) return 0;
  return Math.ceil((etat.bloqueJusqua! - maintenant) / 1000);
}

export function enregistrerEchec(etat: EtatBlocage, maintenant: number): EtatBlocage {
  const echecs = etat.echecs + 1;
  if (echecs >= ESSAIS_MAX) return { echecs: 0, bloqueJusqua: maintenant + DUREE_BLOCAGE_MS };
  return { echecs };
}

export function etatInitial(): EtatBlocage {
  return { echecs: 0 };
}

/** Multiplication de deux nombres à deux chiffres pour la procédure « code oublié ». */
export function genererMultiplication(hasard: () => number = Math.random): { a: number; b: number } {
  const n = () => 10 + Math.floor(hasard() * 90);
  return { a: n(), b: n() };
}
