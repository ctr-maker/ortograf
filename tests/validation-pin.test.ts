import { describe, expect, it } from 'vitest';
import {
  DUREE_BLOCAGE_MS,
  creerEmpreinte,
  enregistrerEchec,
  estBloque,
  etatInitial,
  genererMultiplication,
  pinValide,
  secondesRestantes,
  verifierPin,
} from '../src/domaine/pin';
import { analyserCollage, validerMot, validerNomListe, validerPhrase, validerProfil } from '../src/domaine/validation';

describe('validerMot (listes-de-mots)', () => {
  it("mot valide : « aujourd'hui » est accepté", () => {
    expect(validerMot("aujourd'hui")).toEqual({ ok: true, valeur: "aujourd'hui" });
  });
  it('accepte les accents du clavier et œ', () => {
    for (const m of ['élève', 'maïs', 'garçon', 'cœur', 'peut-être', 'âne', 'noël']) expect(validerMot(m).ok).toBe(true);
  });
  it('caractère interdit : chiffre ou ponctuation, avec le caractère en cause', () => {
    const chiffre = validerMot('mot2');
    const point = validerMot('il fait beau.');
    expect(chiffre.ok).toBe(false);
    expect(point.ok).toBe(false);
    if (!chiffre.ok) expect(chiffre.message).toContain('« 2 »');
    if (!point.ok) expect(point.message).toContain('« . »');
  });
  it('groupe de mots : « pomme de terre » est accepté', () => {
    expect(validerMot('pomme de terre')).toEqual({ ok: true, valeur: 'pomme de terre' });
  });
  it('espaces en trop : retirés au début et à la fin, réduits à un entre les mots', () => {
    expect(validerMot('  il  fait beau  ')).toEqual({ ok: true, valeur: 'il fait beau' });
    expect(validerMot('Pomme  de terre', ['pomme de terre']).ok).toBe(false);
  });

  it('les majuscules sont mises en minuscules', () => {
    expect(validerMot('Oiseau')).toEqual({ ok: true, valeur: 'oiseau' });
    expect(validerMot('ÉLÈVE')).toEqual({ ok: true, valeur: 'élève' });
    expect(validerMot('Verre', ['verre']).ok).toBe(false);
  });
  it('doublon : refusé', () => {
    expect(validerMot('verre', ['verre']).ok).toBe(false);
  });
  it('longueur : 1 à 60 caractères, espaces compris', () => {
    expect(validerMot('').ok).toBe(false);
    expect(validerMot('   ').ok).toBe(false);
    expect(validerMot('a').ok).toBe(true);
    expect(validerMot('a'.repeat(60)).ok).toBe(true);
    const long = validerMot('il fait beau ' + 'a'.repeat(48));
    expect(long.ok).toBe(false);
    if (!long.ok) expect(long.message).toContain('60');
  });
  it('pas de limite du nombre de mots par liste', () => {
    const existants = Array.from({ length: 34 }, (_, i) => 'mot' + 'abcdefghijklmnopqrstuvwxyzéèêàùçîô'[i]);
    expect(validerMot('nouveau', existants).ok).toBe(true);
  });
  it('apostrophe typographique convertie', () => {
    expect(validerMot('aujourd’hui')).toEqual({ ok: true, valeur: "aujourd'hui" });
  });
});

describe('validerPhrase (listes-de-mots)', () => {
  it("phrase valide : « un verre d'eau » pour « verre »", () => {
    expect(validerPhrase("un verre d'eau", 'verre')).toEqual({ ok: true, valeur: "un verre d'eau" });
  });
  it('phrase sans le mot : refusée avec un message', () => {
    const r = validerPhrase('une tasse de thé', 'verre');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain('verre');
  });
  it('120 caractères au plus', () => {
    expect(validerPhrase('verre ' + 'x'.repeat(115), 'verre').ok).toBe(false);
  });
  it('majuscule en début de phrase acceptée', () => {
    expect(validerPhrase('Verre cassé.', 'verre').ok).toBe(true);
  });
});

describe('validerProfil (profils-enfants)', () => {
  it('prénom manquant signalé', () => {
    expect(validerProfil('  ', 7).prenom).toBeDefined();
  });
  it('âge entre 5 et 11 ans', () => {
    expect(validerProfil('Léa', 4).age).toBeDefined();
    expect(validerProfil('Léa', 12).age).toBeDefined();
    expect(validerProfil('Léa', 8)).toEqual({});
  });
});

describe('code PIN (espace-parent)', () => {
  it('format à 4 chiffres', () => {
    expect(pinValide('1234')).toBe(true);
    expect(pinValide('123')).toBe(false);
    expect(pinValide('12a4')).toBe(false);
  });
  it('empreinte salée : jamais en clair, vérification correcte', async () => {
    const e = await creerEmpreinte('2468');
    expect(JSON.stringify(e)).not.toContain('2468');
    expect(await verifierPin('2468', e)).toBe(true);
    expect(await verifierPin('2469', e)).toBe(false);
    const e2 = await creerEmpreinte('2468');
    expect(e2.empreinte).not.toBe(e.empreinte);
  });
  it('blocage de 60 s après 5 erreurs de suite', () => {
    let etat = etatInitial();
    const t0 = 1_000_000;
    for (let k = 0; k < 4; k++) {
      etat = enregistrerEchec(etat, t0);
      expect(estBloque(etat, t0)).toBe(false);
    }
    etat = enregistrerEchec(etat, t0);
    expect(estBloque(etat, t0)).toBe(true);
    expect(secondesRestantes(etat, t0 + 1000)).toBe(59);
    expect(estBloque(etat, t0 + DUREE_BLOCAGE_MS - 1)).toBe(true);
    expect(estBloque(etat, t0 + DUREE_BLOCAGE_MS)).toBe(false);
  });
  it('l’état de blocage survit à une sérialisation (rechargement)', () => {
    let etat = etatInitial();
    for (let k = 0; k < 5; k++) etat = enregistrerEchec(etat, 0);
    const recharge = JSON.parse(JSON.stringify(etat));
    expect(estBloque(recharge, 30_000)).toBe(true);
  });
  it('multiplication de deux nombres à deux chiffres', () => {
    for (let k = 0; k < 50; k++) {
      const { a, b } = genererMultiplication();
      expect(a).toBeGreaterThanOrEqual(10);
      expect(a).toBeLessThanOrEqual(99);
      expect(b).toBeGreaterThanOrEqual(10);
      expect(b).toBeLessThanOrEqual(99);
    }
  });
});
