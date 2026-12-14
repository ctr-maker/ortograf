import { describe, expect, it } from 'vitest';
import {
  convertirListesV1,
  convertirListeV1,
  convertirSeanceV1,
  dateEnToutesLettres,
  dedoublonnerNoms,
  listesReussiesDepuisHistorique,
  type ListeV1,
} from '../src/domaine/conversion';
import type { Liste, Seance } from '../src/domaine/types';

describe('conversion des données V1', () => {
  it('écrit la date en toutes lettres, sans jour de la semaine', () => {
    expect(dateEnToutesLettres('2026-12-14')).toBe('14 décembre 2026');
    expect(dateEnToutesLettres('2027-02-01')).toBe('1 février 2027');
  });

  it('nomme une liste de la semaine à partir de sa date de début', () => {
    const l = convertirListeV1({ id: 3, profilId: 1, debutSemaine: '2026-12-14', statut: 'archivee' });
    expect(l).toEqual({ id: 3, profilId: 1, nom: 'Semaine du 14 décembre 2026', masquee: false, creeLe: '2026-12-14' });
    expect(l).not.toHaveProperty('statut');
    expect(l).not.toHaveProperty('debutSemaine');
  });

  it('ajoute « (2) » aux noms en double d’un même profil, pas d’un profil à l’autre', () => {
    const base = { masquee: false, creeLe: '2026-12-14' };
    const r = dedoublonnerNoms([
      { id: 1, profilId: 1, nom: 'Liste 4', ...base },
      { id: 2, profilId: 1, nom: 'liste 4', ...base },
      { id: 3, profilId: 1, nom: 'Liste 4', ...base },
      { id: 4, profilId: 2, nom: 'Liste 4', ...base },
    ]);
    expect(r.map((l) => l.nom)).toEqual(['Liste 4', 'liste 4 (2)', 'Liste 4 (3)', 'Liste 4']);
  });

  it('garde le nom d’origine pour la liste la plus ancienne', () => {
    const v1: ListeV1[] = [
      { id: 7, profilId: 1, debutSemaine: '2026-12-14', statut: 'active' },
      { id: 5, profilId: 1, debutSemaine: '2026-12-14', statut: 'archivee' },
    ];
    const r = convertirListesV1(v1);
    expect(r.map((l) => [l.id, l.nom])).toEqual([
      [5, 'Semaine du 14 décembre 2026'],
      [7, 'Semaine du 14 décembre 2026 (2)'],
    ]);
  });

  it('garde terminée une séance V1 terminée', () => {
    const s = convertirSeanceV1({ id: 1, profilId: 1, date: '2026-12-14', elements: [], position: 7, terminee: true });
    expect(s).toMatchObject({ etat: 'terminee', fautes: 0, repondus: 7, source: { type: 'hasard' } });
    expect(s).not.toHaveProperty('terminee');
  });

  it('abandonne une séance V1 inachevée', () => {
    const s = convertirSeanceV1({ id: 2, profilId: 1, date: '2026-12-14', elements: [], position: 3, terminee: false });
    expect(s.etat).toBe('abandonnee');
    expect(s.position).toBe(3);
  });
});

describe('listesReussiesDepuisHistorique (recompenses)', () => {
  const liste = (id: number, extra: Partial<Liste> = {}): Liste => ({ id, profilId: 1, nom: 'L' + id, masquee: false, creeLe: '2026-12-01', ...extra });
  const mots = [
    { id: 1, listeId: 10 },
    { id: 2, listeId: 10 },
    { id: 3, listeId: 20 },
  ];
  const seance = (id: number, date: string, listeId: number, motIds: number[], extra: Partial<Seance> = {}): Seance => ({
    id,
    profilId: 1,
    date,
    source: { type: 'liste', listeId },
    elements: motIds.map((motId) => ({ motId, exercice: 'dictee', revision: false })),
    position: motIds.length,
    fautes: 0,
    repondus: motIds.length,
    etat: 'terminee',
    ...extra,
  });

  it('séance terminée sans faute couvrant tous les mots : réussie au jour de la première', () => {
    const r = listesReussiesDepuisHistorique([liste(10)], mots, [seance(2, '2026-12-10', 10, [2, 1]), seance(1, '2026-12-08', 10, [1, 2])]);
    expect([...r]).toEqual([[10, '2026-12-08']]);
  });

  it('séance partielle, avec une faute, abandonnée ou « Au hasard » : pas réussie', () => {
    const r = listesReussiesDepuisHistorique(
      [liste(10)],
      mots,
      [
        seance(1, '2026-12-08', 10, [1]),
        seance(2, '2026-12-08', 10, [1, 2], { fautes: 1 }),
        seance(3, '2026-12-08', 10, [1, 2], { etat: 'abandonnee' }),
        seance(4, '2026-12-08', 10, [1, 2], { source: { type: 'hasard' } }),
      ],
    );
    expect(r.size).toBe(0);
  });

  it('liste déjà marquée réussie : inchangée', () => {
    const r = listesReussiesDepuisHistorique([liste(10, { reussieLe: '2026-12-01' }), liste(20)], mots, [seance(1, '2026-12-08', 10, [1, 2]), seance(2, '2026-12-09', 20, [3])]);
    expect([...r]).toEqual([[20, '2026-12-09']]);
  });
});
