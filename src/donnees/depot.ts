import type { DateJour } from '../domaine/dates';
import { appliquerReponse, reinitialiserProgression, type Reponse } from '../domaine/progression';
import {
  ETOILES_PREMIER_COUP,
  ajouterEtoiles,
  attribuerBadges,
  debloquerElement,
  mettreAJourSerie,
  type Badge,
} from '../domaine/recompenses';
import { listeEntierementAcquise } from '../domaine/seance';
import {
  nouveauMot,
  recompensesInitiales,
  type ElementSeance,
  type Liste,
  type Media,
  type Mot,
  type Profil,
  type Recompenses,
  type Seance,
} from '../domaine/types';
import { validerMot, validerPhrase } from '../domaine/validation';
import { db as dbParDefaut, type OrtografDB } from './db';

/** Accès aux données. Toutes les lectures et écritures liées à un enfant passent par son profil. */
export class Depot {
  constructor(readonly db: OrtografDB = dbParDefaut) {}

  // ---------- Paramètres ----------

  async lireParametre<T>(cle: string): Promise<T | undefined> {
    return (await this.db.parametres.get(cle))?.valeur as T | undefined;
  }

  async ecrireParametre(cle: string, valeur: unknown): Promise<void> {
    await this.db.parametres.put({ cle, valeur });
  }

  // ---------- Profils ----------

  listerProfils(): Promise<Profil[]> {
    return this.db.profils.toArray();
  }

  obtenirProfil(id: number): Promise<Profil | undefined> {
    return this.db.profils.get(id);
  }

  async creerProfil(p: Omit<Profil, 'id'>): Promise<number> {
    return this.db.transaction('rw', this.db.profils, this.db.recompenses, async () => {
      const id = (await this.db.profils.add(p)) as number;
      await this.db.recompenses.put(recompensesInitiales(id));
      return id;
    });
  }

  async modifierProfil(id: number, champs: Partial<Omit<Profil, 'id'>>): Promise<void> {
    await this.db.profils.update(id, champs);
  }

  /** Supprime un profil et toutes ses données (listes, mots, médias, séances, récompenses). */
  async supprimerProfil(id: number): Promise<void> {
    const d = this.db;
    await d.transaction('rw', [d.profils, d.listes, d.mots, d.medias, d.seances, d.recompenses], async () => {
      await d.listes.where('profilId').equals(id).delete();
      await d.mots.where('profilId').equals(id).delete();
      await d.medias.where('profilId').equals(id).delete();
      await d.seances.where('profilId').equals(id).delete();
      await d.recompenses.delete(id);
      await d.profils.delete(id);
    });
  }

  async lireRecompenses(profilId: number): Promise<Recompenses> {
    return (await this.db.recompenses.get(profilId)) ?? recompensesInitiales(profilId);
  }

  // ---------- Listes et mots ----------

  listeActive(profilId: number): Promise<Liste | undefined> {
    return this.db.listes.where({ profilId, statut: 'active' }).first();
  }

  /** Crée la liste de la semaine ; l'éventuelle liste active est archivée avec la progression de ses mots. */
  async creerListe(profilId: number, debutSemaine: DateJour): Promise<number> {
    return this.db.transaction('rw', this.db.listes, async () => {
      await this.db.listes.where({ profilId, statut: 'active' }).modify({ statut: 'archivee' });
      return (await this.db.listes.add({ profilId, debutSemaine, statut: 'active' })) as number;
    });
  }

  async motsDeListe(listeId: number): Promise<Mot[]> {
    return (await this.db.mots.where('listeId').equals(listeId).toArray()).sort((a, b) => a.ordre - b.ordre);
  }

  motsDuProfil(profilId: number): Promise<Mot[]> {
    return this.db.mots.where('profilId').equals(profilId).toArray();
  }

  obtenirMot(id: number): Promise<Mot | undefined> {
    return this.db.mots.get(id);
  }

  /** Ajoute un mot à une liste après validation. Lève une erreur avec un message lisible si le mot est refusé. */
  async ajouterMot(listeId: number, saisie: string): Promise<number> {
    const liste = await this.db.listes.get(listeId);
    if (!liste) throw new Error('Liste introuvable.');
    const existants = await this.motsDeListe(listeId);
    const r = validerMot(
      saisie,
      existants.map((m) => m.texte),
    );
    if (!r.ok) throw new Error(r.message);
    const ordre = existants.reduce((max, m) => Math.max(max, m.ordre), -1) + 1;
    return (await this.db.mots.add(nouveauMot(liste.profilId, listeId, r.valeur, ordre))) as number;
  }

  /** Corrige l'orthographe d'un mot ; sa progression repart du premier stade. */
  async corrigerMot(motId: number, saisie: string): Promise<void> {
    const mot = await this.db.mots.get(motId);
    if (!mot) throw new Error('Mot introuvable.');
    const autres = (await this.motsDeListe(mot.listeId)).filter((m) => m.id !== motId);
    const r = validerMot(
      saisie,
      autres.map((m) => m.texte),
    );
    if (!r.ok) throw new Error(r.message);
    if (r.valeur === mot.texte) return;
    // La phrase de contexte peut ne plus contenir le mot corrigé : elle est retirée dans ce cas.
    const garderPhrase = mot.phrase && validerPhrase(mot.phrase, r.valeur).ok;
    await this.db.mots.put({ ...reinitialiserProgression(mot, r.valeur), phrase: garderPhrase ? mot.phrase : undefined });
  }

  async retirerMot(motId: number): Promise<void> {
    const mot = await this.db.mots.get(motId);
    if (!mot) return;
    await this.db.transaction('rw', this.db.mots, this.db.medias, async () => {
      const medias = [mot.photoId, mot.voixId].filter((x): x is number => x !== undefined);
      await this.db.medias.bulkDelete(medias);
      await this.db.mots.delete(motId);
    });
  }

  async definirPhrase(motId: number, saisie: string): Promise<void> {
    const mot = await this.db.mots.get(motId);
    if (!mot) throw new Error('Mot introuvable.');
    const r = validerPhrase(saisie, mot.texte);
    if (!r.ok) throw new Error(r.message);
    await this.db.mots.update(motId, { phrase: r.valeur || undefined });
  }

  /** Associe (ou remplace) un média de type photo ou voix à un mot. */
  async definirMedia(motId: number, type: Media['type'], blob: Blob): Promise<number> {
    const champ = type === 'photo' ? 'photoId' : 'voixId';
    return this.db.transaction('rw', this.db.mots, this.db.medias, async () => {
      const mot = await this.db.mots.get(motId);
      if (!mot) throw new Error('Mot introuvable.');
      const ancien = mot[champ];
      if (ancien !== undefined) await this.db.medias.delete(ancien);
      const id = (await this.db.medias.add({ profilId: mot.profilId, type, blob })) as number;
      await this.db.mots.update(motId, type === 'photo' ? { photoId: id } : { voixId: id });
      return id;
    });
  }

  async retirerMedia(motId: number, type: Media['type']): Promise<void> {
    const champ = type === 'photo' ? 'photoId' : 'voixId';
    await this.db.transaction('rw', this.db.mots, this.db.medias, async () => {
      const mot = await this.db.mots.get(motId);
      if (!mot || mot[champ] === undefined) return;
      await this.db.medias.delete(mot[champ]!);
      await this.db.mots.update(motId, type === 'photo' ? { photoId: undefined } : { voixId: undefined });
    });
  }

  async lireMedia(id: number | undefined): Promise<Blob | undefined> {
    if (id === undefined) return undefined;
    return (await this.db.medias.get(id))?.blob;
  }

  // ---------- Séances ----------

  seanceDuJour(profilId: number, jour: DateJour): Promise<Seance | undefined> {
    return this.db.seances.where({ profilId, date: jour }).first();
  }

  async derniereSeance(profilId: number): Promise<Seance | undefined> {
    const toutes = await this.db.seances.where('profilId').equals(profilId).toArray();
    return toutes.sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  }

  async creerSeance(profilId: number, jour: DateJour, elements: ElementSeance[]): Promise<Seance> {
    const s: Seance = { profilId, date: jour, elements, position: 0, terminee: false };
    s.id = (await this.db.seances.add(s)) as number;
    return s;
  }

  /**
   * Enregistre la réponse à l'élément courant de la séance : progression du mot, étoiles,
   * badges, et, si c'était le dernier mot, fin de séance (série, badges, collection).
   */
  async enregistrerReponse(
    seanceId: number,
    reponse: Reponse,
    jour: DateJour,
    catalogue: readonly string[],
  ): Promise<ResultatReponse> {
    return this.avancer(seanceId, reponse, jour, catalogue);
  }

  /** Passe l'élément courant sans réponse (mot retiré par le parent pendant la séance). */
  async ignorerElement(seanceId: number, jour: DateJour, catalogue: readonly string[]): Promise<ResultatReponse> {
    return this.avancer(seanceId, null, jour, catalogue);
  }

  private async avancer(
    seanceId: number,
    reponse: Reponse | null,
    jour: DateJour,
    catalogue: readonly string[],
  ): Promise<ResultatReponse> {
    const d = this.db;
    return d.transaction('rw', [d.seances, d.mots, d.recompenses, d.listes], async () => {
      const seance = await d.seances.get(seanceId);
      if (!seance || seance.terminee) throw new Error('Séance introuvable ou déjà terminée.');
      const el = seance.elements[seance.position];
      const mot = await d.mots.get(el.motId);
      let motMaj: Mot | undefined;
      if (reponse) {
        if (!mot) throw new Error('Mot introuvable.');
        motMaj = appliquerReponse(mot, reponse, jour);
        await d.mots.put(motMaj);
      }

      let r = await this.lireRecompenses(seance.profilId);
      if (reponse?.correcte) r = ajouterEtoiles(r, ETOILES_PREMIER_COUP);

      const position = seance.position + 1;
      const terminee = position >= seance.elements.length;
      let elementDebloque: string | undefined;
      if (terminee) {
        r = mettreAJourSerie(r, jour);
        const deblocage = debloquerElement(r, catalogue);
        r = deblocage.recompenses;
        elementDebloque = deblocage.element;
      }

      const active = await d.listes.where({ profilId: seance.profilId, statut: 'active' }).first();
      const motsProfil = await d.mots.where('profilId').equals(seance.profilId).toArray();
      const badges = attribuerBadges(r, { listeActiveAcquise: listeEntierementAcquise(motsProfil, active?.id) });
      r = badges.recompenses;

      await d.recompenses.put(r);
      await d.seances.update(seanceId, { position, terminee });
      return { mot: motMaj, recompenses: r, nouveauxBadges: badges.nouveaux, terminee, elementDebloque };
    });
  }

  /** Ajoute des étoiles hors progression (recopie réussie, dictée pour le plaisir). */
  async gagnerEtoiles(profilId: number, n: number): Promise<{ recompenses: Recompenses; nouveauxBadges: Badge[] }> {
    const d = this.db;
    return d.transaction('rw', [d.recompenses, d.mots, d.listes], async () => {
      const active = await d.listes.where({ profilId, statut: 'active' }).first();
      const mots = await d.mots.where('profilId').equals(profilId).toArray();
      const b = attribuerBadges(ajouterEtoiles(await this.lireRecompenses(profilId), n), {
        listeActiveAcquise: listeEntierementAcquise(mots, active?.id),
      });
      await d.recompenses.put(b.recompenses);
      return { recompenses: b.recompenses, nouveauxBadges: b.nouveaux };
    });
  }
}

export interface ResultatReponse {
  mot?: Mot;
  recompenses: Recompenses;
  nouveauxBadges: Badge[];
  terminee: boolean;
  elementDebloque?: string;
}

export const depot = new Depot();
