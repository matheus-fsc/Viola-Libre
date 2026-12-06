import { describe, expect, it, vi } from 'vitest';

vi.mock('./api', () => ({ default: { get: vi.fn() }, cabecalhoChavePublica: () => ({}), isAbortError: () => false }));
const { abrirIndice } = await import('./mashupIndice');

const BRUTO = {
  versao: 1 as const,
  geradoEm: '2026-12-06T15:00:00Z',
  versaoMotor: 'mashup-2',
  musicas: [
    ['belchior/sujeito-de-sorte', 'Sujeito de Sorte', 'Belchior'],
    ['vanessa-rangel/palpite', 'Palpite', 'Vanessa Rangel'],
    ['andre-abujamra/duviao', 'Duvião', 'André Abujamra'],
    ['x/y', 'Y', 'X'],
  ] as [string, string, string][],
  familias: [{ graus: ['I II IV'], arestas: ['0M>2M', '2M>5M'] }, { graus: ['ii V', 'bVII IV'], arestas: ['2m>7M', '10M>5M'] }],
  pares: [
    [0, 2, 0.62, 0.8, 0.7, 0, -8.8],
    [3, 2, 0.7, 0.9, 0.6, 1, null],
    [0, 1, 0.755, 0.92, 0.76, 0, 5.9],
  ] as [number, number, number, number, number, number, number | null][],
  votos: { 'belchior/sujeito-de-sorte||vanessa-rangel/palpite': { votos: 12, casa: 10, media: 4.2 } },
};

describe('abrirIndice', () => {
  const indice = abrirIndice(BRUTO, 'api');

  it('abre as tuplas em pares com as músicas e ordena pela nota', () => {
    expect(indice.pares.map(p => `${p.base.titulo} x ${p.convidada.titulo}`)).toEqual(['Sujeito de Sorte x Palpite', 'Y x Duvião', 'Sujeito de Sorte x Duvião']);
  });

  it('junta os votos ao par certo', () => {
    expect(indice.pares[0].votos).toEqual({ votos: 12, casa: 10, media: 4.2 });
    expect(indice.pares[1].votos).toBeUndefined();
  });

  it('agrupa por família, a maior primeiro, com a passagem em trechos', () => {
    expect(indice.familias.map(f => [f.trechos, f.pares.length, f.musicas])).toEqual([
      [[['I', 'II', 'IV']], 2, 3],
      [[['ii', 'V'], ['bVII', 'IV']], 1, 2],
    ]);
  });

  it('descarta par que aponta para música ou família inexistente', () => {
    const quebrado = abrirIndice({ ...BRUTO, pares: [[0, 9, 0.9, 0.9, 0.9, 0, null], [0, 1, 0.9, 0.9, 0.9, 7, null]] }, 'arquivo');
    expect(quebrado.pares).toEqual([]);
  });
});
