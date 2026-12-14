<script lang="ts">
  /** Un mot de la liste : correction, phrase de contexte, photo, voix du parent, retrait. */
  import { onDestroy, onMount } from 'svelte';
  import Confirmation from '../../composants/Confirmation.svelte';
  import Entete from '../../composants/Entete.svelte';
  import ImageBlob from '../../composants/ImageBlob.svelte';
  import type { Mot } from '../../domaine/types';
  import { LONGUEUR_MAX_PHRASE } from '../../domaine/validation';
  import { depot } from '../../donnees/depot';
  import { DUREE_MAX_MS, MicroRefuse, demarrerEnregistrement, type Enregistrement } from '../../medias/enregistreur';
  import { reduirePhoto } from '../../medias/photo';
  import { arreterPrononciation, prononcer } from '../../medias/prononciation';
  import { retour } from '../../etat.svelte';

  interface Props {
    motId: number;
  }
  let { motId }: Props = $props();

  let mot = $state<Mot | undefined>();
  let photo = $state<Blob | undefined>();
  let voix = $state<Blob | undefined>();
  let texte = $state('');
  let phrase = $state('');
  let messages = $state<{ texte?: string; phrase?: string; photo?: string; voix?: string }>({});
  let succes = $state<{ texte?: string; phrase?: string; photo?: string }>({});
  let enregistrement = $state<Enregistrement | null>(null);
  let secondes = $state(0);
  let compteur: ReturnType<typeof setInterval> | undefined;
  let confirmerRetrait = $state(false);
  let confirmerCorrection = $state(false);

  async function charger() {
    mot = await depot.obtenirMot(motId);
    if (!mot) return;
    texte = mot.texte;
    phrase = mot.phrase ?? '';
    photo = await depot.lireMedia(mot.photoId);
    voix = await depot.lireMedia(mot.voixId);
  }
  onMount(charger);
  onDestroy(() => {
    enregistrement?.arreter();
    clearInterval(compteur);
    arreterPrononciation();
  });

  async function corriger() {
    confirmerCorrection = false;
    try {
      await depot.corrigerMot(motId, texte);
      messages.texte = undefined;
      succes.texte = 'Mot corrigé. Sa progression repart du début.';
      await charger();
    } catch (e) {
      messages.texte = (e as Error).message;
    }
  }

  async function enregistrerPhrase() {
    try {
      await depot.definirPhrase(motId, phrase);
      messages.phrase = undefined;
      succes.phrase = phrase.trim() ? 'Phrase enregistrée.' : 'Phrase retirée.';
      await charger();
    } catch (e) {
      succes.phrase = undefined;
      messages.phrase = (e as Error).message;
    }
  }

  async function choisirPhoto(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const fichier = input.files?.[0];
    input.value = '';
    if (!fichier) return;
    try {
      const reduite = await reduirePhoto(fichier);
      await depot.definirMedia(motId, 'photo', reduite);
      messages.photo = undefined;
      succes.photo = `Photo enregistrée (${Math.round(reduite.size / 1024)} Ko).`;
      await charger();
    } catch {
      messages.photo = "Cette image n'a pas pu être lue.";
    }
  }

  async function retirerPhoto() {
    await depot.retirerMedia(motId, 'photo');
    succes.photo = undefined;
    await charger();
  }

  async function demarrer() {
    messages.voix = undefined;
    try {
      const e = await demarrerEnregistrement();
      enregistrement = e;
      secondes = DUREE_MAX_MS / 1000;
      compteur = setInterval(() => (secondes = Math.max(0, secondes - 1)), 1000);
      const blob = await e.resultat;
      clearInterval(compteur);
      enregistrement = null;
      if (blob.size > 0) await depot.definirMedia(motId, 'voix', blob);
      await charger();
    } catch (e) {
      enregistrement = null;
      clearInterval(compteur);
      messages.voix = e instanceof MicroRefuse ? e.message : "L'enregistrement a échoué.";
    }
  }

  async function supprimerVoix() {
    await depot.retirerMedia(motId, 'voix');
    await charger();
  }

  async function retirer() {
    await depot.retirerMot(motId);
    retour();
  }
</script>

<div class="page">
  <Entete titre={mot ? `« ${mot.texte} »` : 'Mot'} />
  {#if mot}
    <div class="contenu">
      <section class="carte">
        <label for="texte">Orthographe du mot</label>
        <div class="ligne">
          <input id="texte" type="text" bind:value={texte} autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" />
          <button type="button" class="secondaire" disabled={texte === mot.texte} onclick={() => (confirmerCorrection = true)}>Corriger</button>
        </div>
        {#if messages.texte}<p class="erreur-champ" role="alert">{messages.texte}</p>{/if}
        {#if succes.texte}<p class="succes-champ">{succes.texte}</p>{/if}
      </section>

      <section class="carte">
        <label for="phrase">Phrase de contexte (facultative)</label>
        <textarea id="phrase" rows="2" maxlength={LONGUEUR_MAX_PHRASE} bind:value={phrase} placeholder="ex. : un verre d'eau"></textarea>
        <div class="ligne entre">
          <span class="discret">{[...phrase].length}/{LONGUEUR_MAX_PHRASE}</span>
          <button type="button" class="secondaire" onclick={enregistrerPhrase}>Enregistrer la phrase</button>
        </div>
        {#if messages.phrase}<p class="erreur-champ" role="alert">{messages.phrase}</p>{/if}
        {#if succes.phrase}<p class="succes-champ">{succes.phrase}</p>{/if}
      </section>

      <section class="carte">
        <span class="titre-section">Photo (facultative)</span>
        {#if photo}
          <ImageBlob blob={photo} alt="Photo du mot {mot.texte}" classe="apercu" />
        {/if}
        <div class="ligne">
          <label class="bouton-fichier principal">
            📷 Prendre une photo
            <input type="file" accept="image/*" capture="environment" onchange={choisirPhoto} />
          </label>
          <label class="bouton-fichier secondaire">
            🖼️ Galerie
            <input type="file" accept="image/*" onchange={choisirPhoto} />
          </label>
          {#if photo}<button type="button" class="secondaire" onclick={retirerPhoto}>Retirer</button>{/if}
        </div>
        {#if messages.photo}<p class="erreur-champ">{messages.photo}</p>{/if}
        {#if succes.photo}<p class="succes-champ">{succes.photo}</p>{/if}
      </section>

      <section class="carte">
        <span class="titre-section">Votre voix (facultative, 5 secondes au plus)</span>
        <p class="discret">Exemple : « verre… un verre d'eau ». Sinon, la synthèse vocale lit le mot puis la phrase.</p>
        <div class="ligne">
          {#if enregistrement}
            <button type="button" class="danger" onclick={() => enregistrement?.arreter()}>⏹ Arrêter ({secondes} s)</button>
          {:else}
            <button type="button" class="principal" onclick={demarrer}>🎙️ {voix ? 'Refaire' : 'Enregistrer'}</button>
          {/if}
          {#if voix && !enregistrement}
            <button type="button" class="secondaire" onclick={() => prononcer(mot!, voix)}>▶️ Écouter</button>
            <button type="button" class="secondaire" onclick={supprimerVoix}>Supprimer</button>
          {/if}
          {#if !voix && !enregistrement}
            <button type="button" class="secondaire" onclick={() => prononcer(mot!)}>🔊 Écouter la synthèse</button>
          {/if}
        </div>
        {#if messages.voix}<p class="erreur-champ" role="alert">{messages.voix}</p>{/if}
      </section>

      <button type="button" class="danger" onclick={() => (confirmerRetrait = true)}>Retirer ce mot de la liste</button>
    </div>
  {/if}
</div>

{#if confirmerCorrection}
  <Confirmation
    titre="Corriger le mot ?"
    texte="« {mot?.texte} » deviendra « {texte} ». La progression de ce mot repartira du premier stade."
    libelleConfirmer="Corriger"
    onConfirmer={corriger}
    onAnnuler={() => (confirmerCorrection = false)}
  />
{/if}
{#if confirmerRetrait}
  <Confirmation
    titre="Retirer le mot ?"
    texte="« {mot?.texte} », sa photo, sa phrase et l’enregistrement de votre voix seront supprimés."
    libelleConfirmer="Retirer"
    danger
    onConfirmer={retirer}
    onAnnuler={() => (confirmerRetrait = false)}
  />
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .ligne input {
    flex: 1;
    width: auto;
  }
  .entre {
    justify-content: space-between;
  }
  .titre-section {
    font-weight: 600;
  }
  :global(.apercu) {
    max-width: 160px;
    max-height: 160px;
    border-radius: 10px;
  }
  .bouton-fichier {
    display: inline-flex;
    align-items: center;
    min-height: 48px;
    padding: 10px 16px;
    border-radius: 12px;
    font-weight: 600;
    margin: 0;
    cursor: pointer;
  }
  .bouton-fichier.principal {
    background: #3b6fd8;
    color: #fff;
  }
  .bouton-fichier.secondaire {
    background: #e3e8f2;
  }
  .bouton-fichier input {
    display: none;
  }
</style>
