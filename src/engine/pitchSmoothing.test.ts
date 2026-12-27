import { describe, expect, it } from 'vitest';
import { midiToFrequency } from './pitchDetect';
import { createPitchSmoother } from './pitchSmoothing';

const hz = (midi: number, cents = 0) => midiToFrequency(midi + cents / 100);

function feed(values: (number | null)[], step = 40) {
  const smoother = createPitchSmoother();
  let result = null;
  values.forEach((value, index) => { result = smoother.push(value, index * step); });
  return result as ReturnType<typeof smoother.push>;
}

describe('createPitchSmoother', () => {
  it('fica com a nota que mais aparece e ignora saltos de oitava e harmônicos', () => {
    // Ré3 com desvio de +10 cents, um salto de oitava e uma quinta (harmônico) no meio.
    const result = feed([hz(50, 9), hz(50, 11), hz(62, 10), hz(50, 10), hz(57, 8), hz(50, 12), hz(50, 10)]);
    expect(result?.note).toBe(50);
    expect(result?.cents).toBeCloseTo(10, 0);
    expect(result?.held).toBe(false);
  });

  it('usa a mediana: uma leitura extrema não puxa o ponteiro', () => {
    const result = feed([hz(45, -5), hz(45, -4), hz(45, 45), hz(45, -6), hz(45, -5)]);
    expect(result?.note).toBe(45);
    expect(result?.cents).toBeCloseTo(-5, 0);
  });

  it('não mostra nada com poucas leituras ou sem nota dominante', () => {
    expect(feed([hz(50), hz(52)])).toBeNull();
    expect(feed([hz(50), hz(52), hz(54), hz(55), hz(57), hz(59)])).toBeNull();
  });

  it('mantém a última leitura um instante depois do silêncio e depois some', () => {
    const smoother = createPitchSmoother({ holdMs: 300 });
    for (let t = 0; t <= 400; t += 40) smoother.push(hz(57), t);
    let result = null;
    for (let t = 440; t <= 640; t += 40) result = smoother.push(null, t);
    expect(result).toMatchObject({ note: 57, held: true });
    for (let t = 680; t <= 1200; t += 40) result = smoother.push(null, t);
    expect(result).toBeNull();
  });

  it('falhas curtas do microfone não cortam a nota', () => {
    const smoother = createPitchSmoother();
    const results = Array.from({ length: 40 }, (_, i) => smoother.push(i % 4 ? null : hz(50, 5), i * 40));
    expect(results.slice(12).every(result => result?.note === 50 && !result.held)).toBe(true);
  });

  it('acompanha a troca de corda dentro da janela', () => {
    const smoother = createPitchSmoother();
    let result = null;
    for (let t = 0; t <= 400; t += 40) result = smoother.push(hz(45), t);
    expect(result?.note).toBe(45);
    for (let t = 440; t <= 900; t += 40) result = smoother.push(hz(50, -20), t);
    expect(result?.note).toBe(50);
    expect(result?.cents).toBeCloseTo(-20, 0);
  });
});
