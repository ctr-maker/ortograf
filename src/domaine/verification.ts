/** Normalisation commune aux saisies du parent et de l'enfant (décision 5 du design). */
export function normaliser(texte: string): string {
  return texte.normalize('NFC').replace(/[’ʼ‘]/g, "'");
}

/** Correct si et seulement si identique au mot attendu, accents, apostrophes et traits d'union compris. */
export function verifierReponse(reponse: string, attendu: string): boolean {
  return normaliser(reponse) === normaliser(attendu);
}

/**
 * Positions des lettres du mot attendu absentes de la réponse, par alignement
 * (plus longue sous-séquence commune). Sert à mémoriser les lettres ratées.
 */
export function positionsRatees(reponse: string, attendu: string): number[] {
  const a = [...normaliser(attendu)];
  const r = [...normaliser(reponse)];
  const n = a.length;
  const m = r.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i][j] = a[i] === r[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  const ratees: number[] = [];
  let i = 0;
  let j = 0;
  while (i < n) {
    if (j < m && a[i] === r[j]) {
      i++;
      j++;
    } else if (j < m && t[i][j + 1] >= t[i + 1][j]) {
      j++;
    } else {
      ratees.push(i);
      i++;
    }
  }
  return ratees;
}
