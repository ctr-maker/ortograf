<script lang="ts">
  /**
   * Clavier intégré (décision 6, spec clavier-integre) : AZERTY, rangée d'accents toujours visible,
   * accents supplémentaires, apostrophe, trait d'union, effacement, barre d'espace (groupes de mots), validation.
   * Aucun champ natif : le clavier du système ne s'ouvre jamais, aucune autocorrection.
   */
  interface Props {
    onTouche: (c: string) => void;
    onEffacer: () => void;
    onValider: () => void;
    validationPossible?: boolean;
    desactive?: boolean;
  }
  let { onTouche, onEffacer, onValider, validationPossible = true, desactive = false }: Props = $props();

  const ACCENTS = ['é', 'è', 'ê', 'à', 'ù', 'ç', 'î', 'ô'];
  const SUPPLEMENTAIRES = ['â', 'û', 'ë', 'ï', 'œ'];
  const RANGEES = [
    ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
    ['w', 'x', 'c', 'v', 'b', 'n', "'", '-'],
  ];

  let supplementairesOuverts = $state(false);
  let appuyee = $state<string | null>(null);

  function appui(ev: PointerEvent, cle: string, action: () => void) {
    ev.preventDefault();
    if (desactive) return;
    appuyee = cle;
    action();
  }

  function relache() {
    appuyee = null;
  }

  function lettre(c: string) {
    onTouche(c);
    supplementairesOuverts = false;
  }
</script>

<svelte:window onpointerup={relache} onpointercancel={relache} />

<div class="clavier" class:desactive role="group" aria-label="Clavier">
  {#if supplementairesOuverts}
    <div class="rangee supp">
      {#each SUPPLEMENTAIRES as c (c)}
        <button
          type="button"
          class="touche accent"
          class:appuyee={appuyee === c}
          onpointerdown={(e) => appui(e, c, () => lettre(c))}>{c}</button
        >
      {/each}
    </div>
  {/if}
  <div class="rangee">
    {#each ACCENTS as c (c)}
      <button type="button" class="touche accent" class:appuyee={appuyee === c} onpointerdown={(e) => appui(e, c, () => lettre(c))}
        >{c}</button
      >
    {/each}
    <button
      type="button"
      class="touche accent plus"
      class:appuyee={appuyee === '+'}
      class:actif={supplementairesOuverts}
      aria-label="Autres accents : â, û, ë, ï, œ"
      onpointerdown={(e) => appui(e, '+', () => (supplementairesOuverts = !supplementairesOuverts))}>âï</button
    >
  </div>
  {#each RANGEES as rangee, i (i)}
    <div class="rangee">
      {#each rangee as c (c)}
        <button type="button" class="touche" class:appuyee={appuyee === c} onpointerdown={(e) => appui(e, c, () => lettre(c))}
          >{c}</button
        >
      {/each}
      {#if i === 2}
        <button
          type="button"
          class="touche effacer"
          class:appuyee={appuyee === '⌫'}
          aria-label="Effacer"
          onpointerdown={(e) => appui(e, '⌫', onEffacer)}>⌫</button
        >
      {/if}
    </div>
  {/each}
  <div class="rangee">
    <button
      type="button"
      class="touche espace"
      class:appuyee={appuyee === ' '}
      aria-label="Espace"
      onpointerdown={(e) => appui(e, ' ', () => lettre(' '))}>espace</button
    >
    <button
      type="button"
      class="touche valider"
      class:appuyee={appuyee === 'ok'}
      disabled={!validationPossible || desactive}
      onpointerdown={(e) => appui(e, 'ok', () => validationPossible && onValider())}>Valider ✓</button
    >
  </div>
</div>

<style>
  .clavier {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 4px calc(8px + env(safe-area-inset-bottom));
    background: var(--clavier-fond);
    border-radius: 16px 16px 0 0;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }
  .desactive {
    opacity: 0.5;
  }
  .rangee {
    display: flex;
    gap: 4px;
    justify-content: center;
  }
  .touche {
    flex: 1 1 0;
    min-width: 32px;
    max-width: 56px;
    min-height: 52px;
    border: none;
    border-radius: 8px;
    background: var(--carte);
    box-shadow: 0 2px 0 var(--touche-ombre);
    font: inherit;
    font-size: 1.5rem;
    color: var(--texte);
    padding: 0;
    transition: transform 60ms, background-color 60ms;
  }
  .touche.accent {
    background: var(--touche-accent);
    box-shadow: 0 2px 0 var(--touche-accent-ombre);
  }
  .touche.plus {
    font-size: 1.1rem;
  }
  .touche.plus.actif {
    background: var(--touche-accent-actif);
  }
  .touche.effacer {
    flex: 1.5 1 0;
    max-width: 84px;
    background: var(--touche-effacer);
  }
  .touche.espace {
    flex: 1.4 1 0;
    max-width: none;
    font-size: 1.1rem;
    color: var(--texte-doux);
  }
  .touche.valider {
    flex: 1;
    max-width: none;
    background: var(--succes);
    color: #fff;
    font-size: 1.3rem;
    font-weight: 700;
    box-shadow: 0 2px 0 var(--succes-ombre);
  }
  .touche.valider:disabled {
    background: var(--succes-inactif);
  }
  .touche.appuyee {
    transform: translateY(2px) scale(0.94);
    background: var(--accent);
    color: #fff;
    box-shadow: none;
  }
</style>
