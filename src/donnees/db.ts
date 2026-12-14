import Dexie, { type EntityTable } from 'dexie';
import { convertirListesV1, convertirSeanceV1, listesReussiesDepuisHistorique, type ListeV1, type SeanceV1 } from '../domaine/conversion';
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

/** Schéma de la V2 : listes nommées. Inchangé en version 3, qui n'ajoute que des champs facultatifs. */
const SCHEMA_V2 = { ...SCHEMA_V1, listes: '++id, profilId' };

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
      .stores(SCHEMA_V2)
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
    // Version 3 : listes réussies et thème par profil, champs facultatifs. Les listes déjà réussies
    // sont reconnues à partir de l'historique des séances, pour ne pas redonner leur animal.
    this.version(3)
      .stores(SCHEMA_V2)
      .upgrade(async (tx) => {
        const listes = tx.table('listes');
        const reussies = listesReussiesDepuisHistorique(
          (await listes.toArray()) as Liste[],
          (await tx.table('mots').toArray()) as Mot[],
          (await tx.table('seances').toArray()) as Seance[],
        );
        for (const [id, jour] of reussies) await listes.update(id, { reussieLe: jour });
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

/** Base ouverte avec le schéma de la V2, pour les tests de migration. */
export class OrtografDBV2 extends Dexie {
  constructor(nom: string) {
    super(nom);
    this.version(1).stores(SCHEMA_V1);
    this.version(2).stores(SCHEMA_V2);
  }
}

export const db = new OrtografDB();
