import { describe, expect, it } from 'vitest';
import { analyserCollage, validerNomListe } from '../src/domaine/validation';

describe('validerNomListe (listes-de-mots)', () => {
  it('accepte un nom libre et nettoie les espaces', () => {
    expect(validerNomListe('  Liste   4 ')).toEqual({ ok: true, valeur: 'Liste 4' });
    expect(validerNomListe('Saisons')).toEqual({ ok: true, valeur: 'Saisons' });
  });

  it('refuse un nom vide', () => {
    const r = validerNomListe('   ');
    expect(r.ok).toBe(false);
  });

  it('refuse un nom déjà pris, sans tenir compte des majuscules', () => {
    const r = validerNomListe('liste 4', ['Liste 4', 'Saisons']);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain('déjà');
    expect(validerNomListe('Liste 5', ['Liste 4']).ok).toBe(true);
  });

  it('1 à 40 caractères', () => {
    expect(validerNomListe('a'.repeat(40)).ok).toBe(true);
    expect(validerNomListe('a'.repeat(41)).ok).toBe(false);
  });
});

describe('analyserCollage (listes-de-mots)', () => {
  it('découpe sur virgule, point-virgule et retour à la ligne, en minuscules', () => {
    const r = analyserCollage("Oiseau, beaucoup ; aujourd’hui\nVerre\r\nmaïs");
    expect(r).toEqual({ acceptes: ['oiseau', 'beaucoup', "aujourd'hui", 'verre', 'maïs'], refuses: [], dejaPresents: [] });
  });

  it('ignore les morceaux vides sans message', () => {
    const r = analyserCollage('chat,, ,\n\n;maison,');
    expect(r).toEqual({ acceptes: ['chat', 'maison'], refuses: [], dejaPresents: [] });
  });

  it('refuse un morceau invalide avec sa raison, sans bloquer les autres', () => {
    const r = analyserCollage('chat, liste2, il fait beau., maison');
    expect(r.acceptes).toEqual(['chat', 'maison']);
    expect(r.refuses.map((x) => x.saisie)).toEqual(['liste2', 'il fait beau.']);
    expect(r.refuses[0].message).toContain('« 2 »');
    expect(r.refuses[1].message).toContain('« . »');
  });

  it('groupes de mots : espaces intérieurs gardés', () => {
    const r = analyserCollage('chat, pomme de terre,  Il  fait beau ');
    expect(r.acceptes).toEqual(['chat', 'pomme de terre', 'il fait beau']);
  });

  it('signale les mots déjà dans la liste et les doublons du collage, une seule fois', () => {
    const r = analyserCollage('verre, chat, Chat, verre, chat', ['verre']);
    expect(r.acceptes).toEqual(['chat']);
    expect(r.dejaPresents).toEqual(['verre', 'chat']);
  });

  it('accepte une longue liste', () => {
    const mots = Array.from({ length: 50 }, (_, i) => 'mot' + 'abcdefghij'[i % 10] + 'abcde'[Math.floor(i / 10)]);
    expect(analyserCollage(mots.join(', ')).acceptes).toHaveLength(50);
  });
});
