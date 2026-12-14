<script lang="ts">
  /**
   * Un exercice sur un mot (spec exercices-orthographe) : copie flash, mot à trous ou dictée,
   * puis retour de réussite, ou correction avec recopie obligatoire jusqu'à une copie exacte.
   * Aucune forme fautive ne reste affichée.
   */
  import { onDestroy, onMount } from 'svelte';
  import { ETOILES_PREMIER_COUP, ETOILES_RECOPIE } from '../domaine/recompenses';
  import { choisirTrous } from '../domaine/trous';
  import type { Exercice, Mot } from '../domaine/types';
  import { positionsRatees, verifierReponse, normaliser } from '../domaine/verification';
  import { LONGUEUR_MAX_MOT } from '../domaine/validation';
  import { arreterPrononciation, prononcer } from '../medias/prononciation';
  import { sonErreur, sonReussite } from '../medias/sons';
  import Clavier from './Clavier.svelte';
  import ImageBlob from './ImageBlob.svelte';

  const DUREE_FLASH_MS = 3000;

  interface Props {
    mot: Mot;
    exercice: Exercice;
    photo?: Blob;
    voix?: Blob;
    /** Première validation : bonne réponse du premier coup ou erreur. */
    onReponse: (r: { correcte: boolean; positionsRatees: number[] }) => void | Promise<void>;
    onRecopieReussie: () => void | Promise<void>;
    onSuivant: () => void;
  }
  let { mot, exercice, photo, voix, onReponse, onRecopieReussie, onSuivant }: Props = $props();

  type Phase = 'flash' | 'question' | 'succes' | 'correction' | 'succesRecopie';
  // svelte-ignore state_referenced_locally
  let phase = $state<Phase>(exercice === 'flash' ? 'flash' : 'question');
  let saisie = $state('');
  let secousse = $state(false);
  let envoi = false;

  // svelte-ignore state_referenced_locally
  const lettres = [...normaliser(mot.texte)];
  // svelte-ignore state_referenced_locally
  const trous = exercice === 'trous' ? choisirTrous(mot.texte, mot.lettresRatees) : [];
  let remplissage = $state<string[]>(trous.map(() => ''));
  /** Positions des lettres, groupées par mot, pour garder les mots d'un groupe de mots ensemble à l'affichage. */
  const motsDuGroupe = lettres.reduce<number[][]>(
    (acc, c, i) => {
      if (c === ' ') acc.push([]);
      else acc[acc.length - 1].push(i);
      return acc;
    },
    [[]],
  );
  /** Texte long (groupe de mots) : affiché plus petit. */
  // svelte-ignore state_referenced_locally
  const long = [...mot.texte].length > 15;
  const trousRemplis = $derived(remplissage.every((c) => c !== ''));

  let minuterie: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    if (exercice === 'flash') minuterie = setTimeout(() => (phase = 'question'), DUREE_FLASH_MS);
    if (exercice === 'dictee') ecouter();
  });

  onDestroy(() => {
    clearTimeout(minuterie);
    arreterPrononciation();
  });

  function ecouter() {
    void prononcer(mot, voix);
  }

  function secouer() {
    secousse = true;
    setTimeout(() => (secousse = false), 400);
  }

  function touche(c: string) {
    if (phase === 'question' && exercice === 'trous') {
      // Aucun trou n'est un espace : la barre d'espace n'a pas d'effet ici.
      if (c === ' ') return;
      const i = remplissage.findIndex((x) => x === '');
      if (i >= 0) remplissage[i] = c;
      return;
    }
    if ([...saisie].length < LONGUEUR_MAX_MOT) saisie += c;
  }

  function effacer() {
    if (phase === 'question' && exercice === 'trous') {
      const i = remplissage.findLastIndex((x) => x !== '');
      if (i >= 0) remplissage[i] = '';
      return;
    }
    saisie = [...saisie].slice(0, -1).join('');
  }

  function reponseTrous(): string {
    const l = [...lettres];
    trous.forEach((p, i) => (l[p] = remplissage[i]));
    return l.join('');
  }

  async function valider() {
    if (phase === 'question') {
      if (envoi) return;
      envoi = true;
      arreterPrononciation();
      const reponse = exercice === 'trous' ? reponseTrous() : saisie;
      const correcte = verifierReponse(reponse, mot.texte);
      const ratees =
        exercice === 'trous'
          ? trous.filter((p, i) => normaliser(remplissage[i]) !== lettres[p])
          : positionsRatees(reponse, mot.texte);
      // La saisie fautive est effacée immédiatement : elle ne reste jamais affichée.
      saisie = '';
      remplissage = trous.map(() => '');
      if (correcte) {
        sonReussite();
        phase = 'succes';
      } else {
        sonErreur();
        phase = 'correction';
      }
      await onReponse({ correcte, positionsRatees: correcte ? [] : ratees });
      return;
    }
    if (phase === 'correction') {
      if (verifierReponse(saisie, mot.texte)) {
        saisie = '';
        sonReussite();
        phase = 'succesRecopie';
        await onRecopieReussie();
      } else {
        saisie = '';
        sonErreur();
        secouer();
      }
    }
  }

  const clavierVisible = $derived(phase === 'question' || phase === 'correction');
  const validationPossible = $derived(
    phase === 'question' && exercice === 'trous' ? trousRemplis : saisie.length > 0,
  );
  const consigne = $derived(
    {
      flash: 'Regarde bien le mot…',
      question:
        exercice === 'trous'
          ? 'Complète les lettres qui manquent'
          : exercice === 'dictee'
            ? 'Écoute et écris le mot'
            : 'Écris le mot que tu as vu',
      succes: 'Bravo !',
      correction: 'Voici le mot. Recopie-le.',
      succesRecopie: 'Bien recopié !',
    }[phase],
  );
</script>

<div class="exercice">
  <div class="haut">
    <p class="consigne">{consigne}</p>

    {#if photo && phase !== 'succes' && phase !== 'succesRecopie'}
      <ImageBlob blob={photo} alt="" classe="photo" />
    {/if}

    {#if phase === 'flash'}
      <p class="mot-modele flash" class:long>{mot.texte}</p>
    {:else if phase === 'question'}
      {#if exercice === 'dictee'}
        <button type="button" class="haut-parleur" onclick={ecouter} aria-label="Réécouter le mot">🔊</button>
      {/if}
      {#if exercice === 'trous'}
        <p class="zone trous" class:long aria-label="Mot à compléter">
          {#each motsDuGroupe as positions, m (m)}
            {#if m > 0}<span class="espace" aria-label="espace"></span>{/if}
            <span class="mot-trous">
              {#each positions as i (i)}
                {@const k = trous.indexOf(i)}
                {#if k >= 0}
                  <span class="trou" class:courant={remplissage.findIndex((x) => x === '') === k}>{remplissage[k] || ' '}</span>
                {:else}
                  <span>{lettres[i]}</span>
                {/if}
              {/each}
            </span>
          {/each}
        </p>
      {:else}
        <p class="zone" class:long aria-label="Ta réponse">{saisie}<span class="curseur"></span></p>
      {/if}
    {:else if phase === 'correction'}
      <p class="mot-modele" class:long>{mot.texte}</p>
      <p class="zone" class:long class:secousse aria-label="Ta recopie">{saisie}<span class="curseur"></span></p>
    {:else}
      <div class="bravo">
        <p class="coche">✓</p>
        <p class="mot-modele petit" class:long>{mot.texte}</p>
        <p class="etoiles">+{phase === 'succes' ? ETOILES_PREMIER_COUP : ETOILES_RECOPIE} ⭐</p>
        <button type="button" class="principal grand" onclick={onSuivant}>Suivant →</button>
      </div>
    {/if}
  </div>

  {#if clavierVisible}
    <Clavier onTouche={touche} onEffacer={effacer} onValider={valider} {validationPossible} />
  {/if}
</div>

<style>
  .exercice {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .haut {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 12px;
    overflow: auto;
  }
  .consigne {
    margin: 0;
    font-size: 1.2rem;
    color: var(--texte-doux);
    text-align: center;
  }
  :global(.photo) {
    max-width: min(60vw, 220px);
    max-height: 26vh;
    border-radius: 12px;
    object-fit: contain;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
  .mot-modele {
    margin: 0;
    font-size: clamp(2.2rem, 11vw, 3.4rem);
    font-weight: 700;
    color: var(--texte);
    letter-spacing: 0.04em;
    text-align: center;
    word-break: break-word;
  }
  .mot-modele.flash {
    animation: apparait 300ms ease-out;
  }
  .mot-modele.petit {
    font-size: 2rem;
  }
  .mot-modele.long {
    font-size: clamp(1.6rem, 7vw, 2.4rem);
    letter-spacing: 0.02em;
  }
  .mot-modele.petit.long {
    font-size: 1.5rem;
  }
  .zone {
    margin: 0;
    min-width: 70%;
    min-height: 3.4rem;
    padding: 6px 12px;
    border-bottom: 3px solid var(--accent);
    font-size: clamp(2rem, 10vw, 3rem);
    text-align: center;
    letter-spacing: 0.04em;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
  .zone.long {
    font-size: clamp(1.5rem, 7vw, 2.2rem);
  }
  .zone.trous {
    border-bottom: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: flex-end;
    row-gap: 6px;
  }
  .mot-trous {
    display: inline-flex;
    gap: 2px;
  }
  .espace {
    display: inline-block;
    width: 0.7em;
  }
  .trou {
    display: inline-block;
    min-width: 1.1ch;
    border-bottom: 4px solid var(--trou);
    color: var(--accent);
  }
  .trou.courant {
    background: var(--trou-courant);
  }
  .curseur {
    display: inline-block;
    width: 3px;
    height: 1em;
    margin-left: 2px;
    background: var(--accent);
    vertical-align: -0.1em;
    animation: clignote 1s steps(1) infinite;
  }
  .haut-parleur {
    width: 88px;
    height: 88px;
    border-radius: 50%;
    border: none;
    background: var(--accent);
    color: #fff;
    font-size: 2.4rem;
    box-shadow: 0 4px 0 var(--accent-ombre);
  }
  .haut-parleur:active {
    transform: translateY(3px);
    box-shadow: 0 1px 0 var(--accent-ombre);
  }
  .bravo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    animation: apparait 400ms ease-out;
  }
  .coche {
    margin: 0;
    width: 110px;
    height: 110px;
    border-radius: 50%;
    background: var(--succes);
    color: #fff;
    font-size: 4rem;
    display: grid;
    place-items: center;
    animation: rebond 600ms ease-out;
  }
  .etoiles {
    margin: 0;
    font-size: 1.6rem;
    font-weight: 700;
    color: var(--etoile);
  }
  .secousse {
    animation: secousse 400ms;
  }
  @keyframes clignote {
    50% {
      opacity: 0;
    }
  }
  @keyframes apparait {
    from {
      opacity: 0;
      transform: scale(0.8);
    }
  }
  @keyframes rebond {
    0% {
      transform: scale(0.3);
    }
    60% {
      transform: scale(1.15);
    }
    100% {
      transform: scale(1);
    }
  }
  @keyframes secousse {
    20%,
    60% {
      transform: translateX(-10px);
    }
    40%,
    80% {
      transform: translateX(10px);
    }
  }
</style>
