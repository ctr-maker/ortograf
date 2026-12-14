<script lang="ts">
  /** Écran d'accueil enfant : choix du profil, entrée discrète vers l'espace parent. */
  import { onDestroy, onMount } from 'svelte';
  import PavePin from '../composants/PavePin.svelte';
  import { essayerPin, lireBlocage } from '../donnees/acces';
  import { depot } from '../donnees/depot';
  import { estBloque, secondesRestantes } from '../domaine/pin';
  import type { Profil } from '../domaine/types';
  import { aller, ouvrirParent } from '../etat.svelte';

  let profils = $state<Profil[] | null>(null);
  let demandePin = $state(false);
  let message = $state('');
  let erreur = $state(false);
  let secondesBlocage = $state(0);
  let pave: PavePin | undefined = $state();
  let minuterie: ReturnType<typeof setInterval> | undefined;

  onMount(async () => {
    profils = await depot.listerProfils();
  });
  onDestroy(() => clearInterval(minuterie));

  function suivreBlocage(secondes: number) {
    secondesBlocage = secondes;
    clearInterval(minuterie);
    if (secondes <= 0) return;
    minuterie = setInterval(async () => {
      const b = await lireBlocage(depot);
      secondesBlocage = secondesRestantes(b, Date.now());
      if (!estBloque(b, Date.now())) {
        clearInterval(minuterie);
        message = '';
        erreur = false;
      }
    }, 500);
  }

  async function ouvrirPin() {
    demandePin = true;
    message = '';
    erreur = false;
    const b = await lireBlocage(depot);
    suivreBlocage(secondesRestantes(b, Date.now()));
  }

  async function verifier(pin: string) {
    const r = await essayerPin(depot, pin);
    pave?.vider();
    if (r.ok) {
      demandePin = false;
      ouvrirParent();
      return;
    }
    erreur = true;
    message = r.bloque ? 'Trop d’essais.' : 'Code incorrect.';
    suivreBlocage(r.secondes);
  }

  const messageAffiche = $derived(
    secondesBlocage > 0 ? `Trop d’essais. Réessayez dans ${secondesBlocage} s.` : message,
  );
</script>

<div class="page accueil">
  <h1 class="titre">Ortograf</h1>

  {#if profils === null}
    <p class="discret">Chargement…</p>
  {:else if profils.length === 0}
    <div class="vide carte">
      <p>Aucun profil pour l’instant.</p>
      <p>Demande à un parent d’ouvrir l’espace parent (🔒 en bas de l’écran) pour créer ton profil.</p>
      <button type="button" class="principal" onclick={ouvrirPin}>Ouvrir l’espace parent</button>
    </div>
  {:else}
    <p class="question">Qui s’entraîne ?</p>
    <div class="profils">
      {#each profils as p (p.id)}
        <button type="button" class="profil" onclick={() => aller({ nom: 'enfant', profilId: p.id! })}>
          <span class="avatar">{p.avatar}</span>
          <span class="prenom">{p.prenom}</span>
        </button>
      {/each}
    </div>
  {/if}

  <button type="button" class="cadenas" onclick={ouvrirPin} aria-label="Espace parent">🔒</button>
</div>

{#if demandePin}
  <div class="fond" role="presentation">
    <div class="boite" role="dialog" aria-modal="true" aria-label="Code parent">
      <PavePin
        bind:this={pave}
        titre="Code parent"
        message={messageAffiche}
        {erreur}
        desactive={secondesBlocage > 0}
        onComplet={verifier}
      />
      <div class="ligne actions">
        <button type="button" class="secondaire" onclick={() => (demandePin = false)}>Annuler</button>
        <button
          type="button"
          class="lien"
          onclick={() => {
            demandePin = false;
            aller({ nom: 'codeOublie' });
          }}>Code oublié ?</button
        >
      </div>
    </div>
  </div>
{/if}

<style>
  .accueil {
    align-items: center;
    padding: 24px 16px 80px;
    gap: 16px;
    position: relative;
  }
  .titre {
    margin: 8px 0 0;
    font-size: 2.4rem;
    color: #3b6fd8;
    letter-spacing: 0.04em;
  }
  .question {
    font-size: 1.4rem;
    margin: 0;
  }
  .vide {
    text-align: center;
    max-width: 360px;
  }
  .profils {
    display: grid;
    grid-template-columns: repeat(2, minmax(130px, 1fr));
    gap: 16px;
    width: 100%;
    max-width: 400px;
  }
  .profil {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 18px 8px;
    border: none;
    border-radius: 20px;
    background: #fff;
    box-shadow: 0 3px 0 #d5dae5;
  }
  .profil:active {
    transform: translateY(3px);
    box-shadow: none;
  }
  .avatar {
    font-size: 4rem;
    line-height: 1;
  }
  .prenom {
    font-size: 1.3rem;
    font-weight: 700;
  }
  .cadenas {
    position: fixed;
    bottom: calc(12px + env(safe-area-inset-bottom));
    right: 12px;
    width: 44px;
    height: 44px;
    border: none;
    border-radius: 50%;
    background: transparent;
    opacity: 0.35;
    font-size: 1.2rem;
  }
  .fond {
    position: fixed;
    inset: 0;
    background: rgba(20, 26, 40, 0.55);
    display: grid;
    place-items: center;
    z-index: 40;
  }
  .boite {
    background: #f6f3ea;
    border-radius: 20px;
    padding: 20px;
  }
  .actions {
    justify-content: space-between;
    margin-top: 12px;
  }
  .lien {
    border: none;
    background: none;
    color: #3b6fd8;
    text-decoration: underline;
    min-height: 44px;
  }
</style>
