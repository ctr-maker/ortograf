import { aujourdhui } from '../domaine/dates';
import type { OrtografDB } from './db';
import { Depot } from './depot';
import { exporterDonnees, nomDuFichier } from './sauvegarde';

export const CLE_DERNIERE_SAUVEGARDE = 'derniereSauvegarde';

/** Exporte la sauvegarde complète dans un fichier téléchargé, puis enregistre la date de sauvegarde. */
export async function telechargerSauvegarde(db: OrtografDB): Promise<string> {
  const jour = aujourdhui();
  const contenu = await exporterDonnees(db);
  const blob = new Blob([JSON.stringify(contenu)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomDuFichier(jour);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  await new Depot(db).ecrireParametre(CLE_DERNIERE_SAUVEGARDE, jour);
  return a.download;
}
