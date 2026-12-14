/** Prononciation des mots : voix du parent en priorité, sinon synthèse vocale française (décision 7). */

const DEBIT_DICTEE = 0.85;

let voixFr: SpeechSynthesisVoice | null = null;
let detection: Promise<boolean> | null = null;

function choisirVoix(voix: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const fr = voix.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('fr-fr'));
  const autresFr = voix.filter((v) => v.lang.toLowerCase().startsWith('fr'));
  const candidates = fr.length ? fr : autresFr;
  return candidates.find((v) => /google/i.test(v.name)) ?? candidates[0] ?? null;
}

/** Détecte une voix française. La liste des voix arrive de façon asynchrone (`voiceschanged`). */
export function detecterVoixFrancaise(delaiMs = 2500): Promise<boolean> {
  if (detection) return detection;
  detection = new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve(false);
    const essayer = () => {
      voixFr = choisirVoix(speechSynthesis.getVoices());
      return voixFr !== null;
    };
    if (essayer()) return resolve(true);
    const fin = setTimeout(() => {
      speechSynthesis.removeEventListener('voiceschanged', surChangement);
      resolve(essayer());
    }, delaiMs);
    function surChangement() {
      if (essayer()) {
        clearTimeout(fin);
        speechSynthesis.removeEventListener('voiceschanged', surChangement);
        resolve(true);
      }
    }
    speechSynthesis.addEventListener('voiceschanged', surChangement);
  });
  return detection;
}

export function voixFrancaiseDisponible(): boolean {
  return voixFr !== null;
}

function dire(texte: string): Promise<void> {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = 'fr-FR';
    if (voixFr) u.voice = voixFr;
    u.rate = DEBIT_DICTEE;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

let audioEnCours: HTMLAudioElement | null = null;

function jouer(blob: Blob): Promise<void> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audioEnCours = audio;
    const fin = () => {
      URL.revokeObjectURL(url);
      if (audioEnCours === audio) audioEnCours = null;
      resolve();
    };
    audio.onended = fin;
    audio.onerror = fin;
    audio.play().catch(fin);
  });
}

export function arreterPrononciation(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  audioEnCours?.pause();
  audioEnCours = null;
}

/**
 * Prononce un mot : l'enregistrement du parent s'il existe, sinon le mot puis sa phrase
 * de contexte en synthèse vocale.
 */
export async function prononcer(mot: { texte: string; phrase?: string }, voixParent?: Blob): Promise<void> {
  arreterPrononciation();
  if (voixParent) return jouer(voixParent);
  if (!voixFr) return;
  await dire(mot.texte);
  if (mot.phrase) await dire(mot.phrase);
}
