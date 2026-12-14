import { describe, expect, it } from 'vitest';
import { OrtografDB } from '../src/donnees/db';
import { exporterDonnees, importerDonnees, lireSauvegarde, VERSION_SAUVEGARDE } from '../src/donnees/sauvegarde';

const LUNDI = '2026-12-14';
let n = 0;

async function base() {
  const d = new OrtografDB(`sauvegarde-versions-${++n}`);
  await d.open();
  return d;
}

async function remplir(d: OrtografDB) {
  await d.parametres.put({ cle: 'pin', valeur: { sel: 'a', empreinte: 'b' } });
  const p = (await d.profils.add({ prenom: 'Léa', age: 8, avatar: '🦊', creeLe: LUNDI })) as number;
  const l = (await d.listes.add({ profilId: p, nom: 'Liste 4', masquee: true, creeLe: LUNDI })) as number;
  const photo = (await d.medias.add({ profilId: p, type: 'photo', blob: new Blob(['img'], { type: 'image/jpeg' }) })) as number;
  await d.mots.add({ profilId: p, listeId: l, ordre: 0, texte: 'verre', photoId: photo, stade: 'trous', reussitesDictee: [], erreurs: 1, lettresRatees: [2] });
  await d.seances.add({ profilId: p, date: LUNDI, source: { type: 'liste', listeId: l }, elements: [], position: 0, fautes: 0, repondus: 0, etat: 'en-cours' });
  await d.recompenses.put({ profilId: p, etoiles: 12, serie: 1, badges: [], collection: ['renard'] });
}

async function contenu(d: OrtografDB) {
  const res: Record<string, unknown[]> = {};
  for (const t of d.tablesDeDonnees) {
    const lignes = await t.toArray();
    res[t.name] = t.name === 'medias' ? await Promise.all((lignes as { blob: Blob }[]).map(async (m) => ({ ...m, blob: await m.blob.text() }))) : lignes;
  }
  return res;
}

describe('sauvegarde : versions du format', () => {
  it('exporte en version 2 et réimporte les mêmes données', async () => {
    expect(VERSION_SAUVEGARDE).toBe(2);
    const a = await base();
    await remplir(a);
    const fichier = await exporterDonnees(a);
    expect(fichier.version).toBe(2);
    const b = await base();
    await importerDonnees(b, lireSauvegarde(JSON.stringify(fichier)));
    expect(await contenu(b)).toEqual(await contenu(a));
  });

  it('importe une sauvegarde v1 en nommant ses listes et en gardant la progression', async () => {
    const v1 = {
      format: 'ortograf-sauvegarde',
      version: 1,
      creeLe: '2026-12-14T10:00:00.000Z',
      donnees: {
        parametres: [{ cle: 'pin', valeur: { sel: 'a', empreinte: 'b' } }],
        profils: [{ id: 1, prenom: 'Léa', age: 8, avatar: '🦊', creeLe: '2026-12-01' }],
        listes: [
          { id: 1, profilId: 1, debutSemaine: '2026-12-07', statut: 'archivee' },
          { id: 2, profilId: 1, debutSemaine: LUNDI, statut: 'active' },
        ],
        mots: [
          { id: 1, profilId: 1, listeId: 1, ordre: 0, texte: 'lune', stade: 'acquis', reussitesDictee: [], erreurs: 0, lettresRatees: [], prochaineRevision: '2026-12-16' },
          { id: 2, profilId: 1, listeId: 2, ordre: 0, texte: 'oiseau', stade: 'dictee', reussitesDictee: ['2026-12-13'], erreurs: 2, lettresRatees: [3], voixId: 1 },
        ],
        medias: [{ id: 1, profilId: 1, type: 'voix', mime: 'audio/webm', base64: btoa('son') }],
        seances: [{ id: 1, profilId: 1, date: LUNDI, elements: [], position: 3, terminee: false }],
        recompenses: [{ profilId: 1, etoiles: 30, serie: 2, badges: ['premiere-seance'], collection: ['renard'] }],
      },
    };
    const d = await base();
    await importerDonnees(d, lireSauvegarde(JSON.stringify(v1)));
    expect((await d.listes.orderBy('id').toArray()).map((l) => [l.nom, l.masquee])).toEqual([
      ['Semaine du 7 décembre 2026', false],
      ['Semaine du 14 décembre 2026', false],
    ]);
    expect(await d.mots.get(2)).toMatchObject({ texte: 'oiseau', stade: 'dictee', erreurs: 2, voixId: 1, listeId: 2 });
    expect(await d.mots.get(1)).toMatchObject({ stade: 'acquis', prochaineRevision: '2026-12-16' });
    expect(await (await d.medias.get(1))!.blob.text()).toBe('son');
    expect(await d.seances.get(1)).toMatchObject({ etat: 'abandonnee', repondus: 3 });
    expect(await d.recompenses.get(1)).toMatchObject({ etoiles: 30, collection: ['renard'] });
  });

  it('refuse une version plus récente sans toucher à la base', async () => {
    const d = await base();
    await remplir(d);
    const avant = await contenu(d);
    const fichier = await exporterDonnees(d);
    expect(() => lireSauvegarde(JSON.stringify({ ...fichier, version: 3 }))).toThrow(/Version/);
    expect(await contenu(d)).toEqual(avant);
  });
});
