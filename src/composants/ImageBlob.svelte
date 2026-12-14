<script lang="ts">
  /** Affiche une image stockée sous forme de Blob. */
  interface Props {
    blob: Blob | undefined;
    alt?: string;
    classe?: string;
  }
  let { blob, alt = '', classe = '' }: Props = $props();

  let url = $state<string | null>(null);
  $effect(() => {
    if (!blob) {
      url = null;
      return;
    }
    const u = URL.createObjectURL(blob);
    url = u;
    return () => URL.revokeObjectURL(u);
  });
</script>

{#if url}
  <img src={url} {alt} class={classe} />
{/if}
