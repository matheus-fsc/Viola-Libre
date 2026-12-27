import { describe, expect, it } from 'vitest';
import { detectPitch, frequencyToMidi } from './pitchDetect';

function signal(sampleRate: number, frequency: number, harmonics = [0.4]) {
  return Float32Array.from({ length: 8192 }, (_, index) =>
    harmonics.reduce((sample, amplitude, harmonic) =>
      sample + amplitude * Math.sin(2 * Math.PI * frequency * (harmonic + 1) * index / sampleRate), 0),
  );
}

describe('detectPitch', () => {
  it.each([30.87, 82.41, 110, 146.83, 440, 587.33, 659.26, 880, 1318.51])('mede uma senoide de %s Hz', frequency => {
    const result = detectPitch(signal(48000, frequency), 48000);
    expect(result).not.toBeNull();
    expect(Math.abs(frequencyToMidi(result!) - frequencyToMidi(frequency)) * 100).toBeLessThan(1);
  });

  it.each([44100, 48000])('encontra a fundamental com harmônicos mais fortes a %s Hz', sampleRate => {
    const result = detectPitch(signal(sampleRate, 82.41, [0.1, 0.5, 0.3]), sampleRate);
    expect(result).toBeCloseTo(82.41, 1);
  });

  it('acha a corda baixa do microfone de celular, mesmo com chiado', () => {
    let seed = 321;
    const quiet = signal(48000, 146.83, [0.0004, 0.0012, 0.0007]).map(sample => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return sample + (seed / 2 ** 32 - 0.5) * 0.0015;
    });
    const result = detectPitch(quiet, 48000);
    expect(result).not.toBeNull();
    expect(Math.abs(frequencyToMidi(result!) - frequencyToMidi(146.83)) * 100).toBeLessThan(10);
  });

  it('rejeita silêncio, nível constante e sinal curto demais', () => {
    expect(detectPitch(new Float32Array(8192), 48000)).toBeNull();
    expect(detectPitch(new Float32Array(8192).fill(0.2), 48000)).toBeNull();
    expect(detectPitch(new Float32Array(32), 48000)).toBeNull();
  });

  it('rejeita ruído aperiódico', () => {
    let seed = 123;
    const noise = Float32Array.from({ length: 8192 }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32 - 0.5;
    });
    expect(detectPitch(noise, 48000)).toBeNull();
  });
});
