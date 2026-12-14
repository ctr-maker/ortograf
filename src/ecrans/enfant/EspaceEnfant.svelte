<script lang="ts">
  /** Espace d'un enfant : séance du jour, étoiles, série, collection. */
  import { onMount } from 'svelte';
  import { aujourdhui } from '../../domaine/dates';
  import { BADGES, serieCourante } from '../../domaine/recompenses';
  import { composerSeance, listeEntierementAcquise } from '../../domaine/seance';
  import type { Profil, Recompenses, Seance } from '../../domaine/types';
  import { depot } from '../../donnees/depot';
  import { aller, etat, retour, voixDetectee } from '../../etat.svelte';
  import { audioDisponible } from './audio';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  type Situation = 'chargement' | 'a-faire' | 'reprise' | 'terminee' | 'tout-acquis' | 'rien';
  let profil = $state<Profil | undefined>();
  let recompenses = $state<Recompenses | undefined>();
  let seance = $state<Seance | undefined>();
  let situation = $state<Situation>('chargement');
  let aDesMots = $state(false);

  onMount(async () => {
    const jour = aujourdhui();
    profil = await depot.obtenirProfil(profilId);
    recompenses = await depot.lireRecompenses(profilId);
    seance = await depot.seanceDuJour(profilId, jour);
    const liste = await depot.listeActive(profilId);
    const mots = await depot.motsDuProfil(profilId);
    await voixDetectee();
    aDesMots = mots.some((m) => m.listeId === liste?.id);
    if (seance) situation = seance.terminee ? 'terminee' : 'reprise';
    else if (composerSeance({ mots, listeActiveId: liste?.id, jour, audioDisponible: (m) => audioDisponible(m, etat.voixFr) }).length > 0)
      situation = 'a-faire';
    else situation = listeEntierementAcquise(mots, liste?.id) ? 'tout-acquis' : 'rien';
  });

  const serie = $derived(recompenses ? serieCourante(recompenses, aujourdhui()) : 0);
</script>

<div class="page enfant">
  <div class="haut">
    <button type="button" class="retour" onclick={retour} aria-label="Changer de profil">←</button>
    <span class="avatar">{profil?.avatar}</span>
    <h1>{profil?.prenom}</h1>
  </div>

  <div class="compteurs">
    <div class="compteur"><span class="gros">⭐ {recompenses?.etoiles ?? 0}</span><span>étoiles</span></div>
    <div class="compteur"><span class="gros">🔥 {serie}</span><span>jour{serie > 1 ? 's' : ''} de suite</span></div>
  </div>

  <div class="centre">
    {#if situation === 'a-faire'}
      <button type="button" class="principal geant" onclick={() => aller({ nom: 'seance', profilId, plaisir: false })}>
        ▶ Ma séance du jour
      </button>
    {:else if situation === 'reprise'}
      <button type="button" class="principal geant" onclick={() => aller({ nom: 'seance', profilId, plaisir: false })}>
        ▶ Reprendre ma séance ({seance!.position}/{seance!.elements.length})
      </button>
    {:else if situation === 'terminee' || situation === 'tout-acquis'}
      <p class="fini">
        {situation === 'terminee' ? '🎉 Bravo, ta séance du jour est terminée !' : '🏆 Tous tes mots sont acquis : ta séance du jour est terminée !'}
      </p>
      {#if aDesMots}
        <button type="button" class="secondaire grand" onclick={() => aller({ nom: 'seance', profilId, plaisir: true })}>
          🎧 Dictée de toute la liste, pour le plaisir
        </button>
      {/if}
    {:else if situation === 'rien'}
      <p class="fini">Pas encore de mots à travailler. Demande à un parent d’ajouter la liste de la semaine.</p>
    {/if}
  </div>

  <div class="bas">
    <button type="button" class="secondaire grand" onclick={() => aller({ nom: 'collection', profilId })}>
      🎁 Ma collection ({recompenses?.collection.length ?? 0})
    </button>
    {#if recompenses && recompenses.badges.length > 0}
      <div class="badges" aria-label="Mes badges">
        {#each BADGES.filter((b) => recompenses!.badges.includes(b.id)) as b (b.id)}
          <span class="badge" title={b.nom}>{b.emoji}<small>{b.nom}</small></span>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .enfant {
    padding: 12px 16px 24px;
    gap: 16px;
  }
  .haut {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .retour {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: #e3e8f2;
    font-size: 1.3rem;
  }
  .avatar {
    font-size: 2.6rem;
  }
  h1 {
    margin: 0;
    font-size: 1.8rem;
  }
  .compteurs {
    display: flex;
    gap: 12px;
  }
  .compteur {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: #fff;
    border-radius: 16px;
    padding: 12px;
    color: #4a5368;
  }
  .gros {
    font-size: 1.8rem;
    font-weight: 800;
    color: #1d2433;
  }
  .centre {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: center;
  }
  .geant {
    font-size: 1.6rem;
    min-height: 90px;
    padding: 16px 32px;
    border-radius: 24px;
    box-shadow: 0 5px 0 #234a9c;
  }
  .fini {
    font-size: 1.4rem;
    font-weight: 700;
    margin: 0;
  }
  .bas {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
  }
  .badge {
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: 2rem;
    background: #fff;
    border-radius: 12px;
    padding: 6px 10px;
  }
  .badge small {
    font-size: 0.7rem;
  }
</style>
