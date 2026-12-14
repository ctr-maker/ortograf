<script lang="ts">
  /** Création, modification et suppression confirmée d'un profil enfant. */
  import { onMount } from 'svelte';
  import Confirmation from '../../composants/Confirmation.svelte';
  import Entete from '../../composants/Entete.svelte';
  import { aujourdhui } from '../../domaine/dates';
  import { validerProfil } from '../../domaine/validation';
  import { AVATARS } from '../../donnees/avatars';
  import { depot } from '../../donnees/depot';
  import { retour } from '../../etat.svelte';

  interface Props {
    profilId?: number;
  }
  let { profilId }: Props = $props();

  let prenom = $state('');
  let age = $state(7);
  let avatar = $state(AVATARS[0]);
  let erreurs = $state<{ prenom?: string; age?: string }>({});
  let confirmerSuppression = $state(false);

  onMount(async () => {
    if (profilId === undefined) return;
    const p = await depot.obtenirProfil(profilId);
    if (p) ({ prenom, age, avatar } = p);
  });

  async function enregistrer(ev: SubmitEvent) {
    ev.preventDefault();
    erreurs = validerProfil(prenom, Number(age));
    if (erreurs.prenom || erreurs.age) return;
    const champs = { prenom: prenom.trim(), age: Number(age), avatar };
    if (profilId === undefined) await depot.creerProfil({ ...champs, creeLe: aujourdhui() });
    else await depot.modifierProfil(profilId, champs);
    retour();
  }

  async function supprimer() {
    confirmerSuppression = false;
    await depot.supprimerProfil(profilId!);
    retour();
  }
</script>

<div class="page">
  <Entete titre={profilId === undefined ? 'Nouveau profil' : 'Modifier le profil'} />
  <form class="contenu" onsubmit={enregistrer} novalidate>
    <div>
      <label for="prenom">Prénom</label>
      <input
        id="prenom"
        type="text"
        maxlength="20"
        bind:value={prenom}
        aria-invalid={erreurs.prenom ? 'true' : undefined}
        class:invalide={erreurs.prenom}
        autocomplete="off"
      />
      {#if erreurs.prenom}<p class="erreur-champ">{erreurs.prenom}</p>{/if}
    </div>
    <div>
      <label for="age">Âge</label>
      <select id="age" bind:value={age}>
        {#each [5, 6, 7, 8, 9, 10, 11] as a (a)}
          <option value={a}>{a} ans</option>
        {/each}
      </select>
      {#if erreurs.age}<p class="erreur-champ">{erreurs.age}</p>{/if}
    </div>
    <div>
      <span class="label">Avatar</span>
      <div class="avatars" role="radiogroup" aria-label="Avatar">
        {#each AVATARS as a (a)}
          <button
            type="button"
            role="radio"
            aria-checked={avatar === a}
            class="avatar"
            class:choisi={avatar === a}
            onclick={() => (avatar = a)}>{a}</button
          >
        {/each}
      </div>
    </div>
    <button type="submit" class="principal">Enregistrer</button>
    {#if profilId !== undefined}
      <button type="button" class="danger" onclick={() => (confirmerSuppression = true)}>Supprimer ce profil</button>
    {/if}
  </form>
</div>

{#if confirmerSuppression}
  <Confirmation
    titre="Supprimer le profil ?"
    texte="Le profil de {prenom}, ses listes de mots, sa progression et ses récompenses seront définitivement effacés de l’appareil."
    libelleConfirmer="Supprimer"
    danger
    onConfirmer={supprimer}
    onAnnuler={() => (confirmerSuppression = false)}
  />
{/if}

<style>
  .label {
    display: block;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .invalide {
    border-color: #c8423b;
  }
  .avatars {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
  }
  .avatar {
    font-size: 2rem;
    height: 56px;
    border-radius: 12px;
    border: 3px solid transparent;
    background: #fff;
  }
  .avatar.choisi {
    border-color: #3b6fd8;
    background: #e6eefc;
  }
</style>
