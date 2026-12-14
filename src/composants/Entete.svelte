<script lang="ts">
  import { retour } from '../etat.svelte';

  interface Props {
    titre: string;
    onRetour?: () => void;
  }
  let { titre, onRetour = retour }: Props = $props();
</script>

<header class="entete">
  <button type="button" class="retour" onclick={onRetour} aria-label="Retour">←</button>
  <h1>{titre}</h1>
</header>

<style>
  .entete {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: var(--entete, #3b6fd8);
    color: #fff;
    position: sticky;
    top: 0;
    z-index: 10;
  }
  h1 {
    margin: 0;
    font-size: 1.2rem;
  }
  .retour {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.18);
    color: #fff;
    font-size: 1.4rem;
  }
</style>
