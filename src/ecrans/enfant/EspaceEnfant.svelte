<script lang="ts">
  /** Espace d'un enfant : séance à reprendre, choix d'une liste ou « Au hasard », étoiles, série, collection. */
  import { onMount } from 'svelte';
  import { aujourdhui } from '../../domaine/dates';
  import { BADGES, serieCourante } from '../../domaine/recompenses';
  import { listeEntierementAcquise } from '../../domaine/seance';
  import type { Liste, Profil, Recompenses, Seance } from '../../domaine/types';
  import { depot } from '../../donnees/depot';
  import { aller, retour } from '../../etat.svelte';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  interface Carte {
    liste: Liste;
    acquise: boolean;
  }

  let charge = $state(false);
  let profil = $state<Profil | undefined>();
  let recompenses = $state<Recompenses | undefined>();
  let enCours = $state<Seance | undefined>();
  let nomEnCours = $state('');
  let cartes = $state<Carte[]>([]);
  let aDesMots = $state(false);

  onMount(async () => {
    const jour = aujourdhui();
    profil = await depot.obtenirProfil(profilId);
    recompenses = await depot.lireRecompenses(profilId);
    enCours = await depot.seanceEnCours(profilId, jour);
    const listes = await depot.listesDuProfil(profilId);
    const mots = await depot.motsDuProfil(profilId);
    aDesMots = mots.length > 0;
    cartes = listes
      .filter((l) => !l.masquee && mots.some((m) => m.listeId === l.id))
      .map((liste) => ({ liste, acquise: listeEntierementAcquise(mots, liste.id) }));
    if (enCours) {
      const source = enCours.source;
      nomEnCours = source.type === 'hasard' ? 'Au hasard' : (listes.find((l) => l.id === source.listeId)?.nom ?? 'ma séance');
    }
    charge = true;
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
    {#if charge}
      {#if enCours}
        <button type="button" class="principal geant" onclick={() => aller({ nom: 'seance', profilId, demarrage: { reprise: true } })}>
          ▶ Reprendre : {nomEnCours} ({enCours.position}/{enCours.elements.length})
        </button>
      {/if}
      {#if aDesMots}
        <p class="question">{enCours ? 'Ou choisis une autre séance :' : 'Que veux-tu travailler ?'}</p>
        <div class="choix">
          {#each cartes as c (c.liste.id)}
            <button
              type="button"
              class="carte-liste"
              class:acquise={c.acquise}
              onclick={() => aller({ nom: 'seance', profilId, demarrage: { source: { type: 'liste', listeId: c.liste.id! } } })}
            >
              <span class="nom">{c.liste.nom}</span>
              {#if c.acquise}<span class="etat">🏆 acquise</span>{/if}
            </button>
          {/each}
          <button
            type="button"
            class="carte-liste hasard"
            onclick={() => aller({ nom: 'seance', profilId, demarrage: { source: { type: 'hasard' } } })}
          >
            <span class="nom">🎲 Au hasard</span>
          </button>
        </div>
      {:else}
        <p class="fini">Pas encore de mots à travailler. Demande à un parent d’ajouter une liste de mots.</p>
      {/if}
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
  .question {
    font-size: 1.2rem;
    font-weight: 700;
    margin: 0;
  }
  .choix {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
    width: 100%;
  }
  .carte-liste {
    min-height: 84px;
    border: none;
    border-radius: 20px;
    background: #fff;
    box-shadow: 0 4px 0 #c9d1e0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 12px;
  }
  .carte-liste .nom {
    font-size: 1.3rem;
    font-weight: 800;
    color: #1d2433;
  }
  .carte-liste .etat {
    font-size: 0.95rem;
    color: #2f7d4a;
    font-weight: 700;
  }
  .carte-liste.acquise {
    background: #eef8f0;
  }
  .carte-liste.hasard {
    background: #fff4d6;
    box-shadow: 0 4px 0 #e6c66a;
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
