import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Music2, Flame, Heart, Search, Sparkles } from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useMaisBuscadas } from '../../hooks/useMaisBuscadas';
import { useRelogio } from '../../hooks/useRelogio';
import { useIdioma, useT } from '../../i18n';
import { registrarEscolhaNaBusca } from '../../services/api';
import { useTema, type Tema } from '../../stores/useTemaStore';
import { useShortcuts, type Shortcut } from './atalhos';
import { useBuscaInicial, useTopSongs, type TopMode } from './dadosDoInicio';
import { FundoDoTema } from './Fundos';
import { InicioTelefone } from './InicioTelefone';

/**
 * A tela inicial.
 *
 * Antes o site abria direto no explorador de cifras — um formulário de consulta sobre uma
 * lista alfabética de milhares de artistas, que é a primeira tela de menor sinal possível.
 * Aqui a home assume a identidade do projeto: no desktop, a área de trabalho do XP com
 * atalhos e janelas; no celular, a tela inicial de um telefone antigo, porque "área de
 * trabalho" não é uma metáfora que exista num aparelho de bolso.
 */

/**
 * Busca da home, como uma janelinha do XP.
 *
 * O buscador do projeto NÃO é unificado — `getArtistsPaginated` e `searchSongsGlobal` são
 * consultas separadas. Então a escolha fica explícita pro usuário em vez de a home decidir
 * por ele e devolver zero resultado quando ele digitou a outra coisa.
 */
const SearchWindow: React.FC<{ className?: string }> = ({ className = '' }) => {
  const t = useT();
  const { q, setQ, modo, setModo, sugestoes, carregando, falhou, buscadas, mostrarBuscadas, submit, foco } = useBuscaInicial();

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
        {...foco}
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
        {falhou && !carregando && (
          <p role="status" className="px-2 py-1.5 text-xs text-[#a32900]">{t('falha.busca')}. {t('falha.enterTenta')}</p>
        )}
        {/* Busca sem resultado: a música pode não estar no acervo, mas existir no YouTube. */}
        {modo === 'musicas' && !carregando && !falhou && q.trim().length >= 2 && sugestoes.length === 0 && (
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
  const { songs, hasAny, falhou, tentar } = useTopSongs(mode);
  // A aba só existe quando há o que mostrar: nas primeiras semanas do contador a lista
  // vem vazia, e uma aba que abre em branco parece defeito.
  const temBuscadas = useMaisBuscadas().length > 0;
  const t = useT();

  if (!hasAny && !falhou) return null;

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
          <li role="status" className="flex flex-wrap items-center gap-2 px-2 py-3 text-xs text-gray-700">
            {falhou ? (
              <>
                {t('desktop.emAltaFalhou')}
                <button type="button" onClick={tentar} className="bevel-out cursor-pointer bg-[#316ac5] px-3 py-1.5 font-bold text-white">{t('explorador.tentarDeNovo')}</button>
              </>
            ) : t('comum.carregando')}
          </li>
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

/** Papel de parede da própria tela inicial: cobre a viewport, atrás de tudo. */
const PapelDeParede: React.FC<{ tema: Tema; parado?: boolean }> = ({ tema, parado }) => (
  <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
    <FundoDoTema tema={tema} parado={parado} />
  </div>
);

/** Tela inicial do tema clássico, o celular antigo: barra de status colada no topo e grid de apps. */
const PhoneHome: React.FC<{ shortcuts: Shortcut[] }> = ({ shortcuts }) => {
  const idioma = useIdioma();
  // A hora segue o idioma escolhido, não o do aparelho: quem lê a interface em inglês
  // espera 09:40 PM, e a barra de status é a única peça deste projeto com formato de hora.
  const hhmm = useRelogio().toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' });

  // Doze atalhos fecham quatro linhas de três. O de gerar fica fora: a janela "Gerar cifra"
  // logo abaixo já está na tela.
  const grade = shortcuts.filter(s => !s.soNoComputador);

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
              <span className={`relative w-8 h-8 flex items-center justify-center [&>svg]:w-7 [&>svg]:h-7 ${s.emObras ? 'text-[#6b6b6b] grayscale' : 'text-[#0058e6]'}`}>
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
 * `nitido` é para as telas de vidro do telefone: ali o fundo é o mesmo da tela inicial, sem
 * desfoque, para abrir uma seção não parecer sair do tema.
 *
 * A camada interna transborda a viewport (`-inset-12`) porque `filter: blur` esmaece as
 * bordas do próprio elemento: sem a folga, apareceria um halo claro nos quatro lados.
 */
export const DesktopBackdrop: React.FC<{ nitido?: boolean; parado?: boolean }> = ({ nitido = false, parado = false }) => {
  const shortcuts = useShortcuts();
  const tema = useTema();
  if (nitido) return <PapelDeParede tema={tema} parado={parado} />;
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute -inset-12 blur-[10px] brightness-[0.92]">
        <FundoDoTema tema={tema} parado />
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
  const tema = useTema();
  const isMobile = useIsMobile();

  if (isMobile && tema !== 'classico') {
    return (
      <div className="w-full">
        <PapelDeParede tema={tema} />
        <div data-inicio-telefone className="relative z-10"><InicioTelefone shortcuts={shortcuts} /></div>
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="w-full">
        {/* Mesmo papel de parede do desktop: um aparelho com foto de natureza é plausível,
            e um gradiente chapado deixava as duas telas parecendo projetos diferentes. */}
        <PapelDeParede tema={tema} />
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
      <PapelDeParede tema={tema} />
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
