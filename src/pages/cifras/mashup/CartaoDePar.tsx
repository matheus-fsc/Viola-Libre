/**
 * O cartão de um par: metade para cada música, a base à esquerda em azul e a convidada à
 * direita em verde (as cores do player), e no selo do meio o que as pessoas acharam.
 *
 * Usado na lista de mashups da comunidade e nas sugestões da página de comparar.
 */
import { Link } from 'react-router-dom';
import { ExternalLink, Globe, Star, Users } from 'lucide-react';
import { useIdioma, useT } from '../../../i18n';
import type { MusicaDoPar, ParPopular } from '../../../services/mashupPopulares';
import { COR_DA_MUSICA } from './cores';

function linkDoMashup(a: string, b: string): string {
  return `/cifras/mashup?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`;
}

/** Uma metade do cartão: título e artista de uma música, encostados no meio. */
function Metade({ musica, lado }: { musica: MusicaDoPar; lado: 'a' | 'b' }) {
  const cor = COR_DA_MUSICA[lado];
  return (
    <span
      className={`flex min-w-0 flex-col justify-center gap-0.5 px-2 py-1.5 pele:py-4 ${lado === 'a' ? 'items-end border-l-4 pr-8 text-right' : 'items-start border-r-4 pl-8 text-left'}`}
      style={{ borderColor: cor, background: lado === 'a' ? '#f1f4fb' : '#f0f7f2' }}
    >
      <strong className="line-clamp-2 text-sm leading-tight break-words" style={{ color: cor }}>{musica.titulo}</strong>
      <span className="line-clamp-1 text-[11px] pele:text-[13px] leading-tight text-gray-600">{musica.artista}</span>
    </span>
  );
}

/** O selo do meio: a média das notas; sem nota, quantos dizem que casa; sem voto, o globo do conhecido. */
function Selo({ par }: { par: ParPopular }) {
  const t = useT();
  const idioma = useIdioma();
  const base = 'absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 bg-white font-bold leading-none tabular-nums shadow';
  if (par.media !== null) {
    return (
      <span className={`${base} border-[#c98a00] text-[#8a5a00]`} title={t('mashups.media', { media: par.media.toLocaleString(idioma, { maximumFractionDigits: 1 }) })}>
        <span className="text-xs">{par.media.toLocaleString(idioma, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
        <Star size={10} className="fill-[#c98a00] text-[#c98a00]" aria-hidden />
      </span>
    );
  }
  if (par.votos > 0) {
    const pct = Math.round((par.casa / par.votos) * 100);
    return <span className={`${base} border-[#157a3d] text-[11px] text-[#157a3d]`} title={t('mashups.votos', { casa: par.casa, votos: par.votos })}>{pct}%</span>;
  }
  return (
    <span className={`${base} border-[#6b21a8] text-[#6b21a8]`} title={t('mashups.conhecido')}>
      <Globe size={16} aria-hidden />
    </span>
  );
}

export function CartaoDePar({ par, para }: {
  par: ParPopular;
  /** Para onde o cartão leva. Sem ele, ao mashup na ordem do par (base e convidada). */
  para?: string;
}) {
  const t = useT();
  return (
    <li className="border-b border-gray-300">
      <Link
        to={para ?? linkDoMashup(par.a.cifra, par.b.cifra)}
        className="relative grid grid-cols-2 text-black no-underline hover:brightness-95"
        aria-label={t('mashups.ouvir', { a: par.a.titulo, b: par.b.titulo })}
      >
        <Metade musica={par.a} lado="a" />
        <Metade musica={par.b} lado="b" />
        <Selo par={par} />
      </Link>
      {(par.votos > 0 || par.conhecido) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-2 py-1 text-[11px] text-gray-600">
          {par.votos > 0 && (
            <span className="inline-flex items-center gap-1"><Users size={11} aria-hidden /> {t('mashups.votos', { casa: par.casa, votos: par.votos })}</span>
          )}
          {par.conhecido && (
            <a
              href={par.conhecido.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-w-0 items-center gap-1 text-[#6b21a8]"
              title={par.conhecido.titulo ?? par.conhecido.url}
            >
              <Globe size={11} aria-hidden />
              <span className="truncate">{t('mashups.conhecidoEm', { fonte: par.conhecido.fonte })}</span>
              <ExternalLink size={10} aria-hidden />
            </a>
          )}
        </div>
      )}
    </li>
  );
}
