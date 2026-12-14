<script lang="ts">
  /** Suivi de progression d'un profil (spec planification-entrainement). */
  import { onMount } from 'svelte';
  import Entete from '../../composants/Entete.svelte';
  import { aujourdhui, formaterDate } from '../../domaine/dates';
  import { serieCourante } from '../../domaine/recompenses';
  import { revisionDue } from '../../domaine/progression';
  import type { Liste, Mot, Profil, Recompenses, Stade } from '../../domaine/types';
  import { depot } from '../../donnees/depot';

  interface Props {
    profilId: number;
  }
  let { profilId }: Props = $props();

  const NOMS: Record<Stade, string> = { decouverte: 'Découverte', trous: 'Mot à trous', dictee: 'Dictée', acquis: 'Acquis ✓' };

  let profil = $state<Profil | undefined>();
  let parListe = $state<{ liste: Liste; mots: Mot[] }[]>([]);
  let dues = $state<{ mot: Mot; liste?: string }[]>([]);
  let recompenses = $state<Recompenses | undefined>();
  let derniere = $state<string | undefined>();

  onMount(async () => {
    profil = await depot.obtenirProfil(profilId);
    const jour = aujourdhui();
    const listes = await depot.listesDuProfil(profilId);
    const tous = await depot.motsDuProfil(profilId);
    parListe = listes.map((liste) => ({
      liste,
      mots: tous.filter((m) => m.listeId === liste.id).sort((a, b) => a.ordre - b.ordre),
    }));
    dues = tous
      .filter((m) => revisionDue(m, jour))
      .sort((a, b) => ((a.prochaineRevision ?? '') < (b.prochaineRevision ?? '') ? -1 : 1))
      .map((mot) => ({ mot, liste: listes.find((l) => l.id === mot.listeId)?.nom }));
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

    {#if parListe.length === 0}
      <p class="discret">Aucune liste pour l’instant.</p>
    {/if}
    {#each parListe as { liste, mots } (liste.id)}
      <section>
        <h2>{liste.nom}{#if liste.masquee}{" "}<span class="discret">(masquée)</span>{/if}</h2>
        {#if mots.length === 0}
          <p class="discret">Aucun mot dans cette liste.</p>
        {:else}
          <table>
            <thead><tr><th>Mot</th><th>Stade</th><th>Erreurs</th></tr></thead>
            <tbody>
              {#each mots as m (m.id)}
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
    {/each}

    <section>
      <h2>Révisions dues</h2>
      {#if dues.length === 0}
        <p class="discret">Aucune révision due aujourd’hui.</p>
      {:else}
        <p class="discret">Ces mots seront proposés en priorité dans les séances « Au hasard ».</p>
        <table>
          <thead><tr><th>Mot</th><th>Liste</th><th>Prévue le</th></tr></thead>
          <tbody>
            {#each dues as { mot, liste } (mot.id)}
              <tr><td class="mot">{mot.texte}</td><td>{liste ?? '—'}</td><td>{formaterDate(mot.prochaineRevision!)}</td></tr>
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
