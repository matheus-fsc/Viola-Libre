import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useT } from '../../i18n';
import { fotoDoArtista, type Artist } from '../../services/api';
import { ehDominioPublico, iniciaisDoArtista } from '../../services/artistaWiki';
import { corDoGenero } from '../../utils/corDoGenero';

/** O artista numa lista: foto quando houver, iniciais na cor dele quando não. */
export function CartaoArtista({ artista, indice, semGenero }: {
  artista: Artist;
  indice: number;
  /** Dentro da página do gênero, repeti-lo em cada cartão não diz nada. */
  semGenero?: boolean;
}) {
  const t = useT();
  const [falhou, setFalhou] = useState(false);
  // A mesma conta da página do artista, para a cor do cartão ser a que abre depois do clique.
  const cor = corDoGenero(artista.genre, artista.slug);
  const foto = falhou ? null : fotoDoArtista(artista);

  return (
    <Link
      // Âncora da restauração de leitura (veja useListScrollRestoration).
      data-item-lista={indice}
      to={`/cifras/${artista.slug}`}
      className="flex items-center gap-3 overflow-hidden rounded-[4px] bg-[var(--cor-clara)] pr-3 text-black vidro:rounded-[14px] vidro:bg-white/10 vidro:text-white no-underline select-none hover:bg-[var(--cor)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cor)]"
      style={{
        '--cor': cor.base,
        '--cor-clara': cor.clara,
        contentVisibility: 'auto',
        containIntrinsicSize: '0 64px',
      } as React.CSSProperties}
    >
      {foto ? (
        <img
          src={foto.url}
          alt=""
          title={`${t('artista.fotoDe')} ${foto.autor}, ${ehDominioPublico(foto.licenca) ? t('artista.dominioPublico') : foto.licenca} ${t('artista.recortada')}`}
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          onError={() => setFalhou(true)}
          className="h-16 w-16 shrink-0 object-cover object-top"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center text-xl font-bold text-white"
          style={{ background: `linear-gradient(135deg, ${cor.base}, ${cor.escura})` }}
        >
          {iniciaisDoArtista(artista.name)}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="line-clamp-2 text-sm font-bold leading-snug break-words">{artista.name}</span>
        {artista.genre && !semGenero && <span className="truncate text-xs">{artista.genre}</span>}
      </span>
    </Link>
  );
}
