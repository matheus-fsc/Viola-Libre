import { describe, expect, it } from 'vitest';
import { detectKey } from './detectKey';
import { complexidadeHarmonica } from './complexidadeHarmonica';

const medir = (acordes: string[]) => complexidadeHarmonica(acordes, detectKey(acordes));

describe('complexidadeHarmonica', () => {
  it('moda de três acordes repetidos é simples', () => {
    const moda = Array.from({ length: 8 }, () => ['G', 'C', 'D7', 'G']).flat();
    const c = medir(moda)!;
    expect(c.nivel).toBe('simples');
    expect(c.foraDoCampo).toBe(0);
    expect(c.modula).toBe(false);
  });

  it('harmonia cheia de empréstimos, dominantes secundárias e cromatismo é avançada', () => {
    const bossa = ['Am7', 'Ab°', 'Gm7', 'C7(9)', 'F7M', 'Fm6', 'Em7', 'A7(b13)', 'Dm7', 'G7(13)', 'C7M', 'Eb°', 'Dm7',
      'Db7(9)', 'C6(9)', 'Bm7(b5)', 'E7(b9)', 'Am7', 'F#m7(b5)', 'B7', 'Em7', 'Bb7', 'A7', 'D7(9)', 'Dm7', 'G7', 'C7M'];
    const c = medir(bossa)!;
    expect(['avancada', 'muitoAvancada']).toContain(c.nivel);
    expect(c.foraDoCampo).toBeGreaterThan(0.3);
    expect(c.nota).toBeGreaterThan(medir(['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'])!.nota);
  });

  it('sem tom detectado não há nota', () => {
    expect(complexidadeHarmonica(['C'], null)).toBeNull();
  });
});
