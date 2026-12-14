import { normaliser } from './verification';

export const MOTS_MAX_PAR_LISTE = 20;
export const LONGUEUR_MAX_MOT = 30;
export const LONGUEUR_MAX_PHRASE = 120;

/**
 * Lettres que l'enfant peut taper sur le clavier intégré : a–z, la rangée d'accents,
 * les accents supplémentaires, et œ (cœur, sœur…).
 */
export const LETTRES_AUTORISEES = new Set([
  ...'abcdefghijklmnopqrstuvwxyz',
  ...'éèêàùçîô',
  ...'âûëïœ',
  "'",
  '-',
]);

export type Resultat = { ok: true; valeur: string } | { ok: false; message: string };

function decrireCaractere(c: string): string {
  if (c === ' ') return 'un espace';
  if (/\d/.test(c)) return `le chiffre « ${c} »`;
  if (c !== c.toLowerCase()) return `la majuscule « ${c} »`;
  return `le caractère « ${c} »`;
}

/** Valide un mot saisi par le parent (spec listes-de-mots). */
export function validerMot(saisie: string, motsExistants: readonly string[] = []): Resultat {
  const mot = normaliser(saisie);
  if (mot.length === 0) return { ok: false, message: 'Saisissez un mot.' };
  for (const c of mot) {
    if (!LETTRES_AUTORISEES.has(c)) {
      return {
        ok: false,
        message: `Le mot contient ${decrireCaractere(c)}. Seules les lettres minuscules (accents compris), l'apostrophe et le trait d'union sont acceptés.`,
      };
    }
  }
  if ([...mot].length > LONGUEUR_MAX_MOT) {
    return { ok: false, message: `Un mot fait au plus ${LONGUEUR_MAX_MOT} caractères.` };
  }
  if (motsExistants.map(normaliser).includes(mot)) {
    return { ok: false, message: `« ${mot} » est déjà dans la liste.` };
  }
  if (motsExistants.length >= MOTS_MAX_PAR_LISTE) {
    return { ok: false, message: `Une liste contient au plus ${MOTS_MAX_PAR_LISTE} mots.` };
  }
  return { ok: true, valeur: mot };
}

/** Valide une phrase de contexte facultative. Une saisie vide est acceptée (pas de phrase). */
export function validerPhrase(saisie: string, mot: string): Resultat {
  const phrase = normaliser(saisie).trim();
  if (phrase.length === 0) return { ok: true, valeur: '' };
  if ([...phrase].length > LONGUEUR_MAX_PHRASE) {
    return { ok: false, message: `La phrase fait au plus ${LONGUEUR_MAX_PHRASE} caractères.` };
  }
  if (!phrase.toLocaleLowerCase('fr').includes(normaliser(mot))) {
    return { ok: false, message: `La phrase doit contenir le mot « ${mot} », pour que l'enfant l'entende en contexte.` };
  }
  return { ok: true, valeur: phrase };
}

/** Valide un prénom (1 à 20 caractères) et un âge (5 à 11 ans). */
export function validerProfil(prenom: string, age: number): { prenom?: string; age?: string } {
  const erreurs: { prenom?: string; age?: string } = {};
  const p = prenom.trim();
  if (p.length === 0) erreurs.prenom = 'Le prénom est obligatoire.';
  else if ([...p].length > 20) erreurs.prenom = 'Le prénom fait au plus 20 caractères.';
  if (!Number.isInteger(age) || age < 5 || age > 11) erreurs.age = "L'âge doit être compris entre 5 et 11 ans.";
  return erreurs;
}
