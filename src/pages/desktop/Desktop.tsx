import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Music, Music2, Guitar, BookOpen, Ear, Blend, Flame, Heart, Search, ScrollText, ShieldCheck, HeartHandshake, Settings, Sparkles, AudioLines } from 'lucide-react';
import { StarIcon } from '../../components/Icons';
import { IconNotepad } from '../../components/FretboardDiagram';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useCifraFavorites } from '../../hooks/useCifraFavorites';
import { useMaisBuscadas } from '../../hooks/useMaisBuscadas';
import { useIdioma, useT } from '../../i18n';
import {
  getTopSongs,
  getTopLikes,
  getArtistsPaginated,
  searchSongsGlobal,
  registrarEscolhaNaBusca,
  getMaisBuscadas,
  isAbortError,
  type Artist,
  type GlobalSearchResult,
} from '../../services/api';

/**
 * A tela inicial.
 *
 * Antes o site abria direto no explorador de cifras — um formulário de consulta sobre uma
 * lista alfabética de milhares de artistas, que é a primeira tela de menor sinal possível.
 * Aqui a home assume a identidade do projeto: no desktop, a área de trabalho do XP com
 * atalhos e janelas; no celular, a tela inicial de um telefone antigo, porque "área de
 * trabalho" não é uma metáfora que exista num aparelho de bolso.
 */

interface Shortcut {
  to: string;
  label: string;
  /** Versão curta pro tile do celular, onde a largura é apertada. */
  shortLabel: string;
  icon: React.ReactNode;
  badge?: number;
  /**
   * No telefone, sai da grade e vira uma faixa larga e baixa embaixo dela.
   *
   * Não é enfeite: a grade tem três colunas, e um atalho que sobra depois da última linha
   * cheia fica como um quadrado solto no meio do vazio. A faixa resolve o encaixe e ainda
   * diz a verdade sobre o item, que não é mais um app entre os outros e sim o lugar onde
   * se ajusta o resto. É o mesmo gesto do telefone antigo, onde Configurações mora fora
   * da grade de apps.
   */
  faixaNoTelefone?: boolean;
  /** Só na área de trabalho do computador: no telefone a janela própria já faz o papel. */
  soNoComputador?: boolean;
}

function useShortcuts(): Shortcut[] {
  const favorites = useCifraFavorites();
  const t = useT();
  // O atalho de cifras é o único com rótulo próprio: na área de trabalho ele é um VERBO
  // ("Explorar Cifras"), porque ali se está escolhendo o que abrir, e não lendo o nome de
  // uma aba já aberta.
  return [
    { to: '/cifras', label: t('desktop.explorarCifras'), shortLabel: t('abasCurtas.cifras'), icon: <Music /> },
    { to: '/cifras/gerar', label: t('gerar.atalho'), shortLabel: t('gerar.atalhoCurto'), icon: <Sparkles />, soNoComputador: true },
    { to: '/favoritos', label: t('abas.favorites'), shortLabel: t('abasCurtas.favorites'), icon: <StarIcon />, badge: favorites.entries.length },
    { to: '/minhascifras', label: t('abas.minhascifras'), shortLabel: t('abasCurtas.minhascifras'), icon: <IconNotepad className="w-full h-full" /> },
    { to: '/chords', label: t('abas.chords'), shortLabel: t('abasCurtas.chords'), icon: <Guitar /> },
    { to: '/treinos', label: t('abas.train'), shortLabel: t('abasCurtas.train'), icon: <BookOpen /> },
    { to: '/afinador', label: t('abas.afinador'), shortLabel: t('abas.afinador'), icon: <AudioLines />, faixaNoTelefone: true },
    { to: '/ouvido', label: t('abas.ear'), shortLabel: t('abasCurtas.ear'), icon: <Ear /> },
    { to: '/cifras/mashup/todos', label: t('desktop.mashups'), shortLabel: t('desktop.mashups'), icon: <Blend /> },
    { to: '/preferencias', label: t('abas.preferencias'), shortLabel: t('abasCurtas.preferencias'), icon: <Settings />, faixaNoTelefone: true },
    { to: '/termos', label: t('abas.termos'), shortLabel: t('abasCurtas.termos'), icon: <ScrollText /> },
    { to: '/privacidade', label: t('abasCurtas.privacidade'), shortLabel: t('abasCurtas.privacidade'), icon: <ShieldCheck /> },
    { to: '/agradecimentos', label: t('abas.agradecimentos'), shortLabel: t('abasCurtas.agradecimentos'), icon: <HeartHandshake /> },
  ];
}

type TopMode = 'vistas' | 'curtidas' | 'buscadas';

const TOP_FETCHERS: Record<TopMode, () => Promise<GlobalSearchResult[]>> = {
  vistas: getTopSongs,
  curtidas: getTopLikes,
  buscadas: getMaisBuscadas,
};

/**
 * Top 10 da aba escolhida. Busca sob demanda e guarda o que já veio: quem nunca abre
 * "curtidas" não paga por ela, e alternar de novo não refaz o request.
 *
 * `hasAny` separa "ainda carregando" de "não tem nada": o painel é enfeite da home e some
 * calado se a API cair, mas não pode sumir no meio de uma troca de aba.
 */
function useTopSongs(mode: TopMode): { songs: GlobalSearchResult[]; hasAny: boolean } {
  const [lists, setLists] = useState<Partial<Record<TopMode, GlobalSearchResult[]>>>({});
  const requested = useRef<Set<TopMode>>(new Set());

  // Sem flag `cancelled` de propósito. Com o StrictMode do main.tsx o efeito roda, sofre
  // cleanup e roda de novo; o ref (que sobrevive ao ciclo) barraria a segunda passada,
  // e um `cancelled` da primeira mataria o único request em voo — o painel nunca carregaria.
  // O ref já deduplica, e setState depois de desmontar é no-op no React 18+.
  useEffect(() => {
    if (requested.current.has(mode)) return;
    requested.current.add(mode);
    TOP_FETCHERS[mode]()
      .then(data => {
        setLists(prev => ({ ...prev, [mode]: Array.isArray(data) ? data.slice(0, 10) : [] }));
      })
      .catch(() => {
        // Libera pra tentar de novo se o usuário voltar nesta aba.
        requested.current.delete(mode);
      });
  }, [mode]);

  return {
    songs: lists[mode] ?? [],
    hasAny: Object.values(lists).some(l => l.length > 0),
  };
}

/**
 * Papel de parede: a colina do XP redesenhada em SVG.
 *
 * A "Bliss" original é uma fotografia da Microsoft e não pode ser embutida num projeto
 * publicado sob AGPL. Redesenhá-la resolve o direito autoral e é melhor tecnicamente: não
 * há download, e vetor não pixeliza em tela nenhuma. O ArtistList já desenha as bandeiras
 * de gênero assim — é o idioma da casa.
 *
 * Só a cena, sem posicionamento: quem chama decide onde ela mora. O desfoque de fundo das
 * outras abas embrulha isto num elemento com `filter`, e elemento filtrado vira bloco
 * contentor de descendente `fixed` — um `fixed` aqui dentro se ancoraria no lugar errado.
 */
const BlissScene: React.FC = () => (
  <svg width="100%" height="100%" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="vl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c5fbe" />
          <stop offset="45%" stopColor="#4b95dd" />
          <stop offset="80%" stopColor="#a8d4f2" />
          <stop offset="100%" stopColor="#d8ecfa" />
        </linearGradient>
        <linearGradient id="vl-hill" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#9ccf4a" />
          <stop offset="40%" stopColor="#6fae2c" />
          <stop offset="100%" stopColor="#3f7a17" />
        </linearGradient>
        <linearGradient id="vl-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8fc44a" />
          <stop offset="100%" stopColor="#5d9a28" />
        </linearGradient>
        {/* Nuvem de cúmulo é borda macia — mas blur demais vira névoa, não nuvem. */}
        <filter id="vl-cloud" x="-40%" y="-60%" width="180%" height="240%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <rect width="1200" height="800" fill="url(#vl-sky)" />

      {/* Deslocadas pro centro/direita: a coluna de ícones mora na esquerda e nuvem atrás
          de label branca custa legibilidade. */}
      <g fill="#ffffff" filter="url(#vl-cloud)">
        <g opacity="0.92">
          <ellipse cx="470" cy="140" rx="92" ry="26" />
          <ellipse cx="432" cy="122" rx="52" ry="24" />
          <ellipse cx="508" cy="120" rx="60" ry="21" />
        </g>
        <g opacity="0.8">
          <ellipse cx="905" cy="98" rx="112" ry="24" />
          <ellipse cx="952" cy="82" rx="64" ry="21" />
          <ellipse cx="856" cy="84" rx="52" ry="18" />
        </g>
        <g opacity="0.45">
          <ellipse cx="690" cy="268" rx="96" ry="15" />
          <ellipse cx="1120" cy="205" rx="84" ry="14" />
        </g>
      </g>

      {/* Colina de trás: dá profundidade e evita o horizonte reto de gráfico. */}
      <path d="M0 560 C 220 500, 430 512, 660 548 C 850 578, 1030 566, 1200 528 L1200 800 L0 800 Z"
            fill="url(#vl-hill-far)" opacity="0.85" />
      {/* Colina principal, com a curva em S que é a assinatura da imagem original. */}
      <path d="M0 660 C 260 556, 520 596, 760 640 C 950 675, 1080 668, 1200 632 L1200 800 L0 800 Z"
            fill="url(#vl-hill)" />
      {/* Realce de luz raspando o topo da colina. */}
      <path d="M0 660 C 260 556, 520 596, 760 640 C 950 675, 1080 668, 1200 632"
            fill="none" stroke="#c3e77a" strokeWidth="3" opacity="0.5" />
  </svg>
);

/** Papel de parede da própria área de trabalho: cobre a viewport, atrás de tudo. */
const BlissBackdrop: React.FC = () => (
  <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
    <BlissScene />
  </div>
);

/**
 * Busca da home, como uma janelinha do XP.
 *
 * O buscador do projeto NÃO é unificado — `getArtistsPaginated` e `searchSongsGlobal` são
 * consultas separadas. Então a escolha fica explícita pro usuário em vez de a home decidir
 * por ele e devolver zero resultado quando ele digitou a outra coisa.
 */
/** `songId` só nas músicas: é o que a escolha na busca registra. */
type Sugestao = { to: string; titulo: string; sub?: string; songId?: number };

/**
 * Sugestões enquanto se digita, para a pessoa escolher sem trocar de tela.
 *
 * Aborta o pedido anterior a cada tecla: sem isso duas respostas competem e quem escreve a
 * lista é a que chega por último, não a que foi pedida por último. É o mesmo defeito que o
 * explorador tinha, e aqui ele apareceria pior — a lista pisca a cada letra.
 */
function useSugestoes(q: string, modo: 'artistas' | 'musicas'): { itens: Sugestao[]; carregando: boolean } {
  const [itens, setItens] = useState<Sugestao[]>([]);
  const [carregando, setCarregando] = useState(false);

  const termo = q.trim();
  const curtoDemais = termo.length < 2;

  useEffect(() => {
    if (curtoDemais) return;

    const ctrl = new AbortController();
    // Sinalizar "buscando" é justamente o trabalho deste efeito; não há como derivar isso.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCarregando(true);
    const timer = setTimeout(() => {
      const pedido: Promise<Sugestao[]> = modo === 'artistas'
        ? getArtistsPaginated(0, 6, '', termo, ctrl.signal)
            .then(p => (p.artists ?? []).map((a: Artist) => ({ to: `/cifras/${a.slug}`, titulo: a.name, sub: a.genre ?? undefined })))
        : searchSongsGlobal(termo, ctrl.signal)
            .then(rs => (rs ?? []).slice(0, 6).map((s: GlobalSearchResult) => ({
              to: `/cifras/${s.artist_slug}/${s.slug}`, titulo: s.title, sub: s.artist_name, songId: s.id,
            })));

      pedido
        .then(rs => { setItens(rs); setCarregando(false); })
        .catch(err => {
          // Abortado é o caso normal de "digitou de novo": quem manda é o pedido seguinte, e
          // ele já ligou o carregando. Desligar aqui piscaria o indicador entre as teclas.
          if (isAbortError(err)) return;
          // Sugestão é conveniência: falhando, o campo continua funcionando pelo Enter.
          setItens([]);
          setCarregando(false);
        });
    }, 300);

    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [termo, modo, curtoDemais]);

  // Derivado, não zerado por efeito: apagar o campo esconde a lista no mesmo render, sem o
  // frame intermediário em que as sugestões antigas ainda aparecem sob um campo vazio.
  return { itens: curtoDemais ? [] : itens, carregando: carregando && !curtoDemais };
}

const SearchWindow: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [q, setQ] = useState('');
  const [modo, setModo] = useState<'artistas' | 'musicas'>('musicas');
  const navigate = useNavigate();
  const t = useT();
  const { itens: sugestoes, carregando } = useSugestoes(q, modo);
  // Campo vazio e focado na aba Músicas: em vez de nada, o que as pessoas mais escolhem.
  // Ajuda quem não lembra o nome exato e chegou aqui para "ver o que tem".
  const [focado, setFocado] = useState(false);
  const buscadas = useMaisBuscadas();
  const mostrarBuscadas = focado && modo === 'musicas' && q.trim() === '' && buscadas.length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) { navigate('/cifras'); return; }
    const params = new URLSearchParams({ busca: term });
    if (modo !== 'artistas') params.set('modo', modo);
    navigate(`/cifras?${params}`);
  };

  const tab = (value: 'artistas' | 'musicas', label: string) => (
    <button
      type="button"
      onClick={() => setModo(value)}
      aria-pressed={modo === value}
      className={`flex-1 px-2 py-1 text-xs font-bold border cursor-pointer ${
        modo === value
          ? 'bg-[#316ac5] text-white border-[#316ac5]'
          : 'bg-[#e0dfd6] text-black border-gray-400 hover:bg-white'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className={`bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl ${className}`}>
      <h2 className="winxp-gradient-blue text-white px-3 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm tracking-wide font-mono border-b-2 border-[#002fa7] select-none">
        <Search size={14} className="shrink-0" />
        {t('desktop.buscarTitulo')}
      </h2>
      <form
        onSubmit={submit}
        onFocus={() => setFocado(true)}
        // Só fecha quando o foco sai do formulário inteiro: clicar numa sugestão move o
        // foco para o link dela, e fechar ali sumiria com o link antes do clique valer.
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocado(false); }}
        className="p-2 flex flex-col gap-2"
      >
        <div className="flex gap-1">
          {tab('musicas', t('desktop.abaMusicas'))}
          {tab('artistas', t('desktop.abaArtistas'))}
        </div>
        <div className="flex items-stretch gap-1">
          <input
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={modo === 'artistas' ? t('desktop.placeholderArtista') : t('desktop.placeholderMusica')}
            aria-label={modo === 'artistas' ? t('desktop.ariaBuscarArtista') : t('desktop.ariaBuscarMusica')}
            className="bevel-in px-2 py-1.5 text-sm w-full outline-none min-w-0"
          />
          <button
            type="submit"
            className="bevel-out bg-[var(--color-winxp-panel)] px-3 shrink-0 flex items-center justify-center hover:bg-white active:border-t-[#808080] active:border-l-[#808080] active:border-b-white active:border-r-white cursor-pointer"
            title={t('desktop.buscarDica')}
          >
            <Search size={16} className="text-[#0058e6]" />
          </button>
        </div>

        {/* Sugestões abaixo do campo, no fluxo e não flutuando: a janela está solta no
            desktop, então crescer pra baixo não cobre nada e evita disputa de z-index com o
            papel de parede. <Link> e não onClick pra que valha clique do meio e "abrir em
            nova aba", que é o que se espera de um resultado de busca. */}
        {/* Enquanto a busca nova está no ar, a lista anterior continua na tela mas esmaecida.
            Sem isso o usuário digita e fica vendo nomes velhos por segundos numa conexão
            lenta, sem sinal de que algo mudou. Esmaecer diz "isto já não vale" sem sumir com
            o conteúdo, que seria pior: piscar a lista a cada tecla. */}
        {mostrarBuscadas && (
          <div>
            <p className="px-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 select-none">
              {t('desktop.maisBuscadas')}
            </p>
            <ul className="bevel-in bg-white max-h-64 overflow-y-auto retro-scrollbar">
              {buscadas.slice(0, 6).map(s => (
                <li key={s.id}>
                  <Link
                    to={`/cifras/${s.artist_slug}/${s.slug}`}
                    className="flex flex-col px-2 py-1.5 hover:bg-[#316ac5] hover:text-white group"
                  >
                    <span className="text-sm font-bold truncate">{s.title}</span>
                    <span className="text-xs text-gray-500 group-hover:text-gray-200 truncate">{s.artist_name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {carregando && sugestoes.length === 0 && (
          <p className="px-2 py-1.5 text-xs text-gray-500 italic">{t('comum.buscando')}</p>
        )}
        {/* Busca sem resultado: a música pode não estar no acervo, mas existir no YouTube. */}
        {modo === 'musicas' && !carregando && q.trim().length >= 2 && sugestoes.length === 0 && (
          <Link to={`/cifras/gerar?q=${encodeURIComponent(q.trim())}`}
                className="bevel-out bg-[#ffffe1] px-2 py-1.5 text-xs flex items-center gap-1 hover:bg-white text-inherit no-underline">
            <Sparkles size={12} className="shrink-0 text-[#0058e6]" />
            <span>{t('gerar.foraDoAcervo', { termo: q.trim() })}</span>
          </Link>
        )}
        {sugestoes.length > 0 && (
          <ul className={`bevel-in bg-white max-h-64 overflow-y-auto retro-scrollbar transition-opacity ${carregando ? 'opacity-50' : 'opacity-100'}`}>
            {sugestoes.map(s => (
              <li key={s.to}>
                <Link
                  to={s.to}
                  // onAuxClick cobre o clique do meio ("abrir em nova aba"), que também é escolha.
                  onClick={() => s.songId && registrarEscolhaNaBusca(q, s.songId)}
                  onAuxClick={() => s.songId && registrarEscolhaNaBusca(q, s.songId)}
                  className="flex flex-col px-2 py-1.5 hover:bg-[#316ac5] hover:text-white group"
                >
                  <span className="text-sm font-bold truncate">{s.titulo}</span>
                  {s.sub && (
                    <span className="text-xs text-gray-500 group-hover:text-gray-200 truncate">{s.sub}</span>
                  )}
                </Link>
              </li>
            ))}
            {modo === 'musicas' && (
              <li className="border-t border-gray-200">
                <Link to={`/cifras/gerar?q=${encodeURIComponent(q.trim())}`}
                      className="flex items-center gap-1 px-2 py-1.5 text-xs text-[#0058e6] hover:bg-[#316ac5] hover:text-white no-underline">
                  <Sparkles size={12} className="shrink-0" />{t('gerar.nenhumaDestas')}
                </Link>
              </li>
            )}
          </ul>
        )}
      </form>
    </section>
  );
};

/**
 * Os itens são <Link> (viram <a href> de verdade), e não onClick+navigate como no resto do
 * app: numa SPA sem prerender, esta é a única página que oferece links internos estáveis
 * pro crawler encontrar as cifras.
 */
/**
 * Janela "Gerar cifra de um vídeo": para a música que o acervo não tem. Leva à tela de
 * gerar já buscando o termo no YouTube.
 */
const GerarWindow: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const t = useT();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const termo = q.trim();
    navigate(termo ? `/cifras/gerar?q=${encodeURIComponent(termo)}` : '/cifras/gerar');
  };
  return (
    <section className={`bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl ${className}`}>
      <h2 className="winxp-gradient-blue text-white px-3 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm tracking-wide font-mono border-b-2 border-[#002fa7] select-none">
        <Sparkles size={14} className="shrink-0" />
        {t('gerar.titulo')}
        <span className="text-[10px] font-normal bg-white/20 px-1">beta</span>
      </h2>
      <form onSubmit={submit} className="p-2 flex flex-col gap-1.5">
        <p className="text-[11px] text-gray-600 leading-snug">{t('gerar.janelaDica')}</p>
        <div className="flex items-stretch gap-1">
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('gerar.placeholder')}
                 aria-label={t('gerar.placeholder')} enterKeyHint="search" className="bevel-in px-2 py-1.5 text-sm w-full outline-none min-w-0" />
          <button type="submit" title={t('gerar.buscar')}
                  className="bevel-out bg-[#316ac5] text-white px-3 shrink-0 flex items-center justify-center hover:brightness-110 cursor-pointer">
            <Sparkles size={16} />
          </button>
        </div>
      </form>
    </section>
  );
};

const EmAltaPanel: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [mode, setMode] = useState<TopMode>('vistas');
  const { songs, hasAny } = useTopSongs(mode);
  // A aba só existe quando há o que mostrar: nas primeiras semanas do contador a lista
  // vem vazia, e uma aba que abre em branco parece defeito.
  const temBuscadas = useMaisBuscadas().length > 0;
  const t = useT();

  if (!hasAny) return null;

  const tab = (value: TopMode, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      aria-pressed={mode === value}
      className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-xs font-bold border cursor-pointer ${
        mode === value
          ? 'bg-[#316ac5] text-white border-[#316ac5]'
          : 'bg-[#e0dfd6] text-black border-gray-400 hover:bg-white'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <section className={`bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl flex flex-col overflow-hidden ${className}`}>
      <h2 className="winxp-gradient-blue text-white px-3 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm tracking-wide font-mono border-b-2 border-[#002fa7] select-none">
        <Flame size={15} className="text-orange-300 shrink-0" />
        {t('desktop.emAltaTitulo')}
      </h2>

      <div className="flex gap-1 p-1.5 pb-0">
        {tab('vistas', t('desktop.maisVistas'), <Flame size={13} className={mode === 'vistas' ? 'text-orange-300' : 'text-orange-500'} />)}
        {tab('curtidas', t('desktop.maisCurtidas'), <Heart size={13} className={mode === 'curtidas' ? 'text-red-300' : 'text-red-500'} />)}
        {temBuscadas && tab('buscadas', t('desktop.maisBuscadas'), <Search size={13} className={mode === 'buscadas' ? 'text-white' : 'text-[#0058e6]'} />)}
      </div>

      <ol className="bevel-in bg-white m-1.5 p-1 flex-1 overflow-y-auto retro-scrollbar">
        {songs.map((song, i) => (
          <li key={song.id}>
            <Link
              to={`/cifras/${song.artist_slug}/${song.slug}`}
              className="flex items-center gap-2 px-2 py-1.5 hover:bg-[#316ac5] hover:text-white group"
            >
              <span className="w-5 shrink-0 text-xs font-bold text-gray-600 group-hover:text-white">{t('comum.ordinal', { n: i + 1 })}</span>
              <span className="flex flex-col min-w-0">
                <span className="text-sm font-bold truncate">{song.title}</span>
                <span className="text-xs text-gray-500 group-hover:text-gray-200 truncate">{song.artist_name}</span>
              </span>
            </Link>
          </li>
        ))}
        {songs.length === 0 && (
          <li className="px-2 py-3 text-xs text-gray-500">{t('comum.carregando')}</li>
        )}
      </ol>
    </section>
  );
};

/**
 * Ícones da área de trabalho: coluna única encostada no canto superior esquerdo, como no XP.
 *
 * Espalhados pela largura eles leem como barra de ferramentas; empilhados no canto, leem
 * como área de trabalho. É a diferença entre parecer um menu e parecer um sistema.
 */
const DesktopIcons: React.FC<{ shortcuts: Shortcut[]; decorative?: boolean }> = ({ shortcuts, decorative = false }) => (
  /* Coluna que transborda pra uma segunda quando não cabe na altura — é o que o XP faz
     quando os atalhos passam do rodapé, e evita que nove ícones estourem uma tela curta. */
  <ul className="flex flex-col flex-wrap content-start gap-1 max-h-[min(70vh,560px)] [&>li]:w-[92px]">
    {shortcuts.map(s => {
      const inner = (
        <>
          <span className="relative w-10 h-10 flex items-center justify-center text-white [&>svg]:w-9 [&>svg]:h-9 drop-shadow-[1px_2px_2px_rgba(0,0,0,0.55)]">
            {s.icon}
            {s.badge !== undefined && s.badge > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#ff7f27] border border-white text-[10px] font-bold leading-4 text-center text-white">
                {s.badge}
              </span>
            )}
          </span>
          {/* Sombra dura atrás do texto: label branca sobre céu claro fica ilegível sem ela. */}
          <span className="text-[11px] leading-tight text-center text-white font-sans [text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_0_2px_rgba(0,0,0,0.8)]">
            {s.label}
          </span>
        </>
      );
      const base = 'group flex flex-col items-center gap-1 px-1 py-1.5 border border-transparent';
      return (
        <li key={s.to}>
          {/* No fundo desfocado eles viram <span>, não <Link>: link invisível seria alvo de
              foco pelo teclado, ruído de leitor de tela e duplicata de href em toda aba. */}
          {decorative ? (
            <span className={base}>{inner}</span>
          ) : (
            <Link
              to={s.to}
              className={`${base} hover:border-dotted hover:border-white/70 hover:bg-[#0058e6]/40 focus:outline-none focus-visible:border-dotted focus-visible:border-white`}
            >
              {inner}
            </Link>
          )}
        </li>
      );
    })}
  </ul>
);

/** Tela inicial do celular antigo: barra de status colada no topo e grid de apps. */
const PhoneHome: React.FC<{ shortcuts: Shortcut[] }> = ({ shortcuts }) => {
  const idioma = useIdioma();
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  // A hora segue o idioma escolhido, não o do aparelho: quem lê a interface em inglês
  // espera 09:40 PM, e a barra de status é a única peça deste projeto com formato de hora.
  const hhmm = clock.toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' });

  // A ordem da lista manda nos dois grupos: quem vira faixa sai da grade sem furar a
  // sequência do que ficou, e a área de trabalho do desktop continua lendo a lista inteira.
  // O atalho de gerar fica fora: a janela "Gerar cifra" logo abaixo já está na tela, e um
  // décimo ícone deixava um sozinho na última linha da grade de três.
  const grade = shortcuts.filter(s => !s.faixaNoTelefone && !s.soNoComputador);
  const faixas = shortcuts.filter(s => s.faixaNoTelefone);

  return (
    <div className="flex flex-col">
      {/* Barra de status encostada na borda: é o que faz a tela virar "aparelho".
          Nota no lugar do ícone de sinal, e sem bateria: sinal e carga são estado do
          aparelho de verdade do usuário, e fingi-los é decoração que mente. A hora fica
          porque essa a gente sabe mesmo. */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-black/35 text-white font-mono text-[11px] font-bold tracking-wide">
        <span className="flex items-center gap-1.5"><Music2 size={12} /> Viola Libre</span>
        <span>{hhmm}</span>
      </div>

      {/* Flex em vez de `grid grid-cols-3`: a base de um terço mantém as mesmas três
          colunas e centra a linha incompleta, então acrescentar ou tirar um atalho deixa
          de ser uma mudança de layout. `basis` calculada em vez de `w-1/3` porque a base
          tem de descontar o gap, senão três tiles mais dois gaps passam de 100% e viram
          dois por linha. */}
      <ul className="flex flex-wrap justify-center gap-2.5 p-3">
        {grade.map(s => (
          <li key={s.to} className="basis-[calc((100%-1.25rem)/3)] grow-0 shrink-0">
            <Link
              to={s.to}
              className="flex flex-col items-center justify-center gap-1.5 aspect-square rounded-xl bevel-out bg-[#ece9d8] p-1 shadow-lg active:border-t-[#808080] active:border-l-[#808080] active:border-b-white active:border-r-white"
            >
              <span className="relative w-8 h-8 flex items-center justify-center text-[#0058e6] [&>svg]:w-7 [&>svg]:h-7">
                {s.icon}
                {s.badge !== undefined && s.badge > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#ff7f27] border border-white text-[10px] font-bold leading-4 text-center text-white">
                    {s.badge}
                  </span>
                )}
              </span>
              {/* leading-tight, não leading-none: "Agradecimentos" quebra em duas linhas num
                  aparelho estreito, e sem entrelinha as linhas se encavalam. */}
              <span className="font-mono text-[10px] font-bold leading-tight text-center text-black">
                {s.shortLabel}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* A faixa: largura inteira, altura de uma linha, alinhada à esquerda como item de
          lista e não como ícone. Usa o rótulo LONGO porque aqui sobra largura, e a
          abreviação só existia por falta dela. */}
      {faixas.length > 0 && (
        <ul className="flex flex-col gap-2 px-3 pb-3">
          {faixas.map(s => (
            <li key={s.to}>
              <Link
                to={s.to}
                className="flex items-center gap-2.5 w-full rounded-xl bevel-out bg-[#ece9d8] px-3 py-2 shadow-lg active:border-t-[#808080] active:border-l-[#808080] active:border-b-white active:border-r-white"
              >
                <span className="relative w-6 h-6 shrink-0 flex items-center justify-center text-[#0058e6] [&>svg]:w-5 [&>svg]:h-5">
                  {s.icon}
                  {s.badge !== undefined && s.badge > 0 && (
                    <span className="absolute -top-1 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#ff7f27] border border-white text-[10px] font-bold leading-4 text-center text-white">
                      {s.badge}
                    </span>
                  )}
                </span>
                <span className="font-mono text-xs font-bold leading-tight text-black truncate">
                  {s.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/**
 * A área de trabalho desfocada atrás da janela do app, nas outras abas.
 *
 * No telefone a janela está maximizada e encosta nas laterais, então do desktop só se vê a
 * tira de ~12px no topo e o que sobra abaixo da janela quando o conteúdo é curto. O papel
 * de parede vale ali (era teal cru), mas os ícones não: eles moram no canto superior
 * esquerdo, que a janela cobre por inteiro nessa largura. Renderizá-los seria rasterizar
 * seis nós dentro de um `filter` pra ninguém ver.
 *
 * A camada interna transborda a viewport (`-inset-12`) porque `filter: blur` esmaece as
 * bordas do próprio elemento: sem a folga, apareceria um halo claro nos quatro lados.
 */
export const DesktopBackdrop: React.FC = () => {
  const shortcuts = useShortcuts();
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute -inset-12 blur-[10px] brightness-[0.92]">
        <BlissScene />
        {/* +48px pra compensar o -inset-12 e cair no mesmo canto da área de trabalho real. */}
        <div className="hidden md:block absolute left-12 top-12 p-3">
          <DesktopIcons shortcuts={shortcuts} decorative />
        </div>
      </div>
    </div>
  );
};

export const Desktop: React.FC = () => {
  const shortcuts = useShortcuts();
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <div className="w-full">
        {/* Mesmo papel de parede do desktop: um aparelho com foto de natureza é plausível,
            e um gradiente chapado deixava as duas telas parecendo projetos diferentes. */}
        <BlissBackdrop />
        <div className="relative z-10 flex flex-col gap-3">
          <PhoneHome shortcuts={shortcuts} />
          <div className="px-3 pb-3 flex flex-col gap-3">
            <SearchWindow />
            <GerarWindow />
            <EmAltaPanel className="max-h-[55vh]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <BlissBackdrop />
      {/* Ícones colados no canto; janelas flutuando à direita, como uma sessão em uso. */}
      <div className="relative z-10 flex justify-between items-start gap-6 p-3">
        <DesktopIcons shortcuts={shortcuts} />
        <div className="flex flex-col gap-4 w-[320px] shrink-0 pt-4 pr-3">
          <SearchWindow />
          <GerarWindow />
          <EmAltaPanel className="max-h-[55vh]" />
        </div>
      </div>
    </div>
  );
};
