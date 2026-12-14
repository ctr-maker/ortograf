import { aujourdhui, type DateJour } from '../domaine/dates';
import { appliquerReponse, reinitialiserProgression, type Reponse } from '../domaine/progression';
import {
  ETOILES_PREMIER_COUP,
  ajouterEtoiles,
  attribuerBadges,
  debloquerElement,
  listeReussieParSeance,
  mettreAJourSerie,
  type Badge,
} from '../domaine/recompenses';
import { uneListeAcquise } from '../domaine/seance';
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
  type SourceSeance,
} from '../domaine/types';
import { validerMot, validerNomListe, validerPhrase } from '../domaine/validation';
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

  /** Toutes les listes du profil, masquées comprises, de la plus récente à la plus ancienne. */
  async listesDuProfil(profilId: number): Promise<Liste[]> {
    const listes = await this.db.listes.where('profilId').equals(profilId).toArray();
    return listes.sort((a, b) => (a.creeLe !== b.creeLe ? (a.creeLe < b.creeLe ? 1 : -1) : b.id! - a.id!));
  }

  obtenirListe(id: number): Promise<Liste | undefined> {
    return this.db.listes.get(id);
  }

  /** Crée une liste nommée. Lève une erreur au message lisible si le nom est refusé. */
  async creerListe(profilId: number, saisieNom: string, jour: DateJour = aujourdhui()): Promise<number> {
    return this.db.transaction('rw', this.db.listes, async () => {
      const r = validerNomListe(saisieNom, (await this.listesDuProfil(profilId)).map((l) => l.nom));
      if (!r.ok) throw new Error(r.message);
      return (await this.db.listes.add({ profilId, nom: r.valeur, masquee: false, creeLe: jour })) as number;
    });
  }

  /** Renomme une liste, avec les règles de la création ; les mots et leur progression ne changent pas. */
  async renommerListe(listeId: number, saisieNom: string): Promise<void> {
    await this.db.transaction('rw', this.db.listes, async () => {
      const liste = await this.db.listes.get(listeId);
      if (!liste) throw new Error('Liste introuvable.');
      const autres = (await this.listesDuProfil(liste.profilId)).filter((l) => l.id !== listeId);
      const r = validerNomListe(saisieNom, autres.map((l) => l.nom));
      if (!r.ok) throw new Error(r.message);
      await this.db.listes.update(listeId, { nom: r.valeur });
    });
  }

  /** Masque ou réaffiche une liste pour l'enfant. */
  async definirMasquage(listeId: number, masquee: boolean): Promise<void> {
    await this.db.listes.update(listeId, { masquee });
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

  /**
   * Ajoute plusieurs mots en une transaction, à la suite de la liste. Chaque mot est revalidé au moment
   * de l'écriture : un mot devenu invalide ou déjà présent depuis l'aperçu est ignoré.
   * Renvoie les identifiants des mots ajoutés.
   */
  async ajouterMots(listeId: number, saisies: readonly string[]): Promise<number[]> {
    return this.db.transaction('rw', this.db.listes, this.db.mots, async () => {
      const liste = await this.db.listes.get(listeId);
      if (!liste) throw new Error('Liste introuvable.');
      const existants = await this.motsDeListe(listeId);
      const textes = existants.map((m) => m.texte);
      let ordre = existants.reduce((max, m) => Math.max(max, m.ordre), -1) + 1;
      const ids: number[] = [];
      for (const saisie of saisies) {
        const r = validerMot(saisie, textes);
        if (!r.ok) continue;
        textes.push(r.valeur);
        ids.push((await this.db.mots.add(nouveauMot(liste.profilId, listeId, r.valeur, ordre++))) as number);
      }
      return ids;
    });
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

  /** La séance en cours du profil, si elle date de ce jour ; une séance inachevée d'un autre jour n'est pas reprise. */
  seanceEnCours(profilId: number, jour: DateJour): Promise<Seance | undefined> {
    return this.db.seances.where({ profilId, date: jour }).filter((s) => s.etat === 'en-cours').first();
  }

  obtenirSeance(id: number): Promise<Seance | undefined> {
    return this.db.seances.get(id);
  }

  /** Passe à l'état « abandonnée » toute séance en cours du profil ; les progrès des mots restent. */
  async abandonnerSeanceEnCours(profilId: number): Promise<void> {
    await this.db.seances.where('profilId').equals(profilId).filter((s) => s.etat === 'en-cours').modify({ etat: 'abandonnee' });
  }

  async derniereSeance(profilId: number): Promise<Seance | undefined> {
    const toutes = await this.db.seances.where('profilId').equals(profilId).toArray();
    return toutes.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.id! - a.id!))[0];
  }

  /** Démarre une séance ; la séance en cours du profil, s'il y en a une, est abandonnée dans la même transaction. */
  async demarrerSeance(profilId: number, jour: DateJour, source: SourceSeance, elements: ElementSeance[]): Promise<Seance> {
    return this.db.transaction('rw', this.db.seances, async () => {
      await this.abandonnerSeanceEnCours(profilId);
      // Copie en objets simples : la source peut venir de l'état réactif de navigation (proxy non clonable par IndexedDB).
      const copie: SourceSeance = source.type === 'liste' ? { type: 'liste', listeId: source.listeId } : { type: 'hasard' };
      const s: Seance = {
        profilId,
        date: jour,
        source: copie,
        elements: elements.map((e) => ({ ...e })),
        position: 0,
        fautes: 0,
        repondus: 0,
        etat: 'en-cours',
      };
      s.id = (await this.db.seances.add(s)) as number;
      return s;
    });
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
      if (!seance || seance.etat !== 'en-cours') throw new Error('Séance introuvable ou déjà terminée.');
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
      const repondus = seance.repondus + (reponse ? 1 : 0);
      const fautes = seance.fautes + (reponse && !reponse.correcte ? 1 : 0);
      const terminee = position >= seance.elements.length;
      let elementDebloque: string | undefined;
      let listeDejaReussie: boolean | undefined;
      let animalDeLaListe: string | undefined;
      if (terminee) {
        r = mettreAJourSerie(r, jour);
        // Seule une séance de liste peut rapporter un animal, une seule fois par liste (décision 2).
        if (seance.source.type === 'liste') {
          const listeId = seance.source.listeId;
          const liste = await d.listes.get(listeId);
          if (liste) {
            listeDejaReussie = liste.reussieLe !== undefined;
            animalDeLaListe = liste.animal;
            const motsListe = await d.mots.where('listeId').equals(listeId).toArray();
            const finale = { ...seance, repondus, fautes, etat: 'terminee' as const };
            if (!listeDejaReussie && listeReussieParSeance(finale, listeId, motsListe)) {
              const deblocage = debloquerElement(r, catalogue);
              r = deblocage.recompenses;
              elementDebloque = deblocage.element;
              animalDeLaListe = elementDebloque;
              const maj: Partial<Liste> = { reussieLe: jour };
              if (elementDebloque) maj.animal = elementDebloque;
              await d.listes.update(listeId, maj);
            }
          }
        }
      }

      const motsProfil = await d.mots.where('profilId').equals(seance.profilId).toArray();
      const badges = attribuerBadges(r, { uneListeAcquise: uneListeAcquise(motsProfil) });
      r = badges.recompenses;

      await d.recompenses.put(r);
      await d.seances.update(seanceId, { position, repondus, fautes, etat: terminee ? 'terminee' : 'en-cours' });
      return { mot: motMaj, recompenses: r, nouveauxBadges: badges.nouveaux, terminee, elementDebloque, listeDejaReussie, animalDeLaListe };
    });
  }

  /** Ajoute des étoiles hors progression (recopie réussie après une erreur). */
  async gagnerEtoiles(profilId: number, n: number): Promise<{ recompenses: Recompenses; nouveauxBadges: Badge[] }> {
    const d = this.db;
    return d.transaction('rw', [d.recompenses, d.mots], async () => {
      const mots = await d.mots.where('profilId').equals(profilId).toArray();
      const b = attribuerBadges(ajouterEtoiles(await this.lireRecompenses(profilId), n), {
        uneListeAcquise: uneListeAcquise(mots),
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
  /** Élément de collection gagné par la première réussite de la liste. */
  elementDebloque?: string;
  /** En fin de séance de liste : vrai si la liste était déjà réussie avant cette séance. */
  listeDejaReussie?: boolean;
  /** En fin de séance de liste : l'animal que la liste a rapporté, s'il est connu. */
  animalDeLaListe?: string;
}

export const depot = new Depot();
