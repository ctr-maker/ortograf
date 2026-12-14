import { describe, expect, it } from 'vitest';
import { ajouterJours } from '../src/domaine/dates';
import {
  ETOILES_PREMIER_COUP,
  ETOILES_RECOPIE,
  ajouterEtoiles,
  attribuerBadges,
  debloquerElement,
  listeReussieParSeance,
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

describe('listeReussieParSeance (recompenses)', () => {
  const mots = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const el = (motId: number) => ({ motId, exercice: 'dictee' as const, revision: false });
  const seance = {
    source: { type: 'liste' as const, listeId: 7 },
    elements: [el(3), el(1), el(2)],
    etat: 'terminee' as const,
    fautes: 0,
    repondus: 3,
  };

  it('séance sans faute sur toute la liste', () => {
    expect(listeReussieParSeance(seance, 7, mots)).toBe(true);
  });

  it('séance avec une faute', () => {
    expect(listeReussieParSeance({ ...seance, fautes: 1 }, 7, mots)).toBe(false);
  });

  it('séance où un mot a été passé', () => {
    expect(listeReussieParSeance({ ...seance, repondus: 2 }, 7, mots)).toBe(false);
  });

  it('séance qui ne couvre pas un mot ajouté depuis', () => {
    expect(listeReussieParSeance(seance, 7, [...mots, { id: 4 }])).toBe(false);
  });

  it('séance non terminée', () => {
    expect(listeReussieParSeance({ ...seance, etat: 'abandonnee' }, 7, mots)).toBe(false);
  });

  it('séance d\'une autre liste', () => {
    expect(listeReussieParSeance(seance, 8, mots)).toBe(false);
  });

  it('séance « Au hasard »', () => {
    expect(listeReussieParSeance({ ...seance, source: { type: 'hasard' } }, 7, mots)).toBe(false);
  });
});
