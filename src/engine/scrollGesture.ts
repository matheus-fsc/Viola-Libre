/** Arraste menor que isto não muda a música: soltar devolve a tela à linha em que estava. */
export const CANCEL_DISTANCE = 48;

export type ScrollCueMode = 'cancel' | 'down' | 'up';

export function scrollCueMode(distance: number): ScrollCueMode {
  if (Math.abs(distance) < CANCEL_DISTANCE) return 'cancel';
  return distance > 0 ? 'down' : 'up';
}

/** Quanto o ícone estica com o arraste: cresce rápido no começo e satura, como um elástico. */
export function scrollCuePull(distance: number, height: number): { shift: number; scale: number } {
  const span = Math.max(1, height);
  const pull = 1 - 1 / (1 + Math.abs(distance) * 1.2 / span);
  return { shift: Math.sign(distance) * pull * 36, scale: 0.85 + pull * 0.45 };
}

export const ELASTIC_MS = 750;

const OVERSHOOT_MAX = 26;
const DECAY = 6;
const WAVE = 8.5;
const OVERSHOOT = Math.exp(-DECAY * Math.PI / WAVE);

/** Encaixe de mola: passa do alvo e volta. O excesso tem teto em px para que um salto de
 *  várias telas não balance a página inteira. */
export function elasticScrollY(from: number, to: number, elapsedMs: number, durationMs = ELASTIC_MS): number {
  if (durationMs <= 0 || elapsedMs >= durationMs) return to;
  const p = Math.max(0, elapsedMs / durationMs);
  const distance = to - from;
  const x = 1 - Math.exp(-DECAY * p) * (Math.cos(WAVE * p) + DECAY / WAVE * Math.sin(WAVE * p));
  const past = x > 1 ? Math.min(1, OVERSHOOT_MAX / Math.max(1, Math.abs(distance) * OVERSHOOT)) : 1;
  return to + distance * (x - 1) * past;
}
