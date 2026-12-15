import React from 'react';
import { Link } from 'react-router-dom';
import type { SongWithStats } from '../../services/mockArtistStats';
import { useT } from '../../i18n';

interface Props {
  songs: SongWithStats[];
  /**
   * Rota de cada música. Substituiu o antigo `onSelect`: com a URL em mãos, o cartão
   * vira <Link> de verdade em vez de <div onClick>.
   *
   * Não é preciosismo — sem href não há navegação por teclado, o leitor de tela não
   * anuncia "link", abrir em nova aba não funciona e nenhum rastreador de busca segue
   * o caminho até a cifra.
   */
  hrefFor: (song: SongWithStats) => string;
}

export const TopSongsHighlight: React.FC<Props> = ({ songs, hrefFor }) => {
  const t = useT();
  if (songs.length === 0) return null;

  return (
    <section>
      <h2 className="m-0 mb-2 text-base font-bold text-[var(--cor)]" title={t('lista.estatisticasIlustrativas')}>
        {t('lista.maisPopulares')}
      </h2>
      {/* Colunas de verdade: a ordem desce pela primeira e continua na segunda. No telefone
          ficam as cinco primeiras, para a busca e a lista não irem parar longe. */}
      <ol className="-mx-2 m-0 list-none gap-x-8 p-0 md:columns-2">
        {songs.map((song, index) => (
          <li key={song.id} className={`break-inside-avoid ${index >= 5 ? 'hidden md:block' : ''}`}>
            <Link
              to={hrefFor(song)}
              className="flex min-h-[44px] items-center gap-3 rounded-[4px] px-2 text-inherit no-underline select-none hover:bg-[var(--cor-clara)] hover:text-[var(--cor)]"
            >
              <span className="w-6 shrink-0 text-right text-lg font-bold tabular-nums text-[var(--cor)]" aria-hidden="true">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-[15px] font-bold" title={song.title}>{song.title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
};
