/** Enregistrement de la voix du parent (décision 8) : arrêt automatique à 5 secondes. */

export const DUREE_MAX_MS = 5000;

export class MicroRefuse extends Error {}

function typeAudio(): string | undefined {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  return types.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
}

export interface Enregistrement {
  /** Arrête l'enregistrement avant les 5 secondes. */
  arreter(): void;
  /** Résolu avec l'audio enregistré à l'arrêt. */
  resultat: Promise<Blob>;
}

export async function demarrerEnregistrement(): Promise<Enregistrement> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new MicroRefuse("Cet appareil ne permet pas d'enregistrer la voix.");
  }
  let flux: MediaStream;
  try {
    flux = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    throw new MicroRefuse(
      "L'accès au micro a été refusé. Le mot reste utilisable avec la synthèse vocale. Pour enregistrer votre voix, autorisez le micro dans les réglages du navigateur.",
    );
  }
  const mimeType = typeAudio();
  const rec = new MediaRecorder(flux, mimeType ? { mimeType } : undefined);
  const morceaux: Blob[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) morceaux.push(e.data);
  };
  const resultat = new Promise<Blob>((resolve) => {
    rec.onstop = () => {
      flux.getTracks().forEach((t) => t.stop());
      resolve(new Blob(morceaux, { type: rec.mimeType || mimeType || 'audio/webm' }));
    };
  });
  const minuterie = setTimeout(() => rec.state !== 'inactive' && rec.stop(), DUREE_MAX_MS);
  rec.start();
  return {
    arreter() {
      clearTimeout(minuterie);
      if (rec.state !== 'inactive') rec.stop();
    },
    resultat,
  };
}
