import { describe, expect, it } from 'vitest';
import { ajouterJours, jourDeLaSemaine } from '../src/domaine/dates';
import { appliquerReponse, reinitialiserProgression } from '../src/domaine/progression';
import { composerSeanceHasard, composerSeanceListe, listeEntierementAcquise, melanger, uneListeAcquise } from '../src/domaine/seance';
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

describe('groupes de mots (exercices-orthographe)', () => {
  it('espace oublié : « pommede terre » est incorrect', () => {
    expect(verifierReponse('pommede terre', 'pomme de terre')).toBe(false);
  });
  it('espace en trop : double espace ou espace final, correct', () => {
    expect(verifierReponse('pomme  de terre', 'pomme de terre')).toBe(true);
    expect(verifierReponse('pomme de terre ', 'pomme de terre')).toBe(true);
    expect(verifierReponse(' pomme de terre', 'pomme de terre')).toBe(true);
  });
  it('lettres ratées : positions du mot attendu malgré les espaces en trop', () => {
    expect(positionsRatees('pomme  de tere', 'pomme de terre')).toEqual([12]);
  });
  it('mot à trous : « pomme de terre » a 3 trous, tous sur des lettres', () => {
    for (let s = 1; s < 30; s++) {
      let x = s;
      const hasard = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646;
      const trous = choisirTrous('pomme de terre', [5, 8], hasard);
      expect(trous).toHaveLength(3);
      for (const p of trous) expect('pomme de terre'[p]).not.toBe(' ');
    }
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
    expect(m.dernierProgres).toBe(LUNDI);
    expect(appliquerReponse(m, { correcte: true, exercice: 'trous' }, MARDI).stade).toBe('dictee');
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

  it('liste masquée : un mot non acquis reste proposé « au hasard »', () => {
    // La composition ne connaît pas les listes : tous les mots du profil sont candidats.
    const toujours = mot('toujours', { listeId: 3, stade: 'trous', derniereFois: LUNDI }, 5);
    const e = composerSeanceHasard({ mots: [toujours], jour: MARDI, audioDisponible: ok, hasard: () => 0 });
    expect(e).toEqual([{ motId: 5, exercice: 'trous', revision: false }]);
  });

  it('révision espacée : acquis il y a 7 jours, proposé en dictée', () => {
    let m = mot('oiseau', { stade: 'dictee', reussitesDictee: [MERCREDI] });
    m = appliquerReponse(m, { correcte: true, exercice: 'dictee' }, JEUDI);
    const j7 = ajouterJours(JEUDI, 7);
    expect(composerSeanceListe({ mots: [m], listeId: 1, audioDisponible: ok, hasard: () => 0 })).toEqual([
      { motId: 1, exercice: 'dictee', revision: true },
    ]);
    expect(composerSeanceHasard({ mots: [m], jour: j7, audioDisponible: ok, hasard: () => 0 })).toEqual([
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

describe('composerSeanceListe : toute la liste (planification-entrainement, prononciation-mots)', () => {
  const ok = () => true;
  const graine = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const ids = (e: { motId: number }[]) => e.map((x) => x.motId).sort((a, b) => a - b);

  it('liste de 12 mots : la séance propose les 12, chacun une fois, dans un ordre mélangé', () => {
    const mots = Array.from({ length: 12 }, (_, i) => mot(`mot${'abcdefghijkl'[i]}`, { ordre: i }, i + 1));
    const e = composerSeanceListe({ mots, listeId: 1, audioDisponible: ok, hasard: graine(7) });
    expect(ids(e)).toEqual(mots.map((m) => m.id));
    expect(e.map((x) => x.motId)).not.toEqual(mots.map((m) => m.id));
  });

  it('relance le même jour : de nouveau tous les mots, travaillés ou non', () => {
    const mots = Array.from({ length: 5 }, (_, i) => mot('m' + 'abcde'[i], { ordre: i }, i + 1));
    const matin = composerSeanceListe({ mots, listeId: 1, audioDisponible: ok, hasard: graine(3) });
    const apres = mots.map((m) => appliquerReponse(m, { correcte: true, exercice: 'flash' }, LUNDI));
    const soir = composerSeanceListe({ mots: apres, listeId: 1, audioDisponible: ok, hasard: graine(4) });
    expect(ids(soir)).toEqual(ids(matin));
    expect(soir.every((x) => x.exercice === 'trous')).toBe(true);
  });

  it('même liste trois fois le même lundi : un seul stade gagné, dictée à partir de mardi', () => {
    let m = mot('oiseau');
    for (let k = 0; k < 3; k++) {
      const [e] = composerSeanceListe({ mots: [m], listeId: 1, audioDisponible: ok, hasard: () => 0 });
      m = appliquerReponse(m, { correcte: true, exercice: e.exercice }, LUNDI);
    }
    expect(m.stade).toBe('trous');
    m = appliquerReponse(m, { correcte: true, exercice: 'trous' }, MARDI);
    expect(composerSeanceListe({ mots: [m], listeId: 1, audioDisponible: ok, hasard: () => 0 })[0].exercice).toBe('dictee');
  });

  it('erreur lors d’une relance : le mot recule', () => {
    const m = appliquerReponse(mot('beaucoup', { stade: 'dictee', derniereFois: LUNDI }), { correcte: false, exercice: 'dictee' }, LUNDI);
    expect(m.stade).toBe('trous');
  });

  it('seulement les mots de la liste choisie', () => {
    const mots = [mot('verre', { listeId: 2 }, 1), mot('toujours', { listeId: 1 }, 2)];
    expect(composerSeanceListe({ mots, listeId: 2, audioDisponible: ok, hasard: () => 0 }).map((e) => e.motId)).toEqual([1]);
  });

  it('liste entièrement acquise : tous les mots en dictée', () => {
    const mots = [
      mot('verre', { stade: 'acquis', prochaineRevision: ajouterJours(LUNDI, 5) }, 1),
      mot('lune', { stade: 'acquis' }, 2),
    ];
    const e = composerSeanceListe({ mots, listeId: 1, audioDisponible: ok, hasard: () => 0 });
    expect(ids(e)).toEqual([1, 2]);
    expect(e.every((x) => x.exercice === 'dictee')).toBe(true);
    expect(listeEntierementAcquise(mots, 1)).toBe(true);
    expect(uneListeAcquise(mots)).toBe(true);
  });

  it('sans audio : mot au stade dictée ou acquis en mot à trous dans une liste, acquis écarté « au hasard »', () => {
    const mots = [
      mot('verre', { stade: 'dictee' }, 1),
      mot('lapin', { stade: 'dictee', voixId: 7 }, 2),
      mot('chat', {}, 3),
      mot('lune', { stade: 'acquis' }, 4),
    ];
    const audio = (m: Mot) => m.voixId !== undefined;
    const e = composerSeanceListe({ mots, listeId: 1, audioDisponible: audio, hasard: () => 0 });
    expect(e.map((x) => [x.motId, x.exercice]).sort((a, b) => (a[0] as number) - (b[0] as number))).toEqual([
      [1, 'trous'],
      [2, 'dictee'],
      [3, 'flash'],
      [4, 'trous'],
    ]);
    const h = composerSeanceHasard({ mots, jour: LUNDI, audioDisponible: audio, hasard: () => 0 });
    expect(h.map((x) => x.motId)).not.toContain(4);
  });
});

describe('composerSeanceHasard (planification-entrainement)', () => {
  const ok = () => true;
  // Générateur pseudo-aléatoire déterministe.
  const graine = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  it('révisions dues, puis non acquis, puis acquis non dus ; 10 au plus, sans doublon', () => {
    const mots: Mot[] = [];
    let id = 1;
    for (let i = 0; i < 3; i++) mots.push(mot('a' + i, { listeId: 1, stade: 'acquis', prochaineRevision: ajouterJours(LUNDI, -i) }, id++));
    for (let i = 0; i < 4; i++) mots.push(mot('n' + i, { listeId: 1 + (i % 3), stade: 'trous' }, id++));
    for (let i = 0; i < 6; i++) mots.push(mot('q' + i, { listeId: 2, stade: 'acquis', prochaineRevision: ajouterJours(LUNDI, 10) }, id++));
    const e = composerSeanceHasard({ mots, jour: LUNDI, audioDisponible: ok, hasard: graine(42) });
    expect(e).toHaveLength(10);
    expect(new Set(e.map((x) => x.motId)).size).toBe(10);
    // Les révisions dues d'abord, les plus en retard en premier.
    expect(e.slice(0, 3).map((x) => x.motId)).toEqual([3, 2, 1]);
    expect(e.slice(0, 3).every((x) => x.exercice === 'dictee')).toBe(true);
    expect(new Set(e.slice(3, 7).map((x) => x.motId))).toEqual(new Set([4, 5, 6, 7]));
    expect(e.slice(7).every((x) => x.motId >= 8)).toBe(true);
  });

  it('les non acquis sont tirés au sort parmi toutes les listes', () => {
    const mots = Array.from({ length: 30 }, (_, i) => mot('m' + i, { listeId: 1 + (i % 3), ordre: i }, i + 1));
    const a = composerSeanceHasard({ mots, jour: LUNDI, audioDisponible: ok, hasard: graine(1) });
    const b = composerSeanceHasard({ mots, jour: LUNDI, audioDisponible: ok, hasard: graine(7) });
    expect(a).toHaveLength(10);
    expect(a.map((x) => x.motId)).not.toEqual(b.map((x) => x.motId));
    expect(a.map((x) => x.motId)).not.toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('peu de mots : les 6 mots pas encore travaillés ce jour', () => {
    const mots = Array.from({ length: 8 }, (_, i) => mot('m' + i, { derniereFois: i < 2 ? LUNDI : undefined }, i + 1));
    const e = composerSeanceHasard({ mots, jour: LUNDI, audioDisponible: ok, hasard: graine(3) });
    expect(new Set(e.map((x) => x.motId))).toEqual(new Set([3, 4, 5, 6, 7, 8]));
  });

  it('synthèse indisponible : un mot acquis sans enregistrement est écarté', () => {
    const mots = [mot('verre', { stade: 'acquis', prochaineRevision: LUNDI }, 1), mot('lune', { stade: 'acquis' }, 2)];
    expect(composerSeanceHasard({ mots, jour: LUNDI, audioDisponible: () => false, hasard: () => 0 })).toEqual([]);
  });

  it('melanger garde tous les éléments', () => {
    expect([...melanger([1, 2, 3, 4, 5], graine(9))].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
