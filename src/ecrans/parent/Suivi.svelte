<script lang="ts">
  /** Suivi de progression d'un profil (spec planification-entrainement). */
  import { onMount } from 'svelte';
  import Entete from '../../composants/Entete.svelte';
  import { aujourdhui, formaterDate } from '../../domaine/dates';
  import { serieCourante } from '../../domaine/recompenses';
  import type { Mot, Profil, Recompenses, Stade } from '../../domaine/types';
  import { depot } from '../../donnees/depot';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  const NOMS: Record<Stade, string> = { decouverte: 'Découverte', trous: 'Mot à trous', dictee: 'Dictée', acquis: 'Acquis ✓' };

  let profil = $state<Profil | undefined>();
  let actifs = $state<Mot[]>([]);
  let revisions = $state<Mot[]>([]);
  let recompenses = $state<Recompenses | undefined>();
  let derniere = $state<string | undefined>();

  onMount(async () => {
    profil = await depot.obtenirProfil(profilId);
    const liste = await depot.listeActive(profilId);
    const tous = await depot.motsDuProfil(profilId);
    actifs = tous.filter((m) => m.listeId === liste?.id).sort((a, b) => a.ordre - b.ordre);
    revisions = tous.filter(
      (m) => m.listeId !== liste?.id && (m.stade !== 'acquis' || m.prochaineRevision !== undefined),
    );
    recompenses = await depot.lireRecompenses(profilId);
    derniere = (await depot.derniereSeance(profilId))?.date;
  });
</script>

<div class="page">
  <Entete titre="Suivi de {profil?.prenom ?? '…'}" />
  <div class="contenu">
    <div class="carte resume">
      <p>Dernière séance : <strong>{derniere ? formaterDate(derniere) : 'aucune'}</strong></p>
      <p>Série en cours : <strong>{recompenses ? serieCourante(recompenses, aujourdhui()) : 0} jour(s)</strong></p>
      <p>Étoiles : <strong>{recompenses?.etoiles ?? 0} ⭐</strong></p>
    </div>

    <section>
      <h2>Liste de la semaine</h2>
      {#if actifs.length === 0}
        <p class="discret">Aucun mot dans la liste active.</p>
      {:else}
        <table>
          <thead><tr><th>Mot</th><th>Stade</th><th>Erreurs</th></tr></thead>
          <tbody>
            {#each actifs as m (m.id)}
              <tr><td class="mot">{m.texte}</td><td>{NOMS[m.stade]}</td><td>{m.erreurs}</td></tr>
            {/each}
          </tbody>
        </table>
      {/if}
    </section>

    <section>
      <h2>Mots en révision</h2>
      {#if revisions.length === 0}
        <p class="discret">Aucun mot des semaines précédentes en révision.</p>
      {:else}
        <table>
          <thead><tr><th>Mot</th><th>Stade</th><th>Erreurs</th></tr></thead>
          <tbody>
            {#each revisions as m (m.id)}
              <tr>
                <td class="mot">{m.texte}</td>
                <td>
                  {NOMS[m.stade]}
                  {#if m.stade === 'acquis' && m.prochaineRevision}<br /><span class="discret">révision le {formaterDate(m.prochaineRevision)}</span>{/if}
                </td>
                <td>{m.erreurs}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {/if}
    </section>
  </div>
</div>

<style>
  .resume p {
    margin: 4px 0;
  }
  h2 {
    font-size: 1.1rem;
    margin: 0 0 8px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    background: #fff;
    border-radius: 12px;
    overflow: hidden;
  }
  th,
  td {
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid #eef1f6;
  }
  th {
    background: #e6eefc;
    font-size: 0.9rem;
  }
  .mot {
    font-weight: 700;
  }
</style>
