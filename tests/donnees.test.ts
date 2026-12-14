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
  const listeId = await depot.creerListe(id, 'Liste 4', LUNDI);
  const motId = await depot.ajouterMot(listeId, 'verre');
  await depot.definirMedia(motId, 'photo', blob('photo-' + prenom, 'image/jpeg'));
  await depot.definirMedia(motId, 'voix', blob('voix-' + prenom, 'audio/webm'));
  await depot.demarrerSeance(id, LUNDI, { type: 'liste', listeId }, [{ motId, exercice: 'flash', revision: false }]);
  return { id, listeId, motId };
}

describe('base Dexie', () => {
  it('s’ouvre et chaque table accepte un enregistrement', async () => {
    expect(db.verno).toBe(3);
    await db.parametres.put({ cle: 'x', valeur: 1 });
    const p = (await db.profils.add({ prenom: 'Léa', age: 7, avatar: '🦊', creeLe: LUNDI })) as number;
    const l = (await db.listes.add({ profilId: p, nom: 'Liste 4', masquee: false, creeLe: LUNDI })) as number;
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
    await db.seances.add({ profilId: p, date: LUNDI, source: { type: 'hasard' }, elements: [], position: 0, fautes: 0, repondus: 0, etat: 'en-cours' });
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

  it('créer une liste ne touche pas aux autres listes ; nom unique sans tenir compte des majuscules', async () => {
    const { id, listeId, motId } = await profilComplet('Léa');
    await db.mots.update(motId, { stade: 'dictee' });
    const saisons = await depot.creerListe(id, 'Saisons', '2026-12-15');
    expect((await depot.listesDuProfil(id)).map((l) => [l.nom, l.masquee])).toEqual([
      ['Saisons', false],
      ['Liste 4', false],
    ]);
    expect(await depot.motsDeListe(listeId)).toHaveLength(1);
    expect((await db.mots.get(motId))?.stade).toBe('dictee');
    await expect(depot.creerListe(id, 'liste 4')).rejects.toThrow(/déjà/);
    await expect(depot.creerListe(id, '  ')).rejects.toThrow(/nom/);
    expect(await depot.motsDeListe(saisons)).toHaveLength(0);
  });

  it('renommer une liste garde ses mots et leur stade ; le nom d’une autre liste est refusé', async () => {
    const { id, listeId, motId } = await profilComplet('Léa');
    await db.mots.update(motId, { stade: 'trous' });
    await depot.creerListe(id, 'Saisons');
    await depot.renommerListe(listeId, 'Liste 4 bis');
    expect((await depot.obtenirListe(listeId))?.nom).toBe('Liste 4 bis');
    expect((await db.mots.get(motId))?.stade).toBe('trous');
    await expect(depot.renommerListe(listeId, 'SAISONS')).rejects.toThrow(/déjà/);
    await depot.renommerListe(listeId, 'liste 4 BIS');
    expect((await depot.obtenirListe(listeId))?.nom).toBe('liste 4 BIS');
  });

  it('masquer puis réafficher une liste ; on peut ajouter un mot à une liste masquée', async () => {
    const { listeId } = await profilComplet('Léa');
    await depot.definirMasquage(listeId, true);
    expect((await depot.obtenirListe(listeId))?.masquee).toBe(true);
    await depot.ajouterMot(listeId, 'chat');
    expect((await depot.obtenirListe(listeId))?.masquee).toBe(true);
    await depot.definirMasquage(listeId, false);
    expect((await depot.obtenirListe(listeId))?.masquee).toBe(false);
  });

  it('ajout en lot : à la suite, dans l’ordre, en ignorant ce qui est devenu invalide', async () => {
    const { listeId } = await profilComplet('Léa');
    const ids = await depot.ajouterMots(listeId, ['oiseau', 'Beaucoup', 'verre', 'pomme2', 'oiseau', 'lune']);
    expect(ids).toHaveLength(3);
    expect((await depot.motsDeListe(listeId)).map((m) => [m.texte, m.ordre])).toEqual([
      ['verre', 0],
      ['oiseau', 1],
      ['beaucoup', 2],
      ['lune', 3],
    ]);
  });

  it('refuse un doublon et un caractère interdit', async () => {
    const { listeId } = await profilComplet('Léa');
    await expect(depot.ajouterMot(listeId, 'verre')).rejects.toThrow(/déjà/);
    await expect(depot.ajouterMot(listeId, 'Verre')).rejects.toThrow(/déjà/);
    await expect(depot.ajouterMot(listeId, 'mot2')).rejects.toThrow(/« 2 »/);
  });

  it('corriger un mot remet sa progression à zéro', async () => {
    const id = await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: LUNDI });
    const listeId = await depot.creerListe(id, 'Liste 4', LUNDI);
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
    const seance = (await depot.seanceEnCours(a.id, LUNDI))!;
    const r = await depot.enregistrerReponse(seance.id!, { correcte: true, exercice: 'flash' }, LUNDI, ['x', 'y']);
    expect(r.terminee).toBe(true);
    // Séance de toute la liste (un mot), sans faute : la liste est réussie et rapporte son animal.
    expect(r.elementDebloque).toBe('x');
    expect(r.recompenses).toMatchObject({ etoiles: 2, serie: 1, collection: ['x'] });
    expect(r.nouveauxBadges.map((x) => x.id)).toContain('premiere-seance');
    expect(r.mot?.stade).toBe('trous');
    expect(await depot.seanceEnCours(a.id, LUNDI)).toBeUndefined();
    expect(await db.seances.get(seance.id!)).toMatchObject({ etat: 'terminee', repondus: 1, fautes: 0 });
    expect(await depot.lireRecompenses(b.id)).toMatchObject({ etoiles: 0, serie: 0, collection: [] });
    expect((await db.mots.get(b.motId))?.stade).toBe('decouverte');
  });

  it('séance interrompue : reprise le même jour, à la même position, fautes comptées', async () => {
    const id = await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: LUNDI });
    const listeId = await depot.creerListe(id, 'Liste 4', LUNDI);
    const ids = [];
    for (const m of ['un', 'deux', 'trois', 'quatre', 'cinq']) ids.push(await depot.ajouterMot(listeId, m));
    const s = await depot.demarrerSeance(
      id,
      LUNDI,
      { type: 'liste', listeId },
      ids.map((motId) => ({ motId, exercice: 'flash' as const, revision: false })),
    );
    for (let k = 0; k < 4; k++) await depot.enregistrerReponse(s.id!, { correcte: k % 2 === 0, exercice: 'flash' }, LUNDI, []);
    const reprise = (await depot.seanceEnCours(id, LUNDI))!;
    expect(reprise).toMatchObject({ id: s.id, position: 4, repondus: 4, fautes: 2, etat: 'en-cours' });
    expect(reprise.elements[reprise.position].motId).toBe(ids[4]);
    // Un mot retiré pendant la séance est passé sans compter comme réponse.
    await depot.ignorerElement(s.id!, LUNDI, []);
    expect(await db.seances.get(s.id!)).toMatchObject({ etat: 'terminee', repondus: 4, fautes: 2 });
  });

  it('une seule séance en cours : en démarrer une autre abandonne la première, progrès gardés', async () => {
    const { id, listeId, motId } = await profilComplet('Léa');
    const premiere = (await depot.seanceEnCours(id, LUNDI))!;
    const autre = await depot.ajouterMot(listeId, 'chat');
    const deuxieme = await depot.demarrerSeance(id, LUNDI, { type: 'hasard' }, [{ motId: autre, exercice: 'flash', revision: false }]);
    expect((await db.seances.get(premiere.id!))?.etat).toBe('abandonnee');
    expect((await depot.seanceEnCours(id, LUNDI))?.id).toBe(deuxieme.id);
    expect(await db.seances.where('profilId').equals(id).filter((s) => s.etat === 'en-cours').count()).toBe(1);
    await depot.enregistrerReponse(deuxieme.id!, { correcte: true, exercice: 'flash' }, LUNDI, []);
    // Progrès d'une séance abandonnée conservés.
    const troisieme = await depot.demarrerSeance(id, LUNDI, { type: 'liste', listeId }, [{ motId, exercice: 'flash', revision: false }]);
    await depot.enregistrerReponse(troisieme.id!, { correcte: true, exercice: 'flash' }, LUNDI, []);
    await depot.demarrerSeance(id, LUNDI, { type: 'hasard' }, [{ motId, exercice: 'trous', revision: false }]);
    expect((await db.mots.get(motId))?.stade).toBe('trous');
    expect((await db.mots.get(autre))?.stade).toBe('trous');
    // Une séance abandonnée ne peut plus avancer.
    await expect(depot.enregistrerReponse(premiere.id!, { correcte: true, exercice: 'flash' }, LUNDI, [])).rejects.toThrow();
  });

  it('séance de la veille : pas proposée à la reprise', async () => {
    const { id } = await profilComplet('Léa');
    expect(await depot.seanceEnCours(id, LUNDI)).toBeDefined();
    expect(await depot.seanceEnCours(id, '2026-12-15')).toBeUndefined();
  });

  it('abandonner la séance en cours sans en créer', async () => {
    const { id } = await profilComplet('Léa');
    await depot.abandonnerSeanceEnCours(id);
    expect(await depot.seanceEnCours(id, LUNDI)).toBeUndefined();
    expect(await db.seances.count()).toBe(1);
  });
});

describe('collection : listes réussies (recompenses)', () => {
  const CATALOGUE = ['renard', 'hibou', 'loutre'];

  async function profilAvecMots(n: number, nom = 'Liste 4', profilId?: number) {
    const id = profilId ?? (await depot.creerProfil({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: LUNDI }));
    const listeId = await depot.creerListe(id, nom, LUNDI);
    const mots = 'abcdefghijklmnopqrst'.slice(0, n).split('').map((c) => nom.toLowerCase().replace(/[^a-z]/g, '') + c);
    const ids = await depot.ajouterMots(listeId, mots);
    return { id, listeId, ids };
  }

  /** Joue une séance avec ces mots ; `fautes` : rangs des réponses fausses. Source : la liste, ou « Au hasard ». */
  async function jouer(profilId: number, motIds: number[], listeId: number | null, fautes: number[] = [], jour = LUNDI) {
    const s = await depot.demarrerSeance(
      profilId,
      jour,
      listeId === null ? { type: 'hasard' } : { type: 'liste', listeId },
      motIds.map((motId) => ({ motId, exercice: 'flash' as const, revision: false })),
    );
    let dernier;
    for (let i = 0; i < motIds.length; i++) {
      dernier = await depot.enregistrerReponse(s.id!, { correcte: !fautes.includes(i), exercice: 'flash' }, jour, CATALOGUE);
    }
    return dernier!;
  }

  it('première réussite d’une liste : un animal, la liste devient réussie', async () => {
    const { id, listeId, ids } = await profilAvecMots(6);
    const r = await jouer(id, ids, listeId);
    expect(r.terminee).toBe(true);
    expect(r).toMatchObject({ elementDebloque: 'renard', listeDejaReussie: false, animalDeLaListe: 'renard' });
    expect(r.recompenses.collection).toEqual(['renard']);
    expect(await db.listes.get(listeId)).toMatchObject({ reussieLe: LUNDI, animal: 'renard' });
  });

  it('liste déjà réussie : pas de nouvel animal, le même jour comme un autre jour', async () => {
    const { id, listeId, ids } = await profilAvecMots(3);
    await jouer(id, ids, listeId);
    const memeJour = await jouer(id, ids, listeId);
    expect(memeJour).toMatchObject({ elementDebloque: undefined, listeDejaReussie: true, animalDeLaListe: 'renard' });
    const autreJour = await jouer(id, ids, listeId, [], '2026-12-16');
    expect(autreJour.elementDebloque).toBeUndefined();
    expect(autreJour.recompenses.collection).toEqual(['renard']);
    expect(autreJour.recompenses.etoiles).toBe(18);
    // Des mots ajoutés ensuite ne remettent pas la liste en jeu.
    const nouveaux = await depot.ajouterMots(listeId, ['zebre']);
    expect((await jouer(id, [...ids, ...nouveaux], listeId, [], '2026-12-17')).elementDebloque).toBeUndefined();
    expect((await db.listes.get(listeId))?.reussieLe).toBe(LUNDI);
  });

  it('plusieurs listes réussies le même jour : un animal par liste', async () => {
    const l1 = await profilAvecMots(2, 'Liste 4');
    const l2 = await profilAvecMots(2, 'Saisons', l1.id);
    const l3 = await profilAvecMots(2, 'Couleurs', l1.id);
    const animaux = [];
    for (const l of [l1, l2, l3]) animaux.push((await jouer(l1.id, l.ids, l.listeId)).elementDebloque);
    expect(animaux).toEqual(['renard', 'hibou', 'loutre']);
  });

  it('petite liste : 2 mots sans faute suffisent', async () => {
    const { id, listeId, ids } = await profilAvecMots(2);
    expect((await jouer(id, ids, listeId)).elementDebloque).toBe('renard');
  });

  it('séance avec une faute : pas d’animal, étoiles gardées, liste non réussie', async () => {
    const { id, listeId, ids } = await profilAvecMots(6);
    const r = await jouer(id, ids, listeId, [3]);
    expect(r).toMatchObject({ elementDebloque: undefined, listeDejaReussie: false });
    expect(r.recompenses.collection).toEqual([]);
    expect(r.recompenses.etoiles).toBe(10);
    expect((await db.listes.get(listeId))?.reussieLe).toBeUndefined();
  });

  it('séance « Au hasard » sans faute : étoiles et série, pas d’animal', async () => {
    const { id, ids } = await profilAvecMots(10);
    const r = await jouer(id, ids, null);
    expect(r.elementDebloque).toBeUndefined();
    expect(r.listeDejaReussie).toBeUndefined();
    expect(r.recompenses).toMatchObject({ etoiles: 20, serie: 1, collection: [] });
  });

  it('séance qui ne couvre pas toute la liste : pas d’animal', async () => {
    const { id, listeId, ids } = await profilAvecMots(4);
    expect((await jouer(id, ids.slice(0, 3), listeId)).elementDebloque).toBeUndefined();
  });

  it('séance abandonnée : pas d’animal, liste non réussie, progrès gardés', async () => {
    const { id, listeId, ids } = await profilAvecMots(6);
    const s = await depot.demarrerSeance(id, LUNDI, { type: 'liste', listeId }, ids.map((motId) => ({ motId, exercice: 'flash' as const, revision: false })));
    for (let i = 0; i < 5; i++) await depot.enregistrerReponse(s.id!, { correcte: true, exercice: 'flash' }, LUNDI, CATALOGUE);
    await depot.demarrerSeance(id, LUNDI, { type: 'hasard' }, [{ motId: ids[5], exercice: 'flash', revision: false }]);
    expect((await depot.lireRecompenses(id)).collection).toEqual([]);
    expect((await db.listes.get(listeId))?.reussieLe).toBeUndefined();
    expect((await db.mots.get(ids[0]))?.stade).toBe('trous');
  });

  it('collection complète : la liste devient réussie sans animal', async () => {
    const { id, listeId, ids } = await profilAvecMots(2);
    await db.recompenses.update(id, { collection: [...CATALOGUE] });
    const r = await jouer(id, ids, listeId);
    expect(r.elementDebloque).toBeUndefined();
    expect(r.listeDejaReussie).toBe(false);
    const liste = await db.listes.get(listeId);
    expect(liste?.reussieLe).toBe(LUNDI);
    expect(liste?.animal).toBeUndefined();
  });

  it('liste acquise : badge dès qu’une liste du profil est entièrement acquise, même masquée', async () => {
    const { id, listeId, ids } = await profilAvecMots(1);
    await depot.creerListe(id, 'Saisons');
    await depot.definirMasquage(listeId, true);
    await db.mots.update(ids[0], { stade: 'dictee', reussitesDictee: ['2026-12-12'] });
    const s = await depot.demarrerSeance(id, LUNDI, { type: 'hasard' }, [{ motId: ids[0], exercice: 'dictee', revision: false }]);
    const r = await depot.enregistrerReponse(s.id!, { correcte: true, exercice: 'dictee' }, LUNDI, CATALOGUE);
    expect(r.mot?.stade).toBe('acquis');
    expect(r.nouveauxBadges.map((b) => b.id)).toContain('premiere-liste-acquise');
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
