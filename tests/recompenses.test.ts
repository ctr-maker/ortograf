import { describe, expect, it } from 'vitest';
import { ajouterJours } from '../src/domaine/dates';
import {
  ETOILES_PREMIER_COUP,
  ETOILES_RECOPIE,
  MOTS_MIN_POUR_COLLECTION,
  ajouterEtoiles,
  attribuerBadges,
  debloquerElement,
  meriteElementCollection,
  mettreAJourSerie,
  serieCourante,
} from '../src/domaine/recompenses';
import { recompensesInitiales } from '../src/domaine/types';

const LUNDI = '2026-12-14';
const MARDI = ajouterJours(LUNDI, 1);
const MERCREDI = ajouterJours(LUNDI, 2);
const JEUDI = ajouterJours(LUNDI, 3);
const VENDREDI = ajouterJours(LUNDI, 4);
const LUNDI_SUIVANT = ajouterJours(LUNDI, 7);

describe('étoiles', () => {
  it('bonne réponse du premier coup : +2', () => {
    expect(ajouterEtoiles(recompensesInitiales(1), ETOILES_PREMIER_COUP).etoiles).toBe(2);
  });
  it('recopie après erreur : +1', () => {
    expect(ajouterEtoiles(recompensesInitiales(1), ETOILES_RECOPIE).etoiles).toBe(1);
  });
});

describe('série de jours', () => {
  it('séance terminée mardi après lundi : série de 2', () => {
    let r = mettreAJourSerie(recompensesInitiales(1), LUNDI);
    r = mettreAJourSerie(r, MARDI);
    expect(r.serie).toBe(2);
    expect(serieCourante(r, MARDI)).toBe(2);
  });
  it('deux séances le même jour ne comptent qu’une fois', () => {
    let r = mettreAJourSerie(recompensesInitiales(1), LUNDI);
    r = mettreAJourSerie(r, LUNDI);
    expect(r.serie).toBe(1);
  });
  it('week-end : vendredi puis lundi, la série continue', () => {
    let r = mettreAJourSerie(recompensesInitiales(1), VENDREDI);
    expect(serieCourante(r, LUNDI_SUIVANT)).toBe(1);
    r = mettreAJourSerie(r, LUNDI_SUIVANT);
    expect(r.serie).toBe(2);
  });
  it('jour manqué : pas de séance mercredi, la série repart à zéro jeudi', () => {
    let r = mettreAJourSerie(recompensesInitiales(1), LUNDI);
    r = mettreAJourSerie(r, MARDI);
    expect(serieCourante(r, MERCREDI)).toBe(2);
    expect(serieCourante(r, JEUDI)).toBe(0);
    r = mettreAJourSerie(r, JEUDI);
    expect(r.serie).toBe(1);
  });
});

describe('badges', () => {
  it('première liste acquise : attribué une seule fois, avec annonce', () => {
    const r0 = recompensesInitiales(1);
    const a = attribuerBadges(r0, { uneListeAcquise: true });
    expect(a.nouveaux.map((b) => b.id)).toEqual(['premiere-liste-acquise']);
    const b = attribuerBadges(a.recompenses, { uneListeAcquise: true });
    expect(b.nouveaux).toEqual([]);
    expect(b.recompenses.badges).toEqual(['premiere-liste-acquise']);
  });
  it('première séance, séries de 5 et 10 jours, 100 étoiles', () => {
    let r = recompensesInitiales(1);
    r = mettreAJourSerie(r, LUNDI);
    expect(attribuerBadges(r, { uneListeAcquise: false }).nouveaux.map((b) => b.id)).toEqual(['premiere-seance']);
    r = { ...r, serie: 10, etoiles: 100 };
    expect(attribuerBadges(r, { uneListeAcquise: false }).nouveaux.map((b) => b.id)).toEqual([
      'premiere-seance',
      'serie-5',
      'serie-10',
      'etoiles-100',
    ]);
  });
});

describe('collection', () => {
  const catalogue = ['a', 'b', 'c'];
  it('déblocage : un nouvel élément par séance terminée', () => {
    const d1 = debloquerElement(recompensesInitiales(1), catalogue);
    expect(d1.element).toBe('a');
    const d2 = debloquerElement(d1.recompenses, catalogue);
    expect(d2.element).toBe('b');
    expect(d2.recompenses.collection).toEqual(['a', 'b']);
  });
  it('collection complète : rien de plus', () => {
    const r = { ...recompensesInitiales(1), collection: [...catalogue] };
    expect(debloquerElement(r, catalogue).element).toBeUndefined();
  });
});

describe('meriteElementCollection (recompenses)', () => {
  it('sans faute et au moins 5 réponses', () => {
    expect(meriteElementCollection({ fautes: 0, repondus: 5 })).toBe(true);
    expect(meriteElementCollection({ fautes: 0, repondus: 12 })).toBe(true);
    expect(meriteElementCollection({ fautes: 1, repondus: 10 })).toBe(false);
    expect(meriteElementCollection({ fautes: 0, repondus: 4 })).toBe(false);
    expect(MOTS_MIN_POUR_COLLECTION).toBe(5);
  });
});
