/*
 * O cabeçalho da página do artista: quem é, de onde vem e quanto do repertório está aqui.
 *
 * Funciona em dois níveis. Sem wiki (a maioria dos 133 mil artistas), são as iniciais, o
 * nome e as contagens. Com wiki entram foto, resumo e ficha, cada um com o crédito que a
 * licença pede, colado no conteúdo a que se refere.
 */
import { useState, type ReactNode } from 'react';
import { ExternalLink, Maximize2 } from 'lucide-react';
import { useT } from '../../i18n';
import { Cordas } from './Cordas';
import { FotoAmpliada } from './FotoAmpliada';
import type { CorDoGenero } from '../../utils/corDoGenero';
import { ehDominioPublico, iniciaisDoArtista, type ArtistaWiki } from '../../services/artistaWiki';

/** Acima disto o resumo abre cortado, com "Ler mais". */
const LIMITE_RESUMO = 320;

const LINK = 'text-white underline decoration-white/60 underline-offset-2 hover:decoration-white';

function LinkExterno({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>{children}</a>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-white/80 sm:text-[11px]">{rotulo}</dt>
      <dd className="text-[13px] font-bold text-white break-words">{children}</dd>
    </div>
  );
}

export function PerfilArtista({ nome, genero, totalMusicas, totalVersoes, wiki, cor }: {
  nome: string;
  /** Gênero do acervo; a lista da wiki, quando existe, é mais completa e o substitui. */
  genero?: string | null;
  totalMusicas: number;
  totalVersoes: number;
  wiki: ArtistaWiki | null;
  cor: CorDoGenero;
}) {
  const t = useT();
  const [inteiro, setInteiro] = useState(false);
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const [ampliada, setAmpliada] = useState(false);

  const foto = fotoFalhou ? null : wiki?.foto;
  // O Commons só devolve o nome em inglês; as siglas CC são iguais nos dois idiomas.
  const licencaDaFoto = foto && ehDominioPublico(foto.licenca) ? t('artista.dominioPublico') : foto?.licenca;
  const credito = foto && (
    <>
      {t('artista.fotoDe')}{' '}
      <LinkExterno href={foto.paginaUrl}>{foto.autor}</LinkExterno>
      {', '}
      {foto.licencaUrl ? <LinkExterno href={foto.licencaUrl}>{licencaDaFoto}</LinkExterno> : licencaDaFoto}
    </>
  );
  const generos = wiki?.generos.length ? wiki.generos : genero ? [genero] : [];
  const resumo = wiki?.resumo;
  const longo = (resumo?.texto.length ?? 0) > LIMITE_RESUMO;
  const temFicha = wiki && (wiki.inicio || wiki.origem || wiki.integrantes.length > 0 || wiki.links.length > 0);

  return (
    <section aria-label={t('artista.perfilAria', { artista: nome })} className="relative overflow-hidden text-white"
      style={{ background: `linear-gradient(115deg, ${cor.escura} 0%, ${cor.base} 100%)` }}>
      <Cordas />
      <div className={`relative flex gap-4 p-4 sm:flex-row sm:gap-6 sm:p-6 ${foto || resumo ? 'flex-col sm:items-start' : 'items-center'}`}>
        <figure className={`m-0 flex shrink-0 items-end gap-3 sm:flex-col sm:items-stretch sm:gap-1 ${foto ? 'sm:w-[168px]' : ''}`}>
          {foto ? (
            <button
              type="button"
              onClick={() => setAmpliada(true)}
              aria-label={t('artista.ampliarFoto', { artista: nome })}
              title={t('artista.ampliarFoto', { artista: nome })}
              className="relative block shrink-0 cursor-zoom-in overflow-hidden rounded-[4px] p-0 shadow-[0_3px_12px_rgba(0,0,0,0.4)] vidro:rounded-[14px]"
            >
              <img
                src={foto.url}
                alt={t('artista.fotoAlt', { artista: nome })}
                onError={() => setFotoFalhou(true)}
                className="block h-[132px] w-[132px] object-cover object-top sm:h-[168px] sm:w-full"
              />
              <span aria-hidden className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/60">
                <Maximize2 size={16} strokeWidth={2.5} />
              </span>
            </button>
          ) : (
            <div
              aria-hidden
              className="flex h-[80px] w-[80px] select-none items-center justify-center rounded-[4px] bg-white/15 text-3xl font-bold text-white sm:h-[112px] sm:w-[112px] sm:text-4xl"
            >
              {iniciaisDoArtista(nome)}
            </div>
          )}
          {foto && (
            <figcaption className="min-w-0 text-xs leading-snug text-white/85 sm:text-[11px]">
              {credito}
              {/* O quadro corta a foto, e as licenças CC BY pedem que a alteração seja dita. */}
              {' '}{t('artista.recortada')}
            </figcaption>
          )}
        </figure>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="m-0 text-2xl font-bold leading-tight sm:text-[32px]">{nome}</p>

          <p className="m-0 text-sm text-white/90">
            {[
              t(totalMusicas === 1 ? 'artista.umaMusica' : 'artista.nMusicas', { n: totalMusicas }),
              totalVersoes > totalMusicas ? t('artista.nVersoes', { n: totalVersoes }) : null,
              ...generos,
            ].filter(Boolean).join(' · ')}
          </p>

          {resumo && (
            <div className="max-w-[70ch]">
              <p className={`m-0 text-sm leading-relaxed ${longo && !inteiro ? 'line-clamp-4' : ''}`}>{resumo.texto}</p>
              <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 text-xs text-white/85 sm:text-[11px]">
                {longo && (
                  <button type="button" onClick={() => setInteiro(v => !v)} aria-expanded={inteiro} className={`font-bold max-sm:min-h-11 max-sm:pr-3 max-sm:text-sm ${LINK}`}>
                    {t(inteiro ? 'cifra.geradoLerMenos' : 'cifra.geradoLerMais')}
                  </button>
                )}
                <span>
                  {t('artista.resumoDe')} <LinkExterno href={resumo.url}>Wikipedia</LinkExterno>, {resumo.licenca}
                </span>
              </p>
            </div>
          )}

          {temFicha && (
            <dl className="m-0 mt-1 flex flex-wrap gap-x-8 gap-y-3">
              {wiki.inicio && <Dado rotulo={t('artista.inicio')}>{wiki.inicio}</Dado>}
              {wiki.origem && <Dado rotulo={t('artista.origem')}>{wiki.origem}</Dado>}
              {wiki.integrantes.length > 0 && <Dado rotulo={t('artista.integrantes')}>{wiki.integrantes.join(', ')}</Dado>}
              {wiki.links.length > 0 && (
                <Dado rotulo={t('artista.links')}>
                  <span className="flex flex-wrap gap-2 pt-1 sm:gap-x-3 sm:gap-y-1 sm:pt-0">
                    {wiki.links.map(l => (
                      <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-white decoration-white/60 underline-offset-2 hover:decoration-white max-sm:min-h-11 max-sm:gap-2 max-sm:rounded-full max-sm:border max-sm:border-white/30 max-sm:bg-white/15 max-sm:px-4 max-sm:text-sm max-sm:no-underline max-sm:active:bg-white/30 sm:underline">
                        {l.rotulo} <ExternalLink size={14} className="sm:h-[11px] sm:w-[11px]" aria-hidden />
                      </a>
                    ))}
                  </span>
                </Dado>
              )}
            </dl>
          )}
          {wiki?.wikidataUrl && (
            <p className="m-0 text-[11px] text-white/85">
              {t('artista.dadosDe')} <LinkExterno href={wiki.wikidataUrl}>Wikidata</LinkExterno>
            </p>
          )}
        </div>
      </div>
      {ampliada && foto && (
        <FotoAmpliada url={foto.url} alt={t('artista.fotoAlt', { artista: nome })} credito={credito} onFechar={() => setAmpliada(false)} />
      )}
    </section>
  );
}
