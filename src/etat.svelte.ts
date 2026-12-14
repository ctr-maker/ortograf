/** État global de navigation, sans routeur (décision 12). Le bouton retour d'Android passe par l'historique. */
import type { SourceSeance } from './domaine/types';

/** Comment une séance commence : nouvelle séance d'une source, reprise de la séance en cours, ou dictée pour le plaisir d'une liste. */
export type Demarrage = { source: SourceSeance } | { reprise: true } | { plaisir: number };

export type Ecran =
  | { nom: 'chargement' }
  | { nom: 'creationPin'; mode: 'premier' | 'changement' | 'oubli' }
  | { nom: 'accueil' }
  | { nom: 'codeOublie' }
  | { nom: 'enfant'; profilId: number }
  | { nom: 'seance'; profilId: number; demarrage: Demarrage }
  | { nom: 'collection'; profilId: number }
  | { nom: 'parent' }
  | { nom: 'profil'; profilId?: number }
  | { nom: 'listes'; profilId: number }
  | { nom: 'liste'; listeId: number }
  | { nom: 'mot'; motId: number }
  | { nom: 'suivi'; profilId: number }
  | { nom: 'sauvegarde' };

const ECRANS_PARENT = new Set(['parent', 'profil', 'listes', 'liste', 'mot', 'suivi', 'sauvegarde', 'creationPin']);

export function estEcranParent(e: Ecran): boolean {
  return ECRANS_PARENT.has(e.nom) && !(e.nom === 'creationPin' && e.mode === 'premier');
}

export const etat = $state({
  ecran: { nom: 'chargement' } as Ecran,
  parentOuvert: false,
  voixFr: false,
  stockagePersistant: true,
});

let detectionVoix: Promise<unknown> = Promise.resolve();

/** Lance la détection de la voix française et en garde le résultat dans `etat.voixFr`. */
export function suivreDetectionVoix(detection: Promise<boolean>): void {
  detectionVoix = detection.then((ok) => (etat.voixFr = ok));
}

/** Attend la fin de la détection, pour ne pas composer une séance avant de savoir si la dictée est possible. */
export function voixDetectee(): Promise<unknown> {
  return detectionVoix;
}

let installe = false;

export function initialiserNavigation(premier: Ecran): void {
  etat.ecran = premier;
  if (installe) return;
  installe = true;
  // Une entrée « socle » sous l'écran courant : un retour depuis l'accueil n'ouvre pas la page précédente.
  history.replaceState({ socle: true }, '');
  history.pushState({ ecran: $state.snapshot(premier) }, '');
  window.addEventListener('popstate', (ev) => {
    const cible = ev.state?.ecran as Ecran | undefined;
    if (!cible || ev.state?.socle) {
      history.pushState({ ecran: { nom: 'accueil' } }, '');
      fermerParent(false);
      etat.ecran = { nom: 'accueil' };
      return;
    }
    if (estEcranParent(cible) && !etat.parentOuvert) {
      history.replaceState({ ecran: { nom: 'accueil' } }, '');
      etat.ecran = { nom: 'accueil' };
      return;
    }
    if (!estEcranParent(cible) && etat.parentOuvert) etat.parentOuvert = false;
    etat.ecran = cible;
  });
}

export function aller(e: Ecran): void {
  history.pushState({ ecran: e }, '');
  etat.ecran = e;
}

export function remplacer(e: Ecran): void {
  history.replaceState({ ecran: e }, '');
  etat.ecran = e;
}

export function retour(): void {
  history.back();
}

export function ouvrirParent(): void {
  etat.parentOuvert = true;
  aller({ nom: 'parent' });
}

/** Ferme l'espace parent ; un nouvel accès redemandera le code. */
export function fermerParent(allerAccueil = true): void {
  etat.parentOuvert = false;
  if (allerAccueil) remplacer({ nom: 'accueil' });
}

/**
 * Réécrit l'entrée d'historique de l'écran courant sans le recharger. Sert à la séance une fois
 * démarrée : revenir sur cette entrée (retour puis avant) la reprend au lieu d'en créer une autre.
 */
export function reecrireHistorique(e: Ecran): void {
  history.replaceState({ ecran: $state.snapshot(e) }, '');
}
