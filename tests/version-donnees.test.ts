import { describe, expect, it } from 'vitest';
import { OrtografDB } from '../src/donnees/db';
import { Depot } from '../src/donnees/depot';
import { CLE_VERSION_DONNEES, VERSION_DONNEES, verifierVersionDonnees } from '../src/donnees/versionDonnees';

let n = 0;
async function depotNeuf() {
  const d = new OrtografDB(`version-donnees-${++n}`);
  await d.open();
  return new Depot(d);
}

describe('version du modèle de données', () => {
  it('enregistre la version courante quand elle est absente ou plus ancienne', async () => {
    const depot = await depotNeuf();
    expect(await verifierVersionDonnees(depot)).toBe(true);
    expect(await depot.lireParametre(CLE_VERSION_DONNEES)).toBe(VERSION_DONNEES);
    await depot.ecrireParametre(CLE_VERSION_DONNEES, 1);
    expect(await verifierVersionDonnees(depot)).toBe(true);
    expect(await depot.lireParametre(CLE_VERSION_DONNEES)).toBe(VERSION_DONNEES);
  });

  it('refuse des données d’une version plus récente sans les modifier', async () => {
    const depot = await depotNeuf();
    await depot.ecrireParametre(CLE_VERSION_DONNEES, VERSION_DONNEES + 1);
    expect(await verifierVersionDonnees(depot)).toBe(false);
    expect(await depot.lireParametre(CLE_VERSION_DONNEES)).toBe(VERSION_DONNEES + 1);
  });
});
