<script lang="ts">
  /** Pavé numérique pour le code PIN : 4 chiffres, sans clavier système. */
  interface Props {
    titre: string;
    message?: string;
    erreur?: boolean;
    desactive?: boolean;
    onComplet: (pin: string) => void;
  }
  let { titre, message = '', erreur = false, desactive = false, onComplet }: Props = $props();

  let saisie = $state('');

  export function vider() {
    saisie = '';
  }

  function chiffre(c: string) {
    if (desactive || saisie.length >= 4) return;
    saisie += c;
    if (saisie.length === 4) {
      const pin = saisie;
      setTimeout(() => onComplet(pin), 120);
    }
  }

  function effacer() {
    if (!desactive) saisie = saisie.slice(0, -1);
  }
</script>

<div class="pave">
  <h2>{titre}</h2>
  <div class="points" class:erreur aria-label="{saisie.length} chiffres saisis sur 4">
    {#each [0, 1, 2, 3] as i (i)}
      <span class:plein={i < saisie.length}></span>
    {/each}
  </div>
  <p class="message" class:erreur aria-live="polite">{message}</p>
  <div class="touches">
    {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as c (c)}
      <button type="button" disabled={desactive} onclick={() => chiffre(c)}>{c}</button>
    {/each}
    <span></span>
    <button type="button" disabled={desactive} onclick={() => chiffre('0')}>0</button>
    <button type="button" disabled={desactive} onclick={effacer} aria-label="Effacer">⌫</button>
  </div>
</div>

<style>
  .pave {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 1.3rem;
    text-align: center;
  }
  .points {
    display: flex;
    gap: 16px;
  }
  .points span {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid #3b6fd8;
  }
  .points span.plein {
    background: #3b6fd8;
  }
  .points.erreur span {
    border-color: #c8423b;
  }
  .message {
    min-height: 1.4em;
    margin: 0;
    text-align: center;
    color: #4a5368;
  }
  .message.erreur {
    color: #c8423b;
    font-weight: 600;
  }
  .touches {
    display: grid;
    grid-template-columns: repeat(3, 72px);
    gap: 12px;
  }
  .touches button {
    height: 64px;
    border-radius: 50%;
    border: none;
    background: #fff;
    box-shadow: 0 2px 0 #aab3c5;
    font-size: 1.6rem;
  }
  .touches button:active {
    background: #3b6fd8;
    color: #fff;
  }
  .touches button:disabled {
    opacity: 0.4;
  }
</style>
