import { useEffect, useState } from 'react';
import { getArtistaWiki } from '../services/api';
import type { ArtistaWiki } from '../services/artistaWiki';

type Foto = NonNullable<ArtistaWiki['foto']>;

/** Uma consulta por artista e por visita. `null` é "não tem foto", que também é resposta. */
const emVoo = new Map<string, Promise<Foto | null>>();

function buscarFoto(slug: string): Promise<Foto | null> {
  let pedido = emVoo.get(slug);
  if (!pedido) {
    pedido = getArtistaWiki(slug).then(wiki => wiki?.foto ?? null);
    emVoo.set(slug, pedido);
    pedido.catch(() => emVoo.delete(slug));
  }
  return pedido;
}

/**
 * Fotos da wiki para uma lista curta de artistas. Os rankings só trazem nome e endereço, então
 * cada foto é um pedido: serve para uma dúzia, não para o acervo (lá a foto vem na lista).
 */
export function useFotosDeArtistas(slugs: string[]): Record<string, Foto> {
  const [fotos, setFotos] = useState<Record<string, Foto>>({});
  const chave = slugs.join('|');
  useEffect(() => {
    let vivo = true;
    for (const slug of chave ? chave.split('|') : []) {
      buscarFoto(slug)
        .then(foto => { if (vivo && foto) setFotos(prev => ({ ...prev, [slug]: foto })); })
        .catch(() => { /* enfeite: sem foto, ficam as iniciais */ });
    }
    return () => { vivo = false; };
  }, [chave]);
  return fotos;
}
