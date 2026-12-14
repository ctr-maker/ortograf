<script lang="ts">
  /** Une liste de mots : renommage, masquage, ajout d'un mot ou d'une liste collée, accès à chaque mot. */
  import { onMount } from 'svelte';
  import Entete from '../../composants/Entete.svelte';
  import ImageBlob from '../../composants/ImageBlob.svelte';
  import type { Liste, Mot } from '../../domaine/types';
  import { analyserCollage, type AnalyseCollage } from '../../domaine/validation';
  import { depot } from '../../donnees/depot';
  import { aller } from '../../etat.svelte';

  interface Props {
    listeId: number;
  }
  let { listeId }: Props = $props();

  let liste = $state<Liste | undefined>();
  let mots = $state<Mot[]>([]);
  let photos = $state<Record<number, Blob | undefined>>({});
  let saisie = $state('');
  let message = $state('');
  let champ: HTMLInputElement | undefined = $state();

  let renommage = $state(false);
  let nouveauNom = $state('');
  let messageNom = $state('');

  let collage = $state(false);
  let texteColle = $state('');
  let apercu = $state<AnalyseCollage | null>(null);

  async function charger() {
    liste = await depot.obtenirListe(listeId);
    mots = await depot.motsDeListe(listeId);
    const p: Record<number, Blob | undefined> = {};
    for (const m of mots) p[m.id!] = await depot.lireMedia(m.photoId);
    photos = p;
  }

  onMount(charger);

  async function ajouter(ev: SubmitEvent) {
    ev.preventDefault();
    try {
      await depot.ajouterMot(listeId, saisie);
      message = '';
      saisie = '';
      await charger();
      champ?.focus();
    } catch (e) {
      message = (e as Error).message;
    }
  }

  function ouvrirRenommage() {
    nouveauNom = liste?.nom ?? '';
    messageNom = '';
    renommage = true;
  }

  async function renommer(ev: SubmitEvent) {
    ev.preventDefault();
    try {
      await depot.renommerListe(listeId, nouveauNom);
      renommage = false;
      await charger();
    } catch (e) {
      messageNom = (e as Error).message;
    }
  }

  async function basculerMasquage() {
    if (!liste) return;
    await depot.definirMasquage(listeId, !liste.masquee);
    await charger();
  }

  function ouvrirCollage() {
    texteColle = '';
    apercu = null;
    collage = true;
  }

  function analyser() {
    apercu = analyserCollage(texteColle, mots.map((m) => m.texte));
  }

  async function confirmerCollage() {
    if (!apercu) return;
    await depot.ajouterMots(listeId, apercu.acceptes);
    collage = false;
    apercu = null;
    await charger();
  }

  const NOMS_STADES = { decouverte: 'découverte', trous: 'trous', dictee: 'dictée', acquis: 'acquis' };
</script>

<div class="page">
  <Entete titre={liste?.nom ?? '…'} />
  <div class="contenu">
    {#if liste}
      <div class="entete-liste">
        <p class="discret">
          {mots.length} mot{mots.length > 1 ? 's' : ''}
          {#if liste.masquee}· <strong>masquée</strong> : l’enfant ne la voit pas, ses mots restent révisés « au hasard »{/if}
        </p>
        <div class="ligne">
          <button type="button" class="secondaire" onclick={ouvrirRenommage}>Renommer</button>
          <button type="button" class="secondaire" onclick={basculerMasquage}>{liste.masquee ? 'Réafficher' : 'Masquer'}</button>
        </div>
      </div>

      {#if renommage}
        <form class="carte" onsubmit={renommer}>
          <label for="nom-liste">Nom de la liste</label>
          <div class="ligne">
            <input id="nom-liste" type="text" bind:value={nouveauNom} autocomplete="off" maxlength="60" aria-invalid={messageNom !== ''} />
            <button type="submit" class="principal">OK</button>
          </div>
          {#if messageNom}<p class="erreur-champ" role="alert">{messageNom}</p>{/if}
          <button type="button" class="lien" onclick={() => (renommage = false)}>Annuler</button>
        </form>
      {/if}

      <form class="ajout" onsubmit={ajouter}>
        <label for="nouveau-mot">Ajouter un mot</label>
        <div class="ligne">
          <input
            id="nouveau-mot"
            bind:this={champ}
            type="text"
            bind:value={saisie}
            autocomplete="off"
            autocapitalize="none"
            autocorrect="off"
            spellcheck="false"
            placeholder="ex. : aujourd'hui"
          />
          <button type="submit" class="principal" disabled={saisie.trim() === ''}>Ajouter</button>
        </div>
        {#if message}<p class="erreur-champ" role="alert">{message}</p>{/if}
      </form>

      <button type="button" class="secondaire" onclick={ouvrirCollage}>📋 Coller une liste de mots</button>

      <ul class="mots">
        {#each mots as m (m.id)}
          <li>
            <button type="button" class="mot carte" onclick={() => aller({ nom: 'mot', motId: m.id! })}>
              <span class="vignette">
                {#if photos[m.id!]}<ImageBlob blob={photos[m.id!]} alt="" />{:else}<span class="sans-photo">📷</span>{/if}
              </span>
              <span class="texte">
                <strong>{m.texte}</strong>
                <span class="discret">
                  {NOMS_STADES[m.stade]}
                  {#if m.phrase}· 💬{/if}
                  {#if m.voixId !== undefined}· 🎙️{/if}
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="discret">Chargement…</p>
    {/if}
  </div>
</div>

{#if collage}
  <div class="fond" role="presentation">
    <div class="boite" role="dialog" aria-modal="true" aria-labelledby="titre-collage">
      <h2 id="titre-collage">Coller une liste de mots</h2>
      {#if apercu === null}
        <label for="texte-colle">Séparez les mots par des virgules (ou des points-virgules, ou un mot par ligne).</label>
        <textarea
          id="texte-colle"
          rows="6"
          bind:value={texteColle}
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          placeholder="oiseau, beaucoup, aujourd'hui"
        ></textarea>
        <div class="actions">
          <button type="button" class="secondaire" onclick={() => (collage = false)}>Annuler</button>
          <button type="button" class="principal" disabled={texteColle.trim() === ''} onclick={analyser}>Voir les mots</button>
        </div>
      {:else}
        <div class="resultat-collage">
          {#if apercu.acceptes.length > 0}
            <p><strong>{apercu.acceptes.length} mot{apercu.acceptes.length > 1 ? 's' : ''} à ajouter</strong></p>
            <p class="mots-acceptes">{apercu.acceptes.join(', ')}</p>
          {:else}
            <p><strong>Aucun nouveau mot à ajouter.</strong></p>
          {/if}
          {#if apercu.refuses.length > 0}
            <p><strong>Refusés</strong></p>
            <ul class="refuses">
              {#each apercu.refuses as r, i (i)}
                <li>« {r.saisie} » : {r.message}</li>
              {/each}
            </ul>
          {/if}
          {#if apercu.dejaPresents.length > 0}
            <p><strong>Déjà dans la liste ou en double</strong> : {apercu.dejaPresents.join(', ')}</p>
          {/if}
        </div>
        <div class="actions">
          <button type="button" class="secondaire" onclick={() => (apercu = null)}>Modifier</button>
          <button type="button" class="principal" disabled={apercu.acceptes.length === 0} onclick={confirmerCollage}>
            Ajouter {apercu.acceptes.length > 0 ? apercu.acceptes.length : ''} mot{apercu.acceptes.length > 1 ? 's' : ''}
          </button>
        </div>
        <button type="button" class="lien" onclick={() => (collage = false)}>Annuler</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .entete-liste {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .ajout input,
  form.carte input {
    flex: 1;
    width: auto;
  }
  .mots {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mot {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    border: none;
    text-align: left;
  }
  .vignette {
    width: 56px;
    height: 56px;
    flex: none;
    border-radius: 8px;
    overflow: hidden;
    background: #eef1f6;
    display: grid;
    place-items: center;
  }
  .vignette :global(img) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .sans-photo {
    opacity: 0.35;
  }
  .texte {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .texte strong {
    font-size: 1.2rem;
  }
  .fond {
    position: fixed;
    inset: 0;
    background: rgba(20, 26, 40, 0.5);
    display: grid;
    place-items: center;
    padding: 16px;
    z-index: 50;
  }
  .boite {
    background: #fff;
    border-radius: 16px;
    padding: 20px;
    max-width: 420px;
    width: 100%;
    max-height: 90vh;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .boite > * {
    flex: none;
  }
  .boite h2 {
    margin: 0;
  }
  textarea {
    width: 100%;
    font: inherit;
    font-size: 1.1rem;
    padding: 10px;
    border-radius: 10px;
    border: 1px solid #c9d1e0;
    box-sizing: border-box;
  }
  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
  .resultat-collage p {
    margin: 4px 0;
  }
  .mots-acceptes {
    font-size: 1.1rem;
  }
  .refuses {
    margin: 0;
    padding-left: 18px;
    color: #a1361f;
  }
</style>
