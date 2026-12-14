<script lang="ts">
  /** Espace d'un enfant : séance à reprendre, choix d'une liste ou « Au hasard », étoiles, série, collection. */
  import { onMount } from 'svelte';
  import { aujourdhui } from '../../domaine/dates';
  import { BADGES, serieCourante } from '../../domaine/recompenses';
  import { listeEntierementAcquise } from '../../domaine/seance';
  import type { Liste, Profil, Recompenses, Seance } from '../../domaine/types';
  import { elementCollection, type ElementCollection } from '../../donnees/collection';
import { depot } from '../../donnees/depot';
  import { aller, retour } from '../../etat.svelte';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  interface Carte {
    liste: Liste;
    acquise: boolean;
    reussie: boolean;
    /** Animal rapporté par la liste réussie, s'il est connu. */
    animal?: ElementCollection;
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
      .map((liste) => ({
        liste,
        acquise: listeEntierementAcquise(mots, liste.id),
        reussie: liste.reussieLe !== undefined,
        animal: liste.animal ? elementCollection(liste.animal) : undefined,
      }));
    if (enCours) {
      const source = enCours.source;
      nomEnCours = source.type === 'hasard' ? 'Au hasard' : (listes.find((l) => l.id === source.listeId)?.nom ?? 'ma séance');
    }
    charge = true;
  });

  const serie = $derived(recompenses ? serieCourante(recompenses, aujourdhui()) : 0);
</script>

<div class="page enfant theme-enfant" data-theme={profil?.theme ?? 'classique'}>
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
              class:reussie={c.reussie}
              data-reussie={c.reussie}
              onclick={() => aller({ nom: 'seance', profilId, demarrage: { source: { type: 'liste', listeId: c.liste.id! } } })}
            >
              {#if c.reussie}
                <span class="animal" aria-hidden={!c.animal}>{c.animal?.illustration ?? '✅'}</span>
              {/if}
              <span class="nom">{c.liste.nom}</span>
              {#if c.reussie}<span class="etat">{c.animal ? `réussie · ${c.animal.nom}` : 'réussie'}</span>{/if}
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
    background: var(--neutre);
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
    background: var(--carte);
    border-radius: 16px;
    padding: 12px;
    color: var(--texte-doux);
  }
  .gros {
    font-size: 1.8rem;
    font-weight: 800;
    color: var(--texte);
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
    box-shadow: 0 5px 0 var(--accent-ombre);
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
    border-radius: var(--rayon-carte);
    background: var(--liste-fond);
    box-shadow: 0 4px 0 var(--carte-ombre);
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
    color: var(--texte);
  }
  .carte-liste .etat {
    font-size: 0.95rem;
    color: var(--succes-texte);
    font-weight: 700;
  }
  .carte-liste.acquise {
    background: var(--acquise-fond);
  }
  .carte-liste.reussie {
    background: var(--reussie-fond);
    border: 3px solid var(--reussie-bord);
    box-shadow: 0 4px 0 var(--reussie-ombre);
  }
  .carte-liste .animal {
    font-size: 2rem;
    line-height: 1;
  }
  .carte-liste.hasard {
    background: var(--hasard-fond);
    box-shadow: 0 4px 0 var(--hasard-ombre);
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
    background: var(--carte);
    border-radius: 12px;
    padding: 6px 10px;
  }
  .badge small {
    font-size: 0.7rem;
  }
</style>
