import { afterEach, describe, expect, it } from 'vitest';
import type { InternalAxiosRequestConfig } from 'axios';
import api, { ARTISTAS_POR_PEDIDO, getArtistsPaginated } from './api';

const original = api.defaults.adapter;
afterEach(() => { api.defaults.adapter = original; });

/** Uma API com `total` artistas que, como a real, recusa limite acima do teto. */
function acervoDe(total: number) {
  const pedidos: string[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const p = new URL(config.url!, 'http://x').searchParams;
    const offset = Number(p.get('offset')), limit = Number(p.get('limit'));
    pedidos.push(`${offset}+${limit}`);
    if (limit > ARTISTAS_POR_PEDIDO) throw new Error('422');
    const n = Math.max(0, Math.min(limit, total - offset));
    const artists = Array.from({ length: n }, (_, i) => ({ id: offset + i, name: '', slug: '' }));
    return { data: { artists, total, offset, limit }, status: 200, statusText: '', headers: {}, config } as never;
  };
  return pedidos;
}

describe('getArtistsPaginated', () => {
  it('divide o que passa do teto e devolve tudo em ordem', async () => {
    const pedidos = acervoDe(5000);
    const { artists } = await getArtistsPaginated(0, 500);
    expect(pedidos).toEqual(['0+200', '200+200', '400+100']);
    expect(artists.map(a => a.id)).toEqual(Array.from({ length: 500 }, (_, i) => i));
  });

  it('não pede página que não existe', async () => {
    const pedidos = acervoDe(8);
    expect((await getArtistsPaginated(0, 2000)).artists).toHaveLength(8);
    expect(pedidos).toHaveLength(1);
  });
});
