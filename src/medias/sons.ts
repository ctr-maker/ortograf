/** Petits sons de retour générés à la volée (aucun fichier, aucun réseau). */

let ctx: AudioContext | null = null;

function contexte(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function notes(frequences: number[], duree = 0.12, type: OscillatorType = 'sine'): void {
  const c = contexte();
  if (!c) return;
  frequences.forEach((f, i) => {
    const t = c.currentTime + i * duree;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + duree + 0.02);
  });
}

export function sonReussite(): void {
  notes([523, 659, 784, 1047]);
}

export function sonErreur(): void {
  notes([330, 262], 0.16, 'triangle');
}

export function sonRecompense(): void {
  notes([784, 988, 1175, 1568, 1175, 1568], 0.1);
}
