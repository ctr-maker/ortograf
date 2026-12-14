import Dexie, { type EntityTable } from 'dexie';
import type { Liste, Media, Mot, Parametre, Profil, Recompenses, Seance } from '../domaine/types';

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
    this.version(1).stores({
      parametres: 'cle',
      profils: '++id',
      listes: '++id, profilId, [profilId+statut]',
      mots: '++id, profilId, listeId',
      medias: '++id, profilId',
      seances: '++id, profilId, [profilId+date]',
      recompenses: 'profilId',
    });
  }

  get tablesDeDonnees() {
    return [this.parametres, this.profils, this.listes, this.mots, this.medias, this.seances, this.recompenses];
  }
}

export const db = new OrtografDB();
