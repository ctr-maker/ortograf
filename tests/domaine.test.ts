import { describe, expect, it } from 'vitest';
import { ajouterJours, jourDeLaSemaine } from '../src/domaine/dates';
import { appliquerReponse, reinitialiserProgression } from '../src/domaine/progression';
import { composerSeance, composerSeancePlaisir, listeEntierementAcquise } from '../src/domaine/seance';
import { choisirTrous, nombreDeTrous } from '../src/domaine/trous';
import { nouveauMot, type Mot } from '../src/domaine/types';
import { positionsRatees, verifierReponse } from '../src/domaine/verification';

// Semaine de référence : lundi 14 décembre 2026.
const LUNDI = '2026-12-14';
const MARDI = ajouterJours(LUNDI, 1);
const MERCREDI = ajouterJours(LUNDI, 2);
const JEUDI = ajouterJours(LUNDI, 3);

function mot(texte: string, champs: Partial<Mot> = {}, id = 1): Mot {
  return { ...nouveauMot(1, 1, texte, id), id, ...champs };
}

describe('dates', () => {
  it('le 14 décembre 2026 est un lundi', () => {
    expect(jourDeLaSemaine(LUNDI)).toBe(1);
  });
});

describe('verifierReponse (exercices-orthographe)', () => {
  it('accent manquant : « eleve » pour « élève » est incorrect', () => {
    expect(verifierReponse('eleve', 'élève')).toBe(false);
  });
  it("réponse exacte : « aujourd'hui » est correct", () => {
    expect(verifierReponse("aujourd'hui", "aujourd'hui")).toBe(true);
  });
  it('apostrophe typographique et é décomposé sont normalisés', () => {
    expect(verifierReponse('aujourd’hui', "aujourd'hui")).toBe(true);
    expect(verifierReponse('élève', 'élève')).toBe(true);
  });
  it('trait d’union et majuscule comptent', () => {
    expect(verifierReponse('peutetre', 'peut-être')).toBe(false);
    expect(verifierReponse('Verre', 'verre')).toBe(false);
  });
  it('repère les lettres ratées par alignement', () => {
    expect(positionsRatees('toujour', 'toujours')).toEqual([7]);
    expect(positionsRatees('bocou', 'beaucoup')).toEqual([1, 2, 3, 7]);
  });
});

describe('choisirTrous (exercices-orthographe)', () => {
  it('nombre de trous selon la longueur', () => {
    expect([1, 4, 5, 7, 8, 12].map(nombreDeTrous)).toEqual([1, 1, 2, 2, 3, 3]);
  });
  it('mot de 8 lettres : « beaucoup » a 3 trous, triés dans l’ordre du mot', () => {
    for (let k = 0; k < 20; k++) {
      const t = choisirTrous('beaucoup');
      expect(t).toHaveLength(3);
      expect([...t].sort((a, b) => a - b)).toEqual(t);
      expect(new Set(t).size).toBe(3);
    }
  });
  it('lettre déjà ratée : le « s » final de « toujours » est masqué', () => {
    for (let k = 0; k < 20; k++) expect(choisirTrous('toujours', [7])).toContain(7);
  });
  it("ne masque ni l'apostrophe ni le trait d'union", () => {
    for (let k = 0; k < 20; k++) {
      const t = choisirTrous("aujourd'hui");
      expect(t).not.toContain(7);
    }
  });
});

describe('appliquerReponse : progression (planification-entrainement)', () => {
  it('un nouveau mot est au stade découverte', () => {
    expect(nouveauMot(1, 1, 'oiseau', 0).stade).toBe('decouverte');
  });

  it('réussite en copie flash lundi : passe au stade trous, proposé au plus tôt mardi', () => {
    const m = appliquerReponse(mot('oiseau'), { correcte: true, exercice: 'flash' }, LUNDI);
    expect(m.stade).toBe('trous');
    const ok = () => true;
    expect(composerSeance({ mots: [m], listeActiveId: 1, jour: LUNDI, audioDisponible: ok })).toEqual([]);
    expect(composerSeance({ mots: [m], listeActiveId: 1, jour: MARDI, audioDisponible: ok })).toEqual([
      { motId: 1, exercice: 'trous', revision: false },
    ]);
  });

  it('un seul stade par jour au plus', () => {
    let m = appliquerReponse(mot('oiseau'), { correcte: true, exercice: 'flash' }, LUNDI);
    m = appliquerReponse(m, { correcte: true, exercice: 'trous' }, LUNDI);
    expect(m.stade).toBe('trous');
  });

  it('passage à acquis : dictée réussie mercredi puis jeudi', () => {
    let m = mot('oiseau', { stade: 'dictee' });
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, MERCREDI);
    expect(m.stade).toBe('dictee');
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, JEUDI);
    expect(m.stade).toBe('acquis');
    expect(m.acquisLe).toBe(JEUDI);
    expect(m.prochaineRevision).toBe(ajouterJours(JEUDI, 7));
  });

  it('deux réussites le même jour ne suffisent pas', () => {
    let m = mot('oiseau', { stade: 'dictee' });
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, MERCREDI);
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, MERCREDI);
    expect(m.stade).toBe('dictee');
  });

  it('un mot à trous de repli (sans audio) ne compte pas comme dictée', () => {
    const m = appliquerReponse(mot('oiseau', { stade: 'dictee' }), { correcte: true, exercice: 'trous' }, MERCREDI);
    expect(m.reussitesDictee).toEqual([]);
  });
});

describe('appliquerReponse : recul (planification-entrainement)', () => {
  it('erreur en dictée : « beaucoup » revient au stade trous et perd ses réussites', () => {
    const m = appliquerReponse(
      mot('beaucoup', { stade: 'dictee', reussitesDictee: [MARDI] }),
      { correcte: false, exercice: 'dictee', positionsRatees: [1, 2] },
      MERCREDI,
    );
    expect(m.stade).toBe('trous');
    expect(m.reussitesDictee).toEqual([]);
    expect(m.erreurs).toBe(1);
    expect(m.lettresRatees).toEqual([1, 2]);
  });

  it('erreur en découverte : le mot reste au stade découverte', () => {
    const m = appliquerReponse(mot('oiseau'), { correcte: false, exercice: 'flash' }, LUNDI);
    expect(m.stade).toBe('decouverte');
  });

  it('les lettres ratées s’accumulent sans doublon', () => {
    let m = appliquerReponse(mot('toujours'), { correcte: false, exercice: 'flash', positionsRatees: [7] }, LUNDI);
    m = appliquerReponse(m, { correcte: false, exercice: 'flash', positionsRatees: [7, 2] }, MARDI);
    expect(m.lettresRatees).toEqual([2, 7]);
  });

  it('correction par le parent : le mot repart du premier stade', () => {
    const m = reinitialiserProgression(mot('oizeau', { stade: 'dictee', erreurs: 3, lettresRatees: [2] }), 'oiseau');
    expect(m).toMatchObject({ texte: 'oiseau', stade: 'decouverte', erreurs: 0, lettresRatees: [], reussitesDictee: [] });
  });
});

describe('révisions (planification-entrainement)', () => {
  const ok = () => true;

  it('mot non acquis d’une liste archivée : reste proposé en révision', () => {
    const toujours = mot('toujours', { listeId: 1, stade: 'trous', derniereFois: LUNDI }, 5);
    const e = composerSeance({ mots: [toujours], listeActiveId: 2, jour: MARDI, audioDisponible: ok });
    expect(e).toEqual([{ motId: 5, exercice: 'trous', revision: true }]);
  });

  it('révision espacée : acquis il y a 7 jours, proposé en dictée', () => {
    let m = mot('oiseau', { stade: 'dictee', reussitesDictee: [MERCREDI] });
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, JEUDI);
    const j7 = ajouterJours(JEUDI, 7);
    expect(composerSeance({ mots: [m], listeActiveId: 9, jour: ajouterJours(j7, -1), audioDisponible: ok })).toEqual([]);
    expect(composerSeance({ mots: [m], listeActiveId: 9, jour: j7, audioDisponible: ok })).toEqual([
      { motId: 1, exercice: 'dictee', revision: true },
    ]);
  });

  it('révision réussie : prochaine révision 21 jours plus tard, puis plus de révision', () => {
    const j7 = ajouterJours(JEUDI, 7);
    let m = mot('oiseau', { stade: 'acquis', acquisLe: JEUDI, prochaineRevision: j7, revisionsReussies: 0 });
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, j7);
    expect(m.stade).toBe('acquis');
    expect(m.prochaineRevision).toBe(ajouterJours(j7, 21));
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, ajouterJours(j7, 21));
    expect(m.prochaineRevision).toBeUndefined();
  });

  it('erreur en révision : le mot revient au stade trous', () => {
    const j7 = ajouterJours(JEUDI, 7);
    const m = appliquerReponse(
      mot('oiseau', { stade: 'acquis', acquisLe: JEUDI, prochaineRevision: j7 }),
      { correcte: false, exercice: 'dictee' },
      j7,
    );
    expect(m.stade).toBe('trous');
    expect(m.prochaineRevision).toBeUndefined();
  });
});

describe('composerSeance (planification-entrainement, prononciation-mots)', () => {
  const ok = () => true;

  it('liste de 12 mots : 10 proposés, les 2 autres en priorité le lendemain', () => {
    const mots = Array.from({ length: 12 }, (_, i) => mot(`mot${'abcdefghijkl'[i]}`, { ordre: i }, i + 1));
    const lundi = composerSeance({ mots, listeActiveId: 1, jour: LUNDI, audioDisponible: ok });
    expect(lundi).toHaveLength(10);
    const travailles = mots.map((m) =>
      lundi.some((e) => e.motId === m.id) ? appliquerReponse(m, { correcte: false, exercice: 'flash' }, LUNDI) : m,
    );
    const mardi = composerSeance({ mots: travailles, listeActiveId: 1, jour: MARDI, audioDisponible: ok });
    expect(mardi.slice(0, 2).map((e) => e.motId)).toEqual([11, 12]);
  });

  it('liste active d’abord, puis révisions, chaque mot une seule fois', () => {
    const actif = mot('verre', { listeId: 2 }, 1);
    const ancien = mot('toujours', { listeId: 1, stade: 'trous' }, 2);
    const e = composerSeance({ mots: [ancien, actif], listeActiveId: 2, jour: LUNDI, audioDisponible: ok });
    expect(e.map((x) => [x.motId, x.revision])).toEqual([
      [1, false],
      [2, true],
    ]);
  });

  it('tout est acquis et aucune révision due : séance vide, dictée pour le plaisir possible', () => {
    const mots = [mot('verre', { stade: 'acquis', prochaineRevision: ajouterJours(LUNDI, 5) })];
    expect(composerSeance({ mots, listeActiveId: 1, jour: LUNDI, audioDisponible: ok })).toEqual([]);
    expect(listeEntierementAcquise(mots, 1)).toBe(true);
    expect(composerSeancePlaisir(mots, 1, ok)).toEqual([{ motId: 1, exercice: 'dictee', revision: false }]);
  });

  it('synthèse indisponible et pas d’enregistrement : pas de dictée, mot à trous à la place', () => {
    const mots = [
      mot('verre', { stade: 'dictee' }, 1),
      mot('lapin', { stade: 'dictee', voixId: 7 }, 2),
      mot('chat', {}, 3),
    ];
    const audio = (m: Mot) => m.voixId !== undefined;
    const e = composerSeance({ mots, listeActiveId: 1, jour: LUNDI, audioDisponible: audio });
    expect(e.map((x) => [x.motId, x.exercice])).toEqual([
      [1, 'trous'],
      [2, 'dictee'],
      [3, 'flash'],
    ]);
  });

  it('synthèse indisponible : un mot acquis sans enregistrement n’est pas révisé en dictée', () => {
    const mots = [mot('verre', { stade: 'acquis', prochaineRevision: LUNDI })];
    expect(composerSeance({ mots, listeActiveId: 9, jour: LUNDI, audioDisponible: () => false })).toEqual([]);
  });
});
