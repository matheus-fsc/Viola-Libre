/*
 * Viola Libre — o cifrário aberto e matemático da música de raiz
 * Copyright (C) 2026 Matheus Coelho
 * Licenciado sob a GNU AGPL-3.0 — veja o arquivo LICENSE na raiz do projeto.
 */
import React, { useLayoutEffect, useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Instrument, Tuning, Voicing } from './engine/types';
import { PRESET_INSTRUMENTS, NOTE_NAMES_SHARP, NOTE_NAMES_FLAT } from './engine/tunings';
import { buildChord, buildVoicingFromFrets, calculateVoicings, shouldUseFlats, noteNameToPitchClass, evaluatePlayability } from './engine/chordCalculator';
import { InstrumentSelector } from './components/InstrumentSelector';
import { ChordFinder } from './components/ChordFinder';
import { FretboardDiagram, IconNotepad, IconCopy, IconTrash } from './components/FretboardDiagram';
import { ChordEditorModal } from './components/ChordEditorModal';
import { InteractiveFretboard } from './components/InteractiveFretboard';
import { ScaleTrainer } from './components/ScaleTrainer';
import { TheoryGuide } from './components/TheoryGuide';
import { EarTranscription } from './components/EarTranscription';
import { ViolaDuets } from './components/ViolaDuets';
import { StarIcon } from './components/Icons';
import { EditorLoginModal } from './components/EditorLoginModal';
import { InstrumentOnboardingModal } from './components/InstrumentOnboardingModal';
import {
  getStoredEditorSession,
  type EditorSession,
  type ChordRankEntry,
  buildChordId,
  getChordRankings,
  pickCuratedVoicings,
  applyCurationOrder,
  rankChord,
} from './services/authApi';
import { useHoraDoCordel } from './hooks/usePeriodo';
import { aoPedirInstrumento, getPreferredInstrumentId, setPreferredInstrumentId } from './utils/instrumentPreference';
import { preloadSoundfont } from './engine/AudioEngine';
import { ArrowLeft, House, Settings } from 'lucide-react';
import { useTabNavigation, tabFromPathname } from './hooks/useTabNavigation';
import { minimizarJanela, lerJanelaMinimizada, limparJanelaMinimizada } from './services/janelaMinimizada';
import { useSeo } from './hooks/useSeo';
import { useSpringValue } from './hooks/useSpringValue';
import { useDialog } from './hooks/useDialog';
import { useJsonLd, websiteJsonLd } from './hooks/useJsonLd';
import { tabSeo } from './utils/seoRoutes';
import { tSeo, useT } from './i18n';
import { useImmersiveStore } from './stores/useImmersiveStore';
import { useCifraFavorites, useFavoritesBootSync } from './hooks/useCifraFavorites';
import { FavoritosDashboard } from './pages/favoritos/FavoritosDashboard';
import { CifrasApp } from './pages/cifras/CifrasApp';
import { Afinador } from './pages/afinador/Afinador';
import { Desktop, DesktopBackdrop } from './pages/desktop/Desktop';
import { useTelefoneDeVidro } from './stores/useTemaStore';
import { MinhasCifras } from './pages/minhasCifras/MinhasCifras';
import { TermosDeUso } from './pages/termos/TermosDeUso';
import { PoliticaPrivacidade } from './pages/documentos/PoliticaPrivacidade';
import { Agradecimentos } from './pages/documentos/Agradecimentos';
import { Preferencias } from './pages/preferencias/Preferencias';
import { AvisoDeManutencao } from './components/AvisoDeManutencao';

// Onde mora o fonte e o texto da licença. O "Sobre" aponta pra cá; os Termos de Uso têm as
// suas próprias cópias porque são página estática e não devem depender deste módulo.
const REPO_URL = 'https://github.com/matheus-fsc/Viola-Libre';
const LICENCA_URL = 'https://github.com/matheus-fsc/Viola-Libre/blob/main/LICENSE';

const IconInfo: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
    <circle cx="8" cy="8" r="7" fill="#3a8bfb" stroke="#0058e6" strokeWidth="1"/>
    <circle cx="8" cy="4" r="1.2" fill="#ffffff"/>
    <line x1="8" y1="6.5" x2="8" y2="12" stroke="#ffffff" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const IconHelp: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
    <circle cx="8" cy="8" r="7" stroke="#333333" strokeWidth="1.5"/>
    <path d="M5.5 6a2.5 2.5 0 0 1 5 0c0 1.25-1 2-2 2s-1 1-1 1.5M8 12.5h.01" stroke="#333333" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

interface FavoriteVoicing {
  id: string; // instrumentId-tuningId-chordName-fretsJoined
  chordName: string;
  instrumentName: string;
  tuningName: string;
  frets: number[];
  notes: string[];
  score: number;
}

function App() {
  // Todo texto de interface sai daqui. Trocar de idioma muda a identidade do `t`, então
  // o componente inteiro re-renderiza e nada fica no idioma anterior.
  const t = useT();

  // Navigation & View States
  const [selectedInst, setSelectedInst] = useState<Instrument>(() => {
    const savedId = getPreferredInstrumentId();
    return PRESET_INSTRUMENTS.find(i => i.id === savedId) || PRESET_INSTRUMENTS[0];
  });
  const [selectedTuning, setSelectedTuning] = useState<Tuning>(() => {
    const savedId = getPreferredInstrumentId();
    const inst = PRESET_INSTRUMENTS.find(i => i.id === savedId) || PRESET_INSTRUMENTS[0];
    return inst.tunings.find(t => t.id === inst.defaultTuningId) || inst.tunings[0];
  });

  // Popup de primeira sessão (ou localStorage limpo) pedindo o instrumento preferido
  const [showInstrumentOnboarding, setShowInstrumentOnboarding] = useState<boolean>(
    () => getPreferredInstrumentId() === null
  );
  const handleInstrumentOnboardingSelect = (inst: Instrument) => {
    setSelectedInst(inst);
    setSelectedTuning(inst.tunings.find(t => t.id === inst.defaultTuningId) || inst.tunings[0]);
    setPreferredInstrumentId(inst.id);
    setShowInstrumentOnboarding(false);
  };
  const handleInstrumentOnboardingSkip = () => {
    // Reaberta pela tela inicial, sair sem escolher mantém o instrumento de antes.
    if (getPreferredInstrumentId() === null) setPreferredInstrumentId(PRESET_INSTRUMENTS[0].id);
    setShowInstrumentOnboarding(false);
  };
  useEffect(() => aoPedirInstrumento(() => setShowInstrumentOnboarding(true)), []);
  
  const [rootName, setRootName] = useState<string>("D");
  const [suffix, setSuffix] = useState<string>(""); // default Major
  const [bassName, setBassName] = useState<string>(""); // default none
  const [customNotes, setCustomNotes] = useState<number[]>([]); // custom notes selected

  // Chord search advanced filters
  const [minFretFilter, setMinFretFilter] = useState<number>(0);
  const [interiorMuteFilter, setInteriorMuteFilter] = useState<'all' | 'hide'>('all');
  const [visibleVariationsLimit, setVisibleVariationsLimit] = useState<number>(20);
  const [editorFrets, setEditorFrets] = useState<number[] | null>(null);

  // Derive Voicings reactively when tuning, instrument, root, suffix or bass changes (pure useMemo, no state/useEffect needed)
  const activeVoicings = useMemo(() => {
    if (!rootName) {
      return [];
    }
    try {
      const chord = buildChord(rootName, suffix, bassName || undefined);
      if (customNotes.length > 0) {
        chord.customNotes = customNotes;
        chord.notes = Array.from(new Set([...chord.notes, ...customNotes]));
      }
      return calculateVoicings(selectedTuning, chord, 12, { violaCebolao: selectedInst.id === 'viola' });
    } catch (err) {
      console.error("Erro ao calcular posições de acordes:", err);
      return [];
    }
  }, [selectedTuning, selectedInst, rootName, suffix, bassName, customNotes]);

  // Apply search filters dynamically to the generated voicings
  const filteredVoicings = useMemo(() => {
    return activeVoicings.filter(voicing => {
      const frettedFrets = voicing.frets.filter(f => f > 0);
      const startFret = frettedFrets.length > 0 ? Math.min(...frettedFrets) : 1;

      if (minFretFilter > 0 && startFret < minFretFilter) return false;
      if (interiorMuteFilter === 'hide' && voicing.hasInteriorMute) return false;

      return true;
    });
  }, [activeVoicings, minFretFilter, interiorMuteFilter]);


  // Aquece o soundfont do instrumento preferido em idle (após os gets iniciais),
  // pra o primeiro clique num acorde na página de cifra não travar baixando ~1-2MB.
  // requestIdleCallback garante que não compete com o load nem com os gets do Orange.
  useEffect(() => {
    const prefId = getPreferredInstrumentId();
    const name = prefId === 'viola' ? 'acoustic_guitar_steel'
               : prefId === 'piano' ? 'acoustic_grand_piano'
               : 'acoustic_guitar_nylon';
    const hasRIC = typeof window.requestIdleCallback === 'function';
    const handle = hasRIC
      ? window.requestIdleCallback(() => preloadSoundfont(name), { timeout: 5000 })
      : window.setTimeout(() => preloadSoundfont(name), 3000);
    return () => {
      if (hasRIC) window.cancelIdleCallback(handle as number);
      else window.clearTimeout(handle as number);
    };
  }, []);

  // Reset visual limit when search parameters change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisibleVariationsLimit(20);
  }, [rootName, suffix, bassName, customNotes, minFretFilter, interiorMuteFilter, selectedTuning]);
  
  // Interactive Neck load state
  const [interactiveLoadedFrets, setInteractiveLoadedFrets] = useState<number[]>([]);
  
  // A aba "Favoritos" agora é a estante de CIFRAS (ver pages/favoritos). O contador no
  // rótulo tem de ser o dela — as posições de acorde abaixo mudaram de casa e passaram a
  // viver na aba Dicionário de Acordes, junto do lugar onde são criadas.
  const cifraFavorites = useCifraFavorites();
  // Uma reconciliação por carregamento, valendo para o app inteiro — e não só para quem
  // abre /favoritos.
  useFavoritesBootSync();

  // Posições de acorde favoritadas (persistidas em localStorage)
  const [favorites, setFavorites] = useState<FavoriteVoicing[]>(() => {
    const stored = localStorage.getItem('viola_libre_favs');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error("Erro ao carregar favoritos:", e);
      }
    }
    return [];
  });
  const [showAboutModal, setShowAboutModal] = useState<boolean>(false);
  
  // Custom Song Chord Sheet (Cifra) State
  const [cifraVoicings, setCifraVoicings] = useState<FavoriteVoicing[]>(() => {
    const stored = localStorage.getItem('viola_libre_cifra');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error("Erro ao carregar cifra:", e);
      }
    }
    return [];
  });
  const [showCifraWindow, setShowCifraWindow] = useState<boolean>(false);

  // Editor Login State
  const [showEditorLogin, setShowEditorLogin] = useState<boolean>(false);
  const [editorSession, setEditorSession] = useState<EditorSession | null>(() => getStoredEditorSession());

  // Tab switcher — aba derivada da URL, com memória do ponto em que o usuário
  // parou em cada aba (goToTab volta pra lá em vez da raiz).
  const { pathname, search } = useLocation();
  const { activeTab, goToTab } = useTabNavigation();
  const navigate = useNavigate();

  // A janela minimizada (ver `services/janelaMinimizada`), lida no corpo do componente pelo
  // mesmo motivo do `temPassoAnterior` acima: ele re-renderiza a cada navegação, então o
  // valor acompanha sem precisar de um espelho em estado que possa ficar velho — e um
  // espelho velho aqui é o botão da barra de tarefas prometendo voltar pra lugar nenhum.
  //
  // Só na área de trabalho, e não só por economia de leitura: uma janela minimizada existe
  // ENQUANTO se vê o desktop. Com qualquer aba aberta, não há janela minimizada nenhuma.
  const rotaMinimizada = activeTab === 'desktop' ? lerJanelaMinimizada() : null;

  // E o registro some junto. Se a pessoa abriu uma aba pela barra de tarefas ou por um
  // ícone do desktop, a janela voltou por outro caminho; deixar a rota guardada a faria
  // reaparecer como "Restaurar janela" na próxima visita ao desktop.
  useEffect(() => {
    if (activeTab !== 'desktop') limparJanelaMinimizada();
  }, [activeTab]);

  // ── Animação da janela ────────────────────────────────────────────────────────────
  // Uma mola só, `p` de 0 a 1, onde 1 é a janela no lugar. O que muda é o destino:
  // - minimizar e restaurar levam a janela até o botão da barra de tarefas e de volta,
  //   o gesto do XP que diz ONDE ela foi parar (sem ele, minimizar parece fechar);
  // - fechar só encolhe um pouco e some no lugar, porque ela não vai para lugar nenhum.
  // A navegação acontece quando a mola chega: a janela some, e só então a rota muda.
  // Modo desempenho e "reduzir movimento" pulam direto para o fim (useSpringValue).
  const janelaRef = useRef<HTMLDivElement>(null);
  const botaoBarraRef = useRef<HTMLButtonElement>(null);
  type Destino = { tipo: 'fechar' } | { tipo: 'barra'; dx: number; dy: number; sx: number; sy: number };
  const destinoJanela = useRef<Destino>({ tipo: 'fechar' });
  const animandoJanela = useRef(false);
  const janelaMola = useSpringValue((bruto) => {
    const el = janelaRef.current;
    if (!el) return;
    const p = Math.min(Math.max(bruto, 0), 1);
    if (p >= 1) {
      el.style.transform = '';
      el.style.opacity = '';
      el.style.transformOrigin = '';
      el.style.pointerEvents = '';
      return;
    }
    const q = 1 - p;
    const d = destinoJanela.current;
    el.style.pointerEvents = 'none';
    if (d.tipo === 'fechar') {
      el.style.transformOrigin = 'center top';
      el.style.transform = `scale(${0.92 + 0.08 * p})`;
      el.style.opacity = String(p);
    } else {
      // Canto superior esquerdo da janela até o do botão, e o tamanho até o dele.
      el.style.transformOrigin = '0 0';
      el.style.transform = `translate(${d.dx * q}px, ${d.dy * q}px) scale(${1 - (1 - d.sx) * q}, ${1 - (1 - d.sy) * q})`;
      // Some no fim do trajeto, não no começo: o olho precisa ver para onde ela vai.
      el.style.opacity = String(Math.min(1, p * 2.5 + 0.1));
    }
  }, 1);

  /** Destino "barra de tarefas", se o botão existir na tela (no celular não existe). */
  const destinoNaBarra = (): Destino => {
    const j = janelaRef.current?.getBoundingClientRect();
    const b = botaoBarraRef.current?.getBoundingClientRect();
    if (!j || !b || b.width === 0 || j.width === 0) return { tipo: 'fechar' };
    return { tipo: 'barra', dx: b.left - j.left, dy: b.top - j.top, sx: b.width / j.width, sy: b.height / j.height };
  };

  const sairComAnimacao = (destino: Destino, depois: () => void) => {
    if (animandoJanela.current) return;
    animandoJanela.current = true;
    destinoJanela.current = destino;
    janelaMola.ir(0, () => {
      animandoJanela.current = false;
      depois();
    });
  };

  /** `_` — guarda onde a pessoa estava e mostra a área de trabalho. */
  const minimizarParaDesktop = React.useCallback(() => {
    minimizarJanela(pathname + search);
    navigate('/');
  }, [pathname, search, navigate]);

  /** `✕` — fecha de verdade: volta ao início e descarta o que estava aberto. */
  const fecharJanela = React.useCallback(() => {
    limparJanelaMinimizada();
    navigate('/');
  }, [navigate]);

  // Restaurar marca a origem e navega; a janela nasce no botão e cresce até o lugar dela
  // no layout effect abaixo, antes da primeira pintura.
  const restaurarDaBarra = useRef(false);
  const restaurarJanela = React.useCallback((rota: string) => {
    limparJanelaMinimizada();
    restaurarDaBarra.current = true;
    navigate(rota);
  }, [navigate]);
  React.useLayoutEffect(() => {
    if (!restaurarDaBarra.current || activeTab === 'desktop') return;
    restaurarDaBarra.current = false;
    destinoJanela.current = destinoNaBarra();
    janelaMola.definir(0);
    janelaMola.ir(1);
    // destinoNaBarra lê só refs; a dependência real é a troca de aba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, janelaMola]);

  // ☆ dá um pulo ao ser clicado. A chave nova remonta o ícone e reinicia a animação CSS,
  // que o modo desempenho desliga junto com as outras.
  const [pulosEstrela, setPulosEstrela] = useState(0);

  // Qual seção está lá dentro, para o botão da barra de tarefas dizer o que vai restaurar.
  const secaoMinimizada = rotaMinimizada
    ? t(`abas.${tabFromPathname(rotaMinimizada.split('?')[0])}`)
    : null;

  // A seta da app bar do celular é a ÚNICA afordância de voltar naquela largura — a barra
  // de título da cifra e da lista escondem a delas justamente para não haver duas setas
  // com destinos diferentes na mesma tela. Então é esta que precisa desfazer o passo
  // anterior de verdade: quem veio de /cifras?letra=E tem que voltar para a letra E, na
  // mesma posição, e não para o menu. `history.state.idx` é o índice da entrada na pilha
  // do React Router; zero significa primeira da aba (link direto), e aí não há passo a
  // desfazer — o menu é o destino honesto. Lido no corpo do componente de propósito: ele
  // re-renderiza a cada navegação, então o valor acompanha.
  const temPassoAnterior = (window.history.state?.idx ?? 0) > 0;
  const rotuloVoltar = temPassoAnterior ? t('comum.voltar') : t('comum.voltarAoMenu');
  const isTimingRoute = /\/cifras\/[^/]+\/[^/]+\/timing$/.test(pathname);
  const vidro = useTelefoneDeVidro();
  // O explorador e a página do artista. As outras telas ainda têm o miolo claro do XP, e sobre
  // o papel de parede o texto preto delas sumiria.
  const telaDeVidro = vidro && /^\/cifras(\/(?!(gerar|mashup)\/?$)[^/]+)?\/?$/.test(pathname);
  // A cifra é uma folha de papel clara sobre o papel de parede. Ali ele fica parado: nuvem andando
  // ao lado da letra distrai quem toca e pesa durante a rolagem automática.
  const telaDaCifra = vidro && /^\/cifras\/(?!(gerar|mashup)\/)[^/]+\/.+/.test(pathname) && !/\/(timing|grafo)\/?$/.test(pathname);
  // Mashup e afinador: painéis claros soltos sobre o papel de parede, como a cifra.
  const telaDePaineis = vidro && (pathname.startsWith('/cifras/mashup') || activeTab === 'afinador');
  const semMoldura = telaDeVidro || telaDaCifra || telaDePaineis;
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-pele', vidro);
  }, [vidro]);
  useHoraDoCordel();

  // Metadados de busca das seções fixas. A subárvore de cifras responde pelos seus
  // (o título depende da música), então aqui ela recebe `null` para não sobrescrever.
  useSeo(activeTab === 'cifras' ? null : tabSeo(tSeo, activeTab));
  // A caixa de busca do Google e a identidade do site pertencem à home, e só a ela:
  // repetir em toda rota não acrescenta nada e polui o head.
  useJsonLd(activeTab === 'desktop' ? websiteJsonLd : null);

  // Taskbar collapse state
  const [isTaskbarCollapsed, setIsTaskbarCollapsed] = useState(false);

  // Popup "em construção" — abas/rotas que ainda não estão prontas
  const [wipPopup, setWipPopup] = useState<string | null>(null);
  // Abre ao ENTRAR numa rota em construção. Ajustado durante o render, comparando com a
  // última rota vista, em vez de num efeito: o efeito pintava a tela sem o aviso e logo
  // renderizava de novo para mostrá-lo. Fechar o aviso não o reabre, porque a rota vista
  // continua a mesma; só uma navegação para outra rota em construção o traz de volta.
  const wipDaRota = activeTab === 'ear' ? 'ear'
    : activeTab === 'train' ? 'train'
    : activeTab === 'minhascifras' ? 'minhascifras'
    : isTimingRoute ? 'timing'
    : null;
  const [wipVisto, setWipVisto] = useState<string | null>(null);
  if (wipDaRota !== wipVisto) {
    setWipVisto(wipDaRota);
    if (wipDaRota) setWipPopup(wipDaRota);
  }

  // Os dois diálogos do App vivem como JSX condicional, não como componentes, então os
  // hooks ficam aqui e são ligados/desligados pelo `active`. As funções de fechar
  // precisam ser estáveis (useCallback): recriadas a cada render, refariam o efeito do
  // diálogo — e com ele o foco inicial — sem parar.
  const fecharSobre = React.useCallback(() => setShowAboutModal(false), []);
  // `setWipPopup` no array, e `[]` no de cima: com o componente maior, o React Compiler
  // deixou de inferir sozinho que este setter é estável e passou a reprovar a lista vazia
  // ("Existing memoization could not be preserved"). Setter de useState nunca muda de
  // identidade, então declarar a dependência não altera nada em runtime.
  const fecharWip = React.useCallback(() => setWipPopup(null), [setWipPopup]);
  const { ref: sobreRef, props: sobreProps } = useDialog({ onClose: fecharSobre, titleId: 'titulo-sobre', active: showAboutModal });
  const { ref: wipRef, props: wipProps } = useDialog({ onClose: fecharWip, titleId: 'titulo-wip', active: Boolean(wipPopup) });

  // Layout states for hybrid window / docked visualizer
  const [isEditorOpen, setIsEditorOpen] = useState(true);
  const [isDocked, setIsDocked] = useState(true); // Docked by default
  const [isMinimized, setIsMinimized] = useState(false); // Default to docked/expanded (colada) as requested!
  const [editorHeight, setEditorHeight] = useState(380); // Altura do painel do sequenciador (sincronizado com o painel)

  // Sync: when editor is docked+open+expanded, hide taskbar to free space
  // Sync: when editor is docked+open+minimized, restore taskbar
  const prevDockedExpandedRef = React.useRef(false);
  useEffect(() => {
    if (!isDocked || !isEditorOpen || activeTab !== 'ear') {
      // Not in ear tab or not docked — restore taskbar if we had hidden it
      if (prevDockedExpandedRef.current) {
        setIsTaskbarCollapsed(false);
        prevDockedExpandedRef.current = false;
      }
      return;
    }
    const isExpanded = !isMinimized;
    if (isExpanded && !prevDockedExpandedRef.current) {
      // Editor just expanded — hide taskbar
      setIsTaskbarCollapsed(true);
      prevDockedExpandedRef.current = true;
    } else if (!isExpanded && prevDockedExpandedRef.current) {
      // Editor just minimized — show taskbar
      setIsTaskbarCollapsed(false);
      prevDockedExpandedRef.current = false;
    }
  }, [isMinimized, isDocked, isEditorOpen, activeTab]);

  // Timing editor wants maximum vertical space for the timeline — hide the taskbar on entry,
  // restore it on exit (user can still toggle it back manually via the collapse tab).
  const prevTimingRouteRef = React.useRef(false);
  useEffect(() => {
    if (isTimingRoute && !prevTimingRouteRef.current) {
      setIsTaskbarCollapsed(true);
    } else if (!isTimingRoute && prevTimingRouteRef.current) {
      setIsTaskbarCollapsed(false);
    }
    prevTimingRouteRef.current = isTimingRoute;
  }, [isTimingRoute]);

  // A rolagem automática da cifra pede a mesma coisa que o editor de timing: altura. Mesma
  // forma do efeito acima — recolhe ao ligar, devolve ao desligar.
  const immersive = useImmersiveStore(s => s.immersive);
  const prevImmersiveRef = React.useRef(false);
  useEffect(() => {
    if (immersive && !prevImmersiveRef.current) {
      setIsTaskbarCollapsed(true);
    } else if (!immersive && prevImmersiveRef.current) {
      setIsTaskbarCollapsed(false);
    }
    prevImmersiveRef.current = immersive;
  }, [immersive]);

  // Reverse sync: if taskbar is manually shown while editor is docked+expanded, minimize editor
  const prevTaskbarCollapsedRef = React.useRef(false);
  useEffect(() => {
    const wasCollapsed = prevTaskbarCollapsedRef.current;
    prevTaskbarCollapsedRef.current = isTaskbarCollapsed;
    // Only react when taskbar goes from collapsed → expanded (user opened it)
    if (wasCollapsed && !isTaskbarCollapsed && isDocked && isEditorOpen && !isMinimized && activeTab === 'ear') {
      setIsMinimized(true);
    }
  }, [isTaskbarCollapsed, isDocked, isEditorOpen, isMinimized, activeTab]);

  // Taskbar Clock State
  const [time, setTime] = useState<string>("");

  // Update Clock in taskbar
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);



  const handleInstrumentChange = (inst: Instrument) => {
    setSelectedInst(inst);
    // Automatically select the default tuning for this instrument
    const defaultTuning = inst.tunings.find(t => t.id === inst.defaultTuningId) || inst.tunings[0];
    setSelectedTuning(defaultTuning);
  };

  const handleTuningChange = (tuning: Tuning) => {
    setSelectedTuning(tuning);
  };

  const handleCustomTuningChange = (newStrings: number[]) => {
    // Create a temporary custom tuning
    const customTuning: Tuning = {
      id: `custom-${Date.now()}`,
      name: `Personalizada (${newStrings.length} cordas)`,
      strings: newStrings
    };
    setSelectedTuning(customTuning);
  };

  const handleChordChange = (newRoot: string, newSuffix: string, newBass: string = "", newCustomNotes: number[] = []) => {
    setRootName(newRoot);
    setSuffix(newSuffix);
    setBassName(newBass);
    setCustomNotes(newCustomNotes);
  };

  // Toggle voicing in favorites
  const toggleFavorite = (voicing: Voicing) => {
    const customNotesNames = customNotes.map(n => useFlats ? NOTE_NAMES_FLAT[n] : NOTE_NAMES_SHARP[n]).join(',');
    const chordDisplayName = `${rootName}${suffix}${bassName ? `/${bassName}` : ''}${customNotes.length > 0 ? ` + [${customNotesNames}]` : ''}`;
    const id = `${selectedInst.id}-${selectedTuning.id}-${chordDisplayName}-${voicing.frets.join(',')}`;
    const exists = favorites.some(fav => fav.id === id);

    let updated: FavoriteVoicing[];
    if (exists) {
      updated = favorites.filter(fav => fav.id !== id);
    } else {
      updated = [
        ...favorites,
        {
          id,
          chordName: chordDisplayName,
          instrumentName: selectedInst.name,
          tuningName: selectedTuning.name,
          frets: voicing.frets,
          notes: voicing.notes,
          score: voicing.score
        }
      ];
    }
    setFavorites(updated);
    localStorage.setItem('viola_libre_favs', JSON.stringify(updated));
  };

  const isVoicingFavorited = (voicing: Voicing) => {
    const customNotesNames = customNotes.map(n => useFlats ? NOTE_NAMES_FLAT[n] : NOTE_NAMES_SHARP[n]).join(',');
    const chordDisplayName = `${rootName}${suffix}${bassName ? `/${bassName}` : ''}${customNotes.length > 0 ? ` + [${customNotesNames}]` : ''}`;
    const id = `${selectedInst.id}-${selectedTuning.id}-${chordDisplayName}-${voicing.frets.join(',')}`;
    return favorites.some(fav => fav.id === id);
  };

  const toggleCifraVoicing = (voicing: Voicing) => {
    const customNotesNames = customNotes.map(n => useFlats ? NOTE_NAMES_FLAT[n] : NOTE_NAMES_SHARP[n]).join(',');
    const chordDisplayName = `${rootName}${suffix}${bassName ? `/${bassName}` : ''}${customNotes.length > 0 ? ` + [${customNotesNames}]` : ''}`;
    const id = `${selectedInst.id}-${selectedTuning.id}-${chordDisplayName}-${voicing.frets.join(',')}`;
    const exists = cifraVoicings.some(c => c.id === id);

    let updated: FavoriteVoicing[];
    if (exists) {
      updated = cifraVoicings.filter(c => c.id !== id);
    } else {
      updated = [
        ...cifraVoicings,
        {
          id,
          chordName: chordDisplayName,
          instrumentName: selectedInst.name,
          tuningName: selectedTuning.name,
          frets: voicing.frets,
          notes: voicing.notes,
          score: voicing.score
        }
      ];
    }
    setCifraVoicings(updated);
    localStorage.setItem('viola_libre_cifra', JSON.stringify(updated));
  };

  const isVoicingInCifra = (voicing: Voicing) => {
    const customNotesNames = customNotes.map(n => useFlats ? NOTE_NAMES_FLAT[n] : NOTE_NAMES_SHARP[n]).join(',');
    const chordDisplayName = `${rootName}${suffix}${bassName ? `/${bassName}` : ''}${customNotes.length > 0 ? ` + [${customNotesNames}]` : ''}`;
    const id = `${selectedInst.id}-${selectedTuning.id}-${chordDisplayName}-${voicing.frets.join(',')}`;
    return cifraVoicings.some(c => c.id === id);
  };

  // Load a favorited voicing configuration back to the active finder and interactive neck
  const loadFavorite = (fav: FavoriteVoicing) => {
    // 1. Restore instrument
    const inst = PRESET_INSTRUMENTS.find(i => i.name === fav.instrumentName);
    if (inst) {
      setSelectedInst(inst);
    }

    // 2. Restore tuning
    // If it's a custom tuning, create one, otherwise find standard preset
    if (fav.tuningName.startsWith('Personalizada')) {
      const tuning = inst?.tunings.find(t => t.name === fav.tuningName);
      if (tuning) setSelectedTuning(tuning);
    } else {
      const tuning = inst?.tunings.find(t => t.name === fav.tuningName);
      if (tuning) {
        setSelectedTuning(tuning);
      }
    }

    // 3. Load frets to interactive board
    setInteractiveLoadedFrets([...fav.frets]);

    // 4. Try parsing chordName to set root, suffix, bass and customNotes
    let parsedRoot: string;
    let parsedSuffix: string;
    let parsedBass = "";
    let parsedCustomNotes: number[] = [];
    
    let baseChordName = fav.chordName;
    if (baseChordName.includes(" + [")) {
      const parts = baseChordName.split(" + [");
      baseChordName = parts[0];
      const customStr = parts[1].replace("]", "");
      if (customStr) {
        parsedCustomNotes = customStr.split(",").map(name => {
          try {
            return noteNameToPitchClass(name);
          } catch {
            return -1;
          }
        }).filter(n => n !== -1);
      }
    }

    if (baseChordName.includes("/")) {
      const parts = baseChordName.split("/");
      baseChordName = parts[0];
      parsedBass = parts[1];
    }
    
    if (baseChordName.startsWith("C#") || baseChordName.startsWith("D#") || baseChordName.startsWith("F#") || baseChordName.startsWith("G#") || baseChordName.startsWith("A#") ||
        baseChordName.startsWith("Db") || baseChordName.startsWith("Eb") || baseChordName.startsWith("Gb") || baseChordName.startsWith("Ab") || baseChordName.startsWith("Bb")) {
      parsedRoot = baseChordName.slice(0, 2);
      parsedSuffix = baseChordName.slice(2);
    } else {
      parsedRoot = baseChordName.slice(0, 1);
      parsedSuffix = baseChordName.slice(1);
    }

    setRootName(parsedRoot);
    setSuffix(parsedSuffix);
    setBassName(parsedBass);
    setCustomNotes(parsedCustomNotes);
  };

  const clearFavorites = () => {
    setFavorites([]);
    localStorage.removeItem('viola_libre_favs');
  };

  const useFlats = shouldUseFlats(rootName);

  const customNotesNames = customNotes.map(n => useFlats ? NOTE_NAMES_FLAT[n] : NOTE_NAMES_SHARP[n]).join(',');
  const chordDisplayName = `${rootName}${suffix}${bassName ? `/${bassName}` : ''}${customNotes.length > 0 ? ` + [${customNotesNames}]` : ''}`;

  // Editor curation: which voicing (if any) has been ranked by editors as the global
  // default for this chord on this instrument+tuning. Dictionary curation has no song
  // context, so it always uses the global (song_slug = null) scope.
  const dictionaryChordId = rootName ? buildChordId(selectedInst.id, selectedTuning.id, chordDisplayName) : null;
  // As curadorias guardam de qual acorde são. Sem isso, as do acorde anterior ficavam na tela
  // durante o fetch e podiam acender um selo "curado" falso num card do acorde novo, se um
  // frets_array coincidisse. Antes isso se evitava limpando o estado no começo do efeito, o
  // que custava um render; comparar o id descarta as antigas já no primeiro render.
  const [rankingsCarregados, setRankingsCarregados] = useState<{ id: string; entries: ChordRankEntry[] } | null>(null);
  const chordRankings = useMemo(
    () => (rankingsCarregados && rankingsCarregados.id === dictionaryChordId ? rankingsCarregados.entries : []),
    [rankingsCarregados, dictionaryChordId],
  );

  useEffect(() => {
    if (!dictionaryChordId) return;
    let cancelled = false;
    getChordRankings(dictionaryChordId)
      .then(entries => { if (!cancelled) setRankingsCarregados({ id: dictionaryChordId, entries }); })
      .catch(() => { if (!cancelled) setRankingsCarregados({ id: dictionaryChordId, entries: [] }); });
    return () => { cancelled = true; };
  }, [dictionaryChordId]);

  const curatedVoicings = useMemo(() => pickCuratedVoicings(chordRankings), [chordRankings]);

  const orderedVoicings = useMemo(() => {
    // As curadorias vêm do servidor por efeito assíncrono, então ao trocar de
    // instrumento elas continuam sendo as do ANTERIOR até a nova resposta chegar.
    // Uma forma de 6 cordas não é uma forma num braço de 5 — descartar é a leitura
    // correta, e é o que evitava a tela branca ao sair do violão para a viola.
    const numStrings = selectedTuning.strings.length;
    return applyCurationOrder(
      filteredVoicings,
      curatedVoicings.map(c => c.fretsArray).filter(f => f.length === numStrings),
      (fretsArray) => buildVoicingFromFrets(fretsArray, selectedTuning, false)
    );
  }, [filteredVoicings, curatedVoicings, selectedTuning]);

  const [curatingKey, setCuratingKey] = useState<string | null>(null);

  const handleCurateChord = async (voicing: Voicing) => {
    if (!editorSession || !dictionaryChordId) return;
    const key = voicing.frets.join(',');
    setCuratingKey(key);
    try {
      await rankChord(dictionaryChordId, voicing.frets);
      const entries = await getChordRankings(dictionaryChordId, { forceRefresh: true });
      setRankingsCarregados({ id: dictionaryChordId, entries });
    } catch (err) {
      console.error('Falha ao curar acorde:', err);
    } finally {
      setCuratingKey(null);
    }
  };

  // Lets the curator explicitly order the shortlist of curated variations (instead of
  // it silently following recency). Swaps two neighbors and re-stamps the WHOLE curated
  // list with a fresh descending score ladder, so the new order is unambiguous — a
  // partial/relative score nudge could be masked by another editor's higher score_boost.
  const handleReorderCurated = async (fretsArray: number[], direction: -1 | 1) => {
    if (!editorSession || !dictionaryChordId) return;
    const idx = curatedVoicings.findIndex(c => c.fretsArray.join(',') === fretsArray.join(','));
    const otherIdx = idx + direction;
    if (idx === -1 || otherIdx < 0 || otherIdx >= curatedVoicings.length) return;
    const reordered = [...curatedVoicings];
    [reordered[idx], reordered[otherIdx]] = [reordered[otherIdx], reordered[idx]];
    const key = fretsArray.join(',');
    setCuratingKey(key);
    try {
      await Promise.all(
        reordered.map((c, i) => rankChord(dictionaryChordId, c.fretsArray, { scoreBoost: reordered.length - i }))
      );
      const entries = await getChordRankings(dictionaryChordId, { forceRefresh: true });
      setRankingsCarregados({ id: dictionaryChordId, entries });
    } catch (err) {
      console.error('Falha ao reordenar curadoria:', err);
    } finally {
      setCuratingKey(null);
    }
  };

  // Calcula o paddingBottom dinâmico da página com base no estado atual do sequenciador fixo.
  // Isso garante que o scroll da página sempre alcance o conteúdo abaixo do painel.
  // Só se aplica na aba 'ear' (onde o painel docked do EarTranscription existe de verdade) — sem
  // esse gate, toda outra aba (incl. a rota de timing) herdava até ~388px de padding-bottom
  // órfão reservado pro painel de outra aba, sobrando como espaço vazio (teal) no fim da tela.
  const taskbarH = isTaskbarCollapsed ? 0 : 40;
  const sequencerPad = activeTab === 'ear' && isEditorOpen && isDocked
    ? (isMinimized ? 35 + taskbarH + 8 : editorHeight + taskbarH + 8)
    : vidro ? 0 // sem barra de tarefas no telefone, a folga era só uma faixa vazia
    : 48; // padding padrão quando flutuante, fechado, ou fora da aba 'ear'

  return (
    // `overflow-x-clip`, e não `hidden`: o `hidden` transforma a raiz num container de rolagem
    // que nunca rola, e todo `position: sticky` das páginas passava a se prender a ela, ou
    // seja, a nada (o player do mashup subia junto com a cifra). O `clip` corta igual sem
    // criar o container. O `hidden` fica de reserva para navegador sem `clip`.
    <div
      className="min-h-screen flex flex-col justify-between overflow-x-hidden supports-[overflow:clip]:overflow-x-clip font-sans select-none relative"
      style={{ paddingBottom: sequencerPad }}
    >
      {/* Título da página para leitor de tela e para o buscador: visualmente oculto,
          mas é o <h1> de verdade da rota.

          Precisa variar por aba. Um h1 fixo dizendo "Viola Libre — Cifras, Acordes e
          Teoria Musical" fazia toda página se anunciar como a home, tanto para quem
          navega por cabeçalhos quanto para o Google.

          Fora na subárvore de cifras: lá o h1 é o nome do artista ou da música, e quem
          o renderiza é a própria página — dois h1 competindo seria pior que nenhum. */}
      {activeTab !== 'cifras' && (
        <>
          <h1 className="sr-only">{t(`seo.${activeTab}.title`)}</h1>
          <p className="sr-only">{t(`seo.${activeTab}.description`)}</p>
        </>
      )}

      {/* Primeiro item do Tab em qualquer página: pula a faixa de abas e a barra de
          tarefas e vai direto ao conteúdo. Sem ele, chegar na cifra por teclado custa
          percorrer toda a navegação — em toda página, toda vez. */}
      <a href="#conteudo" className="skip-link">{t('app.pularConteudo')}</a>
      {/* Acima de tudo, inclusive da área de trabalho: durante o backup diário nada que
          dependa da API funciona, e descobrir isso por uma cifra em branco é pior do que
          ler uma linha dizendo o que está acontecendo. Não renderiza nada fora da janela. */}
      <AvisoDeManutencao />
      {/* Com uma aba aberta, a janela flutua sobre a própria área de trabalho desfocada.
          Fora na rota de timing, que ocupa a viewport inteira e não deixa nada à mostra. */}
      {activeTab !== 'desktop' && !isTimingRoute && <DesktopBackdrop nitido={semMoldura} parado={telaDaCifra || telaDePaineis} />}

      {/* --- DESKTOP WINDOW CONTAINER --- */}
      {/* Timing route wants the editor to fill the full viewport (width included) — the
          max-w-7xl cap + outer padding is the "windowed desktop" look every other tab keeps,
          but it left the timing editor centered in a box with teal desktop bleeding through on
          the sides on wide screens.

          No telefone a janela está *maximizada*: encosta nas laterais. Os 16px de teal ali não
          construíam desktop nenhum — nessa largura leem como margem — e custavam 8% da largura
          de leitura, que é o recurso escasso.

          A faixa de cima também caiu: ela existia porque a janela "se pendurava" nela, e com a
          app bar no lugar da barra de título não há mais janela pendurada — há um app, e app
          encosta no topo. */}
      {/* A área de trabalho não é uma janela: ela sangra até a borda, senão o papel de
          parede vira um retângulo centralizado com teal em volta. */}
      <div className={`flex-1 flex flex-col items-center justify-start z-10 w-full mx-auto ${
        isTimingRoute || activeTab === 'desktop' ? '' : 'md:p-6 max-w-7xl'
      }`}>
        
        {/* Na raiz não há janela aberta: vê-se a área de trabalho (desktop no XP, menu de
            apps no celular). Toda outra rota abre a janela do app por cima dela.

            O <main> precisa existir nos dois caminhos. Ele nasceu só dentro da janela, e
            com isso a home — a página mais visitada — era a única sem landmark de
            conteúdo e sem alvo para o "pular para o conteúdo". */}
        {activeTab === 'desktop' ? (
          <main id="conteudo" className="w-full">
            <Desktop />
          </main>
        ) : (

        /* Main Application Window */
        /* Maximizada no telefone: sem canto arredondado e sem borda lateral, porque o
           arredondado é afordância de janela *restaurada*. Do `md` para cima ela volta a
           flutuar sobre o desktop, com moldura nos quatro lados. */
        <div ref={janelaRef} data-vidro={telaDeVidro || undefined} className={`w-full ${semMoldura ? '' : `bg-[#ece9d8] ${vidro ? 'min-h-dvh' : 'border-t-[3px]'} shadow-2xl`} border-x-0 border-b-0 md:border-[3px] border-[#0058e6] md:rounded-t-lg flex flex-col ${isTimingRoute ? 'flex-1 min-h-0' : ''}`}>

          {/* App bar do celular, no lugar da barra de título.
              Minimizar e fechar são afordâncias de *janela*: num telefone não existe o gesto
              nem o conceito, e o app ocupa a tela toda. Sobra o que faz sentido ali — voltar
              pro menu, saber onde se está, e os dois atalhos que já eram úteis.
              O ⓘ herda o que o ✕ fazia (abrir o Sobre), que era o único caminho pro modal. */}
          <div className={`md:hidden ${telaDaCifra ? 'text-[var(--vs)]' : 'text-white'} px-1.5 flex items-center gap-1 select-none ${vidro ? `${telaDaCifra ? '' : semMoldura ? 'bg-[var(--vb2)]' : 'bg-[var(--vb)]'} py-1 [&>button]:w-11 [&>button]:h-11 [&>button]:rounded-xl` : 'winxp-gradient-blue py-1.5 border-b-2 border-[#002fa7]'}`}>
            <button
              onClick={() => (temPassoAnterior ? navigate(-1) : goToTab('desktop'))}
              className="w-8 h-8 shrink-0 rounded flex items-center justify-center hover:bg-white/20 active:bg-white/30 focus:outline-none cursor-pointer"
              aria-label={rotuloVoltar}
              title={rotuloVoltar}
            >
              <ArrowLeft size={18} strokeWidth={2.5} />
            </button>
            <span className={`flex-1 min-w-0 truncate font-bold ${vidro ? 'text-base' : 'text-sm tracking-wide font-mono'}`}>
              {t(pathname.startsWith('/cifras/mashup') ? 'desktop.mashups' : telaDaCifra ? 'abasCurtas.cifras' : `abas.${activeTab}`)}
            </span>
            {vidro && (
              <button type="button" onClick={() => goToTab('desktop')} className="shrink-0 flex items-center justify-center active:bg-white/30 cursor-pointer" aria-label={t('app.telaInicial')}>
                <House size={20} aria-hidden />
              </button>
            )}
            <button
              onClick={() => goToTab('favorites')}
              className={`w-8 h-8 shrink-0 rounded flex items-center justify-center focus:outline-none cursor-pointer ${activeTab === 'favorites' ? 'bg-[#ff7f27]' : 'hover:bg-white/20 active:bg-white/30'}`}
              aria-label={t('app.abrirFavoritos')}
              title={t('app.abrirFavoritos')}
            >
              <StarIcon className="w-4 h-4" fill={activeTab === 'favorites' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" />
            </button>
            <button
              onClick={() => setShowAboutModal(true)}
              className="w-8 h-8 shrink-0 rounded flex items-center justify-center hover:bg-white/20 active:bg-white/30 focus:outline-none cursor-pointer"
              aria-label={t('app.sobreViolaLibre')}
              title={t('app.sobre')}
            >
              <IconInfo className="w-4 h-4" />
            </button>
          </div>

          {/* Main Title Bar — só do `md` pra cima, onde a janela é mesmo uma janela. */}
          <div className="hidden md:flex winxp-gradient-blue text-white px-3 py-1.5 justify-between items-center md:rounded-t-md border-b-2 border-[#002fa7] select-none">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-xs sm:text-sm tracking-wide font-mono truncate">
                {t('app.tituloJanela')}
              </span>
            </div>
            
            {/* Windows Window Buttons */}
            <div className="flex gap-1">
              {/* O Sobre perdeu o ✕ como porta e ganhou a sua própria, igual à da app bar
                  do celular. Sem isto ele ficaria sem nenhum caminho no desktop. */}
              <button
                onClick={() => setShowAboutModal(true)}
                className="w-[21px] h-[21px] rounded bg-[#0058e6] border border-white flex items-center justify-center focus:outline-none cursor-pointer hover:bg-[#3a8bfb]"
                aria-label={t('app.sobreViolaLibre')}
                title={t('app.sobre')}
              >
                <IconInfo className="w-3 h-3" />
              </button>
              {/* Minimizar GUARDA a janela: a rota exata volta pelo botão "Restaurar
                  janela" na barra de tarefas. É o que o separa do ✕ ao lado. */}
              <button
                onClick={() => sairComAnimacao(destinoNaBarra(), minimizarParaDesktop)}
                className="group w-[21px] h-[21px] rounded bg-[#0058e6] border border-white flex items-center justify-center font-bold text-xs hover:bg-[#3a8bfb] focus:outline-none cursor-pointer overflow-hidden"
                aria-label={t('app.minimizarAria', { secao: t(`abas.${activeTab}`) })}
                title={t('app.minimizarDica')}
              >
              {/* O traço desce e sai por baixo, e volta por cima: é para lá (a barra de
                  tarefas) que a janela vai. */}
              <span aria-hidden="true" className="inline-block group-hover:animate-[vl-descer_520ms_ease-in-out]">_</span>
              </button>
              <button 
                onClick={() => { setPulosEstrela(n => n + 1); goToTab('favorites'); }}
                className={`group w-[21px] h-[21px] rounded border flex items-center justify-center font-bold text-xs focus:outline-none cursor-pointer ${activeTab === 'favorites' ? 'bg-[#ff7f27] border-white text-white' : 'bg-[#0058e6] border-white hover:bg-[#3a8bfb]'}`}
                title={t('app.abrirFavoritos')}
              >
                <StarIcon key={pulosEstrela} className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-[-12deg] group-hover:scale-110 ${pulosEstrela > 0 ? 'animate-[vl-pulo_380ms_ease-out]' : ''}`} fill={activeTab === 'favorites' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" />
              </button>
              {/* Fechar descarta: volta pro início SEM deixar nada para restaurar. Quem
                  clica num ✕ está pedindo pra sair de onde está, não pra ler um "Sobre". */}
              <button
                onClick={() => sairComAnimacao({ tipo: 'fechar' }, fecharJanela)}
                className="group w-[21px] h-[21px] rounded bg-[#cc3300] border border-white flex items-center justify-center font-bold text-xs hover:bg-red-500 focus:outline-none cursor-pointer"
                aria-label={t('app.fecharAria')}
                title={t('app.fecharDica')}
              >
                {/* Gira um quarto de volta ao passar e encolhe ao apertar: descartar, não
                    guardar. A janela, ao fechar, encolhe do mesmo jeito. */}
                <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:rotate-90 group-active:scale-75">✕</span>
              </button>
            </div>
          </div>



          {/* XP Dialog Tabs (under menu bar) */}
          {/* touch-pan-x: no mobile o arraste na barra de abas fica travado no eixo X.
              Sem isso o dedo "puxa" a página junto na diagonal e a barra parece solta.
              overscroll-x-contain: evita o overscroll encadear em voltar-página/bounce. */}
          <nav
            aria-label={t('app.navSecoes')}
            // Nos temas de vidro o telefone navega pela tela inicial (o botão da casa, acima): a
            // faixa não cabia na largura e cortava metade das seções.
            className={`${vidro ? 'hidden' : 'flex'} pl-2 gap-1 bg-[#ece9d8] border-b border-[#d4d0c8] select-none pt-2 z-10 overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain no-scrollbar whitespace-nowrap`}
          >
            <button
              onClick={() => goToTab('cifras')}
              className={`shrink-0 px-2 sm:px-4 py-1.5 font-mono text-[10px] sm:text-xs font-bold rounded-t border-2 border-b-0 cursor-pointer ${
                activeTab === 'cifras'
                  ? 'bg-[#ece9d8] border-white border-t-[#0058e6] border-x-[#808080] translate-y-[2px] z-10 text-black'
                  : 'bg-[#d4d0c8] border-[#ece9d8] border-r-[#808080] border-bottom-[#808080] text-gray-700 hover:bg-white/50'
              }`}
            >
              <span>{t('abas.cifras')}</span>
            </button>
            <button
              onClick={() => goToTab('favorites')}
              className={`shrink-0 px-2 sm:px-4 py-1.5 font-mono text-[10px] sm:text-xs font-bold rounded-t border-2 border-b-0 cursor-pointer ${
                activeTab === 'favorites'
                  ? 'bg-[#ece9d8] border-white border-t-[#0058e6] border-x-[#808080] translate-y-[2px] z-10 text-black'
                  : 'bg-[#d4d0c8] border-[#ece9d8] border-r-[#808080] border-bottom-[#808080] text-gray-700 hover:bg-white/50'
              }`}
            >
              <span className="hidden sm:inline-flex items-center gap-1">
                <StarIcon className="w-3.5 h-3.5 text-[#ff7f27]" fill={activeTab === 'favorites' ? '#ff7f27' : 'none'} stroke="currentColor" strokeWidth="1.5" />
                <span>{t('abas.favorites')} ({cifraFavorites.entries.length})</span>
              </span>
              <span className="inline-flex sm:hidden items-center gap-1">
                <StarIcon className="w-3 h-3 text-[#ff7f27]" fill={activeTab === 'favorites' ? '#ff7f27' : 'none'} stroke="currentColor" strokeWidth="1.5" />
                <span>{t('abasCurtas.favorites')} ({cifraFavorites.entries.length})</span>
              </span>
            </button>
            <button
              onClick={() => goToTab('minhascifras')}
              className={`shrink-0 px-2 sm:px-4 py-1.5 font-mono text-[10px] sm:text-xs font-bold rounded-t border-2 border-b-0 cursor-pointer ${
                activeTab === 'minhascifras'
                  ? 'bg-[#ece9d8] border-white border-t-[#0058e6] border-x-[#808080] translate-y-[2px] z-10 text-black'
                  : 'bg-[#d4d0c8] border-[#ece9d8] border-r-[#808080] border-bottom-[#808080] text-gray-700 hover:bg-white/50'
              }`}
            >
              <span className="hidden sm:inline">{t('abas.minhascifras')}</span>
              <span className="inline sm:hidden">{t('abasCurtas.minhascifras')}</span>
            </button>
            <button
              onClick={() => goToTab('chords')}
              className={`shrink-0 px-2 sm:px-4 py-1.5 font-mono text-[10px] sm:text-xs font-bold rounded-t border-2 border-b-0 cursor-pointer ${
                activeTab === 'chords'
                  ? 'bg-[#ece9d8] border-white border-t-[#0058e6] border-x-[#808080] translate-y-[2px] z-10 text-black' 
                  : 'bg-[#d4d0c8] border-[#ece9d8] border-r-[#808080] border-bottom-[#808080] text-gray-700 hover:bg-white/50'
              }`}
            >
              <span>{t('abas.chords')}</span>
            </button>
            <button 
              onClick={() => goToTab('train')}
              className={`shrink-0 px-2 sm:px-4 py-1.5 font-mono text-[10px] sm:text-xs font-bold rounded-t border-2 border-b-0 cursor-pointer ${
                activeTab === 'train'
                  ? 'bg-[#ece9d8] border-white border-t-[#0058e6] border-x-[#808080] translate-y-[2px] z-10 text-black' 
                  : 'bg-[#d4d0c8] border-[#ece9d8] border-r-[#808080] border-bottom-[#808080] text-gray-700 hover:bg-white/50'
              }`}
            >
              <span className="hidden sm:inline">{t('abas.train')}</span>
              <span className="inline sm:hidden">{t('abasCurtas.train')}</span>
            </button>
            <button 
              onClick={() => goToTab('ear')}
              className={`shrink-0 px-2 sm:px-4 py-1.5 font-mono text-[10px] sm:text-xs font-bold rounded-t border-2 border-b-0 cursor-pointer ${
                activeTab === 'ear'
                  ? 'bg-[#ece9d8] border-white border-t-[#0058e6] border-x-[#808080] translate-y-[2px] z-10 text-black' 
                  : 'bg-[#d4d0c8] border-[#ece9d8] border-r-[#808080] border-bottom-[#808080] text-gray-700 hover:bg-white/50'
              }`}
            >
              <span className="hidden sm:inline">{t('abas.ear')}</span>
              <span className="inline sm:hidden">{t('abasCurtas.ear')}</span>
            </button>
          </nav>

          {/* Alvo do "pular para o conteúdo" e único landmark de conteúdo da página.
              Antes daqui não havia <main> nenhum no projeto, então leitor de tela não
              tinha como saber onde a navegação acaba e a cifra começa. */}
          <main id="conteudo">

          {/* Conditional tab rendering */}
          {activeTab === 'cifras' && (
            <div
              className={`w-full max-w-full flex flex-col p-2 sm:p-4 vidro:p-3 ${telaDaCifra ? 'pele:p-0' : 'pele:p-3'} gap-4 ${isTimingRoute ? 'flex-1 min-h-0' : ''}`}
              style={isTimingRoute ? undefined : { minHeight: '400px' }}
            >
              <CifrasApp />
            </div>
          )}

          {activeTab === 'minhascifras' && (
            <div className="w-full flex flex-col" style={{ minHeight: '600px', height: 'calc(100vh - 160px)' }}>
              <MinhasCifras />
            </div>
          )}

          {/* Conditional tab rendering */}
          {activeTab === 'chords' && (
            <>
              {/* Web App Content Layout */}
              <div className="flex flex-col lg:flex-row p-4 gap-4">
                
                {/* LEFT SIDEBAR: Setup & Chord selectors */}
                <div className="flex flex-col gap-4 w-full lg:w-[320px] shrink-0">
                  
                  {/* Instrument Tuning Panel */}
                  <InstrumentSelector
                    selectedInstrument={selectedInst}
                    selectedTuning={selectedTuning}
                    onInstrumentChange={handleInstrumentChange}
                    onTuningChange={handleTuningChange}
                    onCustomTuningChange={handleCustomTuningChange}
                  />

                  {/* Chord Finder Selection Panel */}
                  <ChordFinder
                    selectedRootName={rootName}
                    selectedSuffix={suffix}
                    selectedBassName={bassName}
                    selectedCustomNotes={customNotes}
                    onChordChange={handleChordChange}
                    resultsCount={filteredVoicings.length}
                  />

                  {/* Advanced Filters Panel */}
                  <div className="bg-[#ece9d8] text-black border-2 border-white border-r-[#808080] border-bottom-[#808080] p-4 flex flex-col gap-3 shadow-md">
                    <div className="bg-gradient-to-r from-[#0058e6] to-[#3a8bfb] text-white px-2 py-1 flex justify-between items-center font-bold text-sm select-none">
                      <span>{t('filtros.titulo')}</span>
                      <span className="font-mono text-xs">XP</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold font-mono text-gray-700 flex justify-between">
                        <span>{t('filtros.casaMinima')}</span>
                        {minFretFilter > 0 && <span className="text-[#cc3300] font-bold">{t('filtros.casaMinimaAtiva', { casa: minFretFilter })}</span>}
                      </label>
                      <select
                        value={minFretFilter}
                        onChange={(e) => setMinFretFilter(Number(e.target.value))}
                        className="w-full text-xs font-mono bg-white border-2 border-r-white border-bottom-white border-[#808080] p-1.5 shadow-inner focus:outline-none cursor-pointer"
                      >
                        <option value={0}>{t('filtros.todasAsCasas')}</option>
                        <option value={1}>{t('filtros.casaOuAcima', { casa: 1 })}</option>
                        <option value={2}>{t('filtros.casaOuAcima', { casa: 2 })}</option>
                        <option value={3}>{t('filtros.casaOuAcima', { casa: 3 })}</option>
                        <option value={4}>{t('filtros.casaOuAcima', { casa: 4 })}</option>
                        <option value={5}>{t('filtros.casaMedia')}</option>
                        <option value={7}>{t('filtros.casaAguda')}</option>
                        <option value={9}>{t('filtros.casaOuAcima', { casa: 9 })}</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold font-mono text-gray-700">{t('filtros.dificuldade')}</label>
                      <select
                        value={interiorMuteFilter}
                        onChange={(e) => setInteriorMuteFilter(e.target.value as 'all' | 'hide')}
                        className="w-full text-xs font-mono bg-white border-2 border-r-white border-bottom-white border-[#808080] p-1.5 shadow-inner focus:outline-none cursor-pointer"
                      >
                        <option value="all">{t('filtros.mostrarTodas')}</option>
                        <option value="hide">{t('filtros.ocultarDificeis')}</option>
                      </select>
                    </div>

                    <div className="text-[10px] font-mono text-gray-600 bg-[#d4d0c8] p-1.5 border border-[#808080] select-none flex items-start gap-1.5">
                      <IconInfo className="w-3.5 h-3.5 text-[#0058e6] shrink-0 mt-0.5" />
                      <span><em>{t('filtros.notaAbafamento')}</em></span>
                    </div>
                  </div>

                </div>

                {/* RIGHT WORKSPACE: Fretboard diagram displays */}
                <div className="flex-1 flex flex-col gap-4">
                  
                  {/* Results Window Box */}
                  <div className="bg-white border-2 border-[#808080] border-r-white border-bottom-white p-4 flex flex-col min-h-[300px]">
                    
                    {/* Window Header */}
                    <div className="flex justify-between items-center border-b border-dashed border-[#808080] pb-2 mb-4 font-mono select-none">
                      <span className="text-xs font-bold text-gray-600">
                        {t('resultados.cabecalho', { instrumento: selectedInst.name, afinacao: selectedTuning.name })}
                      </span>
                      <span className="text-sm font-bold text-[#002fa7]">
                        {t('resultados.acordeAtual', { acorde: rootName ? chordDisplayName : t('comum.nenhum') })}
                      </span>
                    </div>

                    {/* Diagrams Grid */}
                    {!rootName ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#ece9d8]/50 border border-dotted border-[#808080]">
                        <h3 className="text-base font-bold text-gray-700 font-mono">{t('resultados.semTomTitulo')}</h3>
                        <p className="text-xs text-gray-600 font-mono mt-2 max-w-sm">
                          {t('resultados.semTomTexto')}
                        </p>
                      </div>
                    ) : activeVoicings.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#ece9d8]/50 border border-dotted border-[#cc3300]">
                        <h3 className="text-base font-bold text-[#cc3300] font-mono">{t('resultados.incompativelTitulo')}</h3>
                        <p className="text-xs text-gray-600 font-mono mt-1 max-w-sm">
                          {t('resultados.incompativelTexto', { acorde: chordDisplayName })}
                          <br /><br />
                          {t('resultados.incompativelDica')}
                        </p>
                      </div>
                    ) : filteredVoicings.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#ece9d8]/50 border border-dotted border-[#cc3300]">
                        <h3 className="text-base font-bold text-[#cc3300] font-mono">{t('resultados.semResultadoTitulo')}</h3>
                        <p className="text-xs text-gray-600 font-mono mt-1 max-w-sm">
                          {t('resultados.semResultadoTexto', { acorde: chordDisplayName })}
                          <br /><br />
                          {t('resultados.semResultadoDica')}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col w-full">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 justify-items-center w-full">
                          {orderedVoicings.slice(0, visibleVariationsLimit).map((voicing: Voicing, index: number) => {
                            const isFav = isVoicingFavorited(voicing);
                            const isInCifra = isVoicingInCifra(voicing);
                            const curatedIdx = curatedVoicings.findIndex(c => c.fretsArray.join(',') === voicing.frets.join(','));
                            const isCurated = curatedIdx !== -1;
                            return (
                              <div key={index} className="relative hover:translate-y-[-2px] transition-transform">
                                <FretboardDiagram
                                  voicing={voicing}
                                  tuning={selectedTuning}
                                  chordName={chordDisplayName}
                                  isFavorite={isFav}
                                  onToggleFavorite={() => toggleFavorite(voicing)}
                                  isInCifra={isInCifra}
                                  onToggleCifra={() => toggleCifraVoicing(voicing)}
                                  useFlats={useFlats}
                                  onEditClick={() => setEditorFrets(voicing.frets)}
                                  onCurateClick={editorSession ? () => handleCurateChord(voicing) : undefined}
                                  isCurated={isCurated}
                                  curateBusy={curatingKey === voicing.frets.join(',')}
                                  onPromoteClick={editorSession ? () => handleReorderCurated(voicing.frets, -1) : undefined}
                                  onDemoteClick={editorSession ? () => handleReorderCurated(voicing.frets, 1) : undefined}
                                  canPromote={curatedIdx > 0}
                                  canDemote={curatedIdx !== -1 && curatedIdx < curatedVoicings.length - 1}
                                />
                                <div className="absolute -top-1.5 -left-1.5 text-[10px] font-bold px-1.5 py-0.5 bg-[#228b22] text-white border border-[#1a6b1a] rounded-sm font-mono shadow-md z-10">
                                  #{index + 1}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {orderedVoicings.length > visibleVariationsLimit && (
                          <div className="w-full flex justify-center mt-6 mb-2">
                            <button
                              onClick={() => setVisibleVariationsLimit(orderedVoicings.length)}
                              className="bevel-out bg-[#ece9d8] text-black px-6 py-2 font-bold text-sm active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white transition-all hover:bg-white"
                            >
                              {t('resultados.carregarMais', { quantidade: orderedVoicings.length - visibleVariationsLimit })}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                  </div>

                </div>

              </div>

              {/* LOWER WORKSPACE SECTION: Interactive fretboard */}
              <div className="p-4 border-t-2 border-[#d4d0c8] bg-[#ece9d8]">
                <InteractiveFretboard
                  selectedInstrument={selectedInst}
                  selectedTuning={selectedTuning}
                  loadedFrets={interactiveLoadedFrets}
                />
              </div>

              {/* POSIÇÕES FAVORITADAS
                  Mora aqui, e não mais em /favoritos, porque é aqui que elas nascem: a
                  estrela que as cria está nos diagramas logo acima. Ficavam a uma aba de
                  distância do próprio botão que as salva, e /favoritos passou a ser a
                  estante de cifras. */}
              <div className="p-4 border-t-2 border-[#d4d0c8]">
                <div className="bg-white border-2 border-[#808080] border-r-white border-bottom-white p-4 flex flex-col font-mono">
                  <div className="flex justify-between items-center border-b border-dashed border-[#808080] pb-2 mb-4 select-none">
                    <span className="text-sm font-bold text-[#002fa7] flex items-center gap-1.5">
                      <StarIcon className="w-4 h-4 text-[#ff7f27]" fill="currentColor" />
                      <span>{t('favoritas.titulo', { quantidade: favorites.length })}</span>
                    </span>
                    <button
                      onClick={clearFavorites}
                      disabled={favorites.length === 0}
                      className="px-3 py-1 text-xs font-bold bg-[#ece9d8] border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] hover:bg-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none"
                    >
                      {t('comum.limparTodas')}
                    </button>
                  </div>

                  {favorites.length === 0 ? (
                    <div className="text-center text-gray-600 py-10 italic text-sm select-none">
                      {t('favoritas.vazio')}
                    </div>
                  ) : (
                    <div className="overflow-x-auto no-scrollbar w-full min-w-0">
                      <table className="w-full text-xs text-left border-collapse select-none min-w-[600px]">
                        <thead>
                          <tr className="bg-[#d4d0c8] border-b border-[#808080] font-bold text-gray-700">
                            <th className="p-2.5 border-r border-[#808080]">{t('favoritas.colunaAcorde')}</th>
                            <th className="p-2.5 border-r border-[#808080]">{t('favoritas.colunaInstrumento')}</th>
                            <th className="p-2.5 border-r border-[#808080]">{t('favoritas.colunaAfinacao')}</th>
                            <th className="p-2.5 border-r border-[#808080]">{t('favoritas.colunaDigitacao')}</th>
                            <th className="p-2.5 text-center">{t('favoritas.colunaAcoes')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {favorites.map((fav) => (
                            <tr key={fav.id} className="border-b border-[#d4d0c8] hover:bg-[#c2d7f2]">
                              <td className="p-2.5 border-r border-[#d4d0c8] font-bold text-[#002fa7]">{fav.chordName}</td>
                              <td className="p-2.5 border-r border-[#d4d0c8]">{fav.instrumentName}</td>
                              <td className="p-2.5 border-r border-[#d4d0c8] text-gray-600 font-mono text-[10px]">{fav.tuningName}</td>
                              <td className="p-2.5 border-r border-[#d4d0c8] font-mono text-[11px] font-bold text-[#228b22]">
                                {fav.frets.map(f => f === -1 ? 'X' : f).join('-')}
                              </td>
                              <td className="p-2.5 text-center">
                                {/* Sem navigate: o Localizador está nesta mesma aba agora. */}
                                <button
                                  onClick={() => loadFavorite(fav)}
                                  className="px-3 py-1 bg-[#ece9d8] border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] font-bold text-xs mr-2 hover:bg-white cursor-pointer"
                                  title={t('favoritas.carregarDica')}
                                >
                                  {t('comum.carregar')}
                                </button>
                                <button
                                  onClick={() => {
                                    const updated = favorites.filter(f => f.id !== fav.id);
                                    setFavorites(updated);
                                    localStorage.setItem('viola_libre_favs', JSON.stringify(updated));
                                  }}
                                  className="px-3 py-1 bg-[#ff7f27] border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] text-white font-bold text-xs hover:bg-orange-600 cursor-pointer"
                                  title={t('comum.excluir')}
                                >
                                  {t('comum.remover')}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'afinador' && (
            <Afinador
              selectedInstrument={selectedInst}
              selectedTuning={selectedTuning}
              onInstrumentChange={handleInstrumentChange}
              onTuningChange={handleTuningChange}
              onCustomTuningChange={handleCustomTuningChange}
            />
          )}

          {activeTab === 'train' && (
            <div className="p-4 flex flex-col gap-4 w-full">
              {/* Instrument configuration selector at the top */}
              <div className="w-full">
                <InstrumentSelector
                  selectedInstrument={selectedInst}
                  selectedTuning={selectedTuning}
                  onInstrumentChange={handleInstrumentChange}
                  onTuningChange={handleTuningChange}
                  onCustomTuningChange={handleCustomTuningChange}
                />
              </div>

              {/* Scale trainer neck visualizer */}
              <div className="w-full">
                <ScaleTrainer
                  selectedTuning={selectedTuning}
                />
              </div>

              {/* Viola duets visualizer if Viola Caipira is active */}
              {selectedInst.id === 'viola' && (
                <div className="w-full">
                  <ViolaDuets
                    selectedTuning={selectedTuning}
                  />
                </div>
              )}

              {/* Theory guide at the bottom */}
              <div className="border-t border-[#d4d0c8] pt-4 mt-2">
                <TheoryGuide />
              </div>
            </div>
          )}

          {activeTab === 'ear' && (
            <div className="flex flex-col lg:flex-row p-4 gap-4">
              <div className="w-full lg:w-[320px] shrink-0">
                <InstrumentSelector
                  selectedInstrument={selectedInst}
                  selectedTuning={selectedTuning}
                  onInstrumentChange={handleInstrumentChange}
                  onTuningChange={handleTuningChange}
                  onCustomTuningChange={handleCustomTuningChange}
                />
              </div>
              <div className="flex-1 min-w-0">
                <EarTranscription
                  selectedInstrument={selectedInst}
                  selectedTuning={selectedTuning}
                  isEditorOpen={isEditorOpen}
                  setIsEditorOpen={setIsEditorOpen}
                  isDocked={isDocked}
                  setIsDocked={setIsDocked}
                  isMinimized={isMinimized}
                  setIsMinimized={setIsMinimized}
                  isTaskbarCollapsed={isTaskbarCollapsed}
                  editorHeight={editorHeight}
                  onEditorHeightChange={setEditorHeight}
                />
              </div>
            </div>
          )}

          {activeTab === 'favorites' && <FavoritosDashboard />}

          {/* `handleInstrumentChange` sozinho mudaria o app e esqueceria no próximo boot.
              Aqui a troca é uma DECISÃO, não um experimento, então ela também grava a
              preferência, que é exatamente o que separa este painel do seletor da barra
              lateral do Dicionário de Acordes. */}
          {activeTab === 'preferencias' && (
            <div className="w-full" style={{ minHeight: '400px' }}>
              <Preferencias
                instrument={selectedInst}
                onInstrumentChange={(inst) => {
                  handleInstrumentChange(inst);
                  setPreferredInstrumentId(inst.id);
                }}
              />
            </div>
          )}

          {activeTab === 'termos' && (
            <div className="w-full" style={{ minHeight: '400px' }}>
              <TermosDeUso />
            </div>
          )}

          {activeTab === 'privacidade' && (
            <div className="w-full" style={{ minHeight: '400px' }}>
              <PoliticaPrivacidade />
            </div>
          )}

          {activeTab === 'agradecimentos' && (
            <div className="w-full" style={{ minHeight: '400px' }}>
              <Agradecimentos />
            </div>
          )}

          </main>

        </div>
        )}

      </div>

      {/* --- MOBILE FOOTER (browsewrap) --- */}
      {/* A taskbar (footer XP) é escondida no mobile, então este é o ponto de acesso
          discreto aos Termos de Uso em telas pequenas. */}
      {/* Abaixo da página (z-10): na mesma camada ele cobria a barra da rolagem. Rolando, some
          sem sair do layout, para a altura da página não mudar no meio da música. */}
      {/* Na tela inicial não: os Termos já estão entre os atalhos, e aqui o link ficava atrás do
          papel de parede, ocupando espaço sem aparecer. */}
      <div className={`${activeTab === 'desktop' ? 'hidden' : 'md:hidden'} w-full flex justify-center py-3 z-[5] ${immersive ? 'invisible' : ''}`}>
        <button
          onClick={() => goToTab('termos')}
          className={`text-[11px] font-mono underline underline-offset-2 cursor-pointer select-none transition-colors ${
            activeTab === 'termos' ? 'text-white font-bold pele:text-[var(--vs)]' : 'text-white/75 hover:text-white pele:text-[var(--vs)]'
          }`}
        >
          {t('abas.termos')}
        </button>
      </div>

      {/* --- MINHA CIFRA FLOATING WINDOW --- */}
      {showCifraWindow && (
        <div className="fixed top-12 left-4 md:left-[15%] w-[90%] md:w-[70%] bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl z-50">
          <div className="winxp-gradient-blue text-white px-3 py-1 flex justify-between items-center rounded-t-md select-none font-bold text-sm">
            <span className="flex items-center gap-1.5">
              <IconNotepad className="w-4.5 h-4.5" />
              <span>{t('minhaCifra.titulo')}</span>
            </span>
            <button 
              onClick={() => setShowCifraWindow(false)}
              className="w-5 h-5 rounded bg-[#cc3300] border border-white flex items-center justify-center font-bold text-xs hover:bg-red-500 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="p-4 flex flex-col gap-4">
            <p className="text-xs font-mono text-gray-700 leading-normal">
              {t('minhaCifra.descricao')}
            </p>
            
            <div className="max-h-[350px] overflow-y-auto bg-white border-2 border-[#808080] border-r-white border-bottom-white p-4 font-mono retro-scrollbar flex flex-wrap gap-4 justify-center">
              {cifraVoicings.length === 0 ? (
                <div className="text-center text-gray-600 py-16 italic text-sm w-full flex flex-col items-center justify-center gap-2">
                  <IconNotepad className="w-6 h-6 text-gray-600" />
                  <span>{t('minhaCifra.vazio')}</span>
                </div>
              ) : (
                cifraVoicings.map((fav) => {
                  const voicing: Voicing = {
                    frets: fav.frets,
                    notes: fav.notes,
                    score: fav.score,
                    playabilityIssues: []
                  };
                  const playability = evaluatePlayability(fav.frets);
                  if (playability.barre) {
                    voicing.barre = playability.barre;
                  }
                  
                  const tuningObj: Tuning = {
                    id: 'temp',
                    name: fav.tuningName,
                    strings: selectedTuning.strings
                  };
                  
                  return (
                    <div key={fav.id} className="relative border border-[#808080] p-1 bg-[#ece9d8]">
                      <FretboardDiagram
                        voicing={voicing}
                        tuning={tuningObj}
                        chordName={fav.chordName}
                        isFavorite={favorites.some(f => f.id === fav.id)}
                        onToggleFavorite={() => toggleFavorite(voicing)}
                        isInCifra={true}
                        onToggleCifra={() => {
                          const updated = cifraVoicings.filter(c => c.id !== fav.id);
                          setCifraVoicings(updated);
                          localStorage.setItem('viola_libre_cifra', JSON.stringify(updated));
                        }}
                        useFlats={useFlats}
                      />
                      <button
                        onClick={() => {
                          loadFavorite(fav);
                          setShowCifraWindow(false);
                        }}
                        className="mt-2 w-full py-1 bg-[#0058e6] text-white border border-white font-mono text-xs cursor-pointer text-center font-bold hover:bg-blue-600 active:bg-blue-800"
                      >
                        {t('minhaCifra.carregarNoBraco')}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 font-mono">
              <span className="text-xs text-gray-600 font-bold">{t('minhaCifra.contador', { quantidade: cifraVoicings.length })}</span>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    const text = cifraVoicings.map(c => `${c.chordName}: ${c.frets.map(f => f === -1 ? 'X' : f).join('-')} (${c.instrumentName})`).join('\n');
                    navigator.clipboard.writeText(text);
                    alert(t('minhaCifra.copiado') + '\n\n' + text);
                  }}
                  disabled={cifraVoicings.length === 0}
                  className="px-3 py-1 bg-[#ece9d8] border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] font-bold text-xs hover:bg-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                  title={t('minhaCifra.copiarDica')}
                >
                  <IconCopy className="w-3.5 h-3.5" />
                  <span>{t('minhaCifra.copiar')}</span>
                </button>
                <button
                  onClick={() => {
                    setCifraVoicings([]);
                    localStorage.removeItem('viola_libre_cifra');
                  }}
                  disabled={cifraVoicings.length === 0}
                  className="px-3 py-1 bg-[#ece9d8] border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] font-bold text-xs hover:bg-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  <span>{t('minhaCifra.limpar')}</span>
                </button>
                <button
                  onClick={() => setShowCifraWindow(false)}
                  className="px-3 py-1 bg-[#0058e6] text-white border border-[#002fa7] font-bold text-xs hover:bg-blue-600 cursor-pointer"
                >
                  {t('comum.fechar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- ABOUT MODAL WINDOW --- */}
      {showAboutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          {/* Altura limitada com o corpo rolando por dentro, e não a caixa inteira crescendo:
              medido em 1280x640 (notebook comum), o diálogo passava 32px pra fora em cima E
              embaixo, cortando o título e o botão de fechar sem oferecer rolagem nenhuma. A
              barra de título fica de fora do trecho rolável para não sumir junto. */}
          <div ref={sobreRef} {...sobreProps} className="w-[450px] max-h-[90vh] flex flex-col bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl">
            <div className="winxp-gradient-blue text-white px-3 py-1 flex justify-between items-center rounded-t-md font-bold text-sm select-none shrink-0">
              <span className="flex items-center gap-1.5">
                <IconHelp className="w-4 h-4 text-white" aria-hidden="true" />
                <span id="titulo-sobre">{t('sobre.titulo')}</span>
              </span>
              <button 
                onClick={() => setShowAboutModal(false)}
                className="w-5 h-5 rounded bg-[#cc3300] border border-white flex items-center justify-center font-bold text-xs hover:bg-red-500 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 flex flex-col gap-4 font-mono text-xs overflow-y-auto">
              <div className="flex gap-4 items-start border-b border-[#808080]/30 pb-4">
                <span className="text-4xl">𝄢</span>
                <div>
                  <h2 className="text-base font-bold text-black mb-1">{t('sobre.nome')}</h2>
                  <p className="text-gray-600">{t('sobre.subtitulo')}</p>
                  {/* Nomear a licença, e não só dizer "livre / open source": as duas coisas
                      que a AGPL garante — o direito de estudar e modificar, e o dever de
                      devolver — não cabem num rótulo genérico, e era esse rótulo que estava
                      aqui desde antes de o LICENSE existir. */}
                  <p className="text-gray-600 mt-0.5">{t('sobre.licenca')}</p>
                </div>
              </div>

              {/* O seletor de idioma morou aqui por um tempo, porque o Sobre era a única
                  porta que existia nas duas larguras de tela. Agora existem as
                  Preferências, e uma configuração em dois lugares é uma configuração que
                  alguém vai procurar no lugar errado. Fica o caminho. */}
              <button
                onClick={() => { setShowAboutModal(false); navigate('/preferencias'); }}
                className="self-start text-[#0058e6] underline hover:text-[#3a8bfb] font-bold cursor-pointer"
              >
                {t('sobre.irParaPreferencias')}
              </button>
              
              <div className="flex flex-col gap-2 leading-relaxed text-black/90">
                <p>
                  <strong>{t('sobre.calculoForte')}</strong>{t('sobre.calculo')}
                </p>
                <p>{t('sobre.afinacao')}</p>
                <p>{t('sobre.proposito')}</p>
              </div>

              {/* A AGPL não é detalhe jurídico de rodapé: é a razão de o site poder prometer
                  "sem anúncios" no parágrafo acima e isso valer também pra quem for usar o
                  código depois. Quem abre o "Sobre" está perguntando o que é isto aqui —
                  e o que é, é software livre com uma condição. */}
              <div className="border-t border-[#808080]/30 pt-4 flex flex-col gap-2 leading-relaxed text-black/90">
                <p>
                  <strong>{t('sobre.livreForte')}</strong>{' '}
                  {t('sobre.livreTexto')}
                </p>
                <p>{t('sobre.copyleft')}</p>
                {/* O link da licença desceu para esta linha junto dos outros: inline, ele
                    obrigava a quebrar a frase em pedaços e cada idioma a montar a mesma
                    frase numa ordem diferente. */}
                <p className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                  <a href={LICENCA_URL} target="_blank" rel="noopener noreferrer" className="text-[#0058e6] underline hover:text-[#3a8bfb] font-bold">{t('sobre.linkLicenca')}</a>
                  <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-[#0058e6] underline hover:text-[#3a8bfb] font-bold">{t('sobre.codigoFonte')}</a>
                  {/* Em produção esta página traz o tarball do fonte exato deste bundle, que
                      é como a §13 da AGPL é cumprida na prática. Em `npm run dev` ela não
                      existe — é o build que a gera. */}
                  <a href="/jslicense.html" target="_blank" rel="noopener noreferrer" className="text-[#0058e6] underline hover:text-[#3a8bfb] font-bold">{t('sobre.javascript')}</a>
                </p>
              </div>

              <div className="flex justify-end mt-2">
                <button
                  onClick={() => setShowAboutModal(false)}
                  className="px-4 py-1.5 bg-[#ece9d8] border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] font-bold text-xs hover:bg-white cursor-pointer"
                >
                  {t('comum.fecharJanela')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- WINDOWS XP CLASSIC TASKBAR (Collapsible) --- */}
      {/* Hidden entirely on mobile: it duplicates the top tab nav and eats scarce vertical space. */}
      <footer
        className="hidden md:block fixed bottom-0 left-0 right-0 h-10 z-40 select-none"
        style={{ pointerEvents: 'none' }}
      >
        {/* Collapsed Toggle Tab (small blue pill on the left) */}
        <button
          onClick={() => setIsTaskbarCollapsed(false)}
          className="absolute bottom-0 left-0 h-7 flex items-center justify-center bg-gradient-to-b from-[#245dd7] via-[#0058e6] to-[#245dd7] border-t border-r border-[#3370f8] rounded-tr-sm cursor-pointer hover:brightness-110 active:scale-95 select-none transition-all duration-300 ease-in-out"
          style={{
            width: isTaskbarCollapsed ? '22px' : '0px',
            opacity: isTaskbarCollapsed ? 1 : 0,
            pointerEvents: isTaskbarCollapsed ? 'auto' : 'none',
            overflow: 'hidden'
          }}
          title={t('barraTarefas.expandir')}
        >
          <span className="text-white text-[9px] font-bold">▶</span>
        </button>

        {/* Full Taskbar */}
        <div
          className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-b from-[#245dd7] via-[#0058e6] to-[#245dd7] border-t-2 border-[#3370f8] flex justify-between items-center px-1 transition-transform duration-300 ease-in-out"
          style={{
            transform: isTaskbarCollapsed ? 'translateX(-100%)' : 'translateX(0)',
            pointerEvents: isTaskbarCollapsed ? 'none' : 'auto'
          }}
        >
          {/* Start Button & Tabs */}
          {/* Como no XP: com pouca largura os botões encolhem e cortam o rótulo, nunca quebram a linha. */}
          <div className="flex min-w-0 flex-1 gap-1 lg:gap-1.5 items-center h-full overflow-hidden pr-1">
            {/* Collapse button */}
            <button
              onClick={() => setIsTaskbarCollapsed(true)}
              className="h-[28px] w-[24px] shrink-0 flex items-center justify-center bg-[#ece9d8] text-black border border-white border-r-[#808080] border-b-[#808080] hover:bg-white active:border-t-[#808080] active:border-l-[#808080] rounded cursor-pointer select-none text-[10px] font-bold"
              title={t('barraTarefas.recolher')}
            >
              ◀
            </button>

            {/* Com uma janela minimizada, este botão vira o caminho de volta pra ela — é o
                gesto do XP, onde "mostrar área de trabalho" é uma chave que vai e volta.
                O rótulo muda junto, e não só a dica: uma janela que some sem deixar
                nenhum sinal visível de onde foi parar não está minimizada, está perdida.
                Fica levantado (e não afundado como as outras abas ativas) porque, embora a
                aba atual seja a área de trabalho, o que ele oferece é sair dela. */}
            <button
              ref={botaoBarraRef}
              onClick={() => (rotaMinimizada ? restaurarJanela(rotaMinimizada) : goToTab('desktop'))}
              className={`h-[28px] min-w-0 max-w-[170px] shrink px-2 lg:px-3 border text-xs whitespace-nowrap font-mono font-bold rounded flex items-center gap-1.5 select-none cursor-pointer ${
                activeTab === 'desktop' && !rotaMinimizada
                  ? 'bg-[#3a8bfb] text-white border-[#002fa7] border-t-white border-l-white shadow-[inset_1px_1px_0_#ffffff50]'
                  : 'bg-[#ece9d8] text-black border-white border-r-[#808080] border-bottom-[#808080] hover:bg-white'
              }`}
              title={secaoMinimizada ? t('barraTarefas.restaurarSecao', { secao: secaoMinimizada }) : t('barraTarefas.mostrarAreaDeTrabalho')}
            >
              <span className="truncate">{rotaMinimizada ? t('barraTarefas.restaurarJanela') : t('barraTarefas.areaDeTrabalho')}</span>
            </button>

            <button
              onClick={() => goToTab('cifras')}
              className={`h-[28px] min-w-0 max-w-[170px] shrink px-2 lg:px-3 border text-xs whitespace-nowrap font-mono font-bold rounded flex items-center gap-1.5 select-none cursor-pointer ${
                activeTab === 'cifras'
                  ? 'bg-[#3a8bfb] text-white border-[#002fa7] border-t-white border-l-white shadow-[inset_1px_1px_0_#ffffff50]'
                  : 'bg-[#ece9d8] text-black border-white border-r-[#808080] border-bottom-[#808080] hover:bg-white'
              }`}
            >
              <span className="truncate">{t('abas.cifras')}</span>
            </button>

            <button 
              onClick={() => goToTab('favorites')}
              className={`h-[28px] min-w-0 max-w-[170px] shrink px-2 lg:px-3 border text-xs whitespace-nowrap font-mono font-bold rounded flex items-center gap-1.5 select-none cursor-pointer ${
                activeTab === 'favorites'
                  ? 'bg-[#3a8bfb] text-white border-[#002fa7] border-t-white border-l-white shadow-[inset_1px_1px_0_#ffffff50]'
                  : 'bg-[#ece9d8] text-black border-white border-r-[#808080] border-bottom-[#808080] hover:bg-white'
              }`}
            >
              <span className="truncate">{t('barraTarefas.favoritosContador', { quantidade: cifraFavorites.entries.length })}</span>
            </button>

            <button 
              onClick={() => goToTab('chords')}
              className={`h-[28px] min-w-0 max-w-[170px] shrink px-2 lg:px-3 border text-xs whitespace-nowrap font-mono font-bold rounded flex items-center gap-1.5 select-none cursor-pointer ${
                activeTab === 'chords'
                  ? 'bg-[#3a8bfb] text-white border-[#002fa7] border-t-white border-l-white shadow-[inset_1px_1px_0_#ffffff50]'
                  : 'bg-[#ece9d8] text-black border-white border-r-[#808080] border-bottom-[#808080] hover:bg-white'
              }`}
            >
              <span className="truncate">{t('abasCurtas.chords')}</span>
            </button>
            
            <button 
              onClick={() => setShowCifraWindow(true)}
              className={`h-[28px] min-w-0 max-w-[170px] shrink px-2 lg:px-3 border text-xs whitespace-nowrap font-mono font-bold rounded flex items-center gap-1.5 select-none cursor-pointer ${
                showCifraWindow
                  ? 'bg-[#3a8bfb] text-white border-[#002fa7] border-t-white border-l-white shadow-[inset_1px_1px_0_#ffffff50]'
                  : 'bg-[#ece9d8] text-black border-white border-r-[#808080] border-bottom-[#808080] hover:bg-white'
              }`}
            >
              <IconNotepad className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('barraTarefas.minhaCifraContador', { quantidade: cifraVoicings.length })}</span>
            </button>
          </div>

          {/* System Tray (Clock and icons) */}
          <div className="h-[30px] shrink-0 whitespace-nowrap bg-[#0997f7] border-l-2 border-[#1a6b1a] flex items-center px-2 lg:px-3 gap-1 lg:gap-2 text-white font-mono text-xs shadow-[inset_1px_1px_1px_#ffffff30] rounded-l-sm">
            {/* As Preferências não estão na faixa de abas de propósito: são painel de
                configuração, não uma seção de conteúdo, e um sétimo botão lá espremeria a
                faixa justamente na largura onde ela já rola na horizontal. O caminho é o
                ícone da área de trabalho; esta engrenagem é o atalho para quem já está
                com uma janela aberta e não quer minimizá-la para chegar lá. */}
            <button
              onClick={() => goToTab('preferencias')}
              className={`flex items-center justify-center cursor-pointer hover:bg-white/20 px-1 rounded transition-colors ${activeTab === 'preferencias' ? 'text-[#ddffdd]' : ''}`}
              title={t('abas.preferencias')}
              aria-label={t('abas.preferencias')}
            >
              <Settings size={13} aria-hidden="true" />
            </button>
            <div className="w-[1.5px] h-4 bg-white/30 mx-1"></div>
            <button 
              onClick={() => setShowEditorLogin(true)}
              className="flex items-center justify-center cursor-pointer hover:bg-white/20 px-1 rounded transition-colors"
              title={t('barraTarefas.editorDica')}
            >
              <span className={editorSession ? "text-[#ddffdd]" : "opacity-70"}>{t('barraTarefas.editor')}</span>
            </button>
            {/* Termos também tem atalho na área de trabalho: em tela estreita sai da bandeja. */}
            <div className="hidden lg:block w-[1.5px] h-4 bg-white/30 mx-1"></div>
            <button
              onClick={() => goToTab('termos')}
              className={`hidden lg:inline cursor-pointer hover:bg-white/20 px-1 rounded transition-colors ${activeTab === 'termos' ? 'text-[#ddffdd] font-bold' : ''}`}
              title={t('abas.termos')}
            >
              {t('abas.termos')}
            </button>
            <div className="w-[1.5px] h-4 bg-white/30 mx-1"></div>
            <span className="font-bold text-[11px]" title={t('barraTarefas.horaDica')}>{time}</span>
          </div>
        </div>
      </footer>

      {editorFrets && (
        <ChordEditorModal
          chordName={chordDisplayName}
          tuning={selectedTuning}
          instrument={selectedInst}
          initialFrets={editorFrets}
          useFlats={useFlats}
          onApply={(frets) => toggleFavorite(buildVoicingFromFrets(frets, selectedTuning, useFlats))}
          onClose={() => setEditorFrets(null)}
        />
      )}

      {showEditorLogin && (
        <EditorLoginModal
          isAuthenticated={!!editorSession}
          onClose={() => setShowEditorLogin(false)}
          onLoginSuccess={(session) => setEditorSession(session)}
        />
      )}

      {showInstrumentOnboarding && (
        <InstrumentOnboardingModal
          onSelect={handleInstrumentOnboardingSelect}
          onSkip={handleInstrumentOnboardingSkip}
          trocando={getPreferredInstrumentId() !== null}
        />
      )}

      {wipPopup && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40" onClick={() => setWipPopup(null)}>
          <div
            ref={wipRef}
            {...wipProps}
            className="bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl w-[90vw] max-w-md"
            onClick={e => e.stopPropagation()}
          >
            <div id="titulo-wip" className="winxp-gradient-blue text-white px-3 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm font-mono border-b-2 border-[#002fa7] select-none rounded-t">
              ⚠️ {t('comum.aviso')}
            </div>
            <div className="p-4 sm:p-6 flex flex-col gap-3 text-sm text-black/90">
              <p className="font-bold text-[#002fa7]">
                🚧 {wipPopup === 'timing' ? t('wip.tituloTiming') : t('wip.tituloAba')}
              </p>
              <p>
                {wipPopup === 'ear' && t('wip.textoEar')}
                {wipPopup === 'train' && t('wip.textoTreinos')}
                {wipPopup === 'minhascifras' && t('wip.textoMinhasCifras')}
                {wipPopup === 'timing' && t('wip.textoTiming')}
              </p>
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setWipPopup(null)}
                  className="px-6 py-1.5 pele:min-h-11 pele:rounded-xl pele:text-sm bg-[#ece9d8] border-2 border-white border-r-[#808080] border-b-[#808080] font-bold text-xs hover:bg-white active:border-t-[#808080] active:border-l-[#808080] cursor-pointer"
                >
                  {t('comum.ok')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
