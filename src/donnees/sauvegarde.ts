import { ecartJours, type DateJour } from '../domaine/dates';
import { convertirListesV1, convertirSeanceV1, type ListeV1, type SeanceV1 } from '../domaine/conversion';
import type { OrtografDB } from './db';

export const FORMAT_SAUVEGARDE = 'ortograf-sauvegarde';
export const VERSION_SAUVEGARDE = 2;
export const JOURS_AVANT_RAPPEL = 30;

const TABLES = ['parametres', 'profils', 'listes', 'mots', 'medias', 'seances', 'recompenses'] as const;
type NomTable = (typeof TABLES)[number];

interface MediaExporte {
  id: number;
  profilId: number;
  type: 'photo' | 'voix';
  mime: string;
  base64: string;
}

export interface FichierSauvegarde {
  format: typeof FORMAT_SAUVEGARDE;
  version: number;
  creeLe: string;
  donnees: Record<NomTable, unknown[]>;
}

export class SauvegardeInvalide extends Error {}

async function blobVersBase64(blob: Blob): Promise<string> {
  const octets = new Uint8Array(await blob.arrayBuffer());
  let binaire = '';
  const bloc = 0x8000;
  for (let i = 0; i < octets.length; i += bloc) {
    binaire += String.fromCharCode(...octets.subarray(i, i + bloc));
  }
  return btoa(binaire);
}

function base64VersBlob(base64: string, mime: string): Blob {
  const binaire = atob(base64);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return new Blob([octets], { type: mime });
}

export function nomDuFichier(jour: DateJour): string {
  return `ortograf-sauvegarde-${jour}.json`;
}

/** Construit le contenu de la sauvegarde complète, médias encodés en base64. */
export async function exporterDonnees(db: OrtografDB, maintenant = new Date()): Promise<FichierSauvegarde> {
  return db.transaction('r', db.tablesDeDonnees, async () => {
    const donnees = {} as Record<NomTable, unknown[]>;
    for (const t of TABLES) {
      if (t === 'medias') continue;
      donnees[t] = await db.table(t).toArray();
    }
    const medias = await db.medias.toArray();
    donnees.medias = await Promise.all(
      medias.map(
        async (m): Promise<MediaExporte> => ({
          id: m.id!,
          profilId: m.profilId,
          type: m.type,
          mime: m.blob.type,
          base64: await blobVersBase64(m.blob),
        }),
      ),
    );
    return { format: FORMAT_SAUVEGARDE, version: VERSION_SAUVEGARDE, creeLe: maintenant.toISOString(), donnees };
  });
}

/** Version 1 → 2 : listes de la semaine nommées, séances converties (comme la migration de la base). */
function convertirFichierV1(f: FichierSauvegarde): FichierSauvegarde {
  return {
    ...f,
    version: VERSION_SAUVEGARDE,
    donnees: {
      ...f.donnees,
      listes: convertirListesV1(f.donnees.listes as ListeV1[]),
      seances: (f.donnees.seances as SeanceV1[]).map(convertirSeanceV1),
    },
  };
}

/** Vérifie le format, la version et la structure d'un fichier, sans toucher à la base. */
export function lireSauvegarde(texte: string): FichierSauvegarde {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    throw new SauvegardeInvalide("Ce fichier n'est pas une sauvegarde Ortograf (contenu illisible).");
  }
  const f = brut as Partial<FichierSauvegarde>;
  if (!f || typeof f !== 'object' || f.format !== FORMAT_SAUVEGARDE) {
    throw new SauvegardeInvalide("Ce fichier n'est pas une sauvegarde Ortograf.");
  }
  if (typeof f.version !== 'number' || f.version < 1 || f.version > VERSION_SAUVEGARDE) {
    throw new SauvegardeInvalide(`Version de sauvegarde non prise en charge (${String(f.version)}).`);
  }
  if (!f.donnees || typeof f.donnees !== 'object') throw new SauvegardeInvalide('La sauvegarde ne contient pas de données.');
  for (const t of TABLES) {
    const lignes = (f.donnees as Record<string, unknown>)[t];
    if (!Array.isArray(lignes) || lignes.some((l) => !l || typeof l !== 'object')) {
      throw new SauvegardeInvalide(`La sauvegarde est incomplète ou abîmée (table « ${t} »).`);
    }
  }
  for (const m of f.donnees.medias as Partial<MediaExporte>[]) {
    if (typeof m.base64 !== 'string' || typeof m.mime !== 'string' || typeof m.id !== 'number') {
      throw new SauvegardeInvalide('La sauvegarde contient un média abîmé.');
    }
  }
  // Les anciennes versions du format sont converties ici vers la version courante.
  if (f.version === 1) return convertirFichierV1(f as FichierSauvegarde);
  return f as FichierSauvegarde;
}

/** Remplace toutes les données de la base par celles de la sauvegarde, en une seule transaction. */
export async function importerDonnees(db: OrtografDB, fichier: FichierSauvegarde): Promise<void> {
  const medias = (fichier.donnees.medias as MediaExporte[]).map((m) => ({
    id: m.id,
    profilId: m.profilId,
    type: m.type,
    blob: base64VersBlob(m.base64, m.mime),
  }));
  await db.transaction('rw', db.tablesDeDonnees, async () => {
    for (const t of TABLES) await db.table(t).clear();
    for (const t of TABLES) {
      const lignes = t === 'medias' ? medias : fichier.donnees[t];
      await db.table(t).bulkAdd(lignes);
    }
  });
}

export function rappelDeSauvegardeDu(derniere: DateJour | undefined, jour: DateJour): boolean {
  return derniere === undefined || ecartJours(derniere, jour) > JOURS_AVANT_RAPPEL;
}
