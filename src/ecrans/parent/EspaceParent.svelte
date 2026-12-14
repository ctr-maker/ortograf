<script lang="ts">
  /** Menu de l'espace parent, avec les avertissements (stockage, voix, sauvegarde). */
  import { onMount } from 'svelte';
  import Entete from '../../composants/Entete.svelte';
  import { aujourdhui, formaterDate, type DateJour } from '../../domaine/dates';
  import type { Profil } from '../../domaine/types';
  import { depot } from '../../donnees/depot';
  import { CLE_DERNIERE_SAUVEGARDE } from '../../donnees/fichierSauvegarde';
  import { rappelDeSauvegardeDu } from '../../donnees/sauvegarde';
  import { aller, etat, fermerParent } from '../../etat.svelte';

  let profils = $state<Profil[]>([]);
  let derniereSauvegarde = $state<DateJour | undefined>();
  let charge = $state(false);

  onMount(async () => {
    profils = await depot.listerProfils();
    derniereSauvegarde = await depot.lireParametre<DateJour>(CLE_DERNIERE_SAUVEGARDE);
    charge = true;
  });
</script>

<div class="page">
  <Entete titre="Espace parent" onRetour={() => fermerParent()} />
  <div class="contenu">
    {#if !etat.stockagePersistant}
      <p class="avertissement" data-test="avertissement-stockage">
        ⚠️ Le navigateur n’a pas accordé de stockage persistant : il pourrait effacer les données en cas de manque de
        place. Faites des sauvegardes régulières.
      </p>
    {/if}
    {#if !etat.voixFr}
      <p class="avertissement" data-test="avertissement-voix">
        🔇 Aucune voix française de synthèse n’est disponible. Les mots sans enregistrement de votre voix ne seront pas
        proposés en dictée. Installez la voix française hors ligne dans les réglages Android (Synthèse vocale), ou
        enregistrez votre voix pour chaque mot.
      </p>
    {/if}
    {#if charge && rappelDeSauvegardeDu(derniereSauvegarde, aujourdhui())}
      <p class="avertissement">
        💾 {derniereSauvegarde ? 'Dernière sauvegarde il y a plus de 30 jours.' : 'Aucune sauvegarde n’a encore été faite.'}
        Pensez à exporter une sauvegarde.
      </p>
    {/if}

    <section>
      <h2>Profils</h2>
      {#each profils as p (p.id)}
        <div class="carte profil">
          <div class="ligne">
            <span class="avatar">{p.avatar}</span>
            <strong>{p.prenom}</strong>
            <span class="discret">{p.age} ans</span>
          </div>
          <div class="ligne">
            <button type="button" class="principal" onclick={() => aller({ nom: 'listes', profilId: p.id! })}>Listes de mots</button>
            <button type="button" class="secondaire" onclick={() => aller({ nom: 'suivi', profilId: p.id! })}>Suivi</button>
            <button type="button" class="secondaire" onclick={() => aller({ nom: 'profil', profilId: p.id! })}>Modifier</button>
          </div>
        </div>
      {:else}
        <p class="discret">Aucun profil. Commencez par en créer un.</p>
      {/each}
      <button type="button" class="principal" onclick={() => aller({ nom: 'profil' })}>+ Ajouter un profil</button>
    </section>

    <section>
      <h2>Réglages</h2>
      <div class="ligne">
        <button type="button" class="secondaire" onclick={() => aller({ nom: 'sauvegarde' })}>Sauvegarde</button>
        <button type="button" class="secondaire" onclick={() => aller({ nom: 'creationPin', mode: 'changement' })}>
          Changer le code
        </button>
      </div>
      <p class="discret">
        Dernière sauvegarde : {derniereSauvegarde ? formaterDate(derniereSauvegarde) : 'jamais'}
      </p>
    </section>

    <button type="button" class="secondaire" onclick={() => fermerParent()}>Quitter l’espace parent</button>
  </div>
</div>

<style>
  h2 {
    margin: 0 0 8px;
    font-size: 1.1rem;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .profil {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .avatar {
    font-size: 2rem;
  }
</style>
