import type { Depot } from './depot';

export const CLE_STOCKAGE = 'stockagePersistant';

/**
 * Demande un stockage persistant au démarrage et mémorise le résultat dans `parametres`.
 * Renvoie vrai si le stockage est persistant.
 */
export async function demanderStockagePersistant(depot: Depot, storage = navigator.storage): Promise<boolean> {
  let persistant = false;
  if (storage?.persisted) {
    persistant = await storage.persisted();
    if (!persistant && storage.persist) persistant = await storage.persist();
  }
  await depot.ecrireParametre(CLE_STOCKAGE, persistant);
  return persistant;
}
