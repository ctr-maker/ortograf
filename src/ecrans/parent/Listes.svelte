<script lang="ts">
  /** Listes de mots d'un profil : toutes les listes, masquées comprises, et création d'une liste nommée. */
  import { onMount } from 'svelte';
  import Entete from '../../composants/Entete.svelte';
  import type { Liste, Profil } from '../../domaine/types';
  import { depot } from '../../donnees/depot';
  import { aller } from '../../etat.svelte';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  let profil = $state<Profil | undefined>();
  let listes = $state<Liste[]>([]);
  let nombres = $state<Record<number, number>>({});
  let nom = $state('');
  let message = $state('');

  async function charger() {
    profil = await depot.obtenirProfil(profilId);
    listes = await depot.listesDuProfil(profilId);
    const n: Record<number, number> = {};
    for (const m of await depot.motsDuProfil(profilId)) n[m.listeId] = (n[m.listeId] ?? 0) + 1;
    nombres = n;
  }

  onMount(charger);

  async function creer(ev: SubmitEvent) {
    ev.preventDefault();
    try {
      const id = await depot.creerListe(profilId, nom);
      message = '';
      nom = '';
      aller({ nom: 'liste', listeId: id });
    } catch (e) {
      message = (e as Error).message;
    }
  }
</script>

<div class="page">
  <Entete titre="Listes de {profil?.prenom ?? '…'}" />
  <div class="contenu">
    <form class="creation carte" onsubmit={creer}>
      <label for="nom-liste">Nouvelle liste</label>
      <div class="ligne">
        <input
          id="nom-liste"
          type="text"
          bind:value={nom}
          autocomplete="off"
          maxlength="60"
          placeholder="ex. : Liste 5, Saisons"
          aria-invalid={message !== ''}
        />
        <button type="submit" class="principal">Créer</button>
      </div>
      {#if message}<p class="erreur-champ" role="alert">{message}</p>{/if}
    </form>

    {#if listes.length === 0}
      <p class="discret">Aucune liste pour l’instant. Donnez un nom à la première, par exemple celui de l’école.</p>
    {:else}
      <ul class="listes">
        {#each listes as l (l.id)}
          <li>
            <button type="button" class="liste carte" class:masquee={l.masquee} onclick={() => aller({ nom: 'liste', listeId: l.id! })}>
              <span class="texte">
                <strong>{l.nom}</strong>
                <span class="discret">
                  {nombres[l.id!] ?? 0} mot{(nombres[l.id!] ?? 0) > 1 ? 's' : ''}
                  {#if l.masquee}· masquée{/if}
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>

<style>
  .creation input {
    flex: 1;
    width: auto;
  }
  .listes {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .liste {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    border: none;
    text-align: left;
  }
  .liste.masquee {
    opacity: 0.6;
  }
  .texte {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .texte strong {
    font-size: 1.2rem;
  }
</style>
