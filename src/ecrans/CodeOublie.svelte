<script lang="ts">
  /** Procédure « code oublié » : une multiplication de deux nombres à deux chiffres, sans effacer les données. */
  import Entete from '../composants/Entete.svelte';
  import { genererMultiplication } from '../domaine/pin';
  import { remplacer } from '../etat.svelte';

  let operation = $state(genererMultiplication());
  let reponse = $state('');
  let message = $state('');

  function valider(ev: SubmitEvent) {
    ev.preventDefault();
    if (Number(reponse) === operation.a * operation.b) {
      remplacer({ nom: 'creationPin', mode: 'oubli' });
      return;
    }
    message = 'Ce n’est pas le bon résultat. Voici une autre multiplication.';
    operation = genererMultiplication();
    reponse = '';
  }
</script>

<div class="page">
  <Entete titre="Code oublié" />
  <form class="contenu" onsubmit={valider}>
    <p>Pour définir un nouveau code, calculez :</p>
    <p class="operation">{operation.a} × {operation.b} = ?</p>
    <div>
      <label for="resultat">Résultat</label>
      <input id="resultat" type="text" inputmode="numeric" pattern="[0-9]*" bind:value={reponse} autocomplete="off" />
      {#if message}<p class="erreur-champ">{message}</p>{/if}
    </div>
    <button type="submit" class="principal" disabled={reponse === ''}>Valider</button>
    <p class="discret">Les profils, les listes et la progression sont conservés.</p>
  </form>
</div>

<style>
  .operation {
    font-size: 2rem;
    font-weight: 700;
    text-align: center;
    margin: 0;
  }
</style>
