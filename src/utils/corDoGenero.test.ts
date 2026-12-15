import { describe, expect, it } from 'vitest';
import { corDoGenero, PALETA } from './corDoGenero';

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('corDoGenero', () => {
  it.each(PALETA.map(c => [c.base, c] as const))('%s tem contraste de leitura', (_, c) => {
    expect(contraste(c.base, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.base, c.clara)).toBeGreaterThanOrEqual(4.5);
  });

  it('gêneros irmãos dividem a cor, com ou sem acento', () => {
    expect(corDoGenero('Samba')).toBe(corDoGenero('Pagode'));
    expect(corDoGenero('Forró')).toBe(corDoGenero('forro'));
    expect(corDoGenero('Reggaeton')).not.toBe(corDoGenero('Reggae'));
  });

  it('sem gênero, a cor é estável por artista', () => {
    expect(corDoGenero(null, 'joao-bosco')).toBe(corDoGenero(undefined, 'joao-bosco'));
  });
});
