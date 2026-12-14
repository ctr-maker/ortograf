import { beforeEach, describe, expect, it } from 'vitest';
import { DUREE_BLOCAGE_MS } from '../src/domaine/pin';
import { definirPin, essayerPin, pinDefini } from '../src/donnees/acces';
import { OrtografDB } from '../src/donnees/db';
import { Depot } from '../src/donnees/depot';
import { CLE_STOCKAGE, demanderStockagePersistant } from '../src/donnees/stockage';

let n = 0;
let nom: string;
let depot: Depot;

beforeEach(async () => {
  nom = `acces-${++n}`;
  depot = new Depot(new OrtografDB(nom));
  await depot.db.open();
});

describe('accès par PIN (espace-parent)', () => {
  it('premier lancement : aucun PIN, puis PIN défini et vérifiable', async () => {
    expect(await pinDefini(depot)).toBe(false);
    await definirPin(depot, '1357');
    expect(await pinDefini(depot)).toBe(true);
    expect(await essayerPin(depot, '1357')).toEqual({ ok: true });
    expect((await essayerPin(depot, '0000')).ok).toBe(false);
  });

  it('5 erreurs : blocage de 60 s, conservé après rechargement de la base', async () => {
    await definirPin(depot, '1357');
    const t0 = 10_000_000;
    for (let k = 0; k < 4; k++) expect(await essayerPin(depot, '0000', t0)).toMatchObject({ ok: false, bloque: false });
    expect(await essayerPin(depot, '0000', t0)).toMatchObject({ ok: false, bloque: true, secondes: 60 });

    // « Rechargement » : nouvelle connexion à la même base.
    depot.db.close();
    const recharge = new Depot(new OrtografDB(nom));
    await recharge.db.open();
    // Même le bon code est refusé pendant le blocage.
    expect(await essayerPin(recharge, '1357', t0 + 30_000)).toMatchObject({ ok: false, bloque: true, secondes: 30 });
    expect(await essayerPin(recharge, '1357', t0 + DUREE_BLOCAGE_MS)).toEqual({ ok: true });
  });

  it('un succès remet le compteur d’erreurs à zéro', async () => {
    await definirPin(depot, '1357');
    for (let k = 0; k < 4; k++) await essayerPin(depot, '0000', 0);
    await essayerPin(depot, '1357', 0);
    expect(await essayerPin(depot, '0000', 0)).toMatchObject({ bloque: false });
  });

  it('changer le PIN conserve les données', async () => {
    await definirPin(depot, '1357');
    const id = await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: '2026-12-14' });
    await definirPin(depot, '2468');
    expect((await essayerPin(depot, '1357')).ok).toBe(false);
    expect((await essayerPin(depot, '2468')).ok).toBe(true);
    expect(await depot.obtenirProfil(id)).toBeDefined();
  });
});

describe('stockage persistant (donnees-locales)', () => {
  it('persistance refusée : l’état est enregistré', async () => {
    let demandes = 0;
    const refus = {
      persisted: async () => false,
      persist: async () => {
        demandes++;
        return false;
      },
    } as unknown as StorageManager;
    expect(await demanderStockagePersistant(depot, refus)).toBe(false);
    expect(demandes).toBe(1);
    expect(await depot.lireParametre(CLE_STOCKAGE)).toBe(false);
  });

  it('déjà persistant : pas de nouvelle demande', async () => {
    const ok = { persisted: async () => true, persist: async () => { throw new Error('non attendu'); } } as unknown as StorageManager;
    expect(await demanderStockagePersistant(depot, ok)).toBe(true);
    expect(await depot.lireParametre(CLE_STOCKAGE)).toBe(true);
  });
});

describe('séance : mot retiré en cours de séance', () => {
  it('ignorerElement avance la séance et la termine si c’était le dernier', async () => {
    const id = await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: '2026-12-14' });
    const listeId = await depot.creerListe(id, 'Liste 4', '2026-12-14');
    const motId = await depot.ajouterMot(listeId, 'verre');
    const s = await depot.demarrerSeance(id, '2026-12-14', { type: 'liste', listeId }, [{ motId, exercice: 'flash', revision: false }]);
    await depot.retirerMot(motId);
    const r = await depot.ignorerElement(s.id!, '2026-12-14', ['a']);
    expect(r.terminee).toBe(true);
    // Aucune réponse donnée : pas d'élément de collection.
    expect(r.elementDebloque).toBeUndefined();
  });
});
