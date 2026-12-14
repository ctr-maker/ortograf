<script lang="ts">
  /**
   * Déroulement d'une séance : enchaînement des mots, enregistrement de chaque réponse,
   * reprise après interruption, fin de séance avec récompenses. En mode « pour le plaisir »,
   * seules les étoiles sont gagnées (pas de progression ni d'élément de collection).
   */
  import { onMount } from 'svelte';
  import ExerciceMot from '../../composants/ExerciceMot.svelte';
  import { aujourdhui } from '../../domaine/dates';
  import { ETOILES_PREMIER_COUP, ETOILES_RECOPIE, serieCourante, type Badge } from '../../domaine/recompenses';
  import { composerSeance, composerSeancePlaisir } from '../../domaine/seance';
  import type { ElementSeance, Mot, Recompenses } from '../../domaine/types';
  import { elementCollection, IDS_COLLECTION, type ElementCollection } from '../../donnees/collection';
  import { depot } from '../../donnees/depot';
  import { sonRecompense } from '../../medias/sons';
  import { etat, retour, voixDetectee } from '../../etat.svelte';
  import { audioDisponible } from './audio';

  interface Props {
    profilId: number;
    plaisir: boolean;
  }
  let { profilId, plaisir }: Props = $props();

  interface Courant {
    index: number;
    element: ElementSeance;
    mot: Mot;
    photo?: Blob;
    voix?: Blob;
  }

  let seanceId: number | undefined;
  let elements = $state<ElementSeance[]>([]);
  let courant = $state<Courant | null>(null);
  let fini = $state(false);
  let vide = $state(false);
  let etoilesGagnees = $state(0);
  let badgesGagnes = $state<Badge[]>([]);
  let annonce = $state<Badge[]>([]);
  let debloque = $state<ElementCollection | undefined>();
  let recompenses = $state<Recompenses | undefined>();

  const jour = aujourdhui();
  const audio = (m: Mot) => audioDisponible(m, etat.voixFr);

  onMount(async () => {
    await voixDetectee();
    const mots = await depot.motsDuProfil(profilId);
    const liste = await depot.listeActive(profilId);
    let depart = 0;
    if (plaisir) {
      elements = composerSeancePlaisir(mots, liste?.id, audio);
    } else {
      let s = await depot.seanceDuJour(profilId, jour);
      if (!s) {
        const e = composerSeance({ mots, listeActiveId: liste?.id, jour, audioDisponible: audio });
        if (e.length > 0) s = await depot.creerSeance(profilId, jour, e);
      }
      if (!s || s.terminee) {
        vide = true;
        return;
      }
      seanceId = s.id;
      elements = s.elements;
      depart = s.position;
    }
    if (elements.length === 0) {
      vide = true;
      return;
    }
    await charger(depart);
  });

  async function charger(index: number) {
    if (index >= elements.length) {
      await terminer();
      return;
    }
    const element = elements[index];
    const mot = await depot.obtenirMot(element.motId);
    if (!mot) {
      // Mot retiré par le parent entre-temps : on passe au suivant.
      if (seanceId !== undefined) {
        const res = await depot.ignorerElement(seanceId, jour, IDS_COLLECTION);
        if (res.elementDebloque) debloque = elementCollection(res.elementDebloque);
        annoncer(res.nouveauxBadges);
      }
      return charger(index + 1);
    }
    courant = {
      index,
      element,
      mot,
      photo: await depot.lireMedia(mot.photoId),
      voix: await depot.lireMedia(mot.voixId),
    };
  }

  function annoncer(b: Badge[]) {
    if (b.length === 0) return;
    badgesGagnes = [...badgesGagnes, ...b];
    annonce = b;
    sonRecompense();
  }

  async function surReponse(r: { correcte: boolean; positionsRatees: number[] }) {
    if (!courant) return;
    if (plaisir) {
      if (r.correcte) {
        etoilesGagnees += ETOILES_PREMIER_COUP;
        const g = await depot.gagnerEtoiles(profilId, ETOILES_PREMIER_COUP);
        annoncer(g.nouveauxBadges);
      }
      return;
    }
    const res = await depot.enregistrerReponse(
      seanceId!,
      { correcte: r.correcte, exercice: courant.element.exercice, positionsRatees: r.positionsRatees },
      jour,
      IDS_COLLECTION,
    );
    if (r.correcte) etoilesGagnees += ETOILES_PREMIER_COUP;
    recompenses = res.recompenses;
    if (res.elementDebloque) debloque = elementCollection(res.elementDebloque);
    annoncer(res.nouveauxBadges);
  }

  async function surRecopie() {
    etoilesGagnees += ETOILES_RECOPIE;
    const g = await depot.gagnerEtoiles(profilId, ETOILES_RECOPIE);
    recompenses = g.recompenses;
    annoncer(g.nouveauxBadges);
  }

  async function suivant() {
    if (!courant) return;
    await charger(courant.index + 1);
  }

  async function terminer() {
    courant = null;
    fini = true;
    recompenses = await depot.lireRecompenses(profilId);
    sonRecompense();
  }

  function quitter() {
    retour();
  }
</script>

<div class="page seance">
  <div class="barre">
    <button type="button" class="quitter" onclick={quitter} aria-label="Quitter la séance">✕</button>
    {#if elements.length > 0 && !fini}
      <div class="progression" aria-label="Mot {(courant?.index ?? 0) + 1} sur {elements.length}">
        <div style="width: {(100 * (courant?.index ?? 0)) / elements.length}%"></div>
      </div>
      <span class="numero">{(courant?.index ?? 0) + 1}/{elements.length}</span>
    {/if}
    <span class="total">⭐ +{etoilesGagnees}</span>
  </div>

  {#if vide}
    <div class="fin">
      <p class="titre-fin">Rien à travailler pour l’instant.</p>
      <button type="button" class="principal grand" onclick={quitter}>Retour</button>
    </div>
  {:else if fini}
    <div class="fin">
      <p class="titre-fin">🎉 {plaisir ? 'Dictée terminée !' : 'Séance terminée !'}</p>
      <p class="gain">+{etoilesGagnees} ⭐ · total {recompenses?.etoiles ?? 0} ⭐</p>
      {#if !plaisir && recompenses}
        <p class="gain">🔥 Série : {serieCourante(recompenses, jour)} jour{serieCourante(recompenses, jour) > 1 ? 's' : ''}</p>
      {/if}
      {#if debloque}
        <div class="nouveau">
          <p>Nouveau dans ta collection :</p>
          <span class="illustration">{debloque.illustration}</span>
          <strong>{debloque.nom}</strong>
        </div>
      {/if}
      {#if badgesGagnes.length > 0}
        <div class="badges">
          {#each badgesGagnes as b (b.id)}<span>{b.emoji} {b.nom}</span>{/each}
        </div>
      {/if}
      <button type="button" class="principal grand" onclick={quitter}>Continuer</button>
    </div>
  {:else if courant}
    {#key courant.index}
      <ExerciceMot
        mot={courant.mot}
        exercice={courant.element.exercice}
        photo={courant.photo}
        voix={courant.voix}
        onReponse={surReponse}
        onRecopieReussie={surRecopie}
        onSuivant={suivant}
      />
    {/key}
  {/if}
</div>

{#if annonce.length > 0}
  <div class="fond-annonce" role="dialog" aria-modal="true" aria-label="Nouveau badge">
    <div class="annonce">
      <p>Nouveau badge !</p>
      {#each annonce as b (b.id)}
        <span class="emoji">{b.emoji}</span>
        <strong>{b.nom}</strong>
      {/each}
      <button type="button" class="principal grand" onclick={() => (annonce = [])}>Super !</button>
    </div>
  </div>
{/if}

<style>
  .seance {
    height: 100dvh;
  }
  .barre {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
  }
  .quitter {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: #e3e8f2;
    font-size: 1.2rem;
  }
  .progression {
    flex: 1;
    height: 12px;
    background: #e3e8f2;
    border-radius: 6px;
    overflow: hidden;
  }
  .progression div {
    height: 100%;
    background: #2f9e5a;
    transition: width 300ms;
  }
  .numero {
    color: #4a5368;
    font-weight: 600;
  }
  .total {
    font-weight: 700;
    color: #b57b00;
    margin-left: auto;
  }
  .fin {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 16px;
    text-align: center;
  }
  .titre-fin {
    font-size: 2rem;
    font-weight: 800;
    margin: 0;
  }
  .gain {
    font-size: 1.3rem;
    margin: 0;
  }
  .nouveau {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: #fff;
    border-radius: 20px;
    padding: 16px 28px;
    animation: rebond 700ms ease-out;
  }
  .nouveau p {
    margin: 0;
  }
  .illustration {
    font-size: 5rem;
  }
  .badges {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-weight: 600;
  }
  .fond-annonce {
    position: fixed;
    inset: 0;
    background: rgba(20, 26, 40, 0.55);
    display: grid;
    place-items: center;
    z-index: 60;
  }
  .annonce {
    background: #fff;
    border-radius: 24px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    animation: rebond 600ms ease-out;
  }
  .annonce p {
    margin: 0;
    font-size: 1.4rem;
    font-weight: 800;
  }
  .emoji {
    font-size: 5rem;
  }
  @keyframes rebond {
    0% {
      transform: scale(0.3);
    }
    60% {
      transform: scale(1.1);
    }
    100% {
      transform: scale(1);
    }
  }
</style>
