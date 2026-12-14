<script lang="ts">
  /** Collection de l'enfant : éléments débloqués en couleur, les autres en silhouette. */
  import { onMount } from 'svelte';
  import Entete from '../../composants/Entete.svelte';
  import { COLLECTION } from '../../donnees/collection';
  import type { Theme } from '../../domaine/types';
  import { depot } from '../../donnees/depot';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  let debloques = $state<string[]>([]);
  let theme = $state<Theme>('classique');
  onMount(async () => {
    debloques = (await depot.lireRecompenses(profilId)).collection;
    theme = (await depot.obtenirProfil(profilId))?.theme ?? 'classique';
  });
</script>

<div class="page theme-enfant" data-theme={theme}>
  <Entete titre="Ma collection · {debloques.length}/{COLLECTION.length}" />
  <div class="grille">
    {#each COLLECTION as e (e.id)}
      {@const ok = debloques.includes(e.id)}
      <div class="element" class:verrouille={!ok} data-element={e.id} data-debloque={ok}>
        <span class="illustration">{e.illustration}</span>
        <span class="nom">{ok ? e.nom : '?'}</span>
      </div>
    {/each}
  </div>
</div>

<style>
  .grille {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    padding: 16px;
  }
  .element {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--carte);
    border-radius: 14px;
    padding: 8px 4px;
  }
  .illustration {
    font-size: 2.6rem;
  }
  .verrouille .illustration {
    filter: brightness(0);
    opacity: 0.18;
  }
  .nom {
    font-size: 0.75rem;
    text-align: center;
  }
  .verrouille .nom {
    color: var(--texte-pale);
  }
</style>
