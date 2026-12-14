import { beforeEach, describe, expect, it } from 'vitest';
import { OrtografDB } from '../src/donnees/db';
import { Depot } from '../src/donnees/depot';
import { exporterDonnees, importerDonnees, lireSauvegarde, nomDuFichier, rappelDeSauvegardeDu } from '../src/donnees/sauvegarde';

let n = 0;
let db: OrtografDB;
let depot: Depot;

beforeEach(async () => {
  db = new OrtografDB(`test-${++n}`);
  await db.open();
  depot = new Depot(db);
});

const LUNDI = '2026-12-14';
const blob = (texte: string, type: string) => new Blob([texte], { type });

async function profilComplet(prenom: string) {
  const id = await depot.creerProfil({ prenom, age: 8, avatar: '🦊', creeLe: LUNDI });
  const listeId = await depot.creerListe(id, LUNDI);
  const motId = await depot.ajouterMot(listeId, 'verre');
  await depot.definirMedia(motId, 'photo', blob('photo-' + prenom, 'image/jpeg'));
  await depot.definirMedia(motId, 'voix', blob('voix-' + prenom, 'audio/webm'));
  await depot.creerSeance(id, LUNDI, [{ motId, exercice: 'flash', revision: false }]);
  return { id, listeId, motId };
}

describe('base Dexie version 1', () => {
  it('s’ouvre et chaque table accepte un enregistrement', async () => {
    expect(db.verno).toBe(1);
    await db.parametres.put({ cle: 'x', valeur: 1 });
    const p = (await db.profils.add({ prenom: 'Léa', age: 7, avatar: '🦊', creeLe: LUNDI })) as number;
    const l = (await db.listes.add({ profilId: p, debutSemaine: LUNDI, statut: 'active' })) as number;
    await db.mots.add({
      profilId: p,
      listeId: l,
      ordre: 0,
      texte: 'verre',
      stade: 'decouverte',
      reussitesDictee: [],
      erreurs: 0,
      lettresRatees: [],
    });
    await db.medias.add({ profilId: p, type: 'photo', blob: blob('x', 'image/jpeg') });
    await db.seances.add({ profilId: p, date: LUNDI, elements: [], position: 0, terminee: false });
    await db.recompenses.put({ profilId: p, etoiles: 0, serie: 0, badges: [], collection: [] });
    for (const t of db.tablesDeDonnees) expect(await t.count()).toBe(1);
    const m = await db.medias.toArray();
    expect(await m[0].blob.text()).toBe('x');
  });
});

describe('dépôt', () => {
  it('supprimer un profil efface toutes ses données sans toucher un autre profil', async () => {
    const a = await profilComplet('Léa');
    const b = await profilComplet('Tom');
    await depot.supprimerProfil(a.id);
    expect(await db.profils.get(a.id)).toBeUndefined();
    for (const t of [db.listes, db.mots, db.medias, db.seances]) {
      expect(await t.where('profilId').equals(a.id).count()).toBe(0);
      expect(await t.where('profilId').equals(b.id).count()).toBeGreaterThan(0);
    }
    expect(await db.recompenses.get(a.id)).toBeUndefined();
    expect(await db.recompenses.get(b.id)).toBeDefined();
  });

  it('créer une liste archive la précédente et garde ses mots', async () => {
    const { id, listeId } = await profilComplet('Léa');
    const nouvelle = await depot.creerListe(id, '2026-12-21');
    expect((await db.listes.get(listeId))?.statut).toBe('archivee');
    expect((await depot.listeActive(id))?.id).toBe(nouvelle);
    expect(await depot.motsDeListe(listeId)).toHaveLength(1);
  });

  it('refuse un doublon et un caractère interdit', async () => {
    const { listeId } = await profilComplet('Léa');
    await expect(depot.ajouterMot(listeId, 'verre')).rejects.toThrow(/déjà/);
    await expect(depot.ajouterMot(listeId, 'Verre')).rejects.toThrow(/majuscule/);
  });

  it('corriger un mot remet sa progression à zéro', async () => {
    const id = await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: LUNDI });
    const listeId = await depot.creerListe(id, LUNDI);
    const motId = await depot.ajouterMot(listeId, 'oizeau');
    await db.mots.update(motId, { stade: 'dictee', erreurs: 2 });
    await depot.corrigerMot(motId, 'oiseau');
    expect(await db.mots.get(motId)).toMatchObject({ texte: 'oiseau', stade: 'decouverte', erreurs: 0 });
  });

  it('remplacer une photo supprime l’ancienne ; retirer un mot supprime ses médias', async () => {
    const { motId } = await profilComplet('Léa');
    await depot.definirMedia(motId, 'photo', blob('nouvelle', 'image/jpeg'));
    expect(await db.medias.count()).toBe(2);
    await depot.retirerMot(motId);
    expect(await db.medias.count()).toBe(0);
  });

  it('enregistrer les réponses : étoiles, fin de séance, collection, isolation des profils', async () => {
    const a = await profilComplet('Léa');
    const b = await profilComplet('Tom');
    const seance = (await depot.seanceDuJour(a.id, LUNDI))!;
    const r = await depot.enregistrerReponse(seance.id!, { correcte: true, exercice: 'flash' }, LUNDI, ['x', 'y']);
    expect(r.terminee).toBe(true);
    expect(r.elementDebloque).toBe('x');
    expect(r.recompenses).toMatchObject({ etoiles: 2, serie: 1, collection: ['x'] });
    expect(r.nouveauxBadges.map((x) => x.id)).toContain('premiere-seance');
    expect(r.mot?.stade).toBe('trous');
    expect((await depot.seanceDuJour(a.id, LUNDI))?.terminee).toBe(true);
    expect(await depot.lireRecompenses(b.id)).toMatchObject({ etoiles: 0, serie: 0, collection: [] });
    expect((await db.mots.get(b.motId))?.stade).toBe('decouverte');
  });

  it('séance interrompue : la position est conservée', async () => {
    const id = await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: LUNDI });
    const listeId = await depot.creerListe(id, LUNDI);
    const ids = [];
    for (const m of ['un', 'deux', 'trois', 'quatre', 'cinq']) ids.push(await depot.ajouterMot(listeId, m));
    const s = await depot.creerSeance(
      id,
      LUNDI,
      ids.map((motId) => ({ motId, exercice: 'flash' as const, revision: false })),
    );
    for (let k = 0; k < 4; k++) await depot.enregistrerReponse(s.id!, { correcte: k % 2 === 0, exercice: 'flash' }, LUNDI, []);
    const reprise = (await depot.seanceDuJour(id, LUNDI))!;
    expect(reprise.position).toBe(4);
    expect(reprise.terminee).toBe(false);
    expect(reprise.elements[reprise.position].motId).toBe(ids[4]);
  });
});

describe('sauvegarde', () => {
  it('nom de fichier daté', () => {
    expect(nomDuFichier(LUNDI)).toBe('ortograf-sauvegarde-2026-12-14.json');
  });

  it('rappel après 30 jours', () => {
    expect(rappelDeSauvegardeDu(undefined, LUNDI)).toBe(true);
    expect(rappelDeSauvegardeDu('2026-11-14', LUNDI)).toBe(false);
    expect(rappelDeSauvegardeDu('2026-11-13', LUNDI)).toBe(true);
  });

  it('aller-retour export puis import : données identiques, médias compris', async () => {
    await depot.ecrireParametre('pin', { sel: 'abc', empreinte: 'def' });
    await profilComplet('Léa');
    await profilComplet('Tom');
    const avant = await instantane(db);
    const texte = JSON.stringify(await exporterDonnees(db));

    const autre = new OrtografDB(`test-${++n}`);
    await autre.open();
    await new Depot(autre).creerProfil({ prenom: 'Autre', age: 6, avatar: '🐱', creeLe: LUNDI });
    await importerDonnees(autre, lireSauvegarde(texte));
    expect(await instantane(autre)).toEqual(avant);
  });

  it('fichier invalide : refusé sans modifier la base', async () => {
    await profilComplet('Léa');
    const avant = await instantane(db);
    const valide = await exporterDonnees(db);
    const invalides = [
      'pas du json',
      JSON.stringify({ format: 'autre', version: 1, donnees: {} }),
      JSON.stringify({ ...valide, version: 99 }),
      JSON.stringify({ ...valide, donnees: { ...valide.donnees, mots: 'abîmé' } }),
      JSON.stringify({ ...valide, donnees: { ...valide.donnees, medias: [{ id: 1 }] } }),
    ];
    for (const t of invalides) expect(() => lireSauvegarde(t)).toThrow();
    expect(await instantane(db)).toEqual(avant);
  });

  it('import qui échoue en cours de route : rien n’est modifié (transaction unique)', async () => {
    await profilComplet('Léa');
    const avant = await instantane(db);
    const f = await exporterDonnees(db);
    // Deux profils avec la même clé : bulkAdd échoue après le vidage des tables.
    f.donnees.profils = [...f.donnees.profils, ...f.donnees.profils];
    await expect(importerDonnees(db, f)).rejects.toThrow();
    expect(await instantane(db)).toEqual(avant);
  });
});

/** Contenu de toutes les tables, médias convertis en texte pour comparaison. */
async function instantane(d: OrtografDB) {
  const res: Record<string, unknown[]> = {};
  for (const t of d.tablesDeDonnees) {
    const lignes = await t.toArray();
    res[t.name] =
      t.name === 'medias'
        ? await Promise.all(
            (lignes as { blob: Blob }[]).map(async (m) => ({ ...m, blob: [m.blob.type, await m.blob.text()] })),
          )
        : lignes;
  }
  return res;
}
