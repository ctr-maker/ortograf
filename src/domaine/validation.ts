import { nettoyerEspaces, normaliser } from './verification';

export const LONGUEUR_MAX_MOT = 60;
export const LONGUEUR_MAX_PHRASE = 120;
export const LONGUEUR_MAX_NOM_LISTE = 40;

/**
 * Caractères que l'enfant peut taper sur le clavier intégré : a–z, la rangée d'accents,
 * les accents supplémentaires, œ (cœur, sœur…), l'apostrophe, le trait d'union et l'espace
 * qui sépare les mots d'un groupe de mots.
 */
export const LETTRES_AUTORISEES = new Set([
  ...'abcdefghijklmnopqrstuvwxyz',
  ...'éèêàùçîô',
  ...'âûëïœ',
  "'",
  '-',
  ' ',
]);

export type Resultat = { ok: true; valeur: string } | { ok: false; message: string };

function decrireCaractere(c: string): string {
  if (c === ' ') return 'un espace';
  if (/\d/.test(c)) return `le chiffre « ${c} »`;
  return `le caractère « ${c} »`;
}

/**
 * Valide un mot ou un groupe de mots saisi par le parent (spec listes-de-mots). Les majuscules sont
 * mises en minuscules, les espaces au début et à la fin retirés, les espaces consécutifs réduits à un.
 */
export function validerMot(saisie: string, motsExistants: readonly string[] = []): Resultat {
  const mot = nettoyerEspaces(normaliser(saisie)).toLocaleLowerCase('fr');
  if (mot.length === 0) return { ok: false, message: 'Saisissez un mot.' };
  for (const c of mot) {
    if (!LETTRES_AUTORISEES.has(c)) {
      return {
        ok: false,
        message: `Le mot contient ${decrireCaractere(c)}. Seules les lettres minuscules (accents compris), l'apostrophe, le trait d'union et l'espace entre les mots sont acceptés.`,
      };
    }
  }
  if ([...mot].length > LONGUEUR_MAX_MOT) {
    return { ok: false, message: `Un mot ou groupe de mots fait au plus ${LONGUEUR_MAX_MOT} caractères.` };
  }
  if (motsExistants.map((m) => nettoyerEspaces(normaliser(m))).includes(mot)) {
    return { ok: false, message: `« ${mot} » est déjà dans la liste.` };
  }
  return { ok: true, valeur: mot };
}

/** Valide le nom d'une liste : 1 à 40 caractères, unique pour le profil sans tenir compte des majuscules. */
export function validerNomListe(saisie: string, nomsExistants: readonly string[] = []): Resultat {
  const nom = normaliser(saisie).trim().replace(/\s+/g, ' ');
  if (nom.length === 0) return { ok: false, message: 'Donnez un nom à la liste, par exemple « Liste 4 ».' };
  if ([...nom].length > LONGUEUR_MAX_NOM_LISTE) {
    return { ok: false, message: `Le nom fait au plus ${LONGUEUR_MAX_NOM_LISTE} caractères.` };
  }
  const cle = nom.toLocaleLowerCase('fr');
  if (nomsExistants.some((n) => normaliser(n).trim().toLocaleLowerCase('fr') === cle)) {
    return { ok: false, message: `Une liste s'appelle déjà « ${nom} ».` };
  }
  return { ok: true, valeur: nom };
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

export interface AnalyseCollage {
  /** Mots valides, normalisés, dans l'ordre du texte, sans doublon. */
  acceptes: string[];
  /** Morceaux refusés, tels que saisis, avec la raison. */
  refuses: { saisie: string; message: string }[];
  /** Mots déjà dans la liste, ou répétés dans le texte collé. */
  dejaPresents: string[];
}

/**
 * Découpe un texte collé en mots (virgules, points-virgules, retours à la ligne), ignore les
 * morceaux vides, et valide chaque mot sans rien enregistrer (décision 5 du design).
 */
export function analyserCollage(texte: string, motsExistants: readonly string[] = []): AnalyseCollage {
  const res: AnalyseCollage = { acceptes: [], refuses: [], dejaPresents: [] };
  const existants = motsExistants.map((m) => normaliser(m));
  for (const morceau of texte.split(/[,;\r\n]+/)) {
    const saisie = morceau.trim();
    if (saisie === '') continue;
    const r = validerMot(saisie);
    if (!r.ok) {
      res.refuses.push({ saisie, message: r.message });
    } else if (existants.includes(r.valeur) || res.acceptes.includes(r.valeur)) {
      if (!res.dejaPresents.includes(r.valeur)) res.dejaPresents.push(r.valeur);
    } else {
      res.acceptes.push(r.valeur);
    }
  }
  return res;
}
