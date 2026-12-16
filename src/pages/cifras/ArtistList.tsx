import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { tSeo, useT } from '../../i18n';
import { InfiniteLoader } from '../../components/InfiniteLoader';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Flame, Heart, FileText, Music, Guitar, Search, TrendingUp, Sparkles } from 'lucide-react';
import { useListScrollRestoration, useRestoredItemCount } from '../../hooks/useListScrollRestoration';
import { useSeo } from '../../hooks/useSeo';
import { AbaGeneros } from './AbaGeneros';
import { CartaoArtista } from './CartaoArtista';
import { useMaisBuscadas } from '../../hooks/useMaisBuscadas';

import {
  isAbortError,
  ARTISTAS_POR_PEDIDO,
  getArtistsPaginated,
  searchSongsGlobal,
  registrarEscolhaNaBusca,
  getTopSongs,
  getTopLikes,
  type Artist,
  type GlobalSearchResult
} from '../../services/api';

// Com o abort em vigor, o debounce deixa de ser a defesa contra pedidos concorrentes e volta
// a ser só economia de banda — dá pra ser mais curto e a busca responder mais rápido.
const SEARCH_DEBOUNCE_MS = 300;

/**
 * Teto de itens que a volta reabre de uma vez.
 *
 * A API entrega até 200 por pedido, então reabrir 2000 são dez pedidos pequenos
 * (3 KB comprimidos cada) e em cache por cinco minutos. Acima disso a conta deixa de fechar:
 * a volta cai na reserva por pixel do `useListScrollRestoration`, que aproxima em vez de
 * acertar, em troca de não disparar dezenas de pedidos de uma vez.
 */
const MAX_RESTAURACAO = 2000;
/** Pausa antes de tentar de novo quando a rolagem falha: sem ela o fim da lista, que continua
 *  à vista, dispara pedido atrás de pedido. */
const PAUSA_APOS_FALHA_MS = 2000;

/** `null` é "todas". Vinte e oito: fecham quatro fileiras de sete no celular. */
const LETRAS = [null, ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'];

const botaoDeModo = (ativo: boolean) =>
  `min-h-10 md:min-h-0 min-w-0 flex items-center justify-center gap-1 px-1 md:px-3 py-1 text-[13px] md:text-sm font-bold border transition-colors cursor-pointer vidro:border-0 vidro:rounded-[10px] ${
    ativo
      ? 'bg-[#316ac5] text-white border-[#316ac5] vidro:bg-[var(--vm)] vidro:text-[var(--vn)]'
      : 'bg-[#e0dfd6] text-black border-gray-400 hover:bg-gray-300 vidro:bg-transparent vidro:text-[var(--vs)]'
  }`;

type SearchMode = 'artistas' | 'musicas' | 'top_views' | 'top_likes' | 'generos';

const SEARCH_MODES: SearchMode[] = ['artistas', 'musicas', 'top_views', 'top_likes', 'generos'];

/** `?modo=` só vale se for um modo conhecido — qualquer outra coisa cai no padrão. */
function parseSearchMode(raw: string | null): SearchMode {
  return SEARCH_MODES.includes(raw as SearchMode) ? (raw as SearchMode) : 'artistas';
}

export const ArtistList: React.FC = () => {
  // Quem volta de uma cifra volta para o ponto exato da lista. Aqui a rolagem sozinha não
  // basta: com scroll infinito, a posição salva só existe se as mesmas páginas voltarem a
  // estar carregadas — por isso a contagem restaurada vira o tamanho da primeira busca.
  const restoredCount = useRestoredItemCount();
  // Consumido só quando a carga restaurada de fato chega, e não quando ela começa: em dev o
  // StrictMode monta o efeito duas vezes e aborta a primeira, então zerar na largada fazia a
  // segunda tentativa buscar o tamanho normal e engolir a restauração.
  const restauraRef = useRef<number | null>(restoredCount);

  // ── Artistas (server-side infinite scroll) ───────────────────
  const [pagedArtists, setPagedArtists] = useState<Artist[]>([]);
  const [totalArtists, setTotalArtists] = useState(0);
  const [pageOffset, setPageOffset] = useState(0);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [loadTrigger, setLoadTrigger] = useState(0);
  const pageLoadingRef = useRef(false);
  const pageOffsetRef = useRef(0);
  const totalArtistsRef = useRef(0);
  useLayoutEffect(() => { pageOffsetRef.current = pageOffset; }, [pageOffset]);
  useLayoutEffect(() => { totalArtistsRef.current = totalArtists; }, [totalArtists]);

  // A busca vive na URL (?busca=&modo=): é o que deixa a área de trabalho mandar o usuário
  // pra cá já com a consulta feita, e de quebra torna um resultado compartilhável por link.
  // Só o valor INICIAL vem dos params — depois o estado local manda e a URL o acompanha,
  // senão os dois se realimentariam.
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('busca') ?? '';
  const initialMode = parseSearchMode(searchParams.get('modo'));
  const [modoDeChegada] = useState(initialMode);

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [searchMode, setSearchMode] = useState<SearchMode>(initialMode);

  // Falha de busca é estado próprio, e não ausência de resultado: são coisas diferentes pro
  // usuário e a tela precisa dizer qual das duas aconteceu.
  // Sinalizador, não frase pronta: guardar o texto congelaria o idioma em que a falha
  // aconteceu, e trocar de idioma deixaria o aviso antigo em português na tela.
  const t = useT();
  const [letrasAbertas, setLetrasAbertas] = useState(false);
  const [searchError, setSearchError] = useState(false);
  // Incrementar isto reexecuta a busca sem exigir que o usuário mexa no que digitou.
  const [retryTick, setRetryTick] = useState(0);

  const [songResults, setSongResults] = useState<GlobalSearchResult[]>([]);
  const maisBuscadas = useMaisBuscadas();
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [hasSearchedSongs, setHasSearchedSongs] = useState(false);

  // O gênero aberto vem da URL, e não de um estado: é o que dá link próprio a cada gênero e
  // faz o voltar sair do artista para o gênero, e do gênero para a grade.
  const generoAberto = searchMode === 'generos' ? searchParams.get('genero') : null;

  // visibleCount só usado pelos modos musicas/top (client-side slice)
  // Os dois rankings são um modo só na interface ("Populares"), dois no estado.
  const isPopulares = searchMode === 'top_views' || searchMode === 'top_likes';

  const [visibleCount, setVisibleCount] = useState(restoredCount ?? 32);
  // A letra é filtro como a busca e o modo, e pelo mesmo motivo mora na URL: sem isso,
  // voltar de uma cifra devolvia o acervo inteiro no lugar da letra que estava aberta —
  // e a posição restaurada apontava para uma lista que já não era a mesma.
  const [selectedLetter, setSelectedLetter] = useState<string | null>(
    () => searchParams.get('letra') || null,
  );

  // O que está de fato à mostra depende do modo: em 'artistas' quem pagina é o servidor,
  // nos outros é o slice local.
  const itensAMostra = searchMode === 'artistas' ? pagedArtists.length : visibleCount;
  // A aba Gêneros cuida da própria rolagem. Quem chegou por ela não restaura nada aqui: a
  // posição guardada é a dela, e não a da lista que a pessoa abrir em seguida.
  useListScrollRestoration(itensAMostra, itensAMostra > 0 && modoDeChegada !== 'generos');


  // A busca vira URL (`?busca=`), e cada termo digitado seria uma página nova aos olhos
  // do Google — espaço de rastreamento infinito, sem conteúdo próprio. O robots.txt já
  // barra; o noindex cobre quem chegar por um link compartilhado. A canônica aponta
  // sempre para /cifras limpo, que é a página que de fato existe.
  useSeo({
    title: tSeo('explorador.seoTitle'),
    description: tSeo('explorador.seoDescription'),
    path: '/cifras',
    noindex: Boolean(debouncedSearch) || Boolean(selectedLetter) || searchMode !== 'artistas',
  });

  // Debounce da busca (evita requests a cada tecla). Roda em todos os modos, não só em
  // 'artistas': quem consome `debouncedSearch` já se protege sozinho, e a sincronia da URL
  // abaixo pendura nele pra não escrever no histórico a cada tecla.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search]);

  // Estado -> URL. `replace` porque cada tecla não merece uma entrada no histórico: o botão
  // voltar do navegador deve sair da busca, não desfazê-la letra por letra.
  useEffect(() => {
    setSearchParams(atual => {
      const next = new URLSearchParams();
      if (debouncedSearch) next.set('busca', debouncedSearch);
      if (searchMode !== 'artistas') next.set('modo', searchMode);
      const genero = searchMode === 'generos' ? atual.get('genero') : null;
      if (genero) next.set('genero', genero);
      else if (selectedLetter && searchMode !== 'generos') next.set('letra', selectedLetter);
      return next;
    }, { replace: true });
  }, [debouncedSearch, searchMode, selectedLetter, setSearchParams]);

  // Carrega primeira página quando filtros mudam.
  // useLayoutEffect (e não useEffect) garante que setIsLoadingPage(true) commita
  // ANTES do paint — senão o React pinta um frame com a lista vazia e sem loading,
  // que aparece como "Nenhum artista encontrado" antes da resposta chegar.
  useLayoutEffect(() => {
    if (searchMode !== 'artistas') return;
    pageOffsetRef.current = 0;
    totalArtistsRef.current = 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPagedArtists([]);
    setTotalArtists(0);
    setPageOffset(0);
    pageLoadingRef.current = true;
    setIsLoadingPage(true);
    setSearchError(false);

    // Ao voltar, a primeira busca já traz de uma vez todas as páginas que estavam abertas:
    // repetir a paginação em N requests só para reencontrar a mesma posição seria lento e
    // visível. Vale só na montagem — trocar de filtro depois recomeça do tamanho normal.
    const tamanho = Math.min(MAX_RESTAURACAO, Math.max(ARTISTAS_POR_PEDIDO, restauraRef.current ?? 0));

    // Aborta a busca anterior ao digitar de novo. Sem isso duas respostas competiam e quem
    // escrevia o estado era a que chegava por último, não a que foi pedida por último.
    const ctrl = new AbortController();
    getArtistsPaginated(0, tamanho, selectedLetter ?? '', debouncedSearch, ctrl.signal)
      .then(page => {
        restauraRef.current = null;
        pageOffsetRef.current = page.artists.length;
        totalArtistsRef.current = page.total;
        setPagedArtists(page.artists);
        setTotalArtists(page.total);
        setPageOffset(page.artists.length);
        pageLoadingRef.current = false;
        setIsLoadingPage(false);
      })
      .catch(err => {
        if (isAbortError(err)) return; // digitou de novo: quem manda é o pedido seguinte
        console.error(err);
        // Sem isto, falha de rede caía no mesmo lugar visual de "nenhum resultado" e o
        // usuário lia que o artista não existe.
        setSearchError(true);
        pageLoadingRef.current = false;
        setIsLoadingPage(false);
      });

    return () => ctrl.abort();
  }, [searchMode, selectedLetter, debouncedSearch, retryTick]);

  const loadNextArtistPage = () => {
    if (pageLoadingRef.current || pageOffsetRef.current >= totalArtistsRef.current) return;

    const done = () => {
      pageLoadingRef.current = false;
      setIsLoadingPage(false);
      setLoadTrigger(t => t + 1);
    };

    const letra = selectedLetter ?? '';
    const q = debouncedSearch;
    const currentOffset = pageOffsetRef.current;

    pageLoadingRef.current = true;
    setIsLoadingPage(true);

    getArtistsPaginated(currentOffset, ARTISTAS_POR_PEDIDO, letra, q)
      .then(page => {
        pageOffsetRef.current = currentOffset + page.artists.length;
        totalArtistsRef.current = page.total;
        setPagedArtists(prev => [...prev, ...page.artists]);
        setTotalArtists(page.total);
        setPageOffset(pageOffsetRef.current);
        done();
      })
      .catch(err => {
        console.error(err);
        setTimeout(done, PAUSA_APOS_FALHA_MS);
      });
  };

  // Load Top Views ou Top Likes
  useEffect(() => {
    if (searchMode === 'top_views') {
      /* eslint-disable react-hooks/set-state-in-effect */
      setLoadingSongs(true);
      getTopSongs().then(data => {
        setSongResults(Array.isArray(data) ? data : []);
        setLoadingSongs(false);
      }).catch(() => {
        setSongResults([]);
        setLoadingSongs(false);
      });
    } else if (searchMode === 'top_likes') {
      setLoadingSongs(true);
      getTopLikes().then(data => {
        setSongResults(Array.isArray(data) ? data : []);
        setLoadingSongs(false);
      }).catch(() => {
        setSongResults([]);
        setLoadingSongs(false);
      });
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [searchMode]);

  // Debounced song search
  useEffect(() => {
    if (searchMode !== 'musicas') return;

    if (search.length < 2) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setSongResults([]);
      setHasSearchedSongs(false);
      setLoadingSongs(false);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }

    setLoadingSongs(true);
    setHasSearchedSongs(true);
    setSearchError(false);

    // clearTimeout sozinho só cancelava o timer PENDENTE: uma vez disparado o fetch, nada o
    // interrompia e a resposta antiga ainda sobrescrevia a nova. O abort fecha esse buraco.
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      searchSongsGlobal(search, ctrl.signal)
        .then(data => {
          setSongResults(Array.isArray(data) ? data : []);
          setLoadingSongs(false);
        })
        .catch(err => {
          if (isAbortError(err)) return;
          console.error(err);
          setSearchError(true);
          setSongResults([]);
          setLoadingSongs(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [search, searchMode, retryTick]);

  // Reset client-side visibleCount para modos que ainda usam slice local
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisibleCount(32);
  }, [searchMode]);


  return (
    <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2 vidro:bg-transparent vidro:p-0">
      {/* O <h1> vive à parte da barra de título porque a barra é `hidden` no celular, e
          um cabeçalho em display:none não existe para leitor de tela nenhum. Aqui ele
          está sempre no DOM, em qualquer largura. */}
      <h1 className="sr-only">{t('explorador.h1')}</h1>

      {/* Window Header — só no desktop. No celular a app bar logo acima já diz "Explore
          Cifras": repetir o rótulo custa 44px de altura pra não informar nada. */}
      <div
        aria-hidden="true"
        className="hidden md:flex winxp-gradient-blue text-white px-2 py-1 items-center font-bold text-sm mb-2 rounded-t select-none"
      >
        <Music size={16} className="mr-2" />
        {t('explorador.titulo')}
      </div>

      {/* p-2 no celular: largura de leitura é o recurso escasso ali, e 16px de cada lado
          saem caros num aparelho de 360px. */}
      <div className="flex-1 bevel-in bg-white p-2 md:p-4 overflow-y-auto flex flex-col retro-scrollbar vidro:border-0 vidro:bg-transparent vidro:p-0 vidro:gap-3 vidro:text-[var(--vs)] vidro:overflow-visible">
        {/* Porta de entrada do "gerar de um vídeo": para a música que o acervo não tem. */}
        <Link to="/cifras/gerar" className="self-start mb-2 min-h-8 vidro:hidden inline-flex items-center gap-1 text-xs text-[var(--color-winxp-blue)] underline">
          <Sparkles size={12} aria-hidden="true" />{t('gerar.entrada')}
        </Link>
        {/* Controles. Artistas <-> Músicas preservam a consulta digitada: digitar um nome e querer
            vê-lo como música é o gesto natural, e limpar o campo ali obrigava a redigitar.
            No celular os modos dividem a largura em quatro, em vez de rolar para o lado: a faixa
            que rolava escondia Populares e Gêneros. */}
        <div className="flex flex-col gap-3 mb-4 vidro:mb-0 vidro:gap-2 vidro:rounded-[22px] vidro:border vidro:border-[var(--vc)] vidro:bg-[var(--vp)] vidro:p-2.5">
        <div className="grid grid-cols-4 md:flex md:flex-wrap gap-1 md:gap-2 p-1 md:p-2 bg-[var(--color-winxp-panel)] bevel-out vidro:gap-0 vidro:border-0 vidro:rounded-xl vidro:bg-[var(--vt)] vidro:p-[3px]">
          <button onClick={() => setSearchMode('musicas')} aria-pressed={searchMode === 'musicas'} className={botaoDeModo(searchMode === 'musicas')}>
            {t('explorador.modoMusicas')}
          </button>
          <button onClick={() => setSearchMode('artistas')} aria-pressed={searchMode === 'artistas'} className={botaoDeModo(searchMode === 'artistas')}>
            {t('explorador.modoArtistas')}
          </button>
          {/* Visualizações e curtidas são um modo só; a escolha entre as duas desce para uma
              segunda fileira. O estado continua sendo top_views/top_likes, que é o que a URL usa. */}
          <button onClick={() => setSearchMode('top_views')} aria-pressed={isPopulares} className={botaoDeModo(isPopulares)}>
            <TrendingUp size={16} aria-hidden className={`hidden md:block ${isPopulares ? 'text-orange-300' : 'text-orange-500'}`} /> {t('explorador.modoPopulares')}
          </button>
          <button
            onClick={() => { setSearchMode('generos'); if (generoAberto) setSearchParams({ modo: 'generos' }); }}
            aria-pressed={searchMode === 'generos'}
            className={botaoDeModo(searchMode === 'generos')}
          >
            <Guitar size={16} aria-hidden className="hidden md:block" /> {t('explorador.modoGeneros')}
          </button>
        </div>

        {isPopulares && (
          <div className="grid grid-cols-2 md:flex md:flex-wrap gap-1 md:gap-2 md:px-1">
            <button onClick={() => setSearchMode('top_views')} aria-pressed={searchMode === 'top_views'} className={botaoDeModo(searchMode === 'top_views')}>
              <Flame size={16} aria-hidden className={searchMode === 'top_views' ? 'text-orange-400' : 'text-orange-500'} /> {t('explorador.rankingViews')}
            </button>
            <button onClick={() => setSearchMode('top_likes')} aria-pressed={searchMode === 'top_likes'} className={botaoDeModo(searchMode === 'top_likes')}>
              <Heart size={16} aria-hidden className={searchMode === 'top_likes' ? 'text-red-400' : 'text-red-500'} /> {t('explorador.rankingLikes')}
            </button>
          </div>
        )}

        {(searchMode === 'artistas' || searchMode === 'musicas') && (
          <div className="flex items-center gap-2 w-full min-h-11 md:min-h-0 bevel-in bg-white text-black px-3 vidro:min-h-12 vidro:rounded-[14px] vidro:border-0 vidro:focus-within:ring-2 vidro:focus-within:ring-[#ffd479]">
            <Search size={18} aria-hidden className="shrink-0 text-[#55606e]" />
            {/* 16px no celular: abaixo disso o Safari do iPhone dá zoom na página ao focar. */}
            <input
              type="search"
              aria-label={searchMode === 'artistas' ? t('explorador.buscarArtistaAria') : t('explorador.buscarMusicaAria')}
              placeholder={searchMode === 'artistas' ? t('desktop.placeholderArtista') : t('desktop.placeholderMusica')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-0 bg-transparent py-2 text-base md:text-sm placeholder:text-[#55606e] outline-none"
            />
          </div>
        )}

        {/* Alfabeto. No celular fica atrás de um botão e abre em quatro fileiras de sete: as 28
            opções cabem inteiras, com alvo que o dedo acerta, e fechadas custam uma linha só. */}
        {searchMode === 'artistas' && !search && (
          <div>
            <button
              type="button"
              onClick={() => setLetrasAbertas(v => !v)}
              aria-expanded={letrasAbertas}
              className="md:hidden w-full min-h-11 flex items-center justify-between px-3 text-sm font-bold border border-gray-400 bg-[#e0dfd6] text-black cursor-pointer vidro:rounded-xl vidro:border-[var(--vf)] vidro:bg-[var(--vv)] vidro:text-[var(--vs)]"
            >
              <span>{t('explorador.comecaCom', { letra: selectedLetter ?? t('explorador.todasAsLetras') })}</span>
              <ChevronDown size={18} aria-hidden className={`transition-transform ${letrasAbertas ? 'rotate-180' : ''}`} />
            </button>
            <div className={`${letrasAbertas ? 'grid' : 'hidden'} mt-2 md:mt-0 grid-cols-7 gap-1.5 md:flex md:flex-wrap md:gap-1 md:justify-center`}>
              {LETRAS.map(letra => (
                <button
                  key={letra ?? 'todas'}
                  onClick={() => { setSelectedLetter(letra); setLetrasAbertas(false); }}
                  aria-pressed={letra === selectedLetter}
                  className={`min-h-11 md:min-h-0 md:min-w-7 md:h-7 md:px-1 text-sm md:text-xs font-bold flex items-center justify-center border bevel-out cursor-pointer vidro:rounded-[10px] vidro:border-0 ${
                    letra === selectedLetter
                      ? 'bg-[#316ac5] text-white border-[#316ac5] vidro:bg-[var(--vm)] vidro:text-[var(--vn)]'
                      : 'bg-[#e0dfd6] text-black border-gray-400 hover:bg-gray-300 vidro:bg-[var(--vv)] vidro:text-[var(--vs)]'
                  }`}
                >
                  {letra ?? <span className="text-xs">{t('explorador.todas')}</span>}
                </button>
              ))}
            </div>
          </div>
        )}
        </div>

        {/* Falha de rede tem lugar próprio na tela. Antes ela caía no mesmo texto de
            "nenhum resultado", e o usuário concluía que o artista não existe. */}
        {searchError && (
          <div className="mb-4 vidro:mb-0 vidro:rounded-[14px] text-black p-3 bevel-out bg-[#ffe9c9] border border-[#cc3300] flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <span className="font-bold text-[#cc3300]">{t('explorador.erroDeRede')}</span>
            <button
              onClick={() => setRetryTick(t => t + 1)}
              className="min-h-10 vidro:rounded-xl vidro:bg-[var(--pele-acento)] vidro:text-white px-3 py-1 bevel-out bg-[var(--color-winxp-panel)] font-bold text-xs hover:bg-white active:border-t-[#808080] active:border-l-[#808080] active:border-b-white active:border-r-white cursor-pointer"
            >
              {t('explorador.tentarDeNovo')}
            </button>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 pb-10 empty:hidden vidro:flex-none vidro:rounded-[22px] vidro:border vidro:border-[var(--vc)] vidro:bg-[var(--vp)] vidro:p-2.5">
          {searchMode === 'artistas' && (
            (isLoadingPage && pagedArtists.length === 0) ? (
              <div className="flex items-center justify-center h-full text-sm text-gray-600 vidro:text-[var(--va)]">
                {t('explorador.carregandoArtistas')}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {pagedArtists.map((artist, i) => (
                    <CartaoArtista key={artist.id} artista={artist} indice={i} />
                  ))}
                  {pagedArtists.length === 0 && !searchError && !isLoadingPage && search === debouncedSearch && (
                    <div className="col-span-full text-center text-sm text-gray-600 vidro:text-[var(--va)] py-8">
                      {t('explorador.nenhumArtista', { termo: debouncedSearch })}
                    </div>
                  )}
                </div>

                <InfiniteLoader
                  hasMore={pageOffset < totalArtists}
                  onLoadMore={loadNextArtistPage}
                  checkTrigger={loadTrigger}
                  label={t('explorador.carregandoMaisArtistas')}
                />
              </div>
            )
          )}

          {searchMode === 'musicas' && (
            <div className="flex flex-col h-full">
              {loadingSongs ? (
                <div className="flex items-center justify-center h-full text-sm text-gray-600 vidro:text-[var(--va)]">
                  {t('explorador.buscandoMusicas')}
                </div>
              ) : !hasSearchedSongs ? (
                maisBuscadas.length > 0 ? (
                  // Antes de digitar, as mais escolhidas na busca: um ponto de partida em
                  // vez de um aviso sozinho no meio da tela.
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-gray-600 vidro:text-[var(--va)]">{t('explorador.digiteDoisCaracteres')}</p>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 vidro:text-[var(--va)] select-none">
                      {t('explorador.maisBuscadas')}
                    </h3>
                    {maisBuscadas.slice(0, 10).map((song, i) => (
                      <Link
                        key={song.id}
                        data-item-lista={i}
                        to={`/cifras/${song.artist_slug}/${song.slug}`}
                        className="flex items-center p-2 min-h-[52px] vidro:rounded-xl vidro:active:bg-[var(--vv)] hover:bg-[#316ac5] hover:text-white cursor-pointer select-none group border border-transparent hover:border-dotted hover:border-white transition-none text-inherit no-underline"
                      >
                        <div className="w-9 shrink-0 font-bold text-gray-600 vidro:text-[var(--va)] group-hover:text-white">
                          {t('comum.ordinal', { n: i + 1 })}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-bold">{song.title}</span>
                          <span className="text-xs text-gray-600 vidro:text-[var(--va)] group-hover:text-gray-200">{song.artist_name}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-sm text-gray-600 vidro:text-[var(--va)]">
                    {t('explorador.digiteDoisCaracteres')}
                  </div>
                )
              ) : (
                <div className="flex flex-col gap-2">
                  {songResults.slice(0, visibleCount).map((song, i) => (
                    <Link
                      key={song.id}
                      data-item-lista={i}
                      to={`/cifras/${song.artist_slug}/${song.slug}`}
                      onClick={() => registrarEscolhaNaBusca(search, song.id)}
                      onAuxClick={() => registrarEscolhaNaBusca(search, song.id)}
                      className="flex items-center p-2 min-h-[52px] vidro:rounded-xl vidro:active:bg-[var(--vv)] hover:bg-[#316ac5] hover:text-white cursor-pointer select-none group border border-transparent hover:border-dotted hover:border-white transition-none text-inherit no-underline"
                    >
                      <div className="mr-3 text-gray-600 vidro:text-[var(--va)] group-hover:text-white">
                        <FileText size={18} />
                      </div>
                      <div className="flex-1 min-w-0 flex items-center gap-2 justify-between">
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-bold">{song.title}</span>
                          <span className="text-xs text-gray-600 vidro:text-[var(--va)] group-hover:text-gray-200">{song.artist_name}</span>
                        </div>
                        {song.version_name && (
                          <span className={`${song.version_name === 'Principal' ? 'hidden md:block' : ''} shrink-0 text-xs bg-gray-200 text-gray-700 px-1 border border-gray-400 group-hover:bg-[#1a3b6e] group-hover:text-white group-hover:border-transparent vidro:bg-[var(--vv)] vidro:text-[var(--vs)] vidro:border-0 vidro:rounded-md vidro:px-1.5 vidro:py-0.5`}>
                            {song.version_name}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                  {songResults.length === 0 && !searchError && search.length >= 2 && (
                    <div className="text-center text-sm text-gray-600 vidro:text-[var(--va)] py-8 flex flex-col items-center gap-3">
                      {t('explorador.nenhumaMusica', { termo: search })}
                      {/* Reserva: a música pode existir no YouTube e virar uma versão (Automático). */}
                      <Link to={`/cifras/gerar?q=${encodeURIComponent(search.trim())}`}
                            className="bevel-out min-h-11 vidro:rounded-xl bg-[#316ac5] text-white px-3 py-1.5 font-bold text-xs inline-flex items-center gap-1 no-underline hover:brightness-110">
                        <Sparkles size={14} aria-hidden="true" />{t('gerar.foraDoAcervo', { termo: search.trim() })}
                      </Link>
                    </div>
                  )}
                  {songResults.length > 0 && search.length >= 2 && (
                    <Link to={`/cifras/gerar?q=${encodeURIComponent(search.trim())}`}
                          className="self-start mt-2 min-h-11 text-xs text-[var(--color-winxp-blue)] vidro:text-[var(--vs)] underline inline-flex items-center gap-1">
                      <Sparkles size={12} aria-hidden="true" />{t('gerar.outraGravacao')}
                    </Link>
                  )}

                  <InfiniteLoader
                    hasMore={visibleCount < songResults.length}
                    onLoadMore={() => setVisibleCount(v => v + 32)}
                    label={t('explorador.carregandoMaisMusicas')}
                  />
                </div>
              )}
            </div>
          )}

          {(searchMode === 'top_views' || searchMode === 'top_likes') && (
            <div className="flex flex-col h-full">
              {loadingSongs ? (
                <div className="flex items-center justify-center h-full text-sm text-gray-600 vidro:text-[var(--va)]">
                  {t('explorador.carregandoRanking')}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <h3 className="flex items-center gap-2 font-bold text-[#316ac5] vidro:text-[var(--vs)] mb-2 border-b border-gray-300 vidro:border-[var(--vf)] pb-1">
                    {searchMode === 'top_views' ? (
                      <><Flame size={18} className="text-orange-500" /> {t('explorador.top50Views')}</>
                    ) : (
                      <><Heart size={18} className="text-red-500" /> {t('explorador.top50Likes')}</>
                    )}
                  </h3>
                  {songResults.slice(0, visibleCount).map((song, index) => (
                    <Link
                      key={song.id}
                      data-item-lista={index}
                      to={`/cifras/${song.artist_slug}/${song.slug}`}
                      className="flex items-center p-2 min-h-[52px] vidro:rounded-xl vidro:active:bg-[var(--vv)] hover:bg-[#316ac5] hover:text-white cursor-pointer select-none group border border-transparent hover:border-dotted hover:border-white transition-none text-inherit no-underline"
                    >
                      <div className="w-9 shrink-0 font-bold text-gray-600 vidro:text-[var(--va)] group-hover:text-white">
                        {t('comum.ordinal', { n: index + 1 })}
                      </div>
                      <div className="hidden md:block mr-3 text-gray-600 vidro:text-[var(--va)] group-hover:text-white">
                        {searchMode === 'top_views' ? <Flame size={18} className="text-orange-500 group-hover:text-white" /> : <Heart size={18} className="text-red-500 group-hover:text-white" />}
                      </div>
                      <div className="flex-1 min-w-0 flex items-center gap-2 justify-between">
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-bold">{song.title}</span>
                          <span className="text-xs text-gray-600 vidro:text-[var(--va)] group-hover:text-gray-200">{song.artist_name}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                  {songResults.length === 0 && (
                    <div className="text-center text-sm text-gray-600 vidro:text-[var(--va)] py-8">
                      {t('explorador.nenhumaNoRanking')}
                    </div>
                  )}
                  <InfiniteLoader
                    hasMore={visibleCount < songResults.length}
                    onLoadMore={() => setVisibleCount(v => v + 32)}
                  />
                </div>
              )}
            </div>
          )}

          {searchMode === 'generos' && <AbaGeneros genero={generoAberto} />}
        </div>
      </div>
    </div>
  );
};
