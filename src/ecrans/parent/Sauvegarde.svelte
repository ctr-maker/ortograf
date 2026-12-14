<script lang="ts">
  /** Export et import d'une sauvegarde complète (spec donnees-locales). */
  import { onMount } from 'svelte';
  import Confirmation from '../../composants/Confirmation.svelte';
  import Entete from '../../composants/Entete.svelte';
  import { formaterDate, type DateJour } from '../../domaine/dates';
  import { db } from '../../donnees/db';
  import { depot } from '../../donnees/depot';
  import { CLE_DERNIERE_SAUVEGARDE, telechargerSauvegarde } from '../../donnees/fichierSauvegarde';
  import { importerDonnees, lireSauvegarde, type FichierSauvegarde } from '../../donnees/sauvegarde';
  import { fermerParent } from '../../etat.svelte';

  let derniere = $state<DateJour | undefined>();
  let message = $state('');
  let erreur = $state('');
  let aImporter = $state<FichierSauvegarde | null>(null);
  let enCours = $state(false);

  async function charger() {
    derniere = await depot.lireParametre<DateJour>(CLE_DERNIERE_SAUVEGARDE);
  }
  onMount(charger);

  async function exporter() {
    enCours = true;
    erreur = '';
    try {
      const nom = await telechargerSauvegarde(db);
      message = `Sauvegarde « ${nom} » enregistrée dans les téléchargements.`;
      await charger();
    } catch {
      erreur = "L'export a échoué.";
    } finally {
      enCours = false;
    }
  }

  async function choisirFichier(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const fichier = input.files?.[0];
    input.value = '';
    if (!fichier) return;
    message = '';
    try {
      aImporter = lireSauvegarde(await fichier.text());
      erreur = '';
    } catch (e) {
      aImporter = null;
      erreur = (e as Error).message;
    }
  }

  async function importer() {
    const f = aImporter!;
    aImporter = null;
    enCours = true;
    try {
      await importerDonnees(db, f);
      // Le code PIN a pu changer : l'espace parent est refermé.
      fermerParent();
    } catch {
      erreur = "L'import a échoué. Aucune donnée n'a été modifiée.";
    } finally {
      enCours = false;
    }
  }
</script>

<div class="page">
  <Entete titre="Sauvegarde" />
  <div class="contenu">
    <section class="carte">
      <h2>Exporter</h2>
      <p>Toutes les données (code, profils, listes, photos, voix, progression, récompenses) dans un seul fichier.</p>
      <p class="discret">Dernière sauvegarde : {derniere ? formaterDate(derniere) : 'jamais'}</p>
      <button type="button" class="principal" disabled={enCours} onclick={exporter}>Exporter une sauvegarde</button>
      {#if message}<p class="succes-champ">{message}</p>{/if}
    </section>

    <section class="carte">
      <h2>Importer</h2>
      <p>Remplace <strong>toutes</strong> les données de cet appareil par celles du fichier, code parent compris.</p>
      <label class="bouton-fichier secondaire">
        Choisir un fichier de sauvegarde
        <input type="file" accept="application/json,.json" onchange={choisirFichier} />
      </label>
    </section>

    {#if erreur}<p class="erreur-champ" role="alert">{erreur}</p>{/if}
  </div>
</div>

{#if aImporter}
  <Confirmation
    titre="Remplacer toutes les données ?"
    texte="La sauvegarde du {new Date(aImporter.creeLe).toLocaleDateString('fr-FR')} va remplacer toutes les données de l’appareil (profils, listes, progression, code parent). Cette action est définitive."
    libelleConfirmer="Remplacer"
    danger
    onConfirmer={importer}
    onAnnuler={() => (aImporter = null)}
  />
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-size: 1.1rem;
  }
  .bouton-fichier {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 48px;
    padding: 10px 16px;
    border-radius: 12px;
    font-weight: 600;
    background: #e3e8f2;
    margin: 0;
    cursor: pointer;
  }
  .bouton-fichier input {
    display: none;
  }
</style>
