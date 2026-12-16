import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FolderOpen, Layers, Search } from 'lucide-react';
import { getArtistaWiki, getSongs, getCifra, type Song } from '../../services/api';
import { tipoDeFalha, type TipoDeFalha } from '../../services/falhaDeRede';
import { FalhaAoCarregar } from '../../components/FalhaAoCarregar';
import { Carregando } from '../../components/Carregando';
import type { ArtistaWiki } from '../../services/artistaWiki';
import { prettifySlug } from '../../services/cifraFavorites';
import { useArtistSongFilter, type ArtistSongTab } from '../../hooks/useArtistSongFilter';
import { useListScrollRestoration, useRestoredItemCount } from '../../hooks/useListScrollRestoration';
import { useLatest } from '../../hooks/useLatest';
import { useSeo } from '../../hooks/useSeo';
import { artistaSeo } from '../../utils/seoRoutes';
import { useJsonLd, breadcrumbJsonLd } from '../../hooks/useJsonLd';
import { PerfilArtista } from './PerfilArtista';
import { TopSongsHighlight } from './TopSongsHighlight';
import { useT, type Chave } from '../../i18n';
import { PRESET_INSTRUMENTS } from '../../engine/tunings';
import { getPreferredInstrumentId } from '../../utils/instrumentPreference';
import { useTelefoneDeVidro, useTema } from '../../stores/useTemaStore';
import { corDoGenero } from '../../utils/corDoGenero';
import { sortVersionsForInstrument } from '../../utils/versionPreference';

/** Os dois botões da barra de título, iguais por serem irmãos na mesma barra. */
const botaoBarra =
  'bevel-out bg-[var(--color-winxp-panel)] text-black px-2 py-0 text-xs items-center gap-1 ' +
  'active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';

/** Com menos músicas que isto, um "mais populares" só repetiria a lista logo abaixo. */
const MINIMO_PARA_DESTAQUE = 20;

const COR_INICIAL = { base: '#2b62c4', escura: '#14326f', clara: '#e4ecfb' };

/* O rótulo sai do dicionário na hora de desenhar, não daqui: uma lista montada no módulo
   congela o idioma que estava valendo quando o arquivo foi carregado. */
const TABS: { id: ArtistSongTab; chave: Chave }[] = [
  { id: 'alfabetica', chave: 'lista.ordemAlfabetica' },
  { id: 'mais-visualizadas', chave: 'lista.maisVisualizadas' },
  { id: 'mais-curtidas', chave: 'lista.maisCurtidas' },
];

export const SongList: React.FC = () => {
  const t = useT();
  const { artistSlug } = useParams<{ artistSlug: string }>();
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [falha, setFalha] = useState<TipoDeFalha | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const navigate = useNavigate();
  const vidro = useTelefoneDeVidro();
  const cordel = useTema() === 'cordel';
  const savedInstrumentId = getPreferredInstrumentId();
  const instrumentId = PRESET_INSTRUMENTS.find(i => i.id === savedInstrumentId)?.id ?? PRESET_INSTRUMENTS[0].id;

  // Agrupa por título para escolher uma versão por música e exibir o selo "+N versões".
  const { dedupedSongs, versionsByTitle } = useMemo(() => {
    const byTitle = new Map<string, Song[]>();
    for (const s of songs) {
      const key = s.title.trim().toLowerCase();
      const versions = byTitle.get(key);
      if (versions) versions.push(s);
      else byTitle.set(key, [s]);
    }
    const preferred = Array.from(byTitle.values(), versions =>
      sortVersionsForInstrument(versions, instrumentId, { preferPrincipal: true })[0],
    );
    return { dedupedSongs: preferred, versionsByTitle: byTitle };
  }, [songs, instrumentId]);

  // Quem volta de uma cifra volta para a lista como a deixou: mesma busca (que vem da URL),
  // mesmas páginas abertas e mesma posição de rolagem.
  const restoredCount = useRestoredItemCount();

  const {
    query, setQuery,
    activeTab, setActiveTab,
    visibleSongs, hasMore, loadMore,
    top20,
  } = useArtistSongFilter(artistSlug ?? '', dedupedSongs, restoredCount ?? undefined);

  useListScrollRestoration(visibleSongs.length, !loading && visibleSongs.length > 0);

  useEffect(() => {
    if (artistSlug) {
      let vivo = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      setFalha(null);
      getSongs(artistSlug).then((data) => {
        if (!vivo) return;
        setSongs(Array.isArray(data) ? data : []);
        setLoading(false);
      }).catch(err => {
        if (!vivo) return;
        setSongs([]);
        // Rede caída não é "artista sem cifras": era isso que a tela dizia.
        setFalha(tipoDeFalha(err));
        setLoading(false);
      });
      return () => { vivo = false; };
    }
  }, [artistSlug, tentativa]);

  // Nome com acento, gênero e wiki são enriquecimento: chegam depois, e se falharem a lista
  // fica igual. O nome vem da primeira cifra, que o prefetch abaixo já ia buscar: a busca de
  // artistas por nome varre o acervo inteiro e leva segundos. O slug vai junto para um artista
  // nunca herdar os dados do anterior.
  const primeiraCifra = songs[0]?.slug;
  const [extra, setExtra] = useState<{ slug: string; nome: string | null; genero: string | null; wiki: ArtistaWiki | null } | null>(null);
  useEffect(() => {
    if (!artistSlug || !primeiraCifra) return;
    const ctrl = new AbortController();
    void Promise.allSettled([
      getCifra(artistSlug, primeiraCifra),
      getArtistaWiki(artistSlug, ctrl.signal),
    ]).then(([cifra, wiki]) => {
      if (ctrl.signal.aborted) return;
      const detalhe = cifra.status === 'fulfilled' ? cifra.value : null;
      setExtra({
        slug: artistSlug,
        nome: detalhe?.artist_name ?? null,
        genero: detalhe?.artist_genre ?? null,
        wiki: wiki.status === 'fulfilled' ? wiki.value : null,
      });
    });
    return () => ctrl.abort();
  }, [artistSlug, primeiraCifra]);
  const doArtista = extra?.slug === artistSlug ? extra : null;

  // Prefetch silencioso: só as primeiras 6 músicas (a primeira já foi acima), sem re-disparar ao paginar
  const prefetchedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!artistSlug || songs.length === 0) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    songs.slice(1, 6).forEach((song, i) => {
      const key = `${artistSlug}/${song.slug}`;
      if (prefetchedRef.current.has(key)) return;
      prefetchedRef.current.add(key);
      timers.push(setTimeout(() => {
        getCifra(artistSlug, song.slug).catch(() => {});
      }, i * 400));
    });
    return () => timers.forEach(clearTimeout);
  }, [songs, artistSlug]); // visibleCount removido intencionalmente

  // A próxima leva entra sozinha quando o fim da lista se aproxima. O efeito se refaz a cada
  // leva: se o fim continuar à vista (tela alta, lista curta), o observador avisa de novo.
  const fimRef = useRef<HTMLDivElement>(null);
  const carregarMais = useLatest(loadMore);
  useEffect(() => {
    const fim = fimRef.current;
    if (!fim || !hasMore) return;
    const obs = new IntersectionObserver(
      entradas => { if (entradas.some(e => e.isIntersecting)) carregarMais.current(); },
      { rootMargin: '0px 0px 800px 0px' },
    );
    obs.observe(fim);
    return () => obs.disconnect();
  }, [hasMore, visibleSongs.length, carregarMais]);

  const generoPrincipal = doArtista?.wiki?.generos[0] ?? doArtista?.genero;
  // Antes de o gênero chegar fica o azul do site: melhor que piscar uma cor e trocar por outra.
  const cor = doArtista ? corDoGenero(generoPrincipal, artistSlug) : COR_INICIAL;
  const buscando = query.trim() !== '' || activeTab !== 'alfabetica';

  const artistName = doArtista?.nome ?? (artistSlug ? prettifySlug(artistSlug) : 'Artista');

  // Zero significa primeira entrada da aba — link direto, sem passo anterior para desfazer.
  const temHistorico = (window.history.state?.idx ?? 0) > 0;

  // "Cifras de X" e não "Músicas de X": é assim que a busca é digitada. O contador de
  // músicas entra na descrição quando já chegou, porque número concreto rende mais
  // clique do que promessa genérica.
  useSeo({
    ...artistaSeo(artistName, `/cifras/${artistSlug ?? ''}`, dedupedSongs.length),
    // Mesma regra do explorador: com a busca na URL, cada termo digitado seria uma página
    // nova aos olhos do Google. A canônica já aponta para a lista limpa; o noindex cobre
    // quem chegar por um link filtrado compartilhado.
    noindex: Boolean(query) || activeTab !== 'alfabetica',
  });
  useJsonLd(
    useMemo(
      () =>
        breadcrumbJsonLd([
          { name: 'Cifras', path: '/cifras' },
          { name: artistName, path: `/cifras/${artistSlug ?? ''}` },
        ]),
      [artistName, artistSlug],
    ),
  );

  return (
    <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2 vidro:bg-transparent vidro:p-0">
      <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center font-bold text-sm mb-2 rounded-t select-none justify-between vidro:sr-only">
        <div className="flex min-w-0 items-center gap-2">
          <FolderOpen size={16} className="shrink-0" aria-hidden="true" />
          {/* A barra de título É o cabeçalho da página — marcá-la como <h1> não muda
              nada visualmente e dá a quem navega por leitor de tela o mesmo ponto de
              referência que a barra dá a quem enxerga. */}
          <h1 className="min-w-0 truncate font-bold text-sm">{t('lista.musicasDe', { artista: artistName })}</h1>
        </div>
        {/* Mesma separação da página da cifra: um destino fixo e um passo atrás.
            O "Voltar" daqui fazia `navigate('/cifras')` na unha, e com os filtros do
            explorador vivendo na URL isso deixou de ser só impreciso e passou a
            destruir estado: quem vinha de `/cifras?letra=E` voltava para o acervo
            inteiro, no topo. `navigate(-1)` devolve a letra, a busca e a posição. */}
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <Link to="/cifras" title={t('lista.explorarDica')} className={`flex ${botaoBarra}`}>
            <FolderOpen size={12} aria-hidden="true" />
            {t('lista.explorar')}
          </Link>
          {temHistorico && (
            <button
              onClick={() => navigate(-1)}
              title={t('lista.voltarDica')}
              className={`hidden sm:flex ${botaoBarra}`}
            >
              <ArrowLeft size={12} aria-hidden="true" />
              {t('comum.voltar')}
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 bevel-in bg-white overflow-y-auto flex flex-col retro-scrollbar vidro:rounded-[22px] vidro:border vidro:border-[var(--vc)] vidro:bg-[var(--vp)] vidro:text-[var(--vs)] vidro:overflow-hidden">
        {loading ? (
          <Carregando texto={t('lista.carregandoMusicas')} className="h-full min-h-[40vh] p-4 text-sm text-gray-600 vidro:text-[var(--va)]" />
        ) : falha && falha !== 'inexistente' ? (
          <div className="p-4">
            <FalhaAoCarregar tipo={falha} titulo={`${t('falha.artista')}: ${artistName}`} onRepetir={() => setTentativa(n => n + 1)} />
          </div>
        ) : (
          <div
            className="flex flex-col"
            style={{ '--cor': cordel ? 'var(--vr)' : vidro ? cor.clara : cor.base, '--cor-clara': vidro ? 'var(--vv)' : cor.clara } as React.CSSProperties}
          >
            {songs.length > 0 && (
              <PerfilArtista
                key={artistSlug}
                nome={artistName}
                genero={doArtista?.genero}
                totalMusicas={dedupedSongs.length}
                totalVersoes={songs.length}
                wiki={doArtista?.wiki ?? null}
                cor={cor}
              />
            )}

            <div className="flex flex-col gap-6 px-3 py-5 sm:px-6">
              {/* Quem está buscando ou já pediu outra ordem quer a lista, não o destaque. */}
              {!buscando && dedupedSongs.length > MINIMO_PARA_DESTAQUE && (
                <TopSongsHighlight
                  songs={top20.slice(0, 10)}
                  hrefFor={(song) => `/cifras/${artistSlug}/${song.slug}`}
                />
              )}

              {dedupedSongs.length > 0 && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex min-h-11 items-center gap-2 rounded-[4px] border border-[#b8bfca] bg-white px-3 text-black vidro:rounded-[14px] focus-within:border-[var(--cor)] focus-within:ring-1 focus-within:ring-[var(--cor)] sm:w-80">
                    <Search size={16} className="shrink-0 text-gray-500" aria-hidden />
                    <input
                      type="text"
                      aria-label={t('lista.buscarMusicaAria')}
                      placeholder={t('lista.buscarMusicaPlaceholder')}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-gray-600 vidro:text-[var(--va)] sm:text-sm"
                    />
                  </label>
                  <div className="flex gap-5">
                    {TABS.map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        aria-pressed={activeTab === tab.id}
                        title={tab.id !== 'alfabetica' ? t('lista.estatisticasIlustrativas') : undefined}
                        className={`min-h-[40px] cursor-pointer whitespace-nowrap border-b-2 text-[13px] ${activeTab === tab.id ? 'border-[var(--cor)] font-bold text-[var(--cor)]' : 'border-transparent text-gray-600 vidro:text-[var(--va)] hover:text-black'}`}
                      >
                        {t(tab.chave)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="-mx-2 grid grid-cols-1 gap-x-8 md:grid-cols-2 xl:grid-cols-3">
                {visibleSongs.map((song, i) => {
                  const nVersions = versionsByTitle.get(song.title.trim().toLowerCase())?.length ?? 1;
                  return (
                    <Link
                      key={song.id}
                      // Âncora da restauração de leitura: é por este índice que a volta
                      // reencontra a linha exata, e não pelo pixel (veja useListScrollRestoration).
                      data-item-lista={i}
                      to={`/cifras/${artistSlug}/${song.slug}`}
                      className="flex min-h-[44px] min-w-0 items-center gap-3 rounded-[4px] px-2 text-sm text-black vidro:text-[var(--vs)] no-underline select-none hover:bg-[var(--cor-clara)] hover:text-[var(--cor)]"
                    >
                      <span className="min-w-0 flex-1 truncate" title={song.title}>{song.title}</span>
                      {nVersions > 1 && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-gray-600 vidro:text-[var(--va)]">
                          <Layers size={12} aria-hidden /> {t('artista.nVersoes', { n: nVersions })}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
              {hasMore && <div ref={fimRef} aria-hidden className="h-px" />}

            {songs.length === 0 && (
              <div className="text-center text-sm text-gray-600 vidro:text-[var(--va)] py-8">
                {t('lista.nenhumaCifraDoArtista')}
              </div>
            )}

            {songs.length > 0 && dedupedSongs.length > 0 && visibleSongs.length === 0 && (
              <div className="text-center text-sm text-gray-600 vidro:text-[var(--va)] py-8">
                {t('artista.buscaVazia', { busca: query })}
              </div>
            )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
