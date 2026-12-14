<script lang="ts">
  /** Définition du code PIN : premier lancement, changement, ou après « code oublié ». */
  import PavePin from '../composants/PavePin.svelte';
  import { definirPin } from '../donnees/acces';
  import { depot } from '../donnees/depot';
  import { etat, remplacer, retour } from '../etat.svelte';

  interface Props {
    mode: 'premier' | 'changement' | 'oubli';
  }
  let { mode }: Props = $props();

  let premier = $state<string | null>(null);
  let message = $state('');
  let erreur = $state(false);
  let pave: PavePin | undefined = $state();

  async function complet(pin: string) {
    if (premier === null) {
      premier = pin;
      message = '';
      erreur = false;
      pave?.vider();
      return;
    }
    if (pin !== premier) {
      premier = null;
      erreur = true;
      message = 'Les deux codes sont différents. Recommencez.';
      pave?.vider();
      return;
    }
    await definirPin(depot, pin);
    if (mode === 'changement') {
      message = 'Nouveau code enregistré.';
      retour();
      return;
    }
    etat.parentOuvert = true;
    remplacer({ nom: 'parent' });
  }
</script>

<div class="page">
  <div class="contenu centre">
    {#if mode === 'premier'}
      <h1>Bienvenue dans Ortograf</h1>
      <p class="discret">
        Choisissez un code à 4 chiffres. Il protège l'espace parent (profils, listes de mots, sauvegardes).
      </p>
    {:else if mode === 'oubli'}
      <h1>Nouveau code</h1>
      <p class="discret">Vos données sont conservées.</p>
    {:else}
      <h1>Changer le code</h1>
    {/if}
    {#key premier === null}
      <PavePin
        bind:this={pave}
        titre={premier === null ? 'Saisissez le code' : 'Saisissez-le une deuxième fois'}
        {message}
        {erreur}
        onComplet={complet}
      />
    {/key}
    {#if mode === 'changement'}
      <button type="button" class="secondaire" onclick={retour}>Annuler</button>
    {/if}
  </div>
</div>

<style>
  .centre {
    align-items: center;
    text-align: center;
    padding-top: 32px;
  }
  h1 {
    margin: 0;
  }
</style>
