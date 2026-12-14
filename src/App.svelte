<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { INACTIVITE_MAX_MS } from './domaine/pin';
  import { pinDefini } from './donnees/acces';
  import { depot } from './donnees/depot';
  import { demanderStockagePersistant } from './donnees/stockage';
  import { verifierVersionDonnees } from './donnees/versionDonnees';
  import { estEcranParent, etat, fermerParent, initialiserNavigation, suivreDetectionVoix } from './etat.svelte';
  import { detecterVoixFrancaise } from './medias/prononciation';
  import Accueil from './ecrans/Accueil.svelte';
  import CodeOublie from './ecrans/CodeOublie.svelte';
  import CreationPin from './ecrans/CreationPin.svelte';
  import Collection from './ecrans/enfant/Collection.svelte';
  import EspaceEnfant from './ecrans/enfant/EspaceEnfant.svelte';
  import Seance from './ecrans/enfant/Seance.svelte';
  import EditionMot from './ecrans/parent/EditionMot.svelte';
  import EditionProfil from './ecrans/parent/EditionProfil.svelte';
  import EspaceParent from './ecrans/parent/EspaceParent.svelte';
  import Listes from './ecrans/parent/Listes.svelte';
  import ListeMots from './ecrans/parent/ListeMots.svelte';
  import Sauvegarde from './ecrans/parent/Sauvegarde.svelte';
  import Suivi from './ecrans/parent/Suivi.svelte';

  let erreurDemarrage = $state('');
  /** Vrai quand la base a été ouverte par une version plus récente de l'application. */
  let baseTropRecente = $state(false);

  /** En développement, `?persistance=refusee` simule un refus du stockage persistant. */
  function stockageSimule(): StorageManager | undefined {
    if (import.meta.env.DEV && new URLSearchParams(location.search).get('persistance') === 'refusee') {
      return { persisted: async () => false, persist: async () => false } as unknown as StorageManager;
    }
    return navigator.storage;
  }

  onMount(async () => {
    try {
      await depot.db.open();
      if (!(await verifierVersionDonnees(depot))) {
        baseTropRecente = true;
        erreurDemarrage =
          "Une version plus récente d'Ortograf a déjà ouvert vos données. Rechargez l'application pour utiliser cette version.";
        return;
      }
      etat.stockagePersistant = await demanderStockagePersistant(depot, stockageSimule());
      // En développement, `?voix=aucune` simule un appareil sans voix française.
      if (import.meta.env.DEV && new URLSearchParams(location.search).get('voix') === 'aucune') etat.voixFr = false;
      else suivreDetectionVoix(detecterVoixFrancaise());
      initialiserNavigation((await pinDefini(depot)) ? { nom: 'accueil' } : { nom: 'creationPin', mode: 'premier' });
    } catch (e) {
      erreurDemarrage = `Impossible d'ouvrir les données de l'application : ${(e as Error).message}`;
    }
  });

  // Fermeture automatique de l'espace parent après 5 minutes sans interaction.
  let minuterie: ReturnType<typeof setTimeout> | undefined;
  function relancerMinuterie() {
    clearTimeout(minuterie);
    if (etat.parentOuvert && estEcranParent(etat.ecran)) {
      minuterie = setTimeout(() => fermerParent(), INACTIVITE_MAX_MS);
    }
  }
  $effect(() => {
    void etat.ecran;
    void etat.parentOuvert;
    relancerMinuterie();
  });
  onDestroy(() => clearTimeout(minuterie));
</script>

<svelte:window onpointerdown={relancerMinuterie} onkeydown={relancerMinuterie} oninput={relancerMinuterie} />

{#if erreurDemarrage}
  <div style="margin: 16px; display: flex; flex-direction: column; gap: 12px">
    <p class="avertissement">{erreurDemarrage}</p>
    {#if baseTropRecente}
      <button type="button" class="principal" onclick={() => location.reload()}>Recharger l’application</button>
    {/if}
  </div>
{:else}
  {@const e = etat.ecran}
  {#key e}
    {#if e.nom === 'creationPin'}
      <CreationPin mode={e.mode} />
    {:else if e.nom === 'accueil'}
      <Accueil />
    {:else if e.nom === 'codeOublie'}
      <CodeOublie />
    {:else if e.nom === 'enfant'}
      <EspaceEnfant profilId={e.profilId} />
    {:else if e.nom === 'seance'}
      <Seance profilId={e.profilId} demarrage={e.demarrage} />
    {:else if e.nom === 'collection'}
      <Collection profilId={e.profilId} />
    {:else if etat.parentOuvert && e.nom === 'parent'}
      <EspaceParent />
    {:else if etat.parentOuvert && e.nom === 'profil'}
      <EditionProfil profilId={e.profilId} />
    {:else if etat.parentOuvert && e.nom === 'listes'}
      <Listes profilId={e.profilId} />
    {:else if etat.parentOuvert && e.nom === 'liste'}
      <ListeMots listeId={e.listeId} />
    {:else if etat.parentOuvert && e.nom === 'mot'}
      <EditionMot motId={e.motId} />
    {:else if etat.parentOuvert && e.nom === 'suivi'}
      <Suivi profilId={e.profilId} />
    {:else if etat.parentOuvert && e.nom === 'sauvegarde'}
      <Sauvegarde />
    {/if}
  {/key}
{/if}
