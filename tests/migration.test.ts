import { describe, expect, it } from 'vitest';
import { OrtografDB, OrtografDBV1 } from '../src/donnees/db';

const LUNDI = '2026-12-14';

describe('migration de la base vers la version 2', () => {
  it('nomme les listes, garde mots, médias, récompenses et collection, et convertit les séances', async () => {
    const nom = 'migration-1';
    const v1 = new OrtografDBV1(nom);
    await v1.open();
    const p = (await v1.table('profils').add({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: '2026-12-01' })) as number;
    const ancienne = (await v1.table('listes').add({ profilId: p, debutSemaine: '2026-12-07', statut: 'archivee' })) as number;
    const active = (await v1.table('listes').add({ profilId: p, debutSemaine: LUNDI, statut: 'active' })) as number;
    const photo = (await v1.table('medias').add({ profilId: p, type: 'photo', blob: new Blob(['img'], { type: 'image/jpeg' }) })) as number;
    const mot = {
      profilId: p,
      listeId: active,
      ordre: 0,
      texte: 'oiseau',
      photoId: photo,
      stade: 'dictee',
      reussitesDictee: ['2026-12-13'],
      erreurs: 2,
      lettresRatees: [3],
      dernierProgres: '2026-12-13',
      derniereFois: '2026-12-13',
    };
    const motId = (await v1.table('mots').add(mot)) as number;
    const motAcquis = {
      profilId: p,
      listeId: ancienne,
      ordre: 0,
      texte: 'lune',
      stade: 'acquis',
      reussitesDictee: ['2026-12-08', '2026-12-09'],
      erreurs: 0,
      lettresRatees: [],
      acquisLe: '2026-12-09',
      prochaineRevision: '2026-12-16',
      revisionsReussies: 0,
    };
    const motAcquisId = (await v1.table('mots').add(motAcquis)) as number;
    await v1.table('seances').add({ profilId: p, date: '2026-12-13', elements: [], position: 5, terminee: true });
    await v1.table('seances').add({ profilId: p, date: LUNDI, elements: [], position: 2, terminee: false });
    const recompenses = { profilId: p, etoiles: 42, serie: 3, derniereSeanceTerminee: '2026-12-13', badges: ['premiere-seance'], collection: ['renard'] };
    await v1.table('recompenses').put(recompenses);
    v1.close();

    const v2 = new OrtografDB(nom);
    await v2.open();
    expect(v2.verno).toBe(2);

    const listes = await v2.listes.orderBy('id').toArray();
    expect(listes).toEqual([
      { id: ancienne, profilId: p, nom: 'Semaine du 7 décembre 2026', masquee: false, creeLe: '2026-12-07' },
      { id: active, profilId: p, nom: 'Semaine du 14 décembre 2026', masquee: false, creeLe: LUNDI },
    ]);
    expect(await v2.mots.get(motId)).toEqual({ id: motId, ...mot });
    expect(await v2.mots.get(motAcquisId)).toEqual({ id: motAcquisId, ...motAcquis });
    expect(await (await v2.medias.get(photo))!.blob.text()).toBe('img');
    expect(await v2.recompenses.get(p)).toEqual(recompenses);

    const seances = await v2.seances.orderBy('id').toArray();
    expect(seances.map((s) => [s.date, s.etat, s.repondus])).toEqual([
      ['2026-12-13', 'terminee', 5],
      [LUNDI, 'abandonnee', 2],
    ]);
    v2.close();
  });

  it('crée directement une base neuve en version 2', async () => {
    const d = new OrtografDB('migration-neuve');
    await d.open();
    expect(d.verno).toBe(2);
    const p = (await d.profils.add({ prenom: 'Tom', age: 7, avatar: '🐼', creeLe: LUNDI })) as number;
    await d.listes.add({ profilId: p, nom: 'Liste 4', masquee: false, creeLe: LUNDI });
    expect(await d.listes.where('profilId').equals(p).count()).toBe(1);
    d.close();
  });
});
