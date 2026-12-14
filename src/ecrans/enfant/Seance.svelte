<script lang="ts">
  /**
   * Déroulement d'une séance (d'une liste, « Au hasard », ou reprise) : enchaînement des mots,
   * enregistrement de chaque réponse, fin de séance avec récompenses. Une séance de liste reprend
   * toute la liste ; sa première réussite sans faute rapporte un animal.
   */
  import { onMount } from 'svelte';
  import ExerciceMot from '../../composants/ExerciceMot.svelte';
  import { aujourdhui } from '../../domaine/dates';
  import { ETOILES_PREMIER_COUP, ETOILES_RECOPIE, serieCourante, type Badge } from '../../domaine/recompenses';
  import { composerSeanceHasard, composerSeanceListe } from '../../domaine/seance';
  import type { ElementSeance, Mot, Recompenses, SourceSeance, Theme } from '../../domaine/types';
  import { elementCollection, IDS_COLLECTION, type ElementCollection } from '../../donnees/collection';
  import { depot, type ResultatReponse } from '../../donnees/depot';
  import { sonRecompense } from '../../medias/sons';
  import { etat, reecrireHistorique, retour, voixDetectee, type Demarrage } from '../../etat.svelte';
  import { audioDisponible } from './audio';

  interface Props {
    profilId: number;
    demarrage: Demarrage;
  }
  let { profilId, demarrage }: Props = $props();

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
  /** Vrai s'il n'y a aucun mot à travailler (liste vidée entre-temps, rien « au hasard »). */
  let vide = $state(false);
  let source = $state<SourceSeance | undefined>();
  let theme = $state<Theme>('classique');
  /** Ce que la fin de la séance a dit de la liste (déjà réussie, animal). */
  let finDeListe = $state<Pick<ResultatReponse, 'listeDejaReussie' | 'animalDeLaListe'>>({});
  let etoilesGagnees = $state(0);
  let badgesGagnes = $state<Badge[]>([]);
  let annonce = $state<Badge[]>([]);
  let debloque = $state<ElementCollection | undefined>();
  let recompenses = $state<Recompenses | undefined>();
  /** Bilan de la séance terminée, pour expliquer le résultat. */
  let bilan = $state<{ fautes: number; repondus: number; complete: boolean } | undefined>();
  /** Animal déjà gagné par la liste relancée, pour le rappeler à l'enfant. */
  const animalConnu = $derived(finDeListe.animalDeLaListe ? elementCollection(finDeListe.animalDeLaListe) : undefined);

  const jour = aujourdhui();
  /** Couleurs des confettis du thème girly. */
  const CONFETTIS = ['#ff8cc6', '#b48ae6', '#7fd8be', '#ffd36e', '#ff9fb0'];
  const audio = (m: Mot) => audioDisponible(m, etat.voixFr);

  onMount(async () => {
    await voixDetectee();
    theme = (await depot.obtenirProfil(profilId))?.theme ?? 'classique';
    const d = demarrage;
    let depart = 0;
    if ('reprise' in d) {
      const s = await depot.seanceEnCours(profilId, jour);
      if (!s) {
        vide = true;
        return;
      }
      seanceId = s.id;
      source = s.source;
      elements = s.elements;
      depart = s.position;
    } else {
      const mots = await depot.motsDuProfil(profilId);
      source = d.source;
      const e =
        d.source.type === 'liste'
          ? composerSeanceListe({ mots, listeId: d.source.listeId, audioDisponible: audio, hasard: Math.random })
          : composerSeanceHasard({ mots, jour, audioDisponible: audio, hasard: Math.random });
      if (e.length === 0) {
        vide = true;
        return;
      }
      const s = await depot.demarrerSeance(profilId, jour, d.source, e);
      reecrireHistorique({ nom: 'seance', profilId, demarrage: { reprise: true } });
      seanceId = s.id;
      elements = s.elements;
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
        noter(await depot.ignorerElement(seanceId, jour, IDS_COLLECTION));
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

  /** Retient ce qu'une réponse a changé : récompenses, animal, badges, et en fin de séance l'état de la liste. */
  function noter(res: ResultatReponse) {
    recompenses = res.recompenses;
    if (res.elementDebloque) debloque = elementCollection(res.elementDebloque);
    if (res.terminee) finDeListe = { listeDejaReussie: res.listeDejaReussie, animalDeLaListe: res.animalDeLaListe };
    annoncer(res.nouveauxBadges);
  }

  async function surReponse(r: { correcte: boolean; positionsRatees: number[] }) {
    if (!courant) return;
    const res = await depot.enregistrerReponse(
      seanceId!,
      { correcte: r.correcte, exercice: courant.element.exercice, positionsRatees: r.positionsRatees },
      jour,
      IDS_COLLECTION,
    );
    if (r.correcte) etoilesGagnees += ETOILES_PREMIER_COUP;
    noter(res);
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
    if (seanceId !== undefined) {
      const s = await depot.obtenirSeance(seanceId);
      if (s) bilan = { fautes: s.fautes, repondus: s.repondus, complete: s.repondus === s.elements.length };
    }
    sonRecompense();
  }

  function quitter() {
    retour();
  }
</script>

<div class="page seance theme-enfant" data-theme={theme}>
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
      <button type="button" class="secondaire grand" onclick={quitter}>Retour</button>
    </div>
  {:else if fini}
    <div class="confettis" aria-hidden="true">
      {#each Array.from({ length: 36 }, (_, i) => i) as i (i)}
        <span style="--x: {(i * 37) % 100}%; --delai: {(i % 12) * 0.12}s; --duree: {2.2 + (i % 5) * 0.35}s; --c: {CONFETTIS[i % CONFETTIS.length]}; --r: {(i * 47) % 360}deg"
          >{i % 6 === 0 ? '♡' : ''}</span
        >
      {/each}
    </div>
    <div class="fin" data-fin={source?.type ?? 'reprise'}>
      <p class="titre-fin">🎉 Séance terminée !</p>
      <p class="gain">+{etoilesGagnees} ⭐ · total {recompenses?.etoiles ?? 0} ⭐</p>
      {#if recompenses}
        <p class="gain">🔥 Série : {serieCourante(recompenses, jour)} jour{serieCourante(recompenses, jour) > 1 ? 's' : ''}</p>
      {/if}
      {#if debloque}
        <div class="nouveau">
          <p>Liste réussie ! Nouveau dans ta collection :</p>
          <span class="illustration">{debloque.illustration}</span>
          <strong>{debloque.nom}</strong>
        </div>
      {:else if source?.type === 'liste' && bilan}
        {#if finDeListe.listeDejaReussie && bilan.fautes === 0}
          <div class="nouveau deja">
            <p>Bravo, sans aucune faute ! Tu as déjà gagné l’animal de cette liste.</p>
            {#if animalConnu}
              <span class="illustration">{animalConnu.illustration}</span>
              <strong>{animalConnu.nom}</strong>
            {/if}
          </div>
        {:else if finDeListe.listeDejaReussie}
          <p class="encouragement">💪 Bien joué ! Continue à t’entraîner sur cette liste.</p>
        {:else if bilan.fautes > 0 || !bilan.complete}
          <p class="encouragement">💪 Bien joué ! Réussis toute la liste sans faute pour gagner son animal.</p>
        {:else}
          <p class="encouragement">🏆 Liste réussie, sans aucune faute !</p>
        {/if}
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
    background: var(--neutre);
    font-size: 1.2rem;
  }
  .progression {
    flex: 1;
    height: 12px;
    background: var(--neutre);
    border-radius: 6px;
    overflow: hidden;
  }
  .progression div {
    height: 100%;
    background: var(--succes);
    transition: width 300ms;
  }
  .numero {
    color: var(--texte-doux);
    font-weight: 600;
  }
  .total {
    font-weight: 700;
    color: var(--etoile);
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
  .encouragement {
    font-size: 1.15rem;
    font-weight: 600;
    margin: 0;
    max-width: 22em;
  }
  .nouveau {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--carte);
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
    background: var(--carte);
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
