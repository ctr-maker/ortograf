import Dexie, { type EntityTable } from 'dexie';
import { convertirListesV1, convertirSeanceV1, type ListeV1, type SeanceV1 } from '../domaine/conversion';
import type { Liste, Media, Mot, Parametre, Profil, Recompenses, Seance } from '../domaine/types';

/** Schéma de la V1 : une liste active par profil, une séance par jour. */
const SCHEMA_V1 = {
  parametres: 'cle',
  profils: '++id',
  listes: '++id, profilId, [profilId+statut]',
  mots: '++id, profilId, listeId',
  medias: '++id, profilId',
  seances: '++id, profilId, [profilId+date]',
  recompenses: 'profilId',
};

export class OrtografDB extends Dexie {
  parametres!: EntityTable<Parametre, 'cle'>;
  profils!: EntityTable<Profil, 'id'>;
  listes!: EntityTable<Liste, 'id'>;
  mots!: EntityTable<Mot, 'id'>;
  medias!: EntityTable<Media, 'id'>;
  seances!: EntityTable<Seance, 'id'>;
  recompenses!: EntityTable<Recompenses, 'profilId'>;

  constructor(nom = 'ortograf') {
    super(nom);
    this.version(1).stores(SCHEMA_V1);
    // Version 2 : listes nommées, sans liste active ; séances au choix de l'enfant (décision 7).
    this.version(2)
      .stores({ ...SCHEMA_V1, listes: '++id, profilId' })
      .upgrade(async (tx) => {
        const listes = tx.table('listes');
        const converties = convertirListesV1((await listes.toArray()) as ListeV1[]);
        await listes.clear();
        await listes.bulkAdd(converties);
        const seances = tx.table('seances');
        const anciennes = (await seances.toArray()) as SeanceV1[];
        await seances.clear();
        await seances.bulkAdd(anciennes.map(convertirSeanceV1));
      });
  }

  get tablesDeDonnees() {
    return [this.parametres, this.profils, this.listes, this.mots, this.medias, this.seances, this.recompenses];
  }
}

/** Base ouverte avec le seul schéma de la V1, pour les tests de migration. */
export class OrtografDBV1 extends Dexie {
  constructor(nom: string) {
    super(nom);
    this.version(1).stores(SCHEMA_V1);
  }
}

export const db = new OrtografDB();
