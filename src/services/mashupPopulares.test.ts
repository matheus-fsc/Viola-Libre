import { describe, expect, it, vi } from 'vitest';

vi.mock('./api', () => ({ default: { get: vi.fn() }, cabecalhoChavePublica: () => ({}), isAbortError: () => false }));
const { filtrarLocalmente } = await import('./mashupPopulares');
type Par = Parameters<typeof filtrarLocalmente>[0][number];

const musica = (cifra: string) => ({ cifra, titulo: cifra, artista: cifra.split('/')[0] });
const par = (a: string, b: string, votos: number, media: number | null, ultima: string | null, conhecido = false): Par => ({
  a: musica(a), b: musica(b), votos, casa: votos, media, ultima,
  conhecido: conhecido ? { fonte: 'YouTube', url: 'https://www.youtube.com/watch?v=x' } : null,
});

const PARES = [
  par('belchior/sujeito-de-sorte', 'vanessa-rangel/palpite', 12, 4.2, '2026-12-01T00:00:00Z', true),
  par('x/um', 'y/dois', 3, 4.9, '2026-12-05T00:00:00Z'),
  par('z/tres', 'belchior/sujeito-de-sorte', 0, null, null, true),
  par('w/quatro', 'k/cinco', 0, null, null),
];

describe('filtrarLocalmente', () => {
  const ordem = (o: 'votos' | 'media' | 'recentes') => filtrarLocalmente(PARES, { ordem: o }).map(p => p.a.cifra);

  it('ordena por votos, e no empate o conhecido vem antes', () => {
    expect(ordem('votos')).toEqual(['belchior/sujeito-de-sorte', 'x/um', 'z/tres', 'w/quatro']);
  });

  it('ordena pela média e pela avaliação mais recente', () => {
    expect(ordem('media')[0]).toBe('x/um');
    expect(ordem('recentes')[0]).toBe('x/um');
  });

  it('filtra pela música, como base ou como convidada', () => {
    expect(filtrarLocalmente(PARES, { musica: 'belchior/sujeito-de-sorte' }).map(p => p.b.cifra)).toEqual(['vanessa-rangel/palpite', 'belchior/sujeito-de-sorte']);
  });

  it('pagina com offset e limit', () => {
    expect(filtrarLocalmente(PARES, { offset: 1, limit: 2 }).map(p => p.a.cifra)).toEqual(['x/um', 'z/tres']);
  });
});
