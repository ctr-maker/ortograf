<script lang="ts">
  /** Liste de mots de la semaine d'un profil : création (archivage de l'ancienne), ajout, accès à chaque mot. */
  import { onMount } from 'svelte';
  import Confirmation from '../../composants/Confirmation.svelte';
  import Entete from '../../composants/Entete.svelte';
  import ImageBlob from '../../composants/ImageBlob.svelte';
  import { aujourdhui, debutDeSemaine, formaterDate } from '../../domaine/dates';
  import type { Liste, Mot, Profil } from '../../domaine/types';
  import { MOTS_MAX_PAR_LISTE } from '../../domaine/validation';
  import { depot } from '../../donnees/depot';
  import { aller } from '../../etat.svelte';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  let profil = $state<Profil | undefined>();
  let liste = $state<Liste | undefined>();
  let mots = $state<Mot[]>([]);
  let photos = $state<Record<number, Blob | undefined>>({});
  let saisie = $state('');
  let message = $state('');
  let confirmerNouvelle = $state(false);
  let champ: HTMLInputElement | undefined = $state();

  async function charger() {
    profil = await depot.obtenirProfil(profilId);
    liste = await depot.listeActive(profilId);
    mots = liste ? await depot.motsDeListe(liste.id!) : [];
    const p: Record<number, Blob | undefined> = {};
    for (const m of mots) p[m.id!] = await depot.lireMedia(m.photoId);
    photos = p;
  }

  onMount(charger);

  async function nouvelleListe() {
    confirmerNouvelle = false;
    await depot.creerListe(profilId, debutDeSemaine(aujourdhui()));
    await charger();
  }

  async function ajouter(ev: SubmitEvent) {
    ev.preventDefault();
    if (!liste) return;
    try {
      await depot.ajouterMot(liste.id!, saisie);
      message = '';
      saisie = '';
      await charger();
      champ?.focus();
    } catch (e) {
      message = (e as Error).message;
    }
  }

  const NOMS_STADES = { decouverte: 'découverte', trous: 'trous', dictee: 'dictée', acquis: 'acquis' };
</script>

<div class="page">
  <Entete titre="Mots de {profil?.prenom ?? '…'}" />
  <div class="contenu">
    {#if liste}
      <p class="discret">Liste de la semaine du {formaterDate(liste.debutSemaine)} · {mots.length}/{MOTS_MAX_PAR_LISTE} mots</p>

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
          <button type="submit" class="principal" disabled={saisie.trim() === '' || mots.length >= MOTS_MAX_PAR_LISTE}>Ajouter</button>
        </div>
        {#if message}<p class="erreur-champ" role="alert">{message}</p>{/if}
      </form>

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

      <button type="button" class="secondaire" onclick={() => (confirmerNouvelle = true)}>Nouvelle liste de la semaine</button>
    {:else}
      <p>Aucune liste active pour ce profil.</p>
      <button type="button" class="principal" onclick={nouvelleListe}>Créer la liste de la semaine</button>
    {/if}
  </div>
</div>

{#if confirmerNouvelle}
  <Confirmation
    titre="Nouvelle liste ?"
    texte="La liste actuelle sera archivée. Ses mots non acquis resteront en révision dans les séances."
    libelleConfirmer="Créer la nouvelle liste"
    onConfirmer={nouvelleListe}
    onAnnuler={() => (confirmerNouvelle = false)}
  />
{/if}

<style>
  .ajout input {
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
</style>
