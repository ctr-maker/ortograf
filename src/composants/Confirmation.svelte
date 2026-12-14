<script lang="ts">
  /** Fenêtre de confirmation explicite. */
  interface Props {
    titre: string;
    texte: string;
    libelleConfirmer: string;
    danger?: boolean;
    onConfirmer: () => void;
    onAnnuler: () => void;
  }
  let { titre, texte, libelleConfirmer, danger = false, onConfirmer, onAnnuler }: Props = $props();
</script>

<div class="fond" role="presentation">
  <div class="boite" role="alertdialog" aria-modal="true" aria-labelledby="titre-confirmation">
    <h2 id="titre-confirmation">{titre}</h2>
    <p>{texte}</p>
    <div class="actions">
      <button type="button" class="secondaire" onclick={onAnnuler}>Annuler</button>
      <button type="button" class={danger ? 'danger' : 'principal'} onclick={onConfirmer}>{libelleConfirmer}</button>
    </div>
  </div>
</div>

<style>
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
    max-width: 380px;
    width: 100%;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 1.2rem;
  }
  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 16px;
  }
</style>
