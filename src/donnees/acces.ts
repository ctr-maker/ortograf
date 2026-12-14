import {
  creerEmpreinte,
  enregistrerEchec,
  estBloque,
  etatInitial,
  secondesRestantes,
  verifierPin,
  type EmpreintePin,
  type EtatBlocage,
} from '../domaine/pin';
import type { Depot } from './depot';

const CLE_PIN = 'pin';
const CLE_BLOCAGE = 'blocagePin';

export type ResultatPin = { ok: true } | { ok: false; bloque: boolean; secondes: number };

export async function pinDefini(depot: Depot): Promise<boolean> {
  return (await depot.lireParametre<EmpreintePin>(CLE_PIN)) !== undefined;
}

export async function definirPin(depot: Depot, pin: string): Promise<void> {
  await depot.ecrireParametre(CLE_PIN, await creerEmpreinte(pin));
  await depot.ecrireParametre(CLE_BLOCAGE, etatInitial());
}

export async function lireBlocage(depot: Depot): Promise<EtatBlocage> {
  return (await depot.lireParametre<EtatBlocage>(CLE_BLOCAGE)) ?? etatInitial();
}

/** Vérifie un code ; le blocage est enregistré dans `parametres` pour résister au rechargement. */
export async function essayerPin(depot: Depot, pin: string, maintenant = Date.now()): Promise<ResultatPin> {
  const blocage = await lireBlocage(depot);
  if (estBloque(blocage, maintenant)) return { ok: false, bloque: true, secondes: secondesRestantes(blocage, maintenant) };
  const empreinte = await depot.lireParametre<EmpreintePin>(CLE_PIN);
  if (empreinte && (await verifierPin(pin, empreinte))) {
    await depot.ecrireParametre(CLE_BLOCAGE, etatInitial());
    return { ok: true };
  }
  const suivant = enregistrerEchec(blocage, maintenant);
  await depot.ecrireParametre(CLE_BLOCAGE, suivant);
  return { ok: false, bloque: estBloque(suivant, maintenant), secondes: secondesRestantes(suivant, maintenant) };
}
