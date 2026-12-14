import type { Depot } from './depot';

/**
 * Version du modèle de données attendue par ce code. Dexie 4 ouvre sans erreur une base créée par
 * une version plus récente de l'application : ce numéro, enregistré dans les paramètres, permet de
 * ne pas toucher à des données qu'on ne sait pas lire.
 */
export const VERSION_DONNEES = 2;
export const CLE_VERSION_DONNEES = 'versionDonnees';

/**
 * Vrai si les données peuvent être utilisées par ce code. Enregistre la version courante quand
 * elle est absente ou plus ancienne ; renvoie faux, sans rien écrire, si elle est plus récente.
 */
export async function verifierVersionDonnees(depot: Depot): Promise<boolean> {
  const enregistree = await depot.lireParametre<number>(CLE_VERSION_DONNEES);
  if (enregistree !== undefined && enregistree > VERSION_DONNEES) return false;
  if (enregistree !== VERSION_DONNEES) await depot.ecrireParametre(CLE_VERSION_DONNEES, VERSION_DONNEES);
  return true;
}
