import { cifraSeo } from '../../utils/seoRoutes';
import { tipoDeFalha, type TipoDeFalha } from '../../services/falhaDeRede';
import { FalhaAoCarregar } from '../../components/FalhaAoCarregar';
import { Carregando } from '../../components/Carregando';
import { RecordingTransposeNotice } from '../../components/timing/RecordingTransposeNotice';
import { useChordNavigation } from '../../hooks/useChordNavigation';
import { usePainelColante } from '../../hooks/usePainelColante';
import { useLarguraMinima } from '../../hooks/useLarguraMinima';
import { useInterfaceStore, type PosicaoPainel } from '../../stores/useInterfaceStore';
import { SyncedMelody } from './SyncedMelody';
import { Desdobra } from '../../components/Desdobra';
import { MelodiaMenu } from './MelodiaMenu';
import { SeloGerado } from './SeloGerado';
import { BotaoTreinar, type EstadoTreino, type Ferramenta, CampoPainel, CartaoTarefa, ListaTarefas, PainelTarefa, PassoPainel, RotuloPainel } from './PainelFerramentas';
import { SELECT_PAINEL, semDoisPontos } from './painelEstilo';
import { ScrollCue, type ScrollCueState } from './ScrollCue';
import { ELASTIC_MS, elasticScrollY, scrollCueMode, scrollCuePull } from '../../engine/scrollGesture';
import { MELODY_VIEW_KEY, readMelodyView, type MelodyView } from '../../engine/melodyView';
import { playbackStartTime } from '../../engine/timingPlayback';
import React, { useCallback, useEffect, useLayoutEffect, useState, useMemo, useRef } from 'react';
import { tSeo, useIdioma, useT } from '../../i18n';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowDownUp, ArrowLeft, AudioLines, Blend, Bug, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Ellipsis, Eye, FastForward, FileText, Gauge, Guitar, Hand, Heart, Music2, PanelLeft, PanelRight, PanelTop, Pause, Pencil, Pin, PinOff, Play, Printer, Repeat, Rewind, RotateCcw, Save, Share2, SkipBack, SlidersHorizontal, Upload, UserRound, Video, X } from 'lucide-react';
import {
  getCifra, incrementView, type CifraDetail,
  saveSequencia, loadSequencia, updateSequencia, deleteSequencia,
  addRecentSequencia, removeRecentSequencia, getRecentSequencias,
  getSongs, type Song,
  type SequenciaData, type RecentSequencia,
} from '../../services/api';
import type { Voicing } from '../../engine/types';
import { buildChord, calculateVoicings, parseChordString, transposeChordString } from '../../engine/chordCalculator';
import { pitchClass } from '../../engine/scalePractice';
import { ScalePracticeDialog } from './ScalePracticeDialog';
import { ReportarTimingDialog } from './ReportarTimingDialog';
import { ConferenciaDeVersos, type PlayerDaConferencia } from './ConferenciaDeVersos';
import { SeloDeSincronia } from './SeloDeSincronia';
import { useConferencia, useRotuloDaConferencia } from '../../hooks/useConferencia';
import { useMarcasDeConferencia } from '../../hooks/useMarcasDeConferencia';
import { ReportarCifraDialog } from './ReportarCifraDialog';
import { navegadorResumido, type ContextoRelato } from '../../services/relatoCifraApi';
import { detectKey, grauDoAcorde, isChordDiatonic, type DeteccaoTom } from '../../engine/detectKey';
import type { PitchClass } from '../../engine/types';
import { useNotationStore } from '../../stores/useNotationStore';
import { PRESET_INSTRUMENTS } from '../../engine/tunings';
import { AudioEngine } from '../../engine/AudioEngine';
import { FretboardDiagram } from '../../components/FretboardDiagram';
import { AcordeMini, PainelDoAcorde } from './FaixaDeAcordes';
import { TransporteTema } from './TransporteTema';
import { useTelefoneDeVidro } from '../../stores/useTemaStore';
import { ChordHoverCard, type ChordAnchor } from '../../components/ChordHoverCard';
import { ChordEditorModal } from '../../components/ChordEditorModal';
import { TabTransposerBlock } from '../../components/TabTransposerBlock';
import { SourceVideoPanel, type SourceVideoClock } from '../../components/SourceVideoPanel';
import { splitHtmlByTabs, TAB_POSITIONS, type ContentSegment } from '../../engine/tabTransposer';
import { instrumentoDaCifra } from '../../engine/instrumentoDaCifra';
import '../../components/Cifras.css';
import { extractYouTubeId, fetchBestTiming, fetchTimings, timingsDaCifra, type TimingContribution } from '../../services/timingApi';
import { fetchYouTubeDuration } from '../../services/youtubeApi';
import { useYouTubeJsConsent } from '../../hooks/useYouTubeJsAllowed';
import { useSeo } from '../../hooks/useSeo';
import { useJsonLd, breadcrumbJsonLd } from '../../hooks/useJsonLd';
import { prettifySlug } from '../../services/cifraFavorites';
import { YouTubeScrollConsentModal } from '../../components/YouTubeScrollConsentModal';
import { getIsMobile, useIsMobile } from '../../hooks/useIsMobile';
import { useImmersiveStore } from '../../stores/useImmersiveStore';
import { MobileCifraBar, TransporteMobile, GrupoAjustes, LinhaAjuste, Stepper, BotaoFolha } from './MobileCifraBar';
import { SeletorDeTom, GradeDeTons, SalvarTom } from './SeletorDeTom';
import { descricaoDoTom } from '../../i18n/musica';
import { estadoTomSalvo } from './tomSalvo';
import { FolhaDoInstrumento } from './FolhaDoInstrumento';
import { BarraDaLista } from './BarraDaLista';
import { lerLista, posicaoNaLista } from '../../services/listaAberta';
import { cifraTimingLines, formatCifraChordHtml, reflowCifraHtml } from '../../services/cifraUtils';
import { sanitizeCifraHtml } from '../../services/sanitizeCifraHtml';
import { acordesDaCifra, acordesDistintos } from '../../services/cifraChords';
import { complexidadeHarmonica } from '../../engine/complexidadeHarmonica';
import { SeloHarmonia } from './SeloHarmonia';
import { contaDaHarmonia } from './contaDaHarmonia';
import { getPreferredInstrumentId, setPreferredInstrumentId } from '../../utils/instrumentPreference';
import { sortVersionsForInstrument } from '../../utils/versionPreference';
import {
  useEditorSession,
  type ChordRankEntry,
  buildChordId,
  getChordRankings,
  rankChord,
} from '../../services/authApi';
import {
  type ChordFavoriteEntry,
  type MyFavoritesMap,
  countFor,
  fetchChordFavoritesBatch,
  fretsKey,
  isFavoritedIn,
  readAllMyFavorites,
  toggleChordFavorite,
} from '../../services/chordFavoritesApi';
import {
  favoriteKey,
  findEntry,
  setEntryTom,
  toggleCifraFavorite,
  updateStore,
  isFavorited as isCifraFavorited,
} from '../../services/cifraFavorites';
import { easeScrollY, stepTimeAtY, type LineScrollAnchor } from '../../engine/lineScroll';
import { buildScrollTimeline, timelineYAtTime as stepYAtTime, timelineIndexAtTime as currentPhraseIndex, instrumentalCountdown } from '../../engine/scrollTimeline';
import { CountInIndicator, PulseDisplay } from './BeatIndicators';
import { trustedBeats, countInAtTime, pulseAtTime } from '../../engine/scrollTimeline';
import { ScrollTimelineBar } from './ScrollTimelineBar';
import { SyncedChordsPanel } from './SyncedChordsPanel';
import { buildChordTimeline, chordStripAtTime, type TimedChord, buildChordSlots, chordSlotAtTime } from '../../engine/upcomingChords';
import { displayedChordVoicing, type ChordVoicingContext } from '../../services/displayedChordVoicing';
import { InstrumentalIndicator } from '../../components/timing/InstrumentalIndicator';
import { getRepeatRanges, repeatPassAtTime, type RepeatRange } from '../../engine/repeatRanges';
import { buildScrollTimingChoices, chooseTrainingTiming, DEFAULT_SCROLL_TIMING, type ScrollTimingChoice } from '../../engine/scrollTimingChoices';
import { classifyLine } from '../../utils/lineClassifier';
import { ScrollTimingDialog } from './ScrollTimingDialog';
import { shortestTranspose } from '../../engine/transposeKey';
import { MOLA_EMBALO, stepSpring, type EstadoMola } from '../../engine/motion';
import { animacoesDesligadas } from '../../stores/useDesempenhoStore';
import { useCifraFavorites } from '../../hooks/useCifraFavorites';
import { useLatest } from '../../hooks/useLatest';
import {
  readVoicingOrderMode,
  writeVoicingOrderMode,
  VOICING_ORDER_MODES,
  type VoicingOrderMode,
} from '../../services/voicingOrder';

/** Faixa de diagramas recolhida no telefone. */
const CHAVE_FAIXA_DE_ACORDES = 'viola_faixa_de_acordes';


interface VoicingFilter {
  proximity: boolean;
  maxNotes: boolean;
  muteFilter: 'any' | 'with_mute' | 'no_mute';
  prioritizeEasy: boolean;
}
const DEFAULT_FILTER: VoicingFilter = { proximity: false, maxNotes: false, muteFilter: 'any', prioritizeEasy: false };

// Represents one labelled musical section detected from [Rótulo] markers
interface SectionEntry {
  label: string;
  isInstrumental: boolean;
  repeat: number;
  startTime: number;
  endTime: number;
  startY: number;
  endY: number;
}

// ── Transporte do rolamento ───────────────────────────────────────────────────
/** Os dois botões da barra de título da cifra, iguais por serem irmãos na mesma barra. */
const botaoBarra =
  'bevel-out bg-[var(--color-winxp-panel)] text-black px-2 py-0 text-xs items-center gap-1 ' +
  'active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';

// Fração da viewport onde o acorde "atual" é posicionado (linha de leitura).
const READING_LINE = 0.30;
// Divergência (px) entre o Y que escrevemos e o Y real da página a partir da qual
// consideramos que o músico mexeu na tela. 2px absorve o arredondamento que o
// navegador aplica em window.scrollTo.
const USER_SCROLL_EPS = 2;
// Silêncio do motor após o último gesto: deixa a inércia do toque/trackpad
// terminar antes de retomar, senão o rolamento briga com o dedo do músico.
const SETTLE_MS = 900;
// No modo por linha a rolagem é nativa: a música só segue depois que a inércia para.
const LINE_SETTLE_MS = 450;
// Tempo para desistir do salto depois do encaixe.
const UNDO_MS = 4000;
// Inércia: prazo para a página começar a andar depois que o dedo saiu; andando, ele se renova.
const TOUCH_INERTIA_MS = 700;
// Arredondamento do navegador ao devolver a posição que nós mesmos escrevemos.
const LINE_SCROLL_EPS = 2;
const LINE_TRANSITION_MS = 450;
const LINE_REPEAT_MS = 1500;
const LINE_HIGHLIGHT = 'cifra-line-playing';
type ViewerLineAnchor = LineScrollAnchor & { lineIndex: number; endTime: number; instrumental: boolean; kind?: 'lyric' | 'instrumental' | 'hold'; highlight: HTMLElement[] };
type RepeatBracket = { range: RepeatRange; lane: number; top: number; height: number };
// Salto dos atalhos ← / →.
const NUDGE_SEC = 5;

// Saltos (início, -5s, +5s) do painel lateral.
const PAINEL_SALTO = 'flex-1 inline-flex items-center justify-center py-1 border border-gray-400 bg-[#ece9d8] text-[#002fa7] hover:bg-white';
// Botão quadrado de ícone do transporte flutuante do desktop.
const TRANSPORTE_BTN = 'bevel-out inline-flex items-center justify-center px-2 py-1 border border-gray-400 bg-[var(--color-winxp-panel)] text-[#002fa7] hover:bg-white active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';
// Fatia do tempo repartida pela altura da página (o resto vai pela densidade de
// acordes). 0 = só densidade — é o que fazia a tela voar sobre as tablaturas;
// 1 = velocidade constante, ignorando a música.
const GEOMETRIC_SHARE = 0.5;

type ChordMapPoint = { chordY: number; time: number };

// Tempo → Y da página, interpolando o mapa de acordes.
function yAtTime(map: ChordMapPoint[], t: number, maxScroll: number): number {
  const last = map[map.length - 1];
  if (t >= last.time) return maxScroll;
  let lo = 0, hi = map.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (map[mid].time <= t) lo = mid; else hi = mid; }
  const { chordY: y0, time: t0 } = map[lo];
  const { chordY: y1, time: t1 } = map[hi];
  const frac = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
  return Math.max(0, y0 + (y1 - y0) * frac - window.innerHeight * READING_LINE);
}

// Inverso de yAtTime: onde a tela está ⇒ em que ponto da música o playhead está.
// É esta função que permite rolar a tela no meio do play e continuar dali.
function timeAtY(map: ChordMapPoint[], y: number): number {
  if (map.length < 2) return 0;
  const chordY = y + window.innerHeight * READING_LINE;
  if (chordY <= map[0].chordY) return map[0].time;
  const last = map[map.length - 1];
  if (chordY >= last.chordY) return last.time;
  let lo = 0, hi = map.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (map[mid].chordY <= chordY) lo = mid; else hi = mid; }
  const a = map[lo], b = map[hi];
  const frac = b.chordY > a.chordY ? (chordY - a.chordY) / (b.chordY - a.chordY) : 0;
  return a.time + (b.time - a.time) * frac;
}

function fmtTime(sec: number): string {
  const s = Number.isFinite(sec) && sec > 0 ? sec : 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

/* `isChordDiatonic` mudou de casa para `engine/detectKey.ts`: é teoria musical pura, não
   tinha o que fazer solta neste arquivo, e lá ficou testável. Dois defeitos foram
   corrigidos na mudança — a leitura da terça por `suffix.includes('m')` e o tom menor
   reconhecido só por `endsWith('m')`. Ver os testes em `detectKey.test.ts`. */

/** A prévia que o editor de timing deixou para esta música. Storage bloqueado ou JSON
 *  corrompido valem como "sem prévia": é um atalho de revisão, não dado de que se dependa. */
function lerPreviaTiming(cifraSlug: string): TimingContribution | null {
  try {
    const guardado = localStorage.getItem(`viola_preview_timing_${cifraSlug}`);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
}

/** Qual frase mostrar para cada falha do modal de sequência. */
const ERRO_SEQ = {
  salvar: 'cifra.seqErroSalvar',
  hash: 'cifra.seqErroHash',
  deletar: 'cifra.seqErroDeletar',
} as const;

export const CifraViewer: React.FC = () => {
  const t = useT();
  const { artistSlug, '*': songSlug } = useParams<{ artistSlug: string; '*': string }>();
  const [cifra, setCifra] = useState<CifraDetail | null>(null);
  const [loading, setLoading] = useState(true);
  /** A API disse 404. Falha de rede ou limitador não conta: ver `falhaDeRede.ts`. */
  const [falha, setFalha] = useState<TipoDeFalha | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [isFavoriting, setIsFavoriting] = useState(false);
  const navigate = useNavigate();

  // A estante local é a fonte da verdade do coração. Vem por store externa (localStorage)
  // para que favoritar aqui e abrir /favoritos concordem sem F5 — e vice-versa.
  const favoritesStore = useCifraFavorites();
  const isFavorited = Boolean(artistSlug && songSlug && isCifraFavorited(favoritesStore, artistSlug, songSlug));
  /**
   * A lista que o músico está percorrendo, se houver (ver `listaAberta.ts`).
   *
   * Lida UMA vez, na montagem: trocar de música pelos botões da barra mantém este
   * componente montado, e a lista guardada não muda no meio do caminho. Reler a cada troca
   * seria varrer o `sessionStorage` e refazer o `JSON.parse` de uma lista que pode ter
   * centenas de chaves, a cada clique em "próxima".
   */
  const [listaDaSessao] = useState(lerLista);

  /**
   * Títulos para o `title` dos botões — "Próxima: Romaria" diz mais que "Próxima".
   *
   * Sai da estante, que é quem os tem. Se a cifra seguinte tiver saído dos favoritos no
   * meio do caminho, o botão continua funcionando, só sem a dica.
   */
  const titulosDaEstante = useMemo(
    () => new Map(favoritesStore.entries.map(e => [favoriteKey(e.artistSlug, e.songSlug), e.title])),
    [favoritesStore]
  );

  /**
   * Onde esta cifra cai na lista — `null` quando ela não está nela.
   *
   * É o que faz a barra sumir sozinha quando o músico sai da lista pelo "Ver artista" ou
   * pela busca, em vez de continuar afirmando "3 de 12" numa música que não é a terceira
   * de nada.
   */
  const naLista = useMemo(
    () => posicaoNaLista(listaDaSessao, artistSlug, songSlug, titulosDaEstante),
    [listaDaSessao, artistSlug, songSlug, titulosDaEstante]
  );

  /**
   * O tom guardado na estante para esta cifra, em semitons. `0` quando não há nenhum.
   *
   * O `useMemo` não é otimização — é o que mantém o componente compilável. Buscar dentro
   * da store solta no corpo do render faz o React Compiler desistir do arquivo inteiro
   * ("existing memoization could not be preserved") e derrubar junto os quatro
   * `useCallback` do transporte, que dependem de memoização para não recriar o rAF.
   */
  const tomSalvo = useMemo(
    () => (artistSlug && songSlug ? findEntry(favoritesStore, artistSlug, songSlug)?.transpose ?? 0 : 0),
    [favoritesStore, artistSlug, songSlug]
  );

  // Transpose states
  const [transposeOffset, setTransposeOffset] = useState<number>(0);
  const [tabPosIdx, setTabPosIdx] = useState<number>(0);
  // Sem "embaixo": o painel ali ficava atrás do transporte flutuante e longe dos controles.
  // Guardado em Preferências; sem escolha, em cima no celular e à esquerda no computador.
  const posicaoGuardada = useInterfaceStore(s => s.posicaoPainel);
  const setPanelPosition = useInterfaceStore(s => s.setPosicaoPainel);
  const [posicaoPadrao] = useState<PosicaoPainel>(() => getIsMobile() ? 'top' : 'left');
  const panelPosition = posicaoGuardada ?? posicaoPadrao;
  const isMobile = useIsMobile();
  const comTema = useTelefoneDeVidro();
  /** Acorde aberto na faixa do telefone com tema. */
  const [acordeAberto, setAcordeAberto] = useState<string | null>(null);
  /** Folha aberta na barra do mobile (ver MobileCifraBar). */
  const [folhaAberta, setFolhaAberta] = useState<string | null>(null);
  const [tomPickerOpen, setTomPickerOpen] = useState(false);
  const [scalePracticeOpen, setScalePracticeOpen] = useState(false);
  const [prefersTabs, setPrefersTabs] = useState(true);
  
  // Scraped original chords
  const [originalChords, setOriginalChords] = useState<string[]>([]);

  // Versões da mesma música (mesmo título, slugs diferentes)
  const [songVersions, setSongVersions] = useState<Song[]>([]);
  
  // New features
  /* A detecção inteira fica no estado, não só o rótulo: a confiança e os candidatos são o
     que permite ao painel oferecer alternativas em vez de afirmar um tom que pode não ser
     o certo. `songKey` continua existindo, derivado, porque é o que todo o resto consome. */
  const [deteccao, setDeteccao] = useState<DeteccaoTom | null>(null);
  const songKey = deteccao?.key ?? '';
  const [variationIndices, setVariationIndices] = useState<Record<string, number>>({});
  const [infoPopupChord, setInfoPopupChord] = useState<string | null>(null);
  const [voicingFilter, setVoicingFilter] = useState<VoicingFilter>(DEFAULT_FILTER);
  const [filterPopupOpen, setFilterPopupOpen] = useState(false);
  const [lockedVariations, setLockedVariations] = useState<Record<string, number>>({});
  const [excludedFromFilter, setExcludedFromFilter] = useState<Record<string, true>>({});
  // User-edited custom chord shapes (override the generated voicing), keyed by chord name.
  const [customVoicings, setCustomVoicings] = useState<Record<string, number[]>>({});
  const [editorChord, setEditorChord] = useState<{ name: string; frets: number[] } | null>(null);
  const editorSession = useEditorSession();
  const [chordRankingsById, setChordRankingsById] = useState<Record<string, ChordRankEntry[]>>({});
  const [curatingChordId, setCuratingChordId] = useState<string | null>(null);

  // Favoritos de voicing (voto do público). Duas metades independentes:
  //   • favoritesById — contagem pública, vinda do servidor, some se o backend não responde
  //   • myFavoriteKeys — o que ESTE navegador votou, do localStorage, sempre disponível
  // A estrela acende pela segunda; o número ao lado vem da primeira.
  const [favoritesById, setFavoritesById] = useState<Record<string, ChordFavoriteEntry[]>>({});
  // Um mapa só cobre todos os acordes e todas as músicas, então nada precisa ser recarregado
  // ao trocar de cifra: o toggle devolve o mapa novo e é o único que escreve aqui.
  const [myFavorites, setMyFavorites] = useState<MyFavoritesMap>(() => readAllMyFavorites());
  const [favoritingChordId, setFavoritingChordId] = useState<string | null>(null);
  const [voicingOrderMode, setVoicingOrderMode] = useState<VoicingOrderMode>(() => readVoicingOrderMode());

  // Sequence save/load states
  const [seqModalOpen, setSeqModalOpen] = useState<'save' | 'load' | null>(null);
  const [savedHash, setSavedHash] = useState<string | null>(null);
  const [loadHashInput, setLoadHashInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingSeq, setIsLoadingSeq] = useState(false);
  // Chave do dicionário, não a frase: guardar texto congelaria o idioma em que a falha
  // aconteceu.
  const [seqError, setSeqError] = useState<'salvar' | 'hash' | 'deletar' | null>(null);
  const [copied, setCopied] = useState(false);
  const [recentSeqs, setRecentSeqs] = useState<RecentSequencia[]>(() => getRecentSequencias());

  // Instrument and Tuning states — default vem da preferência salva no onboarding (App.tsx)
  const [selectedInstId, setSelectedInstId] = useState<string>(() => {
    const savedId = getPreferredInstrumentId();
    return PRESET_INSTRUMENTS.find(i => i.id === savedId)?.id || PRESET_INSTRUMENTS[0].id;
  });
  const [selectedTuningId, setSelectedTuningId] = useState<string>(() => {
    const savedId = getPreferredInstrumentId();
    const inst = PRESET_INSTRUMENTS.find(i => i.id === savedId) || PRESET_INSTRUMENTS[0];
    return inst.defaultTuningId || inst.tunings[0].id;
  });

  // BPM / auto-scroll / loop
  const [localBpm, setLocalBpm] = useState<number | null>(null);
  const [autoScroll, setAutoScroll] = useState(false);
  const showSyncedChords = useInterfaceStore(s => s.acordesSincronizados);
  const setAcordesSincronizados = useInterfaceStore(s => s.setAcordesSincronizados);
  // No telefone os diagramas tomam um terço da tela; quem já sabe os acordes recolhe e fica assim.
  const [faixaGuardada, setFaixaGuardada] = useState(() => {
    try { return localStorage.getItem(CHAVE_FAIXA_DE_ACORDES) !== '0'; } catch { return true; }
  });
  const faixaDeAcordes = !isMobile || faixaGuardada;
  const alternarFaixaDeAcordes = () => {
    const aberta = !faixaGuardada;
    setFaixaGuardada(aberta);
    try { localStorage.setItem(CHAVE_FAIXA_DE_ACORDES, aberta ? '1' : '0'); } catch { /* vale só na sessão */ }
  };
  const toggleSyncedChords = () => setAcordesSincronizados(!showSyncedChords);
  // Player fixo: encaixa embaixo do painel de acordes, na coluna da direita, em vez de flutuar.
  const playerFixo = useInterfaceStore(s => s.playerFixo);
  const setPlayerFixo = useInterfaceStore(s => s.setPlayerFixo);
  const alternarPlayerFixo = () => setPlayerFixo(!playerFixo);
  // Vídeo fixo: a janela do YouTube encaixa na mesma coluna, acima do reprodutor.
  const videoFixo = useInterfaceStore(s => s.videoFixo);
  const setVideoFixo = useInterfaceStore(s => s.setVideoFixo);
  const alternarVideoFixo = useCallback(() => setVideoFixo(!useInterfaceStore.getState().videoFixo), [setVideoFixo]);
  const [encaixeVideo, setEncaixeVideo] = useState<HTMLDivElement | null>(null);
  // Mesmo limite da container query que mostra a coluna de acordes (Cifras.css).
  const { ref: layoutCifraRef, cabe: colunaDireitaCabe } = useLarguraMinima<HTMLDivElement>(900);
  const [melodyView, setMelodyView] = useState(readMelodyView);
  const toggleMelody = (part: keyof MelodyView) => {
    // Atualização funcional: duas partes trocadas em seguida não se atropelam.
    setMelodyView(prev => {
      const next = { ...prev, [part]: !prev[part] };
      // O bloqueio de armazenamento não deve impedir a visualização nesta sessão.
      try { localStorage.setItem(MELODY_VIEW_KEY, JSON.stringify(next)); } catch { /* A escolha continua em memória. */ }
      return next;
    });
  };
  const hideMelody = (parts: readonly (keyof MelodyView)[]) => {
    setMelodyView(prev => {
      const next = { ...prev };
      for (const part of parts) next[part] = false;
      try { localStorage.setItem(MELODY_VIEW_KEY, JSON.stringify(next)); } catch { /* A escolha continua em memória. */ }
      return next;
    });
  };
  const [scrollMult, setScrollMult] = useState(1);
  const [loopA, setLoopA] = useState<number | null>(null);
  /** O mesmo loop em segundos: `loopA` e `loopB` são alturas na página. */
  const [loopTempos, setLoopTempos] = useState<{ a?: number; b?: number }>({});
  const [loopB, setLoopB] = useState<number | null>(null);
  const [maxScroll, setMaxScroll] = useState(0);
  // A prévia vem do editor de timing pelo localStorage, e é de UMA música: o estado guarda
  // de qual, e trocar de rota relê no próprio render, sem o render extra de um efeito.
  // Com o artista: há centenas de músicas diferentes com o mesmo nome.
  const timingSlug = `${artistSlug}/${songSlug}`;
  const [previa, setPrevia] = useState(() => ({ slug: timingSlug, timing: lerPreviaTiming(timingSlug) }));
  if (songSlug && previa.slug !== timingSlug) setPrevia({ slug: timingSlug, timing: lerPreviaTiming(timingSlug) });
  const previewTiming = previa.timing;
  const setPreviewTiming = (timing: TimingContribution | null) => setPrevia({ slug: timingSlug, timing });
  const [bestTimingResult, setBestTimingResult] = useState<{ slug: string; timing: TimingContribution | null } | null>(null);
  const bestTiming = bestTimingResult?.slug === timingSlug ? bestTimingResult?.timing : null;
  const [scrollChoice, setScrollChoice] = useState<ScrollTimingChoice | null>(null);
  const [scrollChooser, setScrollChooser] = useState<(ReturnType<typeof buildScrollTimingChoices> & { switching: boolean }) | null>(null);
  const timingMedia = previewTiming ?? (scrollChoice ? scrollChoice.timing : bestTiming) ?? null;
  // O Treinar segue a gravação quando há timing; sem ele, só abre o vídeo (handleTraining).
  // Saída do pipeline de geração (api/gerar.py grava video_source = 'gerado').
  const cifraGerada = cifra?.video_source === 'gerado';
  const treinoEstado: EstadoTreino = bestTimingResult?.slug !== timingSlug ? 'carregando' : bestTiming ? 'sincronizado' : 'semTiming';
  const beats = useMemo(() => trustedBeats(timingMedia), [timingMedia]);
  const [showPulse, setShowPulse] = useState(() => {
    try { return localStorage.getItem('viola_show_pulse') === '1'; } catch { return false; }
  });
  const togglePulse = () => {
    const next = !showPulse;
    setShowPulse(next);
    try { localStorage.setItem('viola_show_pulse', next ? '1' : '0'); } catch { /* Mantém a escolha nesta sessão se o navegador bloquear o armazenamento. */ }
  };
  const internalTiming = timingMedia?.variant === 'sem_dedilhado';
  const tabsForcedHidden = autoScroll && internalTiming;
  // A preferência fica guardada enquanto o relógio encurtado exige a cifra sem tabs.
  const showTabs = prefersTabs && !tabsForcedHidden;
  const toggleTabs = () => setPrefersTabs(value => !value);
  const lineMode = (timingMedia?.phrases?.length ?? 0) >= (scrollChoice && !previewTiming ? 1 : 2)
    || !!timingMedia?.instrumentalSections.some(section => section.mediaTimestampStart != null && section.mediaTimestampEnd != null);
  const scrollTimeline = useMemo(() => timingMedia ? buildScrollTimeline(timingMedia) : [], [timingMedia]);
  const repeatRanges = useMemo(() =>
    lineMode && timingMedia ? getRepeatRanges(timingMedia.loops ?? [], timingMedia.phrases) : [],
    [lineMode, timingMedia]);
  const { bracketLanes, bracketPadding } = useMemo(() => {
    const lastLines: number[] = [];
    const bracketLanes = new Map<RepeatRange, number>();
    // Reserva outra coluna quando duas chaves dividem linhas, para os totais ficarem legíveis.
    for (const range of [...repeatRanges].sort((a, b) => a.startLine - b.startLine)) {
      const freeLane = lastLines.findIndex(endLine => endLine < range.startLine);
      const lane = freeLane < 0 ? lastLines.length : freeLane;
      lastLines[lane] = range.endLine;
      bracketLanes.set(range, lane);
    }
    return { bracketLanes, bracketPadding: lastLines.length ? (isMobile ? 16 + lastLines.length * 8 : 12 + lastLines.length * 28) : undefined };
  }, [repeatRanges, isMobile]);
  const [repeatBrackets, setRepeatBrackets] = useState<RepeatBracket[]>([]);
  const [lineRepeat, setLineRepeat] = useState<{ timing: TimingContribution } | null>(null);
  useEffect(() => {
    if (!lineRepeat) return;
    const timer = window.setTimeout(() => {
      setLineRepeat(current => current === lineRepeat ? null : current);
    }, LINE_REPEAT_MS);
    return () => window.clearTimeout(timer);
  }, [lineRepeat]);
  // Relato de timing com problema: guarda o ponto do vídeo de quando a pessoa clicou.
  const [relatoTiming, setRelatoTiming] = useState<{ id: string; tempo: number | null } | null>(null);
  // Conferência de versos aberta. Vale só para o timing em que foi aberta; `vez` reabre em outra linha.
  const [conferindo, setConferindo] = useState<{ timingId: string; linha: number | null; vez: number } | null>(null);
  const conferenciaAberta = conferindo !== null && conferindo.timingId === timingMedia?.id;
  // Contexto congelado ao abrir o relato de bug: é o estado da tela quando a pessoa viu o erro.
  const [relatoCifra, setRelatoCifra] = useState<ContextoRelato | null>(null);
  const idioma = useIdioma();
  let syncLabel: string | null = null;
  if (timingMedia && (lineMode || scrollChoice)) {
    syncLabel = internalTiming ? t('cifra.linhaSincronizadaSemDedilhado')
      : timingMedia.source === 'auto' ? t('cifra.linhaSincronizadaAuto')
      : t('cifra.linhaSincronizadaComunidade', { apelido: timingMedia.editorAlias?.trim() || t('timing.apelidoPlaceholder') });
  }
  // Source em vídeo: painel aberto sob demanda e duração medida no player (só existe
  // depois que o músico abre o vídeo — ninguém carrega um iframe do YouTube sem pedir).
  const [showVideo, setShowVideo] = useState(false);
  const [trainingPlayback, setTrainingPlayback] = useState(false);
  const [trainingSession, setTrainingSession] = useState(0);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  // Medir a duração no YouTube depende de JS não-livre: a rolagem pergunta antes.
  const ytConsent = useYouTubeJsConsent();
  const [askScrollConsent, setAskScrollConsent] = useState(false);
  const [scrollFrac, setScrollFrac] = useState(0);
  const [lyricsPopup, setLyricsPopup] = useState<ChordAnchor | null>(null);
  const [currentSection, setCurrentSection] = useState<string | null>(null);
  // Transporte: relógio exibido, duração total e seções (para a barra de posição)
  const [elapsedDisplay, setElapsedDisplay] = useState(0);
  const activeSegment = scrollTimeline[currentPhraseIndex(scrollTimeline, elapsedDisplay)];
  const activeInstrumental = autoScroll && activeSegment?.instrumental && elapsedDisplay < activeSegment.endTime ? activeSegment : null;
  const [sectionMarker, setSectionMarker] = useState<{ line: number; top: number } | null>(null);
  const activeRepeat = autoScroll ? repeatPassAtTime(repeatRanges, elapsedDisplay) : null;
  const repeatLabel = activeRepeat ? t('cifra.rolagemRepeticaoPassagem', activeRepeat)
    : autoScroll && lineMode && lineRepeat?.timing === timingMedia ? t('cifra.rolagemRepeticao') : null;
  const [estimatedTotalTime, setTotalTime] = useState(0);
  const totalTime = lineMode && timingMedia
    ? Math.max(timingMedia.duration, scrollTimeline.at(-1)?.endTime ?? 0)
    : estimatedTotalTime;
  const [sections, setSections] = useState<SectionEntry[]>([]);
  // true enquanto o músico está reposicionando a tela (motor em silêncio)
  const [userSeeking, setUserSeeking] = useState(false);

  // Refs
  const pageRef = useRef<HTMLDivElement>(null);
  const touchHeldRef = useRef(false);
  const lastTouchRef = useRef(-Infinity);
  const contentRef = useRef<HTMLDivElement>(null);
  const { ref: painelColanteRef, top: painelColanteTop } = usePainelColante<HTMLElement>();
  const bestTimingRequestRef = useRef<Promise<TimingContribution | null> | null>(null);
  const scrollRequestRef = useRef<AbortController | null>(null);
  const scrollStartRef = useRef<{ reanchor: boolean; seekSource: boolean } | null>(null);
  const tabPositionRef = useRef<{ line: string; top: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const explicitSeekRef = useRef(false);
  const prevTimeRef = useRef<number | null>(null);
  const chordMapRef = useRef<Array<{ chordY: number; time: number }>>([]);
  const lineMapRef = useRef<ViewerLineAnchor[]>([]);
  const mappedTimingRef = useRef<TimingContribution | null>(null);
  const lineMotionRef = useRef<{ from: number; to: number; start: number; elastic?: boolean } | null>(null);
  // Arraste no telefone: de onde saiu (para cancelar ou voltar) e o ícone central.
  const gestureOriginRef = useRef<{ time: number; y: number } | null>(null);
  const elasticNextRef = useRef(false);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const [scrollCue, setScrollCue] = useState<(ScrollCueState & { origin: number }) | null>(null);
  const lineLoopRef = useRef<{ a?: number; b?: number }>({});
  const videoClockRef = useRef<SourceVideoClock | null>(null);
  const videoNavigationSeekRef = useRef<((time: number) => void) | null>(null);
  const videoSeekRef = useRef<{ time: number; expires: number } | null>(null);
  const sectionTimelineRef = useRef<SectionEntry[]>([]);
  const prevSectionRef = useRef<string | null>(null);
  const lyricsPopupRef = useRef<HTMLDivElement>(null);
  const popupCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Card preso pela engrenagem de tamanho: só o clique fora (ou rolar) o fecha.
  const popupPresoRef = useRef(false);
  const marcarPopupPreso = useCallback((preso: boolean) => {
    popupPresoRef.current = preso;
    if (preso && popupCloseTimer.current) { clearTimeout(popupCloseTimer.current); popupCloseTimer.current = null; }
  }, []);
  // Transporte — driveY é o alvo em float (acumular em px inteiros trava o
  // rolamento lento no arredondamento); appliedY é o último Y que NÓS escrevemos,
  // e serve para distinguir movimento nosso de movimento do músico.
  const driveYRef = useRef(0);
  const appliedYRef = useRef(0);
  const lastGestureRef = useRef(-Infinity);
  const seekingRef = useRef(false);
  const totalTimeRef = useRef(0);
  const videoDurationRef = useLatest(videoDuration);
  const lastClockAtRef = useRef(0);
  // Lidos pelo laço do rAF: a troca de acorde no painel sai no quadro certo, e o painel acompanha a rolagem sem esperar o evento de scroll.
  const chordTimelineRef = useRef<readonly TimedChord[]>([]);
  const syncedPanelFrameRef = useRef<((time: number) => void) | null>(null);
  const melodyFrameRef = useRef<((time: number) => void) | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const railDragRef = useRef(false);
  // Espelhos para o laço do rAF, que vive entre renders e precisa ler o valor atual.
  const scrollMultRef = useLatest(scrollMult);
  const autoScrollRef = useLatest(autoScroll);
  const isMobileRef = useLatest(isMobile);
  const loopARef = useLatest(loopA);
  const loopBRef = useLatest(loopB);
  const cifraForRaf = useLatest(cifra);

  useEffect(() => {
    const engine = AudioEngine.getInstance();
    const voices = AudioEngine.getAvailableVoices();

    let targetVoiceId = 'violao-nylon';
    if (selectedInstId === 'viola') {
      targetVoiceId = 'violao-aco';
    } else if (selectedInstId === 'piano') {
      targetVoiceId = 'piano';
    }

    const voice = voices.find(v => v.id === targetVoiceId);
    if (voice) {
      engine.setVoice(voice);
    }
  }, [selectedInstId]);

  useEffect(() => {
    if (artistSlug && songSlug) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      setFalha(null);
      // Sem isto, se a próxima música falhasse, a anterior continuava na tela sob o endereço novo.
      setCifra(null);
      setTransposeOffset(0);
      let vivo = true;
      getCifra(artistSlug, songSlug).then((data) => {
        if (!vivo) return;
        setCifra(data);
        
        // A sequência completa (com repetições, na ordem) alimenta a detecção de tom, que
        // decide por frequência e repouso; a lista sem repetição alimenta os diagramas.
        const todosOsAcordes = acordesDaCifra(data.content_html);
        setOriginalChords(acordesDistintos(todosOsAcordes));
        setDeteccao(detectKey(todosOsAcordes));

        setLoading(false);
        incrementView(artistSlug, songSlug).catch(console.error);
      }).catch(err => {
        if (!vivo) return;
        console.error(err);
        setFalha(tipoDeFalha(err));
        setLoading(false);
      });
      return () => { vivo = false; };
    }
  }, [artistSlug, songSlug, tentativa]);

  // Carrega as versões da música (mesmo título) para o seletor de versão
  useEffect(() => {
    if (!artistSlug || !cifra?.title) return;
    const titleKey = cifra.title.trim().toLowerCase();
    getSongs(artistSlug)
      .then(all => setSongVersions(all.filter(s => s.title.trim().toLowerCase() === titleKey)))
      .catch(() => setSongVersions([]));
  }, [artistSlug, cifra?.title]);

  /**
   * Favoritar é um toggle: o mesmo botão tira da estante.
   *
   * O coração agora acende pelo estado DESTE usuário (a lista local), não mais por
   * `cifra.favorited > 0` — aquele é o contador público, e mostrava coração cheio em
   * qualquer música popular mesmo para quem nunca a favoritou.
   *
   * A gravação local acontece dentro de `toggleCifraFavorite`, antes da rede: a estante é
   * do navegador e não pode ficar esperando um servidor para responder a um clique.
   */
  const handleFavorite = async () => {
    if (!artistSlug || !songSlug || isFavoriting || !cifra) return;
    setIsFavoriting(true);
    const wasFavorited = isFavorited;
    try {
      const result = await toggleCifraFavorite({
        artistSlug,
        songSlug,
        title: cifra.title,
        artistName: null,
        versionName: cifra.version_name ?? null,
        // O tom em que a cifra está AGORA vai junto. Favoritar quase sempre acontece
        // depois de achar o tom que serve à voz — guardar a música e jogar fora essa
        // parte obrigaria a refazer o ajuste toda vez que ela fosse reaberta.
        transpose: shortestTranspose(transposeOffset),
        originalKey: songKey || null,
      });
      // O contador na tela é público; só faz sentido mexer nele quando o servidor confirmou.
      if (!result.offline) {
        setCifra(prev => prev && {
          ...prev,
          favorited: result.count ?? Math.max(0, (prev.favorited || 0) + (wasFavorited ? -1 : 1)),
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsFavoriting(false);
    }
  };

  /**
   * A cifra abre no tom guardado na estante.
   *
   * Sem isto o tom favoritado seria enfeite de lista: o músico ajustaria de novo toda vez.
   * O `useRef` guarda em QUE música o tom já foi aplicado, para que isto aconteça uma vez
   * por cifra aberta — e não desfaça o ajuste seguinte, feito à mão pelo usuário.
   *
   * Roda depois do carregamento porque o efeito que busca a cifra zera a transposição ao
   * trocar de rota; aplicar antes seria escrever num valor que ainda vai ser sobrescrito.
   */
  const tomAplicadoRef = useRef<string | null>(null);
  useEffect(() => {
    if (!cifra || !artistSlug || !songSlug) return;
    const chave = favoriteKey(artistSlug, songSlug);
    if (tomAplicadoRef.current === chave) return;
    tomAplicadoRef.current = chave;
    const salvo = findEntry(favoritesStore, artistSlug, songSlug)?.transpose ?? 0;
    // Exceção consciente: o tom salvo só pode ser aplicado depois que a cifra chega (o efeito
    // de carga zera a transposição) e uma vez por música, controlado pelo ref acima.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (salvo !== 0) setTransposeOffset(salvo);
    // `favoritesStore` de propósito FORA das dependências: ele muda a cada escrita na
    // estante (salvar o tom, favoritar, sincronizar), e reagir a isso reaplicaria o tom
    // por cima do que o músico acabou de escolher. O ref já garante a única passagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cifra, artistSlug, songSlug]);

  /**
   * Cifra escrita para viola (versão "Viola", do Cifras de Viola) abre em viola, na afinação
   * da tablatura, sem mexer na preferência salva: a próxima cifra comum volta ao instrumento
   * de sempre. Uma vez por cifra aberta, para a troca feita à mão valer em seguida.
   */
  const instrumentoAplicadoRef = useRef<number | null>(null);
  const instrumentoForcadoRef = useRef(false);
  useEffect(() => {
    if (!cifra) return;
    // Pelo id da cifra carregada, não pela rota: ao trocar de música a rota muda antes da
    // cifra nova chegar, e decidir com a anterior ainda na tela aplicaria o instrumento dela.
    if (instrumentoAplicadoRef.current === cifra.id) return;
    instrumentoAplicadoRef.current = cifra.id;
    const daCifra = instrumentoDaCifra(cifra, songSlug);
    if (daCifra) {
      instrumentoForcadoRef.current = true;
      // Mesma exceção do tom salvo: depende da cifra carregada e roda uma vez por música.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedInstId(daCifra.instId);
      setSelectedTuningId(daCifra.tuningId);
      setTabPosIdx(0);
    } else if (instrumentoForcadoRef.current) {
      instrumentoForcadoRef.current = false;
      const preferido = PRESET_INSTRUMENTS.find(i => i.id === getPreferredInstrumentId()) || PRESET_INSTRUMENTS[0];
      setSelectedInstId(preferido.id);
      setSelectedTuningId(preferido.defaultTuningId || preferido.tunings[0].id);
      setTabPosIdx(0);
    }
    // songSlug fica fora: só conta junto com a cifra que acabou de chegar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cifra]);

  /**
   * Busca de antemão a cifra seguinte (e a anterior) da lista.
   *
   * É o que faz "Próxima" abrir sem espera mesmo para quem não mandou salvar nada: enquanto
   * a pessoa toca, o navegador já trouxe o que vem depois. `getCifra` guarda o resultado na
   * memória da aba, então o clique seguinte não toca a rede.
   *
   * Só os VIZINHOS, não a lista toda: puxar quarenta cifras porque alguém abriu uma seria
   * gastar o dado de quem está no celular e martelar uma API pequena por causa de uma
   * intenção que ainda não existe. Quem quer a lista inteira tem o botão em /favoritos.
   *
   * Silencioso e sem estado: falhar aqui não muda nada na tela — a busca de verdade
   * acontece quando o músico clicar.
   */
  useEffect(() => {
    if (!naLista) return;
    const alvos = [naLista.proxima, naLista.anterior].filter((c): c is string => Boolean(c));
    // Um quadro de folga para não competir com o carregamento da cifra que está sendo lida.
    const t = setTimeout(() => {
      for (const caminho of alvos) {
        const [, , artista, ...resto] = caminho.split('/');
        if (artista && resto.length) void getCifra(artista, resto.join('/')).catch(() => {});
      }
    }, 600);
    return () => clearTimeout(t);
  }, [naLista]);

  /** Guarda na estante o tom que está na tela. Local, imediato, sem rede. */
  const salvarTomAtual = () => {
    if (!artistSlug || !songSlug) return;
    updateStore(store =>
      setEntryTom(store, favoriteKey(artistSlug, songSlug), shortestTranspose(transposeOffset), songKey || null)
    );
  };

  const estadoTom = estadoTomSalvo(isFavorited, transposeOffset, tomSalvo);

  // Desabilita restauração de scroll do browser — após Ctrl+R o scroll voltaria
  // para a posição anterior, desincronizando o auto-scroll com o topo da cifra.
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    return () => { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; };
  }, []);

  // Trocar de instrumento aqui também vira a preferência padrão (mesma chave que o
  // onboarding do App grava) — senão a próxima cifra reabre no instrumento antigo.
  const handleInstrumentChange = (instId: string) => {
    const newInst = PRESET_INSTRUMENTS.find(i => i.id === instId);
    if (!newInst) return;
    setSelectedInstId(newInst.id);
    setSelectedTuningId(newInst.defaultTuningId || newInst.tunings[0].id);
    setTabPosIdx(0);
    setPreferredInstrumentId(newInst.id);
  };

  // ── Transporte ──────────────────────────────────────────────────────────────
  // Invariante do sistema: o playhead (elapsedRef) e a posição da tela são duas
  // vistas da mesma coisa. O motor escreve a tela a partir do playhead; qualquer
  // movimento que não veio do motor reancora o playhead na tela — é isso que faz
  // "rolar com o dedo" virar um seek em vez de uma briga com o rAF.
  const syncPlayheadToScroll = useCallback(() => {
    const y = window.scrollY;
    driveYRef.current = y;
    appliedYRef.current = y;
    const lines = lineMapRef.current;
    const map = chordMapRef.current;
    if (lines.length) elapsedRef.current = stepTimeAtY(lines, y, elapsedRef.current);
    else if (map.length >= 2) elapsedRef.current = timeAtY(map, y);
    else {
      const maxScrollY = document.documentElement.scrollHeight - window.innerHeight;
      elapsedRef.current = maxScrollY > 0 ? totalTimeRef.current * y / maxScrollY : 0;
    }
    setElapsedDisplay(elapsedRef.current);
  }, []);

  const rememberTabPosition = useCallback(() => {
    const content = contentRef.current;
    if (!content || window.scrollY === 0) return;
    const guide = window.innerHeight * READING_LINE;
    let distance = Infinity;
    for (const row of content.querySelectorAll<HTMLElement>('[data-timing-line]:not(.cifra-line-blank)')) {
      const line = row.dataset.timingLine;
      if (line === undefined) continue;
      const top = row.getBoundingClientRect().top;
      const fromGuide = Math.abs(top - guide);
      if (fromGuide < distance) {
        tabPositionRef.current = { line, top };
        distance = fromGuide;
      }
    }
  }, []);

  useLayoutEffect(() => {
    const position = tabPositionRef.current;
    tabPositionRef.current = null;
    if (!position) return;
    // A mesma linha fica na guia mesmo quando o tamanho das tabs acima dela muda.
    const row = contentRef.current?.querySelector<HTMLElement>(`[data-timing-line="${position.line}"]:not(.cifra-line-blank)`);
    if (row) window.scrollBy(0, row.getBoundingClientRect().top - position.top);
  }, [showTabs]);

  // Tocar e pausar o vídeo junto com a rolagem; e onde parar para continuar dali.
  const videoControlsRef = useRef<{ play(): void; pause(): void } | null>(null);
  const resumeRef = useRef(false);
  const handleVideoPlaybackReady = useCallback((controls: { play(): void; pause(): void } | null) => {
    videoControlsRef.current = controls;
  }, []);

  const pauseScroll = useCallback(() => {
    if (tabsForcedHidden && prefersTabs) rememberTabPosition();
    // Parar a rolagem e deixar o vídeo tocando descasava os dois; o tempo do vídeo pausado
    // é o ponto de onde a rolagem continua.
    videoControlsRef.current?.pause();
    resumeRef.current = true;
    setAutoScroll(false);
  }, [prefersTabs, rememberTabPosition, tabsForcedHidden]);

  const startScroll = useCallback((choice: ScrollTimingChoice | null, switching = false) => {
    const hidesTabs = choice?.timing?.variant === 'sem_dedilhado' && prefersTabs;
    if (hidesTabs) rememberTabPosition();
    const changedChoice = choice && (choice.id !== scrollChoice?.id || choice.timing?.updatedAt !== timingMedia?.updatedAt);
    const moved = window.scrollY !== appliedYRef.current;
    scrollStartRef.current = { reanchor: Boolean(hidesTabs || switching || changedChoice || moved), seekSource: switching };
    if (changedChoice) lineLoopRef.current = {};
    if (choice) {
      setScrollChoice(choice);
      if (previewTiming) {
        setPrevia({ slug: timingSlug, timing: null });
        try { localStorage.removeItem(`viola_preview_timing_${timingSlug}`); } catch { /* A seleção vale mesmo com o armazenamento bloqueado. */ }
      }
    }
    setScrollChooser(null);
    setConferindo(null);
    if (choice?.timing ?? previewTiming) pageRef.current?.focus({ preventScroll: true });
    setAutoScroll(true);
  }, [prefersTabs, previewTiming, rememberTabPosition, scrollChoice?.id, timingSlug, timingMedia?.updatedAt]);

  const openScrollChooser = useCallback(async (switching: boolean) => {
    if (!songSlug || !cifra || scrollRequestRef.current) return;
    if (switching && autoScroll) pauseScroll();
    resumeRef.current = false;  // outra escolha de timing começa do zero
    const request = new AbortController();
    scrollRequestRef.current = request;
    const bestRequest = bestTimingRequestRef.current;
    const timings = await fetchTimings(songSlug, request.signal).catch(() => null);
    if (request.signal.aborted) return;
    const best = timings?.length === 0 ? null : await (bestRequest ?? Promise.resolve(bestTiming ?? null));
    if (request.signal.aborted) return;
    scrollRequestRef.current = null;
    // Se a lista estiver indisponível, o melhor timing ainda pode ser usado.
    const available = timings ? timingsDaCifra(timings, cifra.video_url, best) : best ? [best] : [];
    if (!available.length) {
      startScroll(DEFAULT_SCROLL_TIMING, switching);
      return;
    }
    let remembered: string | null = null;
    try { remembered = localStorage.getItem(`viola_scroll_choice_${songSlug}`); } catch { /* O melhor timing continua disponível. */ }
    const lineTypes = cifraTimingLines(cifra.content_html).map(classifyLine);
    setScrollChooser({ ...buildScrollTimingChoices(available, lineTypes, best, remembered), switching });
  }, [autoScroll, bestTiming, cifra, pauseScroll, songSlug, startScroll]);

  const handleTraining = useCallback(async () => {
    if (!songSlug || !cifra || scrollRequestRef.current) return;
    setFolhaAberta(null);
    // O treino decide sozinho o timing: a escolha da rolagem aberta só ficaria no caminho.
    setScrollChooser(null);
    const request = new AbortController();
    scrollRequestRef.current = request;
    const [timings, best] = await Promise.all([
      fetchTimings(songSlug, request.signal).catch(() => null),
      bestTimingRequestRef.current ?? Promise.resolve(bestTiming),
    ]);
    if (request.signal.aborted) return;
    scrollRequestRef.current = null;
    const available = timings ? timingsDaCifra(timings, cifra.video_url, best) : best ? [best] : [];
    const { choices } = buildScrollTimingChoices(available, cifraTimingLines(cifra.content_html).map(classifyLine), best ?? null, null);
    const choice = chooseTrainingTiming(choices, best ?? null);
    // Sem timing sincronizado, mas com vídeo: a rolagem estimada pela duração acompanha bem
    // o vídeo, então o treino liga as duas coisas. Sem vídeo nenhum, só alterna o painel.
    if (!choice && !cifra.video_url) { setShowVideo(value => !value); return; }
    // Começar na gravação evita que a posição de leitura anterior escolha outra passagem do refrão.
    window.scrollTo(0, 0);
    elapsedRef.current = choice?.timing?.audioStart ?? 0;
    setElapsedDisplay(elapsedRef.current);
    appliedYRef.current = window.scrollY;
    lastGestureRef.current = -Infinity;
    startScroll(choice);
    scrollStartRef.current = { reanchor: false, seekSource: false };
    if (choice) try { localStorage.setItem(`viola_scroll_choice_${songSlug}`, choice.id); } catch { /* A sessão mantém a escolha. */ }
    setShowVideo(true);
    setTrainingPlayback(Boolean(choice?.timing?.mediaUrl || cifra.video_url));
    setTrainingSession(value => value + 1);
  }, [songSlug, cifra, bestTiming, startScroll]);

  const confirmScrollTiming = (choice: ScrollTimingChoice) => {
    try { localStorage.setItem(`viola_scroll_choice_${songSlug}`, choice.id); } catch { /* A escolha vale para esta sessão. */ }
    startScroll(choice, scrollChooser?.switching);
  };

  const handleToggleAutoScroll = useCallback(() => {
    if (scrollRequestRef.current) return;
    setFolhaAberta(null);
    if (autoScroll) pauseScroll();
    else if (resumeRef.current && (scrollChoice || previewTiming)) {
      // Continuar: o mesmo timing, do ponto em que parou, sem perguntar de novo.
      startScroll(scrollChoice ?? null);
      videoControlsRef.current?.play();
    }
    else if (previewTiming) startScroll(null);
    else void openScrollChooser(false);
  }, [autoScroll, openScrollChooser, pauseScroll, previewTiming, scrollChoice, startScroll]);

  const handleVideoClock = useCallback((clock: SourceVideoClock | null) => {
    videoClockRef.current = clock;
  }, []);

  const handleVideoSeekReady = useCallback((seek: ((time: number) => void) | null) => {
    videoNavigationSeekRef.current = seek;
  }, []);

  const seekVideo = useCallback((time: number) => {
    const clock = videoClockRef.current;
    const seek = videoNavigationSeekRef.current ?? clock?.seek;
    if (!seek) return;
    // O iframe pode devolver o tempo antigo por alguns quadros depois de seekTo.
    videoSeekRef.current = { time, expires: performance.now() + 700 };
    seek(time);
  }, []);

  // A barra reposiciona a tela. Os atalhos em segundos preservam o tempo exato
  // mesmo quando vários segundos da música apontam para a mesma linha.
  const seekToY = useCallback((y: number) => {
    explicitSeekRef.current = true;
    const maxSc = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo(0, Math.max(0, Math.min(y, maxSc)));
    lastGestureRef.current = -Infinity;
    syncPlayheadToScroll();
    if (lineMapRef.current.length) {
      lineMotionRef.current = null;
      seekVideo(elapsedRef.current);
    }
  }, [seekVideo, syncPlayheadToScroll]);

  const seekToTime = useCallback((t: number) => {
    explicitSeekRef.current = true;
    const lines = lineMapRef.current;
    const map = chordMapRef.current;
    const maxSc = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (lines.length) {
      lineMotionRef.current = null;
      elapsedRef.current = Math.max(0, Math.min(t, totalTimeRef.current));
      // Com a rolagem ligada o laço leva a tela até a linha; pausada, ela vai direto.
      if (!autoScrollRef.current) window.scrollTo(0, Math.max(0, Math.min(stepYAtTime(lines, elapsedRef.current), maxSc)));
      driveYRef.current = appliedYRef.current = window.scrollY;
      lastGestureRef.current = -Infinity;
      setElapsedDisplay(elapsedRef.current);
      // O transporte pausado não tem rAF para atualizar o destaque após um atalho.
      contentRef.current?.querySelectorAll(`.${LINE_HIGHLIGHT}`).forEach(row => row.classList.remove(LINE_HIGHLIGHT));
      lines[currentPhraseIndex(lines, elapsedRef.current)]?.highlight.forEach(row => row.classList.add(LINE_HIGHLIGHT));
      syncedPanelFrameRef.current?.(elapsedRef.current);
      seekVideo(elapsedRef.current);
    } else if (map.length >= 2) {
      seekToY(yAtTime(map, Math.max(0, t), maxSc));
    } else {
      seekToY(totalTimeRef.current > 0 ? (t / totalTimeRef.current) * maxSc : 0);
    }
  }, [autoScrollRef, seekToY, seekVideo]);

  const handleRestart = useCallback(() => {
    if (lineMapRef.current.length) { seekToTime(0); return; }
    window.scrollTo(0, 0);
    elapsedRef.current = 0;
    lastGestureRef.current = -Infinity;
    syncPlayheadToScroll();
  }, [seekToTime, syncPlayheadToScroll]);

  const seekBySeconds = useCallback((delta: number) => {
    if (lineMapRef.current.length) {
      const currentTime = window.scrollY === appliedYRef.current
        ? elapsedRef.current
        : stepTimeAtY(lineMapRef.current, window.scrollY, elapsedRef.current);
      seekToTime(currentTime + delta);
      return;
    }
    const map = chordMapRef.current;
    if (map.length < 2) { seekToY(window.scrollY + delta * 60); return; }
    const maxSc = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const t = Math.max(0, Math.min(timeAtY(map, window.scrollY) + delta, totalTimeRef.current));
    seekToY(yAtTime(map, t, maxSc));
  }, [seekToTime, seekToY]);

  const markLoop = (point: 'a' | 'b') => {
    const lines = lineMapRef.current;
    let y = window.scrollY;
    let time = elapsedRef.current;
    if (lines.length) {
      time = y === appliedYRef.current ? elapsedRef.current : stepTimeAtY(lines, y, elapsedRef.current);
      lineLoopRef.current[point] = time;
      y = Math.max(0, stepYAtTime(lines, time));
    }
    setLoopTempos(atual => ({ ...atual, [point]: time }));
    if (point === 'a') setLoopA(y);
    else setLoopB(y);
  };

  const clearLoop = () => {
    setLoopTempos({});
    lineLoopRef.current = {};
    setLoopA(null);
    setLoopB(null);
  };

  // Barra de posição: a fração vertical do clique/arraste vira posição na cifra.
  const seekFromRail = useCallback((clientY: number) => {
    const rect = railRef.current?.getBoundingClientRect();
    if (!rect || rect.height === 0) return;
    const frac = Math.max(0, Math.min((clientY - rect.top) / rect.height, 1));
    const maxSc = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    seekToY(frac * maxSc);
  }, [seekToY]);

  const handleRailPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    railDragRef.current = true;
    seekFromRail(e.clientY);
  };
  const handleRailPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (railDragRef.current) seekFromRail(e.clientY);
  };
  const handleRailPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    railDragRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // Motor de rolamento: interpola posição pelo mapa de acordes (velocidade
  // não-uniforme) ou usa velocidade constante como fallback quando o mapa está
  // vazio. Cede a tela ao músico assim que ele rola, e retoma do ponto onde ele
  // parou — o cronômetro NÃO é zerado ao dar play (isso é papel do ⏮).
  useEffect(() => {
    if (!autoScroll) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      prevTimeRef.current = null;
      // Exceção consciente: desligar a rolagem desmonta o laço do rAF, e o estado exibido
      // (seção atual, "procurando") sai junto com os refs do motor, no mesmo passo. Levar
      // isto ao render separaria os dois.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCurrentSection(null);
      prevSectionRef.current = null;
      seekingRef.current = false;
      setUserSeeking(false);
      return;
    }
    // Embalo: fração da velocidade alvo que o motor usa agora. O play começa em 1 (o
    // músico deu a partida, quer o tempo da música já). Depois que ele rola a mão, volta
    // a 0 e uma mola sem quique leva de volta a 1: a rolagem pega embalo em vez de sair
    // do repouso na velocidade cheia, que dá um tranco visível. Quem pediu menos
    // movimento (no sistema ou no modo desempenho) fica sem a rampa.
    const semRampa = animacoesDesligadas();
    let embalo: EstadoMola = { x: 1, v: 0 };
    let highlighted: ViewerLineAnchor | undefined;
    let manualLineSeek = false;
    let gestureCancelled = false;
    let undoUntil = 0;
    let cueKey = '';
    let ratedClock: SourceVideoClock | null = null;
    let videoRate = 1;
    let shownChord: TimedChord | null | undefined;
    let shownBeat = -1;
    const highlight = (line?: ViewerLineAnchor) => {
      if (line === highlighted) return;
      highlighted?.highlight.forEach(el => el.classList.remove(LINE_HIGHLIGHT));
      line?.highlight.forEach(el => el.classList.add(LINE_HIGHLIGHT));
      highlighted = line;
    };
    const step = (ts: number) => {
      rafRef.current = requestAnimationFrame(step);
      if (prevTimeRef.current === null) {
        // Dá um quadro para medir o layout e o mapa da escolha antes de mover a cifra.
        prevTimeRef.current = ts;
        return;
      }
      const start = scrollStartRef.current;
      if (start) {
        scrollStartRef.current = null;
        lastGestureRef.current = -Infinity;
        videoSeekRef.current = null;
        // O topo também pode ser a posição de uma linha cantada mais adiante.
        if (start.reanchor && window.scrollY === 0 && (!lineMapRef.current.length || elapsedRef.current === 0)) {
          elapsedRef.current = driveYRef.current = appliedYRef.current = 0;
          setElapsedDisplay(0);
        } else if (start.reanchor || !lineMapRef.current.length || window.scrollY !== appliedYRef.current) {
          syncPlayheadToScroll();
        }
        const timing = mappedTimingRef.current;
        const beginning = internalTiming ? elapsedRef.current : playbackStartTime(
          elapsedRef.current, timing?.audioStart, timing?.mediaType ?? null,
          explicitSeekRef.current || start.seekSource || window.scrollY !== 0,
        );
        if (beginning !== elapsedRef.current) {
          elapsedRef.current = beginning;
          setElapsedDisplay(beginning);
          seekVideo(beginning);
        }
        explicitSeekRef.current = false;
        if (start.seekSource && lineMapRef.current.length) seekVideo(elapsedRef.current);
      }
      const dt = Math.min(ts - prevTimeRef.current, 100);
      prevTimeRef.current = ts;
      const maxSc = document.documentElement.scrollHeight - window.innerHeight;
      const lines = lineMapRef.current;
      if (maxSc <= 0 && !lines.length) {
        if (internalTiming) pauseScroll();
        return;
      }
      const map = chordMapRef.current;
      const actualY = window.scrollY;

      // Movimento que não foi escrito por nós = o músico rolou a tela (roda,
      // toque, barra de rolagem, teclas de página).
      // No telefone só o dedo (e a inércia dele) conta: o Safari devolve a posição do nosso
      // próprio scrollTo com fração e atraso, e isso passava por gesto a cada troca de linha.
      const drifted = Math.abs(actualY - appliedYRef.current) > (lines.length ? LINE_SCROLL_EPS : USER_SCROLL_EPS);
      const byTouch = touchHeldRef.current || ts - lastTouchRef.current < TOUCH_INERTIA_MS;
      const moved = drifted && (!isMobileRef.current || !lines.length || byTouch);
      if (moved && isMobileRef.current && lines.length) lastTouchRef.current = Math.max(lastTouchRef.current, ts - TOUCH_INERTIA_MS + LINE_SETTLE_MS);
      if (moved) lastGestureRef.current = ts;
      // Subir para além do começo da cifra (carrossel, cabeçalho) é sair da leitura, não
      // buscar um trecho: ali não há linha, a busca caía na primeira e a tela era puxada de
      // volta para baixo, brigando com o gesto. Pausa e deixa a tela onde o músico pôs.
      if (moved && actualY < appliedYRef.current) {
        const topoCifra = contentRef.current?.getBoundingClientRect().top;
        if (topoCifra !== undefined && topoCifra > window.innerHeight * READING_LINE) {
          appliedYRef.current = actualY;
          gestureOriginRef.current = null;
          setScrollCue(null);
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
          pauseScroll();
          return;
        }
      }
      const settling = touchHeldRef.current || ts - lastGestureRef.current < (lines.length ? LINE_SETTLE_MS : SETTLE_MS);
      if (seekingRef.current !== settling) { seekingRef.current = settling; setUserSeeking(settling); }

      if (lines.length) {
        const rate = scrollMultRef.current;
        const clock = videoClockRef.current;
        if (clock && (clock !== ratedClock || rate !== videoRate)) {
          clock.setRate(rate);
          videoRate = rate;
        }
        ratedClock = clock;
        if (settling) {
          if (moved) {
            const origin = gestureOriginRef.current ??= { time: elapsedRef.current, y: appliedYRef.current };
            const distance = actualY - origin.y;
            const mode = scrollCueMode(distance);
            gestureCancelled = isMobileRef.current && mode === 'cancel';
            elapsedRef.current = gestureCancelled ? origin.time : stepTimeAtY(lines, actualY, elapsedRef.current);
            manualLineSeek = true;
            if (isMobileRef.current) {
              undoUntil = 0;
              const time = fmtTime(elapsedRef.current);
              if (cueKey !== mode + time) { cueKey = mode + time; setScrollCue({ mode, time, origin: origin.time }); }
              const cue = scrollCueRef.current;
              if (cue) {
                const { shift, scale } = semRampa ? { shift: 0, scale: 1 } : scrollCuePull(distance, window.innerHeight);
                cue.style.transition = '';
                cue.style.transform = `translateY(${shift}px) scale(${scale})`;
              }
            }
          }
          appliedYRef.current = actualY;
          lineMotionRef.current = null;
        } else {
          if (manualLineSeek) {
            const origin = gestureOriginRef.current;
            gestureOriginRef.current = null;
            const interrupted = lastGestureRef.current === -Infinity;
            if (!interrupted && !gestureCancelled) seekVideo(elapsedRef.current);
            if (isMobileRef.current) {
              elasticNextRef.current = !interrupted;
              const cue = scrollCueRef.current;
              if (cue) { cue.style.transition = semRampa ? '' : 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)'; cue.style.transform = ''; }
              cueKey = '';
              if (origin && !gestureCancelled && !interrupted) {
                undoUntil = ts + UNDO_MS;
                setScrollCue({ mode: 'undo', time: fmtTime(origin.time), origin: origin.time });
              } else setScrollCue(null);
            }
            manualLineSeek = gestureCancelled = false;
          } else if (undoUntil && ts > undoUntil) {
            undoUntil = 0;
            setScrollCue(null);
          }
          const previousTime = elapsedRef.current;
          const videoTime = clock?.readTime();
          const pending = videoSeekRef.current;
          if (videoTime !== undefined && Number.isFinite(videoTime)) {
            if (!pending || ts >= pending.expires || Math.abs(videoTime - pending.time) < 0.25) {
              elapsedRef.current = videoTime;
              videoSeekRef.current = null;
            }
          } else if ((!trainingPlayback || !showVideo) && (!pending || ts >= pending.expires)) {
            elapsedRef.current += (dt / 1000) * rate;
          }
          const duration = totalTimeRef.current;
          const nextTime = Math.min(elapsedRef.current, duration);
          elapsedRef.current = nextTime;
          const la = loopARef.current;
          const lb = loopBRef.current;
          if (la !== null || lb !== null) {
            // Fixa os pontos recuperados por posição para que o avanço do relógio não troque a passagem do loop.
            const start = la === null ? 0 : (lineLoopRef.current.a ??= stepTimeAtY(lines, la, nextTime));
            const end = lb === null ? duration : (lineLoopRef.current.b ??= stepTimeAtY(lines, lb, nextTime));
            if (end > start && elapsedRef.current >= end) {
              elapsedRef.current = start;
              seekVideo(start);
            }
          }
          // Um alvo por linha: seguir cada batida fazia a tela andar e frear o tempo todo.
          const target = Math.max(0, Math.min(stepYAtTime(lines, elapsedRef.current), maxSc));
          // O relógio escolhe a linha. O tempo real da animação mantém o salto curto em qualquer velocidade.
          let motion = lineMotionRef.current;
          if (motion?.to !== target) {
            const timing = mappedTimingRef.current;
            // O aviso acompanha o avanço do relógio porque voltar no loop ou mover a tela também pode subir a cifra.
            if (timing && !pending && target < actualY && elapsedRef.current === nextTime && nextTime > previousTime) {
              const previous = lines[currentPhraseIndex(lines, previousTime)];
              const current = lines[currentPhraseIndex(lines, nextTime)];
              if (previous && current && current.lineIndex < previous.lineIndex &&
                lines.some(line => line.lineIndex === current.lineIndex && line.startTime < current.startTime)) {
                setLineRepeat({ timing });
              }
            }
            motion = { from: actualY, to: target, start: ts, elastic: elasticNextRef.current };
            elasticNextRef.current = false;
            lineMotionRef.current = motion;
          }
          const y = Math.max(0, Math.min(maxSc, Math.round(motion.elastic && !semRampa
            ? elasticScrollY(motion.from, motion.to, ts - motion.start, ELASTIC_MS)
            : easeScrollY(motion.from, motion.to, ts - motion.start, semRampa ? 0 : LINE_TRANSITION_MS))));
          if (y !== actualY) window.scrollTo(0, y);
          appliedYRef.current = window.scrollY;
          if (internalTiming && elapsedRef.current >= duration && y === target) pauseScroll();
        }
        const activeLine = lines[currentPhraseIndex(lines, elapsedRef.current)];
        highlight(activeLine?.instrumental && elapsedRef.current >= activeLine.endTime ? undefined : activeLine);
        syncedPanelFrameRef.current?.(elapsedRef.current);
        melodyFrameRef.current?.(elapsedRef.current);
      } else if (settling) {
        highlight();
        // Motor em silêncio: a inércia do toque/trackpad termina sozinha e o
        // playhead acompanha a posição que o músico escolheu.
        driveYRef.current = actualY;
        appliedYRef.current = actualY;
        if (map.length >= 2) elapsedRef.current = timeAtY(map, actualY);
        embalo = { x: semRampa ? 1 : 0, v: 0 };
      } else {
        highlight();
        if (embalo.x < 1) embalo = stepSpring(embalo, 1, MOLA_EMBALO, dt / 1000);
        const mult = scrollMultRef.current * Math.min(Math.max(embalo.x, 0), 1);
        elapsedRef.current += (dt / 1000) * mult;
        let targetY: number;
        if (map.length >= 2) {
          targetY = yAtTime(map, elapsedRef.current, maxSc);
        } else {
          // Fallback: velocidade constante por duração ou 60px/s. O alvo é
          // acumulado em float — ler window.scrollY aqui faria o rolamento lento
          // travar no arredondamento de pixel do navegador.
          const dur = internalTiming ? totalTimeRef.current : cifraForRaf.current?.duration ?? videoDurationRef.current;
          const pxPerSec = dur ? Math.max(40, maxSc / dur) : 60;
          driveYRef.current += pxPerSec * (dt / 1000) * mult;
          targetY = driveYRef.current;
        }

        const la = loopARef.current;
        const lb = loopBRef.current;
        if (la !== null || lb !== null) {
          const loopEnd = lb ?? maxSc;
          if (targetY >= loopEnd) {
            // Volta pro A e recoloca o playhead no tempo daquela posição.
            targetY = la ?? 0;
            elapsedRef.current = map.length >= 2 ? timeAtY(map, targetY) : 0;
          }
        } else if (targetY >= maxSc) {
          window.scrollTo(0, maxSc);
          appliedYRef.current = window.scrollY;
          pauseScroll();
          return;
        }
        const y = Math.max(0, Math.min(targetY, maxSc));
        driveYRef.current = y;
        window.scrollTo(0, y);
        appliedYRef.current = window.scrollY;
      }

      // Section detection — only triggers a re-render when section changes
      const tl = sectionTimelineRef.current;
      if (tl.length > 0) {
        let secLabel: string | null = null;
        const t = elapsedRef.current;
        for (let i = tl.length - 1; i >= 0; i--) {
          if (t >= tl[i].startTime) { secLabel = tl[i].label; break; }
        }
        if (secLabel !== prevSectionRef.current) {
          prevSectionRef.current = secLabel;
          setCurrentSection(secLabel);
        }
      }
      // A troca de acorde não espera o próximo tique do relógio: o painel anima no tempo da música.
      const chordNow = chordTimelineRef.current.length ? chordStripAtTime(chordTimelineRef.current, elapsedRef.current).current : null;
      const chordChanged = shownChord !== undefined && chordNow !== shownChord;
      shownChord = chordNow;
      // Relógio: 4 re-renders por segundo em vez de 60.
      const beatNow = pulseAtTime(elapsedRef.current, mappedTimingRef.current)?.index ?? -1;
      const beatChanged = beatNow !== shownBeat;
      shownBeat = beatNow;
      if (chordChanged || beatChanged || ts - lastClockAtRef.current > 250) {
        lastClockAtRef.current = ts;
        setElapsedDisplay(elapsedRef.current);
      }
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      prevTimeRef.current = null;
      lineMotionRef.current = null;
      gestureOriginRef.current = null;
      elasticNextRef.current = false;
      setScrollCue(null);
      highlight();
    };
    // Os espelhos do useLatest têm identidade fixa: declarados, não reiniciam o laço.
  }, [autoScroll, trainingPlayback, showVideo, cifraForRaf, internalTiming, isMobileRef, loopARef, loopBRef, pauseScroll, scrollMultRef, seekVideo, syncPlayheadToScroll, videoDurationRef]);

  // Marca o gesto no primeiro sinal — antes mesmo da página se mover — para o
  // motor não disputar o primeiro pixel do arraste com o dedo do músico.
  useEffect(() => {
    if (!autoScroll) return;
    const release = () => {
      if (touchHeldRef.current) lastTouchRef.current = performance.now();
      touchHeldRef.current = false;
    };
    const mark = (event: Event) => {
      // Com o dedo na tela o motor espera: disputar o arraste era o que travava a rolagem.
      const touched = event.target as HTMLElement | null;
      if (event.type === 'touchstart' && touched && !touched.closest?.('button, input, a, svg, [role="dialog"], [role="slider"]')) {
        touchHeldRef.current = true;
        lastTouchRef.current = performance.now();
        // Um nó retirado da tela no meio do toque recebe o touchend sem propagá-lo até a janela.
        touched.addEventListener('touchend', release, { once: true });
        touched.addEventListener('touchcancel', release, { once: true });
      }
      // No modo por linha, só uma mudança de posição deve buscar outro tempo.
      if (!lineMapRef.current.length) lastGestureRef.current = performance.now();
    };
    const opts: AddEventListenerOptions = { passive: true };
    window.addEventListener('wheel', mark, opts);
    window.addEventListener('touchstart', mark, opts);
    window.addEventListener('touchmove', mark, opts);
    window.addEventListener('touchend', release, opts);
    window.addEventListener('touchcancel', release, opts);
    return () => {
      release();
      window.removeEventListener('touchend', release);
      window.removeEventListener('touchcancel', release);
      window.removeEventListener('wheel', mark);
      window.removeEventListener('touchstart', mark);
      window.removeEventListener('touchmove', mark);
    };
  }, [autoScroll]);

  // Rolando, o footer do App só rouba altura de leitura — o mesmo botão "◀" que o músico
  // apertaria na mão. Sai da tela ao ligar e volta ao parar (ou ao deixar a cifra).
  const setImmersive = useImmersiveStore(s => s.setImmersive);
  useEffect(() => {
    setImmersive(autoScroll);
    return () => setImmersive(false);
  }, [autoScroll, setImmersive]);


  // Atalhos de transporte (ignorados quando o foco está num campo de texto).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (scrollChooser || conferenciaAberta) return;
      if (e.key === 'Escape' && scrollRequestRef.current) {
        scrollRequestRef.current.abort();
        scrollRequestRef.current = null;
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.code === 'Space' && el?.closest('button, a[href]')) return;
      if (e.code === 'Space') { e.preventDefault(); handleToggleAutoScroll(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seekBySeconds(-NUDGE_SEC); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seekBySeconds(NUDGE_SEC); }
      else if (e.key === 'Home') { e.preventDefault(); handleRestart(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleAutoScroll, handleRestart, seekBySeconds, scrollChooser, conferenciaAberta]);

  // Scroll position tracker via window scroll
  useEffect(() => {
    const updateMax = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setMaxScroll(max);
    };
    // Durante o rolamento o evento dispara a cada frame — sem esta trava seriam
    // 60 re-renders/s só para mover o marcador da barra de posição.
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (max <= 0) return;
        const next = window.scrollY / max;
        setScrollFrac(prev => (Math.abs(next - prev) > 0.002 ? next : prev));
      });
    };
    updateMax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateMax);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateMax);
    };
  }, [cifra]);

  // O mapa guarda posições Y absolutas da página, então vira lixo assim que o
  // layout muda (ocultar/mostrar tabs, transpor, trocar afinação, redimensionar,
  // fontes carregando). Este token força a reconstrução nesses casos — sem ele o
  // rolamento passa a mirar Ys que não existem mais e a cifra parece "quebrar".
  const [geometryToken, setGeometryToken] = useState(0);
  useEffect(() => {
    const root = document.documentElement;
    let lastHeight = root.scrollHeight;
    let pending: number | null = null;
    const bump = () => {
      const h = root.scrollHeight;
      if (Math.abs(h - lastHeight) < 4) return;
      lastHeight = h;
      if (pending !== null) cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => { pending = null; setGeometryToken(t => t + 1); });
    };
    const ro = new ResizeObserver(bump);
    ro.observe(root);
    if (contentRef.current) ro.observe(contentRef.current);
    window.addEventListener('resize', bump);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', bump);
      if (pending !== null) cancelAnimationFrame(pending);
    };
  }, [cifra]);

  // Constrói o mapa de timing com dois critérios:
  // 1. Peso proporcional ao nº de acordes por linha (grupo denso = mais tempo)
  // 2. Seções instrumentais detectadas via labels [Interlude], [Solo], [Ponte], etc.
  //    recebem multiplicador 2× — o scroll desacelera mesmo quando há poucos acordes.
  useEffect(() => {
    if (!cifra) { chordMapRef.current = []; return; }
    const frame = requestAnimationFrame(() => {
      const el = contentRef.current;
      if (!el) { chordMapRef.current = []; return; }
      const bEls = Array.from(el.querySelectorAll('.cifra-viewer-content b')) as HTMLElement[];
      if (bEls.length === 0) {
        chordMapRef.current = [];
        if (!lineMode) {
          const duration = timingMedia?.duration ?? cifra.duration ?? videoDuration ?? 0;
          totalTimeRef.current = duration;
          setTotalTime(duration);
        }
        return;
      }
      // Posição Y absoluta na página (window.scrollY=0 após reset no carregamento)
      const rawYs = bEls.map(b => b.getBoundingClientRect().top + window.scrollY);
      // Agrupa acordes por linha (≤ 24px = mesma linha) e conta quantos por grupo
      const groups: { y: number; count: number }[] = [];
      for (const y of rawYs) {
        const last = groups[groups.length - 1];
        if (last && y - last.y <= 24) last.count++;
        else groups.push({ y, count: 1 });
      }
      const n = groups.length;
      if (n === 0) { chordMapRef.current = []; return; }

      const INSTR_RE = /\b(interlude|interlúdio|interludio|solo|ponte|bridge|instrumental|intro|introdução|introducao)\b/i;
      const REPEAT_RE = /(\d+)\s*[xX]|[xX]\s*(\d+)/;
      const labelRe = /\[([^\]]+)\]/g;
      const sectionMarkers: { charPos: number; label: string; instrumental: boolean; repeat: number }[] = [];
      // Usa a mesma marcação do visor para contar também os acordes que vieram sem <b>.
      const chordHtml = formatCifraChordHtml(cifra.content_html);
      let lm: RegExpExecArray | null;
      while ((lm = labelRe.exec(chordHtml)) !== null) {
        const labelText = lm[1];
        if (labelText.includes('<b>')) continue;
        const isInstrumental = INSTR_RE.test(labelText);
        let repeat = 1;
        const mRep = REPEAT_RE.exec(labelText);
        if (mRep) {
          repeat = parseInt(mRep[1] ?? mRep[2], 10);
        } else {
          const afterEnd = lm.index + lm[0].length;
          const nlIdx = chordHtml.indexOf('\n', afterEnd);
          const afterText = chordHtml.slice(afterEnd, nlIdx === -1 ? afterEnd + 25 : Math.min(nlIdx, afterEnd + 25));
          const mAfter = REPEAT_RE.exec(afterText);
          if (mAfter) {
            repeat = parseInt(mAfter[1] ?? mAfter[2], 10);
          } else if (/repeti[rt]/i.test(afterText)) {
            const mNum = /(\d+)/.exec(afterText);
            repeat = mNum ? parseInt(mNum[1], 10) : 2;
          }
        }
        sectionMarkers.push({ charPos: lm.index, label: labelText, instrumental: isInstrumental, repeat: Math.max(1, Math.min(repeat, 8)) });
      }
      // Posição de cada <b> no HTML normalizado (mesma ordem que no DOM).
      const chordCharPos: number[] = [];
      const bRe = /<b>/gi;
      let bm: RegExpExecArray | null;
      while ((bm = bRe.exec(chordHtml)) !== null) chordCharPos.push(bm.index);

      const INSTR_MULT = 2.0;
      let domChordIdx = 0;
      const weights: number[] = [];
      for (const g of groups) {
        const firstCharPos = chordCharPos[domChordIdx] ?? 0;
        let instrumental = false;
        let repeat = 1;
        for (const sec of sectionMarkers) {
          if (sec.charPos <= firstCharPos) { instrumental = sec.instrumental; repeat = sec.repeat; }
          else break;
        }
        weights.push(g.count * (instrumental ? INSTR_MULT : 1.0) * repeat);
        domChordIdx += g.count;
      }

      const activeTiming = timingMedia;
      // Ordem das fontes de duração, da mais específica para a mais grosseira:
      // timing da comunidade (medido nesta gravação) → duration da API (Deezer/análise
      // de áudio da faixa) → duração do vídeo aberto pelo músico → dedução por BPM.
      // A dedução é a única que não vem de nenhuma gravação: `(60/bpm)*4*nº de acordes`
      // supõe um compasso por acorde e erra feio em cifras com muitos acordes por linha.
      const dur = activeTiming?.duration ?? cifra.duration ?? videoDuration ?? null;
      const durSource = activeTiming?.duration != null ? 'timing da comunidade'
        : cifra.duration != null ? 'duration da API'
        : videoDuration != null ? 'vídeo da source' : null;
      const bpm = activeTiming?.bpm ?? localBpm ?? cifra.bpm ?? 120;
      const totalTime = dur ?? (60 / bpm) * 4 * bEls.length;

      // O tempo é repartido entre os intervalos (âncora i → i+1), não entre as
      // âncoras. Só a densidade de acordes não basta: blocos de tablatura não têm
      // <b> no fluxo, então um intervalo pode ter 2000px de altura e o mesmo peso
      // de uma linha de letra — a tela voava nesses trechos. Metade do tempo vai
      // pela altura percorrida (velocidade uniforme, protege os tabs) e metade
      // pela densidade musical (mantém a desaceleração em trechos carregados).
      const anchors: number[] = groups.map(g => g.y);
      anchors.push(groups[n - 1].y + window.innerHeight); // fim do conteúdo
      const dys: number[] = [];
      for (let i = 0; i < n; i++) dys.push(Math.max(1, anchors[i + 1] - anchors[i]));
      const sumMusical = weights.reduce((a, b) => a + b, 0) || 1;
      const sumDy = dys.reduce((a, b) => a + b, 0) || 1;
      const map: Array<{ chordY: number; time: number }> = [];
      let acc = 0;
      for (let i = 0; i < n; i++) {
        map.push({ chordY: anchors[i], time: acc * totalTime });
        acc += GEOMETRIC_SHARE * (dys[i] / sumDy) + (1 - GEOMETRIC_SHARE) * (weights[i] / sumMusical);
      }
      map.push({ chordY: anchors[n], time: totalTime });
      chordMapRef.current = map;

      // Build section timeline: maps each [Label] to a time range and Y range.
      // Used by the rAF loop to identify which musical section is currently playing.
      // charPos of each group's first chord (to match against section marker positions)
      const groupFirstCharPos: number[] = [];
      let ci2 = 0;
      for (const g of groups) {
        groupFirstCharPos.push(chordCharPos[ci2] ?? 0);
        ci2 += g.count;
      }
      const timeline: SectionEntry[] = [];
      for (let si = 0; si < sectionMarkers.length; si++) {
        const marker = sectionMarkers[si];
        const firstGroupIdx = groupFirstCharPos.findIndex(cp => cp >= marker.charPos);
        if (firstGroupIdx < 0) continue;
        const startTime = map[firstGroupIdx].time;
        const startY = groups[firstGroupIdx].y;
        const nextMarker = sectionMarkers[si + 1];
        let endTime = totalTime;
        let endY = groups[n - 1].y + window.innerHeight;
        if (nextMarker) {
          const ng = groupFirstCharPos.findIndex(cp => cp >= nextMarker.charPos);
          if (ng >= 0) { endTime = map[ng].time; endY = groups[ng].y; }
        }
        timeline.push({ label: marker.label, isInstrumental: marker.instrumental, repeat: marker.repeat, startTime, endTime, startY, endY });
      }
      sectionTimelineRef.current = timeline;
      if (!lineMode) {
        totalTimeRef.current = totalTime;
        setTotalTime(totalTime);
      }
      setSections(timeline);
      // O mapa mudou (BPM, timing contribuído, transposição, tabs): reancora o
      // playhead na posição atual da tela para o rolamento não dar um salto.
      if (!lineMode) syncPlayheadToScroll();

      // ── Diagnóstico de timing ──────────────────────────────────────────────
      if (import.meta.env.DEV) {
      console.group(`[AutoScroll] ${cifra.title}`);
      console.log('Fonte totalTime :', dur != null ? `${durSource} (${dur}s)` : `dedução por BPM (bpm=${bpm}, tags=<b>×${bEls.length}) → ${totalTime.toFixed(1)}s`);
      console.log('totalTime       :', `${totalTime.toFixed(1)}s  (${(totalTime/60).toFixed(2)} min)`);
      console.log('Grupos de linhas:', n, '  Acordes totais (<b>):', bEls.length);
      console.log('Seções detectadas:', sectionMarkers.map(s => ({
        pos: s.charPos, label: s.label, instrumental: s.instrumental, repeat: s.repeat,
      })));
      console.log('Timeline de seções:', timeline.map(s => ({
        label: s.label, instr: s.isInstrumental, repeat: s.repeat,
        start: `${s.startTime.toFixed(1)}s`, end: `${s.endTime.toFixed(1)}s`,
        startY: s.startY.toFixed(0), endY: s.endY.toFixed(0),
      })));
      // Top-5 grupos com mais peso
      const ranked = weights
        .map((w, i) => ({ i, w, count: groups[i].count, time: map[i].time.toFixed(1) }))
        .sort((a, b) => b.w - a.w)
        .slice(0, 5);
      console.log('Top-5 grupos por peso:', ranked);
      // Distribuição por quarto da música
      const q = [0, 0.25, 0.5, 0.75, 1].map(frac => {
        const t = frac * totalTime;
        const entry = map.find(p => p.time >= t) ?? map[map.length - 1];
        return { pct: `${(frac*100).toFixed(0)}%`, t: `${t.toFixed(1)}s`, y: entry.chordY.toFixed(0) };
      });
      console.table(q);
      console.groupEnd();
      }
      // ── fim diagnóstico ───────────────────────────────────────────────────
    });
    return () => cancelAnimationFrame(frame);
  }, [cifra, localBpm, timingMedia, lineMode, showTabs, videoDuration, geometryToken, syncPlayheadToScroll]);

  // Reset BPM/scroll/loop ao trocar de música
  useEffect(() => {
    // Exceção consciente: o reset mexe em estado e em uma dúzia de refs do motor de rolagem,
    // que não podem ser escritos no render. A saída limpa é remontar a tela por música
    // (`key` na rota), mas isso refaria também a carga e o player; fica para quando houver
    // teste de componente que segure a mudança.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocalBpm(null);
    setAutoScroll(false);
    setScrollChoice(null);
    setScrollChooser(null);
    setAskScrollConsent(false);
    setLineRepeat(null);
    scrollStartRef.current = null;
    setShowVideo(false);
    setScalePracticeOpen(false);
    setTrainingPlayback(false);
    setVideoDuration(null);
    setLoopA(null);
    setLoopB(null);
    lineLoopRef.current = {};
    videoSeekRef.current = null;
    setCurrentSection(null);
    prevSectionRef.current = null;
    sectionTimelineRef.current = [];
    setSections([]);
    setTotalTime(0);
    totalTimeRef.current = 0;
    elapsedRef.current = 0;
    driveYRef.current = 0;
    appliedYRef.current = 0;
    lastGestureRef.current = -Infinity;
    setElapsedDisplay(0);
    window.scrollTo(0, 0);
  }, [artistSlug, songSlug]);

  // Fecha o mini-popup ao clicar fora dele (capture phase, sem roubar foco) ou ao rolar
  useEffect(() => {
    if (!lyricsPopup) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (lyricsPopupRef.current?.contains(e.target as Node)) return;
      // Um acorde da própria letra não é "fora": o clique nele só reposiciona o card.
      // Antes este listener (capture) fechava e o onClick reabria em seguida, e o card
      // piscava com a animação de entrada a cada clique.
      const alvo = e.target as HTMLElement;
      if (alvo.tagName === 'B' && contentRef.current?.contains(alvo)) return;
      setLyricsPopup(null);
    };
    const closeScroll = () => setLyricsPopup(null);
    document.addEventListener('click', close, true);
    document.addEventListener('touchstart', close, { capture: true, passive: true } as AddEventListenerOptions);
    window.addEventListener('scroll', closeScroll, { passive: true });
    return () => {
      document.removeEventListener('click', close, true);
      document.removeEventListener('touchstart', close, true);
      window.removeEventListener('scroll', closeScroll);
    };
  }, [lyricsPopup]);

  useEffect(() => {
    if (!artistSlug || !songSlug) return;
    let cancelled = false;
    const request = fetchBestTiming(artistSlug, songSlug).catch(() => null);
    bestTimingRequestRef.current = request;
    void request.then(timing => {
      if (!cancelled) setBestTimingResult({ slug: `${artistSlug}/${songSlug}`, timing });
    });
    return () => {
      cancelled = true;
      bestTimingRequestRef.current = null;
      scrollRequestRef.current?.abort();
      scrollRequestRef.current = null;
    };
  }, [artistSlug, songSlug]);

  const buildSeqData = (): SequenciaData => ({
    artistSlug: artistSlug || '',
    songSlug: songSlug || '',
    songTitle: cifra?.title || '',
    transposeOffset,
    selectedInstId,
    selectedTuningId,
    voicingFilter,
    variationIndices,
    lockedVariations,
    excludedFromFilter,
  });

  const refreshRecent = () => setRecentSeqs(getRecentSequencias());

  const handleSaveSeq = async (forceNew = false) => {
    if (!cifra) return;
    setIsSaving(true);
    setSeqError(null);
    try {
      const data = buildSeqData();
      let hash: string;
      if (savedHash && !forceNew) {
        await updateSequencia(savedHash, data);
        hash = savedHash;
      } else {
        const result = await saveSequencia(data);
        hash = result.hash;
        setSavedHash(hash);
      }
      addRecentSequencia({ hash, title: cifra.title, artistSlug: artistSlug || '', savedAt: new Date().toISOString() });
      refreshRecent();
    } catch (e) {
      setSeqError('salvar');
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSeq = async (hash: string) => {
    if (!hash) return;
    setIsLoadingSeq(true);
    setSeqError(null);
    try {
      const result = await loadSequencia(hash);
      const d = result.data;
      setTransposeOffset(d.transposeOffset);
      setSelectedInstId(d.selectedInstId);
      setSelectedTuningId(d.selectedTuningId);
      setVoicingFilter(d.voicingFilter);
      setVariationIndices(d.variationIndices);
      setLockedVariations(d.lockedVariations);
      setExcludedFromFilter(d.excludedFromFilter as Record<string, true>);
      setSavedHash(hash);
      setSeqModalOpen(null);
      setLoadHashInput('');
    } catch (e) {
      setSeqError('hash');
      console.error(e);
    } finally {
      setIsLoadingSeq(false);
    }
  };

  const handleDeleteSeq = async (hash: string) => {
    try {
      await deleteSequencia(hash);
      removeRecentSequencia(hash);
      if (savedHash === hash) setSavedHash(null);
      refreshRecent();
    } catch (e) {
      setSeqError('deletar');
      console.error(e);
    }
  };

  const handleCopyHash = () => {
    if (!savedHash) return;
    navigator.clipboard.writeText(savedHash).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(console.error);
  };

  const displayHtml = useMemo(() => {
    if (!cifra) return '';
    return formatCifraChordHtml(cifra.content_html, transposeOffset);
  }, [cifra, transposeOffset]);

  const syncedChordLines = useMemo(() => cifraTimingLines(displayHtml), [displayHtml]);
  const chordTimeline = useMemo(() => buildChordTimeline(scrollTimeline, syncedChordLines, timingMedia?.chordTimes),
    [scrollTimeline, syncedChordLines, timingMedia?.chordTimes]);
  const chordStrip = chordStripAtTime(chordTimeline, elapsedDisplay);
  const navigationActive = autoScroll && lineMode && !!timingMedia && !scrollChooser;
  const navigation = useChordNavigation({ active: navigationActive, pageRef,
    timeline: chordTimeline, timeRef: elapsedRef, seek: seekToTime,
    audioStart: timingMedia?.audioStart ?? 0 });
  useLayoutEffect(() => { chordTimelineRef.current = chordTimeline; }, [chordTimeline]);
  // O painel lê acordes já transpostos, então o grau é medido contra o tom que está na tela.
  const chordLabel = useNotationStore(s => s.chordLabel);
  const syncedDegreeOf = useMemo(() => {
    if (chordLabel !== 'grau' || !deteccao) return undefined;
    const tonic = (((deteccao.tonic + transposeOffset) % 12) + 12) % 12 as PitchClass;
    return (name: string) => grauDoAcorde(name, tonic, deteccao.modo);
  }, [chordLabel, deteccao, transposeOffset]);
  const activeChordLine = activeInstrumental && chordStrip.current?.lineIndex !== undefined
    && chordStrip.current.startTime >= activeInstrumental.startTime
    && chordStrip.current.startTime < activeInstrumental.endTime ? chordStrip.current.lineIndex : null;

  useLayoutEffect(() => {
    if (activeChordLine === null) return;
    // A linha alinhada orienta as voltas do instrumental sem retirar o destaque do bloco.
    const row = contentRef.current?.querySelector<HTMLElement>(`[data-timing-chord="${activeChordLine}"], [data-timing-line="${activeChordLine}"]`);
    row?.classList.add('cifra-chord-line-playing');
    return () => row?.classList.remove('cifra-chord-line-playing');
  }, [activeChordLine, displayHtml, showTabs, geometryToken]);

  // O acorde que está soando, dentro da linha: a frase fica roxa e o acorde ganha outra
  // cor, para quem toca saber em que ponto da linha está. Vale nas linhas de acordes sobre
  // a letra e nas de compassos (versão Automático).
  const chordSlots = useMemo(() => buildChordSlots(scrollTimeline, syncedChordLines, timingMedia?.chordTimes),
    [scrollTimeline, syncedChordLines, timingMedia?.chordTimes]);
  const currentSlot = chordSlotAtTime(chordSlots, elapsedDisplay);
  const currentChordLine = currentSlot?.lineIndex;
  const currentChordIndex = currentSlot?.chordIndex;
  useLayoutEffect(() => {
    if (!autoScroll || currentChordLine === undefined || currentChordIndex === undefined) return;
    const row = contentRef.current?.querySelector<HTMLElement>(`[data-timing-chord="${currentChordLine}"], [data-timing-line="${currentChordLine}"]`);
    // Num par acorde+letra os acordes ficam em .cifra-word-chord; numa linha só de acordes, direto.
    const chords = row ? Array.from(row.querySelectorAll<HTMLElement>('.cifra-word-chord b, b')).filter((el, i, all) => all.indexOf(el) === i) : [];
    const chord = chords[currentChordIndex];
    chord?.classList.add('cifra-chord-playing');
    return () => chord?.classList.remove('cifra-chord-playing');
  }, [autoScroll, currentChordLine, currentChordIndex, displayHtml, showTabs, geometryToken]);

  // Split displayHtml into html/tab segments for the tab transposer
  const cifraSegments = useMemo(() => {
    if (!cifra) return [];
    const raw = splitHtmlByTabs(displayHtml);
    // Mescla tabs consecutivas (separadas apenas por html em branco) num único
    // bloco — assim uma tab quebrada em 2 partes vira 1 bloco (1 cabeçalho, compacto).
    const isBlankHtml = (s: string) => s.replace(/<[^>]*>/g, '').trim() === '';
    const merged: ContentSegment[] = [];
    for (const seg of raw) {
      const last = merged[merged.length - 1];
      const prev = merged[merged.length - 2];
      if (seg.type === 'tab' && last?.type === 'tab') {
        last.content += '\n\n' + seg.content;
        last.sourceEnd = seg.sourceEnd;
        continue;
      }
      if (seg.type === 'tab' && last?.type === 'html' && isBlankHtml(last.content) && prev?.type === 'tab') {
        merged.pop();
        prev.content += '\n\n' + seg.content;
        prev.sourceEnd = seg.sourceEnd;
        continue;
      }
      merged.push({ ...seg });
    }
    const lineAtOffset = (offset: number) => displayHtml.slice(0, offset).split('\n').length - 1;
    return merged.map(seg => {
      const firstLine = lineAtOffset(seg.sourceStart ?? 0);
      if (seg.type === 'tab') {
        const lastLine = lineAtOffset(Math.max(seg.sourceStart ?? 0, (seg.sourceEnd ?? 1) - 1));
        return { type: 'tab' as const, content: seg.content, firstLine, lastLine };
      }
      // Mantém o mesmo objeto de HTML enquanto só o relógio muda, para preservar os nós destacados.
      return { type: 'html' as const, markup: { __html: sanitizeCifraHtml(reflowCifraHtml(seg.content, firstLine)) } };
    });
  }, [displayHtml, cifra]);

  useEffect(() => {
    if (!lineMode || !timingMedia) {
      mappedTimingRef.current = null;
      lineMapRef.current = [];
      return;
    }
    const measure = () => {
      const content = contentRef.current;
      if (!content) return;
      const rows = new Map<number, { row: HTMLElement; position: HTMLElement }>();
      for (const row of content.querySelectorAll<HTMLElement>('[data-timing-line]')) {
        const index = Number(row.dataset.timingLine);
        const position = row.querySelector<HTMLElement>('.cifra-word-text') ?? row;
        if (!rows.has(index) || rows.get(index)?.row.classList.contains('cifra-line-blank')) {
          rows.set(index, { row, position });
        }
        if (row.dataset.timingChord !== undefined) {
          const chordIndex = Number(row.dataset.timingChord);
          if (chordIndex !== index) rows.set(chordIndex, { row, position: row });
        }
      }
      for (const tab of content.querySelectorAll<HTMLElement>('[data-timing-tab-start]')) {
        const start = Number(tab.dataset.timingTabStart);
        const end = Number(tab.dataset.timingTabEnd);
        for (let index = start; index <= end; index++) {
          if (!rows.has(index) || rows.get(index)?.row.classList.contains('cifra-line-blank')) {
            rows.set(index, { row: tab, position: tab });
          }
        }
      }
      const visibleIndices = [...rows.keys()].sort((a, b) => a - b);
      if (bracketLanes.size) {
        // Reusa as âncoras para acompanhar quebras de linha, acordes e tablaturas visíveis.
        const origin = content.getBoundingClientRect().top + content.clientTop - content.scrollTop;
        setRepeatBrackets(Array.from(bracketLanes).flatMap(([range, lane]) => {
          const elements = new Set<HTMLElement>();
          for (const [index, { row }] of rows) {
            if (index >= range.startLine && index <= range.endLine) elements.add(row);
          }
          if (!elements.size) return [];
          const bounds = Array.from(elements, row => row.getBoundingClientRect());
          const top = Math.min(...bounds.map(rect => rect.top));
          const bottom = Math.max(...bounds.map(rect => rect.bottom));
          return [{ range, lane, top: top - origin, height: bottom - top }];
        }));
      }
      const offset = window.scrollY - window.innerHeight * READING_LINE;
      lineMapRef.current = scrollTimeline.map(phrase => {
        // Uma linha de tab recolhida ainda tem tempo. Usa a próxima linha visível como apoio.
        const mapped = rows.get(phrase.lineIndex) ??
          rows.get(visibleIndices.find(index => index > phrase.lineIndex) ?? visibleIndices.at(-1) ?? -1);
        if (!mapped) return { ...phrase, y: 0, highlight: [] };
        const { row, position } = mapped;
        const highlight = phrase.instrumental
          ? [...new Set([...rows].filter(([index, entry]) => index >= phrase.lineIndex && index <= phrase.endLine
            && !entry.row.classList.contains('cifra-line-blank') && !!entry.row.textContent?.trim()).map(([, entry]) => entry.row))]
          : rows.has(phrase.lineIndex) ? [row] : [];
        const previous = rows.get(phrase.lineIndex - 1)?.row;
        if (!phrase.instrumental && highlight.length && previous && previous !== row && previous.hasAttribute('data-timing-chord-row')) {
          highlight.push(previous);
        }
        return { ...phrase, y: Math.round(position.getBoundingClientRect().top + offset), highlight };
      });
      const changedTiming = timingMedia !== mappedTimingRef.current;
      mappedTimingRef.current = timingMedia;
      totalTimeRef.current = totalTime;
      setMaxScroll(Math.max(0, document.documentElement.scrollHeight - window.innerHeight));
      if (changedTiming && !scrollStartRef.current) {
        if (window.scrollY > 0) syncPlayheadToScroll();
        else {
          elapsedRef.current = 0;
          setElapsedDisplay(0);
        }
      }
      // Uma mudança de layout reposiciona as âncoras, mas o tempo da música continua.
      appliedYRef.current = window.scrollY;
    };
    const frame = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
    };
  }, [timingMedia, scrollTimeline, lineMode, totalTime, cifraSegments, showTabs, geometryToken, autoScroll, syncPlayheadToScroll, bracketLanes]);

  useLayoutEffect(() => {
    const content = contentRef.current;
    const row = activeInstrumental && content?.querySelector<HTMLElement>(`[data-timing-line="${activeInstrumental.lineIndex}"]`);
    if (!content || !row || !activeInstrumental) { setSectionMarker(null); return; }
    setSectionMarker({ line: activeInstrumental.lineIndex,
      top: row.getBoundingClientRect().top - content.getBoundingClientRect().top + content.scrollTop - content.clientTop });
  }, [activeInstrumental, showTabs, geometryToken]);

  // Transposed unique chords for the carousel
  const currentChords = useMemo(() => {
    return originalChords.map(c => transposeChordString(c, transposeOffset, false));
  }, [originalChords, transposeOffset]);

  const currentInst = useMemo(
    () => PRESET_INSTRUMENTS.find(i => i.id === selectedInstId) || PRESET_INSTRUMENTS[0],
    [selectedInstId]
  );
  const currentTuning = useMemo(
    () => currentInst.tunings.find(t => t.id === selectedTuningId) || currentInst.tunings[0],
    [currentInst, selectedTuningId]
  );

  // Editor curation: rankings per (instrument, tuning, chord). getChordRankings caches
  // by chordId in localStorage with a TTL (see authApi.ts) — always fetches the
  // unscoped list (global + every song's overrides), since pickCuratedVoicings already
  // filters by songSlug client-side. One cache entry per chordId serves every song, so
  // there's no need to invalidate anything here when switching songs or instruments.
  const distinctChordIds = useMemo(() => {
    const ids = new Set<string>();
    for (const name of currentChords) ids.add(buildChordId(currentInst.id, currentTuning.id, name));
    return Array.from(ids);
  }, [currentChords, currentInst, currentTuning]);

  useEffect(() => {
    if (distinctChordIds.length === 0) return;
    let cancelled = false;
    Promise.all(
      distinctChordIds.map(id =>
        getChordRankings(id)
          .then((entries): [string, ChordRankEntry[]] => [id, entries])
          .catch((): [string, ChordRankEntry[]] => [id, []])
      )
    ).then(pairs => {
      if (cancelled) return;
      setChordRankingsById(prev => {
        const next = { ...prev };
        for (const [id, entries] of pairs) {
          next[id] = entries;
        }
        return next;
      });
    });
    return () => { cancelled = true; };
  }, [distinctChordIds, songSlug]);

  // Favoritos do público: uma requisição para a cifra inteira, sem cache de cliente.
  // Curadoria pode ficar horas obsoleta (é rara e deliberada); contagem de voto, não —
  // o músico que acabou de favoritar precisa ver o número mudar ao voltar para a página.
  useEffect(() => {
    if (distinctChordIds.length === 0) return;
    let cancelled = false;
    fetchChordFavoritesBatch(distinctChordIds, songSlug ?? null).then(byId => {
      if (!cancelled) setFavoritesById(prev => ({ ...prev, ...byId }));
    });
    return () => { cancelled = true; };
  }, [distinctChordIds, songSlug]);


  /* Painel lateral tem largura fixa de 176px — num aparelho de 360px sobra menos da metade
     para a cifra. Abaixo de `md` ele só existe deitado, em cima ou embaixo. */
  const isVertical = !isMobile && (panelPosition === 'left' || panelPosition === 'right');
  /* O mostrador passa a dizer o tom que *soa agora*, não o original — antes ele ficava em
     "G" mesmo com +2 aplicado, e agora que dá para escolher da lista ele precisa refletir
     a escolha. O tom original continua marcado como "original" dentro da lista. */
  const tomAtual = transposeChordString(songKey, transposeOffset, false) || '?';

  const PANEL_ICONS: Record<typeof panelPosition, React.ReactNode> = {
    left: <PanelLeft size={13} aria-hidden />, top: <PanelTop size={13} aria-hidden />,
    right: <PanelRight size={13} aria-hidden />,
  };
  const cyclePosition = () => setPanelPosition(({ left: 'top', top: 'right', right: 'left' } as const)[panelPosition]);

  // Versão atualmente exibida (slug normalizado para comparar com o param da rota)
  const normSlug = (s?: string) => (s || '').replace(/^\//, '');
  // Opções do seletor: as versões carregadas ou, na ausência delas, a versão atual.
  // Sempre tem ao menos 1 entrada para que o controle apareça mesmo sem variações.
  const versionOptions = useMemo<readonly Song[]>(() => {
    if (songVersions.length > 0) return sortVersionsForInstrument(songVersions, selectedInstId);
    if (!cifra) return [];
    return [{ id: cifra.id, title: cifra.title, slug: normSlug(songSlug), version_name: cifra.version_name }];
  }, [songVersions, cifra, songSlug, selectedInstId]);
  const currentVersionSlug = useMemo(() => {
    const match = versionOptions.find(s => normSlug(s.slug) === normSlug(songSlug));
    return match ? match.slug : (versionOptions[0]?.slug ?? '');
  }, [versionOptions, songSlug]);
  // Trocar de variação substitui a entrada do histórico: senão o Voltar da barra de
  // título desfazia a troca em vez de levar à página de onde a pessoa veio.
  const handleVersionChange = (slug: string) => {
    navigate(`/cifras/${artistSlug}/${normSlug(slug)}`, { replace: true });
  };

  // Pré-computa todos os voicings (fora do .map para reutilizar no proximity sort)
  const allVoicings = useMemo(() => {
    // Notação brasileira: Bb6m → Bbm6, A7m → Am7, etc.
    const normSuffix = (n: string) => n.replace(/^([A-G][b#]?)(\d+)(m)$/, '$1$3$2');
    return currentChords.map(chordName => {
      const { root, suffix, bass } = parseChordString(normSuffix(chordName));
      if (!root) return [] as Voicing[];
      try {
        const chordObj = buildChord(root, suffix, bass || undefined);
        return calculateVoicings(currentTuning, chordObj, 12, { violaCebolao: selectedInstId === 'viola' });
      } catch { return [] as Voicing[]; }
    });
  }, [currentChords, currentTuning, selectedInstId]);

  const displayedVoicings = useMemo(() => {
    const { proximity, maxNotes, muteFilter, prioritizeEasy } = voicingFilter;
    const isDefault = !proximity && !maxNotes && muteFilter === 'any' && !prioritizeEasy;
    if (isDefault && Object.keys(excludedFromFilter).length === 0) return allVoicings;

    const countNotes = (v: Voicing) => v.frets.filter(f => f >= 0).length;

    const hasInternalMute = (v: Voicing): boolean => {
      let first = -1, last = -1;
      for (let s = 0; s < v.frets.length; s++) {
        if (v.frets[s] >= 0) { if (first === -1) first = s; last = s; }
      }
      if (first === -1 || first === last) return false;
      for (let s = first + 1; s < last; s++) { if (v.frets[s] < 0) return true; }
      return false;
    };

    // Filtro hard: remove voicings com barra, traste alto (>5) ou abafamento interno
    // Fallback para array original se nenhum voicing passar
    const filterEasy = (arr: Voicing[]): Voicing[] => {
      if (!prioritizeEasy) return arr;
      const easy = arr.filter(v => {
        if (v.barre) return false;
        const fretted = v.frets.filter(f => f > 0);
        return (fretted.length === 0 || Math.max(...fretted) <= 5) && !hasInternalMute(v);
      });
      return easy.length > 0 ? easy : arr;
    };

    // Acordes travados ou excluídos ficam com allVoicings (sem filtro aplicado)
    const isPassthrough = (i: number) =>
      lockedVariations[currentChords[i]] !== undefined || currentChords[i] in excludedFromFilter;

    // Excluídos também são pulados na cadeia de proximidade
    const findPrevRef = (i: number, result: Voicing[][]): { arr: Voicing[]; name: string } | null => {
      for (let j = i - 1; j >= 0; j--) {
        if (!(currentChords[j] in excludedFromFilter) && result[j].length > 0) {
          return { arr: result[j], name: currentChords[j] };
        }
      }
      return null;
    };

    const getEffIdx = (chordName: string, arr: Voicing[]): number =>
      (lockedVariations[chordName] ?? variationIndices[chordName] ?? 0) % arr.length;

    const compareStatic = (a: Voicing, b: Voicing): number => {
      if (maxNotes) { const d = countNotes(b) - countNotes(a); if (d !== 0) return d; }
      if (muteFilter === 'with_mute') { const d = Number(hasInternalMute(b)) - Number(hasInternalMute(a)); if (d !== 0) return d; }
      if (muteFilter === 'no_mute')   { const d = Number(hasInternalMute(a)) - Number(hasInternalMute(b)); if (d !== 0) return d; }
      return 0;
    };

    const compareWithProximity = (a: Voicing, b: Voicing, ref: Voicing): number => {
      const refAct = ref.frets.filter(f => f > 0);
      const refAvg = refAct.length ? refAct.reduce((x, y) => x + y, 0) / refAct.length : 0;
      let sharedA = 0, sharedB = 0;
      for (let s = 0; s < ref.frets.length; s++) {
        if (ref.frets[s] > 0 && a.frets[s] === ref.frets[s]) sharedA++;
        if (ref.frets[s] > 0 && b.frets[s] === ref.frets[s]) sharedB++;
      }
      if (sharedA !== sharedB) return sharedB - sharedA;
      const aAct = a.frets.filter(f => f > 0);
      const bAct = b.frets.filter(f => f > 0);
      const aAvg = aAct.length ? aAct.reduce((x, y) => x + y, 0) / aAct.length : 0;
      const bAvg = bAct.length ? bAct.reduce((x, y) => x + y, 0) / bAct.length : 0;
      const proxDiff = Math.abs(aAvg - refAvg) - Math.abs(bAvg - refAvg);
      if (proxDiff !== 0) return proxDiff;
      return compareStatic(a, b);
    };

    if (proximity && maxNotes) {
      const result: Voicing[][] = [];
      for (let i = 0; i < allVoicings.length; i++) {
        const raw = allVoicings[i];
        if (raw.length === 0 || isPassthrough(i)) { result.push(raw); continue; }

        const base = filterEasy(raw);
        const prevRef = findPrevRef(i, result);
        const proxSorted = prevRef
          ? [...base].sort((a, b) => compareWithProximity(a, b, prevRef.arr[getEffIdx(prevRef.name, prevRef.arr)]))
          : [...base].sort(compareStatic);
        const notesSorted = [...base].sort((a, b) => {
          const d = countNotes(b) - countNotes(a); if (d !== 0) return d;
          if (muteFilter === 'with_mute') { const md = Number(hasInternalMute(b)) - Number(hasInternalMute(a)); if (md !== 0) return md; }
          if (muteFilter === 'no_mute')   { const md = Number(hasInternalMute(a)) - Number(hasInternalMute(b)); if (md !== 0) return md; }
          return 0;
        });
        result.push([...proxSorted, ...notesSorted]);
      }
      return result;
    }

    if (proximity) {
      const result: Voicing[][] = [];
      for (let i = 0; i < allVoicings.length; i++) {
        const raw = allVoicings[i];
        if (raw.length === 0 || isPassthrough(i)) { result.push(raw); continue; }

        const base = filterEasy(raw);
        const prevRef = findPrevRef(i, result);
        result.push(prevRef
          ? [...base].sort((a, b) => compareWithProximity(a, b, prevRef.arr[getEffIdx(prevRef.name, prevRef.arr)]))
          : [...base].sort(compareStatic)
        );
      }
      return result;
    }

    return allVoicings.map((raw, i) => {
      if (raw.length === 0 || isPassthrough(i)) return raw;
      return [...filterEasy(raw)].sort(compareStatic);
    });
  }, [voicingFilter, allVoicings, variationIndices, currentChords, lockedVariations, excludedFromFilter]);

  // Desenhos da gravação só valem no tom original e na afinação em que foram escolhidos.
  const recordingShapes = useMemo(() => {
    const shapes = timingMedia?.chordShapes;
    if (!shapes || transposeOffset !== 0) return undefined;
    const same = (t: number[]) => t.length === currentTuning.strings.length && t.every((n, i) => n === currentTuning.strings[i]);
    const out: Record<string, number[]> = {};
    for (const s of shapes) if (same(s.tuning)) out[s.chord] = s.frets;
    return Object.keys(out).length ? out : undefined;
  }, [timingMedia?.chordShapes, transposeOffset, currentTuning]);
  const chordVoicingContext: ChordVoicingContext = useMemo(() => ({
    chordNames: currentChords, displayedVoicings, instrumentId: currentInst.id, tuning: currentTuning,
    songSlug, rankings: chordRankingsById, favorites: favoritesById, orderMode: voicingOrderMode,
    variations: variationIndices, locked: lockedVariations, custom: customVoicings, recording: recordingShapes,
  }), [currentChords, displayedVoicings, currentInst.id, currentTuning, songSlug,
    chordRankingsById, favoritesById, voicingOrderMode, variationIndices, lockedVariations, customVoicings, recordingShapes]);
  const syncedVoicings: Record<string, Voicing | null> = {};
  if (autoScroll && showSyncedChords) {
    for (const chord of [chordStrip.previous, chordStrip.current, chordStrip.next]) {
      if (chord) syncedVoicings[chord.name] = displayedChordVoicing(chord.name, chordVoicingContext).bestVoicing;
    }
  }

  const isFilterActive = voicingFilter.proximity || voicingFilter.maxNotes || voicingFilter.muteFilter !== 'any' || voicingFilter.prioritizeEasy;

  const lyricsVoicings: Voicing[] = lyricsPopup ? (() => {
    const cidx = currentChords.indexOf(lyricsPopup.chord);
    // A mesma ordem dos diagramas de cima (gravação, favoritos, curadoria): o índice da
    // variação é compartilhado, então as duas listas precisam ser a mesma.
    if (cidx >= 0) return displayedChordVoicing(lyricsPopup.chord, chordVoicingContext).voicings;
    try {
      const { root, suffix, bass } = parseChordString(lyricsPopup.chord);
      if (!root) return [];
      return calculateVoicings(currentTuning, buildChord(root, suffix, bass || undefined), 12, { violaCebolao: selectedInstId === 'viola' });
    } catch { return []; }
  })() : [];
  const lyricsVidx = lyricsPopup
    ? (variationIndices[lyricsPopup.chord] ?? 0) % Math.max(lyricsVoicings.length, 1)
    : 0;
  const lyricsVoicing = lyricsVoicings[lyricsVidx] ?? null;

  const playLyricsChordSound = (voicing: Voicing) => {
    const engine = AudioEngine.getInstance();
    engine.ensureContext().then(() => {
      let delay = 0;
      for (let i = 0; i < currentTuning.strings.length; i++) {
        if (voicing.frets[i] === -1) continue;
        engine.playMidi(currentTuning.strings[i] + voicing.frets[i], 2.0, delay);
        delay += 0.035;
      }
    }).catch(console.error);
  };

  const cancelPopupClose = () => {
    if (popupCloseTimer.current) { clearTimeout(popupCloseTimer.current); popupCloseTimer.current = null; }
  };
  const schedulePopupClose = () => {
    cancelPopupClose();
    if (popupPresoRef.current) return;
    popupCloseTimer.current = setTimeout(() => setLyricsPopup(null), 180);
  };

  const anchorAt = (target: HTMLElement, chordName: string): ChordAnchor => {
    const rect = target.getBoundingClientRect();
    return { chord: chordName, x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom };
  };

  const showPopupForTarget = (target: HTMLElement) => {
    if (target.tagName !== 'B') return false;
    const chordName = target.textContent?.trim() ?? '';
    if (!chordName) return false;
    cancelPopupClose();
    // A âncora é identificada pela geometria, não pelo nome nem pelo nó do DOM:
    //  - por nome, o card ficava preso na primeira ocorrência hoverada e não
    //    acompanhava o mesmo acorde repetido em outras linhas;
    //  - por nó, não serve de guarda, porque o HTML da letra é recriado a cada
    //    render e o <b> sob o ponteiro vira um elemento novo (o que reabriria o
    //    popup em loop).
    // Devolver `prev` faz o React abortar o re-render quando nada mudou.
    setLyricsPopup(prev => {
      const next = anchorAt(target, chordName);
      const same = prev
        && prev.chord === next.chord
        && Math.abs(prev.x - next.x) < 1
        && Math.abs(prev.top - next.top) < 1;
      return same ? prev : next;
    });
    return true;
  };

  const handleLyricsMouseOver = (e: React.MouseEvent) => {
    // Preso, o card não segue outros acordes: a pessoa está ajustando este.
    if (popupPresoRef.current) return;
    const hit = showPopupForTarget(e.target as HTMLElement);
    if (!hit && lyricsPopup) schedulePopupClose();
  };

  // Som no pointerdown: dispara antes dos listeners de capture/click
  // que fecham o popup, garantindo que lyricsVoicing ainda é válido
  const handleLyricsPointerDown = (e: React.PointerEvent) => {
    if (navigationActive && e.pointerType === 'touch') return;
    const target = e.target as HTMLElement;
    if (target.tagName !== 'B') return;
    cancelPopupClose();
    // Caso 1: popup já mostrado por hover → usa lyricsVoicing direto
    if (lyricsVoicing) { playLyricsChordSound(lyricsVoicing); return; }
    // Caso 2: clique sem hover prévio → calcula voicing do nome
    const chordName = target.textContent?.trim() ?? '';
    const cidx = currentChords.indexOf(chordName);
    const vArr = cidx >= 0 ? (displayedVoicings[cidx] ?? []) : [];
    const vidx = (variationIndices[chordName] ?? 0) % Math.max(vArr.length, 1);
    if (vArr[vidx]) playLyricsChordSound(vArr[vidx]);
  };

  // Click ainda atualiza a posição do popup (sem som — som já ocorreu no pointerdown)
  const handleLyricsChordClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName !== 'B') return;
    const chordName = target.textContent?.trim() ?? '';
    if (!chordName) return;
    showPopupForTarget(target);
  };

  const effectiveBpm = localBpm ?? (cifra?.bpm ?? null);
  const bpmModified = localBpm !== null && localBpm !== cifra?.bpm;
  // Mesma ordem usada pelo mapa de tempo; aqui só para exibir no painel.
  const effectiveDuration = cifra?.duration ?? videoDuration ?? null;
  const countIn = autoScroll ? countInAtTime(scrollTimeline, elapsedDisplay, timingMedia) : null;
  // Só timings guardados na API têm id para relatar; o de dentro da cifra não.
  const abrirRelatoTiming = timingMedia?.id && !internalTiming
    ? () => setRelatoTiming({ id: timingMedia.id, tempo: elapsedDisplay > 0 ? elapsedDisplay : null })
    : undefined;
  const abrirRelatoCifra = () => setRelatoCifra({
    instrumento: currentInst.name,
    afinacao: currentTuning.name,
    transposicao: transposeOffset,
    tom: tomAtual,
    modo: lineMode ? 'linhas' : autoScroll ? 'rolagem' : 'cifra',
    largura: window.innerWidth,
    altura: window.innerHeight,
    navegador: navegadorResumido(navigator.userAgent),
    idioma,
    tempoVideo: elapsedDisplay > 0 ? Math.round(elapsedDisplay * 10) / 10 : undefined,
    rota: window.location.pathname,
  });
  // Abrir o treino pausa a rolagem e o vídeo: o microfone não pode competir com a gravação.
  const openScalePractice = () => {
    if (autoScroll) pauseScroll();
    else videoControlsRef.current?.pause();
    setScalePracticeOpen(true);
  };

  const melodyParts: MelodyView = { vocal: !!timingMedia?.melody?.vocal.length,
    guitar: !!timingMedia?.melody?.instrumental.some(section => section.notes.length > 0) };
  const melodyDock = autoScroll && lineMode && timingMedia?.melody
    && ((melodyView.vocal && melodyParts.vocal) || (melodyView.guitar && melodyParts.guitar)) ? (
      <SyncedMelody timing={timingMedia} tuning={currentTuning} view={melodyView} frameRef={melodyFrameRef} time={elapsedDisplay} onSeek={seekToTime} onHide={hideMelody} />
    ) : null;
  const undoScroll = () => {
    if (!scrollCue) return;
    elasticNextRef.current = true;
    setScrollCue(null);
    seekToTime(scrollCue.origin);
  };
  const instrumentalIndicator = (wide: boolean) => activeInstrumental && (
    <InstrumentalIndicator wide={wide} label={activeInstrumental.label ?? ''}
      countdown={instrumentalCountdown(scrollTimeline, elapsedDisplay)}
      progress={(elapsedDisplay - activeInstrumental.startTime) / (activeInstrumental.endTime - activeInstrumental.startTime)} />
  );
  const pulseControls = <>
    {lineMode && (melodyParts.vocal || melodyParts.guitar) && (
      <MelodiaMenu partes={melodyParts} visao={melodyView} onAlternar={toggleMelody} />
    )}
    {/* Sem grade confiável o botão não teria efeito nenhum; só aparece quando há batidas usáveis. */}
    {beats.length > 0 && (
      <button type="button" onClick={togglePulse} aria-pressed={showPulse}
        className={`bevel-out border border-gray-400 px-2 py-1 text-[10px] font-bold ${showPulse ? 'bg-[#316ac5] text-white' : 'bg-[#ece9d8] text-[#002fa7]'}`}>
        {t('cifra.pulsos')}
      </button>
    )}
    {showPulse && beats.length > 0 && timingMedia && <PulseDisplay grid={timingMedia} timeRef={elapsedRef} playing={autoScroll && !userSeeking} />}
    <CountInIndicator count={countIn} />
  </>;
  const measuredBpm = timingMedia?.bpmSource === 'audio' && timingMedia.bpm > 0
    ? t('cifra.bpmMedido', { n: Math.round(timingMedia.bpm) }) : null;
  const durationStr = effectiveDuration != null ? fmtTime(effectiveDuration) : null;
  const durationFromVideo = cifra?.duration == null && videoDuration != null;

  // Source em vídeo: o link semeado pela API tem prioridade; na falta dele,
  // aproveita o mídia de um timing da comunidade — que já é um link de YouTube
  // apontando para a mesma gravação.
  const videoTiming = timingMedia ?? bestTiming;
  const sourceVideoUrl =
    ((videoTiming?.mediaType === 'audio' || videoTiming?.mediaType === 'youtube') ? videoTiming.mediaUrl?.trim() : null) ||
    cifra?.video_url?.trim() ||
    null;

  const handleVideoDuration = useCallback((seconds: number) => {
    setVideoDuration(seconds);
  }, []);

  // Pré-busca da duração ao ligar a rolagem.
  //
  // Quando nenhuma fonte medida cobre a música (sem timing da comunidade, sem
  // duration no banco), o mapa cai na dedução por BPM — que erra feio. O tempo
  // exato existia, mas só chegava se o músico abrisse o painel de vídeo: o
  // player era o único que sabia perguntar ao YouTube. Aqui a pergunta é feita
  // sozinha, num player fora da tela, assim que ele aperta "Rolar".
  //
  // O mapa se refaz quando a resposta chega e reancora o playhead na tela, então
  // a rolagem já em curso muda de ritmo sem dar salto.
  useEffect(() => {
    if (!autoScroll || internalTiming || videoDuration != null) return;
    // Com o painel aberto, o próprio player já vai reportar a duração.
    if (showVideo) return;
    if (cifra?.duration != null || timingMedia?.duration != null) return;
    const videoId = sourceVideoUrl ? extractYouTubeId(sourceVideoUrl) : null;
    if (!videoId) return;

    // Medir custa carregar o JS não-livre do YouTube e contar ao Google qual
    // vídeo está sendo estudado. Não dá para fazer isso escondido atrás de um
    // botão que só diz "Rolar": pergunta-se uma vez, e a resposta fica valendo.
    // Exceção consciente: a pergunta nasce da combinação de rolagem ligada, vídeo sem duração
    // e consentimento pendente, que muda por vários caminhos; o efeito é o único ponto que
    // vê todos.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ytConsent === 'nao-perguntado') { setAskScrollConsent(true); return; }
    if (ytConsent === 'nao') return;

    let cancelled = false;
    fetchYouTubeDuration(videoId).then(seconds => {
      if (!cancelled && seconds > 0) setVideoDuration(seconds);
    });
    return () => { cancelled = true; };
  }, [autoScroll, internalTiming, videoDuration, showVideo, cifra?.duration, timingMedia?.duration, sourceVideoUrl, ytConsent]);

  // Conferência de versos: só no relógio da gravação inteira e com vídeo para ouvir.
  const timingConferivel = lineMode && !previewTiming && !internalTiming && sourceVideoUrl ? timingMedia : null;
  const conferencia = useConferencia(timingConferivel);
  const antesDaConferenciaRef = useRef({ showVideo: false, trainingPlayback: false, rolava: false, tempo: 0, y: 0 });
  const abrirConferencia = (linha: number | null) => {
    if (!timingConferivel) return;
    if (!conferenciaAberta) {
      antesDaConferenciaRef.current = { showVideo, trainingPlayback, rolava: autoScroll || resumeRef.current, tempo: elapsedRef.current, y: window.scrollY };
      if (autoScroll) pauseScroll();
      setFolhaAberta(null);
      // No telefone o vídeo solto abre no topo, lugar da conferência: renasce no pé, como no treino.
      if (isMobile && showVideo && !trainingPlayback) setTrainingSession(value => value + 1);
      setShowVideo(true);
      setTrainingPlayback(true);
    }
    setConferindo(atual => ({ timingId: timingConferivel.id, linha, vez: (atual?.vez ?? 0) + 1 }));
  };
  const fecharConferencia = () => {
    const antes = antesDaConferenciaRef.current;
    videoControlsRef.current?.pause();
    setConferindo(null);
    setShowVideo(antes.showVideo);
    setTrainingPlayback(antes.trainingPlayback);
    if (antes.rolava) seekToTime(antes.tempo);
    else window.scrollTo(0, antes.y);
  };
  const playerDaConferencia: PlayerDaConferencia = {
    tocarDe: segundos => {
      if (!showVideo) { setShowVideo(true); setTrainingPlayback(true); return false; }
      const pronto = !!(videoNavigationSeekRef.current ?? videoClockRef.current?.seek);
      if (pronto) seekVideo(segundos);
      videoControlsRef.current?.play();
      return pronto;
    },
    pausar: () => videoControlsRef.current?.pause(),
    tempo: () => videoClockRef.current?.readTime() ?? null,
  };
  useMarcasDeConferencia({
    contentRef, rolando: autoScroll, conteudo: cifraSegments, comTabs: showTabs, onAbrir: abrirConferencia,
    // Quem só lê a cifra não vê marca: ela aparece para quem escolheu a rolagem sincronizada.
    marcas: timingConferivel && (autoScroll || scrollChoice || conferenciaAberta) ? conferencia.marcas : null,
  });
  const rotuloDaConferencia = useRotuloDaConferencia();
  const faltaConferir = conferenciaAberta ? 0 : conferencia.faltam;
  const conferir = faltaConferir > 0 ? { faltam: faltaConferir, onAbrir: () => abrirConferencia(null) } : undefined;
  const syncAutomatica = timingMedia?.source === 'auto' && !timingMedia.reviewed;

  // ——— Metadados de busca ———————————————————————————————————————————————
  // Estas são as páginas que realmente trazem gente da busca: ninguém procura
  // "Viola Libre", procura "cifra de tocando em frente". Ficam antes dos returns
  // adiantados porque hook não pode ser condicional.
  const artistName = artistSlug ? prettifySlug(artistSlug) : '';
  const artistPath = `/cifras/${artistSlug ?? ''}`;
  const cifraPath = `${artistPath}/${songSlug ?? ''}`;

  // "De onde eu vim" é propriedade da visita, não da página — então quem guarda é o
  // histórico do navegador, e não a URL: com `?from=` na URL um link compartilhado levaria
  // junto o rastro de quem compartilhou, e a página da cifra (que precisa ser indexável)
  // ganharia uma variante por origem. O React Router numera as entradas em
  // `history.state.idx`; zero significa que esta é a primeira da aba, ou seja, link direto.
  const temHistorico = (window.history.state?.idx ?? 0) > 0;

  // A folha de impressão nasce no mesmo ponto em que o músico está lendo: tom, instrumento,
  // afinação e posição da tab viajam pela URL, e não por store, para que o link continue
  // valendo se ele mandar para outra pessoa ou abrir numa aba nova.
  /* O grafo não recebe o deslocamento de tom: ele desenha as RELAÇÕES entre os acordes, e
     transpor a música inteira não muda relação nenhuma — o desenho sairia idêntico com
     outros rótulos. Melhor não sugerir um parâmetro que não faz diferença. */
  const grafoPath = `${cifraPath}/grafo`;
  // A cifra aberta entra como base do mashup; a convidada o músico escolhe lá.
  const mashupPath = `/cifras/mashup?a=${encodeURIComponent(`${artistSlug}/${songSlug}`)}`;
  const complexidade = useMemo(
    () => (cifra && deteccao ? complexidadeHarmonica(acordesDaCifra(cifra.content_html), deteccao) : null),
    [cifra, deteccao],
  );
  const printPath = `${cifraPath}/print?tom=${transposeOffset}&inst=${encodeURIComponent(selectedInstId)}&afin=${encodeURIComponent(selectedTuningId)}&pos=${tabPosIdx}`;

  useSeo(
    cifra
      ? cifraSeo(cifra.title, artistName, cifraPath)
      : loading
        ? // Enquanto carrega não se escreve nada: gravar um título provisório deixaria
          // "Carregando…" como o título indexado se o rastreador tirasse a foto naquele
          // instante.
          null
        : falha !== 'inexistente'
          ? // A API falhou, mas não disse que a cifra não existe. Sem `noindex`, que
              // tiraria do índice uma página boa, e com a canônica própria, senão ela
              // ficaria com a da home que vem do `index.html`.
            cifraSeo(prettifySlug(songSlug ?? ''), artistName, cifraPath)
        : {
            // A API respondeu 404: esta URL não existe. A rota é um
            // catch-all (`/cifras/:artistSlug/*`) e o Pages serve `index.html` com 200
            // para qualquer caminho, então o servidor NÃO tem como devolver 404 aqui —
            // o Google vê uma página bem-sucedida e a classifica como erro soft 404.
            //
            // Enquanto não houver uma camada capaz de responder o status certo, o
            // `noindex` é o que impede que um espaço de URLs infinito entre no índice.
            // Sem ele a página ainda herdava título e canônica do `index.html`, ou
            // seja: cada endereço inventado se declarava uma cópia da home.
            title: tSeo('seo.cifraNaoEncontrada.title'),
            description: tSeo('seo.cifraNaoEncontrada.description'),
            path: cifraPath,
            noindex: true,
          },
  );
  // Ferramentas da música: as mesmas no painel lateral e no horizontal.
  const ferramentasGrupos: Ferramenta[][] = [
    [
      // Treino de escala logo abaixo do Treinar; no celular fica no menu Opções.
      { id: 'escala', icone: <Guitar size={12} className="text-[#2e7d32]" aria-hidden />,
        rotulo: t('treinoEscala.titulo'), onClick: openScalePractice, desativada: !deteccao,
        dica: deteccao ? undefined : t('treinoEscala.semTom') },
    ],
    [
      ...(sourceVideoUrl ? [{
        id: 'video', icone: <Video size={12} className="text-[#c0392b]" aria-hidden />,
        rotulo: showVideo ? t('cifra.fecharVideo') : t('cifra.verVideo'),
        onClick: () => setShowVideo(v => !v), dica: t('cifra.verVideoDica'), ativa: showVideo,
      }] : []),
      { id: 'timing', icone: <Pencil size={12} className="text-[#d07a00]" aria-hidden />,
        rotulo: t('cifra.timing'), onClick: () => navigate(`/cifras/${artistSlug}/${songSlug}/timing`) },
    ],
    [
      { id: 'imprimir', icone: <Printer size={12} className="text-[#4a5a78]" aria-hidden />,
        rotulo: t('cifra.imprimir'), onClick: () => navigate(printPath), dica: t('cifra.imprimirDica') },
      { id: 'grafo', icone: <Share2 size={12} className="text-[#6b4bb8]" aria-hidden />,
        rotulo: t('cifra.verGrafo'), onClick: () => navigate(grafoPath), dica: t('cifra.grafoDica') },
      { id: 'mashup', icone: <Blend size={12} className="text-[#b8326f]" aria-hidden />,
        rotulo: t('cifra.mashup'), onClick: () => navigate(mashupPath), dica: t('cifra.mashupDica') },
    ],
    [
      { id: 'relato', icone: <Bug size={12} className="text-[#b3261e]" aria-hidden />,
        rotulo: t('cifra.relatoBotao'), onClick: abrirRelatoCifra, dica: t('cifra.relatoDica'), link: true },
    ],
  ];

  useJsonLd(
    useMemo(
      () =>
        cifra
          ? breadcrumbJsonLd([
              { name: 'Cifras', path: '/cifras' },
              { name: artistName, path: artistPath },
              { name: cifra.title, path: cifraPath },
            ])
          : null,
      [cifra, artistName, artistPath, cifraPath],
    ),
  );

  if (loading) {
    return (
      <Carregando texto={t('cifra.carregando')} className="h-full min-h-[40vh] bg-[var(--color-winxp-bg)] p-4 text-sm text-gray-600 pele:bg-transparent pele:text-[var(--vs)]" />
    );
  }

  if (!cifra) {
    const nomeDaMusica = prettifySlug(songSlug ?? '');
    const linkDoArtista = (
      <Link to={artistPath} className="inline-flex min-h-11 items-center font-bold text-[#14326f] underline">
        {t('cifra.verTodasDoArtista', { artista: artistName })}
      </Link>
    );
    return (
      <div className="flex h-full min-h-[40vh] flex-col items-center justify-center bg-[var(--color-winxp-bg)] p-4 pele:bg-transparent">
        {falha && falha !== 'inexistente' ? (
          <FalhaAoCarregar tipo={falha} titulo={`${t('cifra.falhaAoCarregar')}: ${nomeDaMusica}`} onRepetir={() => setTentativa(n => n + 1)}>
            {linkDoArtista}
          </FalhaAoCarregar>
        ) : (
          <div className="flex w-full max-w-xl flex-col gap-2 rounded-[4px] border border-gray-400 bg-white p-4 text-sm text-black vidro:rounded-[14px]">
            <h2 className="m-0 text-lg font-bold">{t('cifra.naoEncontrada')}</h2>
            <p className="m-0">{t('falha.cifraInexistente')}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link to={`/cifras?modo=musicas&busca=${encodeURIComponent(nomeDaMusica)}`} className="inline-flex min-h-11 items-center rounded-[4px] bg-[#316ac5] px-4 font-bold text-white no-underline vidro:rounded-xl">
                {t('falha.buscarMusica')}
              </Link>
              {linkDoArtista}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Com o pin, o player sai do canto e encaixa embaixo do painel de acordes; a coluna
  // existe só onde cabe, e fora dela o player volta a flutuar.
  const playerEncaixado = !isMobile && playerFixo && colunaDireitaCabe;
  const videoEncaixado = !isMobile && videoFixo && colunaDireitaCabe && showVideo && !!sourceVideoUrl;
  const conteudoPlayer = (
    <>
      <Desdobra>{melodyDock}</Desdobra>
      {autoScroll && lineMode && totalTime > 0 && (
        <ScrollTimelineBar beats={showPulse ? beats : []} downbeats={showPulse && beats.length ? timingMedia?.downbeats : undefined} timeline={scrollTimeline} total={totalTime} elapsed={elapsedDisplay} repeats={repeatRanges}
          label={activeSegment?.label ?? currentSection} onSeek={seekToTime} />
      )}
      <div className={`px-2 py-1.5 flex flex-wrap items-center ${playerEncaixado ? 'gap-x-2 gap-y-1.5' : 'gap-2'}`}>
        <div role="group" aria-label={t('cifra.transporteGrupo')} className="flex items-stretch gap-0.5">
          <button
            onClick={handleRestart}
            className={TRANSPORTE_BTN}
            title={t('cifra.inicioDica')}
            aria-label={t('cifra.inicioDica')}
          >
            <SkipBack size={14} strokeWidth={2.5} aria-hidden />
          </button>
          <button
            onClick={() => seekBySeconds(-NUDGE_SEC)}
            className={TRANSPORTE_BTN}
            title={t('cifra.voltarSegundos', { s: NUDGE_SEC })}
            aria-label={t('cifra.voltarSegundos', { s: NUDGE_SEC })}
          >
            <Rewind size={14} strokeWidth={2.5} aria-hidden />
          </button>
          <button
            onClick={handleToggleAutoScroll}
            className={`bevel-out inline-flex items-center justify-center gap-1.5 px-3 py-1 font-bold border border-gray-400 min-w-[104px] active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white ${autoScroll ? 'bg-[#316ac5] text-white' : 'bg-[var(--color-winxp-panel)] text-[#002fa7] hover:bg-white'}`}
            title={t('cifra.tocarPausarDica')}
            aria-pressed={autoScroll}
          >
            {autoScroll
              ? (userSeeking ? <Hand size={14} strokeWidth={2.5} aria-hidden /> : <Pause size={14} strokeWidth={2.5} fill="currentColor" aria-hidden />)
              : <Play size={14} strokeWidth={2.5} fill="currentColor" aria-hidden />}
            {autoScroll ? (userSeeking ? t('cifra.ajustando') : t('cifra.pausar')) : t('cifra.autoRolar')}
          </button>
          <button
            onClick={() => seekBySeconds(NUDGE_SEC)}
            className={TRANSPORTE_BTN}
            title={t('cifra.avancarSegundos', { s: NUDGE_SEC })}
            aria-label={t('cifra.avancarSegundos', { s: NUDGE_SEC })}
          >
            <FastForward size={14} strokeWidth={2.5} aria-hidden />
          </button>
        </div>
        {syncLabel && (
          <div className="flex min-w-0 items-center gap-1.5">
            <SeloDeSincronia rotulo={syncLabel} automatica={syncAutomatica} conferir={conferir}
              onTrocar={() => void openScrollChooser(true)} onReportar={abrirRelatoTiming} />
            <span role="status" className="empty:sr-only whitespace-nowrap text-[10px] font-bold text-[#002fa7]">
              {repeatLabel}
            </span>
          </div>
        )}
        {totalTime > 0 && (
          <span className="font-mono text-[11px] font-bold text-[#002fa7] tabular-nums">
            {fmtTime(elapsedDisplay)} / {fmtTime(totalTime)} {measuredBpm}
          </span>
        )}
        <div role="group" aria-label={t('cifra.velocidadeRolagem')} className="flex items-center gap-0.5 border-l border-gray-400 pl-2">
          <Gauge size={13} className="text-[#002fa7] mr-0.5" aria-hidden />
          {([0.5, 1, 2] as const).map(m => (
            <button
              key={m}
              onClick={() => setScrollMult(m)}
              aria-pressed={scrollMult === m}
              className={`text-[10px] font-bold px-1.5 py-0.5 border leading-tight ${scrollMult === m ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`}
            >
              {m}×
            </button>
          ))}
        </div>
        <button
          onClick={toggleTabs}
          disabled={tabsForcedHidden}
          aria-expanded={showTabs}
          className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 border leading-tight disabled:opacity-50 ${!showTabs ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`}
          title={showTabs ? t('cifra.tabsOcultarDica') : t('cifra.tabsMostrarDica')}
        >
          {t('cifra.folhaTabs')}
          {showTabs ? <ChevronDown size={12} strokeWidth={3} aria-hidden /> : <ChevronRight size={12} strokeWidth={3} aria-hidden />}
        </button>
        <div className="flex items-center gap-2 empty:hidden">
          {pulseControls}
        </div>
        {effectiveBpm != null && (
          <span className="font-mono text-[10px] font-bold text-[#005500] border-l border-gray-400 pl-2">{effectiveBpm} BPM</span>
        )}
        {(loopA !== null && loopB !== null) && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#316ac5] border-l border-gray-400 pl-2">
            <Repeat size={12} strokeWidth={2.5} aria-hidden />
            {t('cifra.loop')}
          </span>
        )}
        {currentSection && autoScroll && (
          <span
            className="text-[10px] font-bold text-[#660033] border-l border-gray-400 pl-2 max-w-[110px] truncate"
            title={currentSection}
          >
            {currentSection}
          </span>
        )}
      </div>
    </>
  );

  /** O que a faixa mostra e faz com um acorde: a forma em uso, as setas, favorito, trava e filtro. */
  const dadosDoAcorde = (chordName: string, idx: number) => {
    const isChordLocked = chordName in lockedVariations;

    const { chordId, favoriteEntries, curatedList, voicings, rawIdx, effectiveIdx,
      generatedVoicing, bestVoicing } = displayedChordVoicing(chordName, chordVoicingContext);

    const clearCustom = () => setCustomVoicings(prev => {
      if (!(chordName in prev)) return prev;
      const next = { ...prev };
      delete next[chordName];
      return next;
    });

    const handleNextVar = (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (isChordLocked) return;
      clearCustom(); // arrows return to the generated variations
      setVariationIndices(prev => ({ ...prev, [chordName]: rawIdx + 1 }));
    };

    const handlePrevVar = (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (isChordLocked) return;
      clearCustom();
      setVariationIndices(prev => ({
        ...prev,
        [chordName]: rawIdx === 0 ? voicings.length - 1 : rawIdx - 1,
      }));
    };

    // O favorito é da FORMA exibida, não do acorde: favoritar "Am" sem dizer qual
    // das variações não ajuda ninguém a decidir qual delas deve vir primeiro.
    const isFav = !!bestVoicing && isFavoritedIn(myFavorites, chordId, songSlug ?? null, bestVoicing.frets);
    const favCount = bestVoicing ? countFor(favoriteEntries, bestVoicing.frets) : 0;
    const toggleFav = async () => {
      if (!bestVoicing) return;
      setFavoritingChordId(chordId);
      try {
        const res = await toggleChordFavorite(chordId, bestVoicing.frets, songSlug ?? null);
        setMyFavorites(res.mine);
        // Sem confirmação do servidor a contagem fica como está: preferimos um
        // número momentaneamente defasado a um número inventado no cliente.
        if (res.count !== null) {
          const shape = bestVoicing.frets;
          setFavoritesById(prev => {
            const list = prev[chordId] ?? [];
            const key = fretsKey(shape);
            const scoped = songSlug ?? null;
            const hit = list.find(e => fretsKey(e.fretsArray) === key && e.songSlug === scoped);
            const next = hit
              ? list.map(e => (e === hit ? { ...e, count: res.count as number } : e))
              : [...list, { fretsArray: shape, count: res.count as number, songSlug: scoped }];
            return { ...prev, [chordId]: next };
          });
        }
      } finally {
        setFavoritingChordId(null);
      }
    };

    const isChordExcluded = chordName in excludedFromFilter;

    const toggleLock = () => {
      setLockedVariations(prev => {
        const next = { ...prev };
        if (isChordLocked) {
          delete next[chordName];
        } else if (generatedVoicing) {
          // effectiveIdx is an index in displayedVoicings (sorted/filtered).
          // After locking the chord becomes a passthrough using allVoicings (original order).
          // We must store the index in allVoicings, not in the sorted array.
          const allIdx = allVoicings[idx].indexOf(generatedVoicing);
          next[chordName] = allIdx >= 0 ? allIdx : 0;
        }
        return next;
      });
    };

    const toggleExclude = () => {
      setExcludedFromFilter(prev => {
        const next = { ...prev } as Record<string, true>;
        if (isChordExcluded) delete next[chordName];
        else next[chordName] = true;
        return next;
      });
    };

    // Song-scoped curation: "cura" whichever variation is currently displayed
    // (as picked via the < > arrows) — adiciona à lista curada desta música,
    // sem substituir outras variações já curadas.
    const isCuratedForSong = !!bestVoicing && curatedList.some(
      c => c.scope === 'song' && c.fretsArray.join(',') === bestVoicing.frets.join(',')
    );
    const handleCurateChord = async (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (!editorSession || !bestVoicing || !songSlug) return;
      setCuratingChordId(chordId);
      try {
        await rankChord(chordId, bestVoicing.frets, { songSlug });
        const entries = await getChordRankings(chordId, { forceRefresh: true });
        setChordRankingsById(prev => ({ ...prev, [chordId]: entries }));
      } catch (err) {
        console.error('Falha ao curar acorde na música:', err);
      } finally {
        setCuratingChordId(null);
      }
    };

    const asRecorded = !!bestVoicing && !!recordingShapes?.[chordName]
      && recordingShapes[chordName].join(',') === bestVoicing.frets.join(',');
    return { isChordLocked, isFav, favCount, toggleFav, isChordExcluded, toggleLock, toggleExclude, isCuratedForSong, handleCurateChord, asRecorded, handleNextVar, handlePrevVar, chordId, voicings, effectiveIdx, bestVoicing };
  };
  const trocarOrdem = (mode: VoicingOrderMode) => {
    setVoicingOrderMode(mode);
    writeVoicingOrderMode(mode);
    // A posição escolhida à mão é um índice na lista antiga; com outra ordem
    // ela apontaria para outra forma. Zerar devolve todo mundo para o #1 do
    // novo modo, que é justamente o que o músico pediu ao trocar.
    setVariationIndices({});
  };
  const tocarForma = async (frets: number[]) => {
    const engine = AudioEngine.getInstance();
    await engine.ensureContext();
    let atraso = 0;
    frets.forEach((fret, corda) => {
      if (fret < 0 || currentTuning.strings[corda] === undefined) return;
      engine.playMidi(currentTuning.strings[corda] + fret, 2, atraso);
      atraso += 0.035;
    });
  };
  const indiceAberto = comTema && faixaDeAcordes && acordeAberto ? currentChords.indexOf(acordeAberto) : -1;
  const aberto = indiceAberto >= 0 ? dadosDoAcorde(currentChords[indiceAberto], indiceAberto) : null;

  // O que os dois rodapés da rolagem (clássico e com tema) recebem igual.
  const doTransporte = {
    pulsos: beats.length > 0 ? { ativo: showPulse, onToggle: togglePulse } : undefined,
    extrasPulso: <>
              {showPulse && beats.length > 0 && timingMedia && <PulseDisplay grid={timingMedia} timeRef={elapsedRef} playing={autoScroll && !userSeeking} />}
              <CountInIndicator count={countIn} />
            </>,
    measuredBpm: measuredBpm,
    userSeeking: userSeeking,
    onToggle: handleToggleAutoScroll,
    onRestart: handleRestart,
    onSeek: seekBySeconds,
    mult: scrollMult,
    onMult: setScrollMult,
    elapsed: elapsedDisplay,
    total: totalTime,
    fmtTime: fmtTime,
    secao: currentSection,
    syncLabel: syncLabel,
    syncAutomatica,
    conferir,
    repeatLabel: repeatLabel,
    onSwitchTiming: () => void openScrollChooser(true),
    onReportTiming: abrirRelatoTiming,
    loopA: loopA,
    loopB: loopB,
    onLoopA: () => markLoop('a'),
    onLoopB: () => markLoop('b'),
    onLoopLimpar: clearLoop,
    showTabs: showTabs,
    tabsForcedHidden: tabsForcedHidden,
    onToggleTabs: toggleTabs,
  };
  const linhaDeSecoes = (
    <ScrollTimelineBar beats={showPulse ? beats : []} downbeats={showPulse && beats.length ? timingMedia?.downbeats : undefined} timeline={scrollTimeline} total={totalTime} elapsed={elapsedDisplay} repeats={repeatRanges}
              label={activeSegment?.label ?? currentSection} onSeek={seekToTime} />
  );
  const contagemDaLetra = activeInstrumental ? instrumentalCountdown(scrollTimeline, elapsedDisplay) : null;
  const letraEm = contagemDaLetra === null ? null : t('cifra.rolagemLetraEm', { tempo: fmtTime(contagemDaLetra) });

  // pb no mobile: a barra de transporte é fixa e ocupa a largura toda, então sem essa
  // folga ela cobriria as últimas linhas da cifra.
  return (
    <div ref={pageRef} tabIndex={-1} onPointerDownCapture={event => {
      if (navigationActive && !(event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable]')) {
        pageRef.current?.focus({ preventScroll: true });
      }
    }} className="flex flex-col bg-[var(--color-winxp-bg)] p-2 pb-24 md:pb-2 relative pele:bg-transparent pele:p-0 pele:pb-20">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {navigation.announcement && <span key={navigation.announcement.startTime}>
          {t('cifra.acordeNavegado', { acorde: navigation.announcement.name, tempo: fmtTime(navigation.announcement.startTime) })}
        </span>}
      </div>

      {/* Info Popup Overlay */}
      {infoPopupChord && (
        <div className="absolute pele:fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
           <div className="bg-[#ece9d8] border border-white border-r-[#808080] border-b-[#808080] shadow-xl max-w-sm w-full p-4 bevel-out">
              <div className="flex justify-between items-center mb-4 winxp-gradient-blue text-white px-2 py-1 rounded">
                 <h3 className="font-bold text-sm">{t('cifra.infoTitulo')}</h3>
                 <button onClick={() => setInfoPopupChord(null)} className="text-white hover:text-gray-200 text-xs font-bold bg-red-600 px-1 border border-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white">X</button>
              </div>
              <p className="text-sm mb-3 font-bold text-[#002fa7]">
                 {t('cifra.infoAcorde', { acorde: infoPopupChord })}<br/>
                 {t('cifra.infoTom', { tom: transposeChordString(songKey, transposeOffset, false) || '?' })}
              </p>
              {isChordDiatonic(infoPopupChord, transposeChordString(songKey, transposeOffset, false)) ? (
                <div className="bg-white text-black p-2 text-sm border-2 border-green-500 shadow-inner flex gap-2">
                   <span className="text-green-600 font-bold">✓</span>
                   <span><strong>{t('cifra.diatonicoForte')}</strong> {t('cifra.diatonicoTexto')}</span>
                </div>
              ) : (
                <div className="bg-white text-black p-2 text-sm border-2 border-[#cc3300] shadow-inner flex gap-2">
                   <span className="text-[#cc3300] font-bold">⚠️</span>
                   <span><strong>{t('cifra.foraForte')}</strong> {t('cifra.foraTexto')}</span>
                </div>
              )}
           </div>
        </div>
      )}

      {/* Sequence Modal */}
      {seqModalOpen && (
        <div className="absolute pele:fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-[#ece9d8] bevel-out shadow-xl w-80 select-none">
            <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center justify-between font-bold text-sm">
              <div className="flex items-center gap-1.5">
                <Save size={13} />
                <span>{t('cifra.seqTitulo')}</span>
              </div>
              <button
                onClick={() => { setSeqModalOpen(null); setSeqError(null); }}
                className="bg-red-600 border border-white border-r-gray-600 border-b-gray-600 px-1.5 text-white font-bold leading-tight"
              >
                ×
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-400">
              <button
                onClick={() => { setSeqModalOpen('save'); setSeqError(null); }}
                className={`px-3 py-1 text-xs font-bold border-r border-gray-400 ${seqModalOpen === 'save' ? 'bg-[#ece9d8]' : 'bg-[#d4d0c8] hover:bg-[#e8e4d8]'}`}
              >
                {t('cifra.folhaSalvar')}
              </button>
              <button
                onClick={() => { setSeqModalOpen('load'); setSeqError(null); }}
                className={`px-3 py-1 text-xs font-bold ${seqModalOpen === 'load' ? 'bg-[#ece9d8]' : 'bg-[#d4d0c8] hover:bg-[#e8e4d8]'}`}
              >
                {t('comum.carregar')}
              </button>
            </div>

            <div className="p-3 text-xs flex flex-col gap-2">
              {seqError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-2 py-1 text-[10px]">{t(ERRO_SEQ[seqError])}</div>
              )}

              {seqModalOpen === 'save' && (
                <>
                  {savedHash ? (
                    <>
                      <p className="text-gray-600 text-[10px]">{t('cifra.seqSalva')}</p>
                      <div className="flex gap-1">
                        <input
                          readOnly
                          aria-label={t('cifra.seqHashSalvoAria')}
                          value={savedHash}
                          className="bevel-in bg-white px-2 py-0.5 text-[10px] font-mono flex-1 min-w-0 text-gray-800"
                        />
                        <button
                          onClick={handleCopyHash}
                          className="bevel-out bg-[#ece9d8] border border-gray-400 px-2 py-0.5 font-bold hover:bg-white whitespace-nowrap text-[10px]"
                        >
                          {copied ? t('cifra.seqCopiado') : t('cifra.seqCopiar')}
                        </button>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleSaveSeq(false)}
                          disabled={isSaving}
                          className="bevel-out bg-[var(--color-winxp-panel)] border border-gray-400 px-3 py-0.5 font-bold hover:bg-white flex-1 disabled:opacity-50 text-[10px]"
                        >
                          {isSaving ? t('cifra.seqSalvando') : t('cifra.seqAtualizar')}
                        </button>
                        <button
                          onClick={() => handleSaveSeq(true)}
                          disabled={isSaving}
                          className="bevel-out bg-[#ece9d8] border border-gray-400 px-3 py-0.5 font-bold hover:bg-white flex-1 disabled:opacity-50 text-[10px]"
                        >
                          {t('cifra.seqSalvarNovo')}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-gray-600 text-[10px]">{t('cifra.seqExplicacao')}</p>
                      <button
                        onClick={() => handleSaveSeq(false)}
                        disabled={isSaving}
                        className="bevel-out bg-[var(--color-winxp-panel)] border border-gray-400 px-3 py-1 font-bold hover:bg-white w-full disabled:opacity-50 text-[10px]"
                      >
                        {isSaving ? t('cifra.seqSalvando') : t('cifra.seqSalvarBotao')}
                      </button>
                    </>
                  )}

                  {recentSeqs.length > 0 && (
                    <div className="border-t border-gray-400 pt-2">
                      <p className="text-[10px] font-bold text-gray-500 mb-1">{t('cifra.seqRecentes')}</p>
                      <div className="flex flex-col gap-0.5 max-h-28 overflow-y-auto retro-scrollbar">
                        {recentSeqs.map(seq => (
                          <div key={seq.hash} className="flex items-center gap-1 bg-white border border-gray-200 px-1 py-0.5">
                            <span className="flex-1 text-[10px] truncate">
                              {seq.title} <span className="text-gray-600 font-mono">({seq.hash.slice(0, 8)}…)</span>
                            </span>
                            <button
                              onClick={() => handleDeleteSeq(seq.hash)}
                              className="text-[9px] text-red-500 hover:text-red-700 font-bold shrink-0 px-0.5"
                              title={t('cifra.seqDeletar')}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {seqModalOpen === 'load' && (
                <>
                  <p className="text-gray-600 text-[10px]">{t('cifra.seqCarregarTexto')}</p>
                  <div className="flex gap-1">
                    <input
                      aria-label={t('cifra.seqHashCarregarAria')}
                      value={loadHashInput}
                      onChange={e => setLoadHashInput(e.target.value.trim())}
                      onKeyDown={e => e.key === 'Enter' && handleLoadSeq(loadHashInput)}
                      placeholder={t('cifra.seqPlaceholder')}
                      className="bevel-in bg-white px-2 py-0.5 text-[10px] font-mono flex-1 min-w-0 outline-none"
                    />
                    <button
                      onClick={() => handleLoadSeq(loadHashInput)}
                      disabled={!loadHashInput || isLoadingSeq}
                      className="bevel-out bg-[var(--color-winxp-panel)] border border-gray-400 px-2 py-0.5 font-bold hover:bg-white disabled:opacity-50 whitespace-nowrap text-[10px]"
                    >
                      {isLoadingSeq ? '...' : t('comum.carregar')}
                    </button>
                  </div>

                  {recentSeqs.length > 0 && (
                    <div className="border-t border-gray-400 pt-2">
                      <p className="text-[10px] font-bold text-gray-500 mb-1">{t('cifra.seqRecentes')}</p>
                      <div className="flex flex-col gap-0.5 max-h-36 overflow-y-auto retro-scrollbar">
                        {recentSeqs.map(seq => (
                          <div key={seq.hash} className="flex items-center gap-1 bg-white border border-gray-200 px-1 py-0.5">
                            <div className="flex-1 min-w-0">
                              <div className="text-[10px] truncate font-bold">{seq.title}</div>
                              <div className="text-[9px] text-gray-600 font-mono truncate">{seq.hash}</div>
                            </div>
                            <button
                              onClick={() => handleLoadSeq(seq.hash)}
                              disabled={isLoadingSeq}
                              className="text-[9px] font-bold bevel-out bg-[#ece9d8] border border-gray-400 px-1.5 py-0 hover:bg-white shrink-0 disabled:opacity-50"
                            >
                              {t('cifra.seqUsar')}
                            </button>
                            <button
                              onClick={() => handleDeleteSeq(seq.hash)}
                              className="text-[9px] text-red-500 hover:text-red-700 font-bold shrink-0 px-0.5"
                              title={t('cifra.seqDeletar')}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Window Header */}
      <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center justify-between font-bold text-sm mb-2 rounded-t select-none pele:mb-0 pele:bg-transparent! pele:px-5 pele:pb-3 pele:pt-1">
        <div className="flex items-center gap-2 truncate">
          <FileText size={16} aria-hidden="true" className="shrink-0 pele:hidden" />
          {/* O <h1> da página. Era um <span> com o slug cru ("tocando-em-frente"):
              o nome legível serve igualmente a quem lê e a quem indexa.
              O nome do artista dentro dele é link: quem chega pelo Google numa música
              solta espera clicar no nome para ver o resto do repertório, e até então
              esse caminho só existia disfarçado de "Voltar". */}
          {/* Quem encolhe é o título, não o nome do artista: com um `truncate` só na
              linha inteira a barra cortava justamente no link ("… — J…"), deixando o
              caminho para o artista ilegível na largura de telefone. */}
          {/* O artista vira um chip de outra cor, com ícone de pessoa: antes era um sublinhado
              pontilhado no meio do título, e pouca gente percebia que levava ao perfil dele. */}
          <h1 className="flex items-center gap-1.5 min-w-0 font-bold text-sm pele:flex-col pele:items-start pele:gap-0">
            <span className="truncate min-w-0 pele:max-w-full pele:text-[var(--vs)] pele:text-[26px] pele:leading-[1.15] pele:whitespace-normal pele:[text-shadow:var(--pele-sombra)]">{cifra.title}</span>
            <span className="sr-only">, </span>
            <Link
              to={artistPath}
              title={t('cifra.verTodasDoArtista', { artista: artistName })}
              className="inline-flex shrink-0 max-w-[55%] sm:max-w-[70%] items-center gap-1 rounded-full border border-[#c99a1a] bg-[linear-gradient(to_bottom,#fff3c4,#ffd96a)] py-px pl-1 pr-2 text-xs font-bold text-[#4a3500] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] hover:brightness-105 pele:max-w-full pele:min-h-10 pele:gap-1.5 pele:border-0 pele:bg-none pele:p-0 pele:text-base pele:text-[var(--vs)] pele:underline pele:decoration-current pele:underline-offset-4 pele:shadow-none pele:[text-shadow:var(--pele-sombra)]"
            >
              <UserRound size={12} strokeWidth={2.5} className="shrink-0 pele:hidden" aria-hidden />
              <span className="truncate">{artistName}</span>
            </Link>
          </h1>
        </div>
        {/* Dois destinos diferentes, dois botões — antes havia um "Voltar" só, que ia
            sempre para o artista e por isso mentia para quem tinha chegado de uma busca.
            "Ver artista" é lugar fixo; "Voltar" é o passo anterior, seja ele qual for. */}
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <Link
            to={artistPath}
            title={t('cifra.todasAsMusicasDe', { artista: artistName })}
            aria-label={t('cifra.verArtista')}
            className={`flex pele:hidden ${botaoBarra}`}
          >
            <UserRound size={12} aria-hidden="true" />
            {/* No telefone o chip do artista já leva ao perfil; o botão vira só ícone para
                o título da música não ser espremido até "Beri…". */}
            <span className="hidden sm:inline">{t('cifra.verArtista')}</span>
          </Link>
          {/* Só existe quando existe passo anterior. Link direto, compartilhado ou aberto
              em aba nova não tem para onde voltar, e um botão que nesse caso pulasse para
              outro lugar seria a mesma promessa quebrada de antes — melhor não estar lá.
              No telefone ele também some: a app bar já tem uma seta de voltar, e duas
              setas com destinos diferentes na mesma tela é o que confunde. */}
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

      {/* Percorrer a lista: em cima, para quem chegou e já quer pular. A gêmea fica no fim
          da cifra, que é onde a mão está quando a música acaba. */}
      {naLista && <BarraDaLista pos={naLista} posicao="topo" />}

      {relatoCifra && (
        <ReportarCifraDialog cifra={`${artistSlug ?? ''}/${songSlug ?? ''}`} contexto={relatoCifra} onClose={() => setRelatoCifra(null)} />
      )}
      {relatoTiming && (
        <ReportarTimingDialog timingId={relatoTiming.id} tempo={relatoTiming.tempo} onClose={() => setRelatoTiming(null)} />
      )}
      {conferenciaAberta && timingConferivel && (
        // Prefixo porque o vídeo, irmão deste, também usa um contador: com chaves iguais o React não fecha a janela.
        <ConferenciaDeVersos key={`conferencia-${conferindo.vez}`} conferencia={conferencia} phrases={timingConferivel.phrases} linhas={syncedChordLines}
          linha={conferindo.linha} contentRef={contentRef} focoAoFechar={pageRef} player={playerDaConferencia} onFechar={fecharConferencia} />
      )}
      {scalePracticeOpen && deteccao && (
        <ScalePracticeDialog
          key={`${cifraPath}:${tomAtual}:${currentInst.id}:${currentTuning.id}`}
          tonic={pitchClass(deteccao.tonic + transposeOffset)}
          keyName={tomAtual}
          minor={deteccao.minor}
          tuning={currentTuning}
          melody={timingMedia?.melody}
          songKey={cifraPath}
          onClose={() => setScalePracticeOpen(false)}
        />
      )}

      {/* Preview timing banner */}
      {previewTiming && (
        <div className="bevel-out bg-[#d4edda] border border-green-500 px-3 py-1 text-xs flex items-center justify-between gap-2 shrink-0">
          <span className="font-bold text-[#155724]">
            {t('cifra.timingContribuido', {
              bpm: previewTiming.bpm,
              duracao: `${Math.floor(previewTiming.duration / 60)}:${String(Math.round(previewTiming.duration % 60)).padStart(2, '0')}`,
            })}
          </span>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => navigate(`/cifras/${artistSlug}/${songSlug}/timing`)}
              className="bevel-out bg-[var(--color-winxp-panel)] border border-gray-400 px-2 py-0 text-[10px] font-bold hover:bg-white"
            >
              {t('cifra.editar')}
            </button>
            <button
              onClick={() => { setPreviewTiming(null); if (songSlug) localStorage.removeItem(`viola_preview_timing_${timingSlug}`); }}
              className="bevel-out bg-[var(--color-winxp-panel)] border border-gray-400 px-1.5 py-0 text-[10px] font-bold hover:bg-white text-[#cc3300]"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main layout container */}
      <div className={`flex-1 flex gap-2 min-h-0 ${isVertical ? 'flex-row' : 'flex-col'}`}>
        
        {/* ── Painel adaptativo (lateral ou horizontal) ──
            Só no desktop: no telefone tudo isto vive na MobileCifraBar, lá embaixo. */}
        {isMobile ? null : isVertical ? (
          <aside ref={painelColanteRef} style={{ top: painelColanteTop }} className={`bevel-out bg-[var(--color-winxp-panel)] flex flex-col gap-2 p-1.5 shrink-0 text-xs w-44 sticky z-20 self-start ${panelPosition === 'right' ? 'order-last' : ''}`}>
            {/* Acompanha a cifra (usePainelColante): sem isso, o fim do painel virava um vão vazio ao lado da letra. */}
            <div className="flex items-center justify-between px-0.5">
              <div className="flex gap-2.5 text-[10px] font-bold text-gray-600">
                <span className="flex items-center gap-1" title={t('cifra.visualizacoes')}><Eye size={11} className="text-[#215dc6]" aria-hidden /> {cifra.views || 1}</span>
                <span className="flex items-center gap-1" title={t('cifra.favoritos')}><Heart size={11} className="text-red-500" aria-hidden /> {cifra.favorited || 0}</span>
              </div>
              <button onClick={cyclePosition} className="bevel-out inline-flex items-center bg-[var(--color-winxp-panel)] p-0.5 text-[#002fa7] border border-gray-400 hover:bg-white" title={t('cifra.moverPainel')} aria-label={t('cifra.moverPainel')}>{PANEL_ICONS[panelPosition]}</button>
            </div>

            <PainelTarefa titulo={t('cifra.grupoMusica')} chave="musica">
              {complexidade && <SeloHarmonia complexidade={complexidade} onClick={() => navigate(grafoPath)} bloco />}
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <RotuloPainel>{semDoisPontos(t('cifra.rotuloTom'))}</RotuloPainel>
                  <SeletorDeTom
                    songKey={songKey}
                    descricao={descricaoDoTom(deteccao, t)}
                    deteccao={deteccao}
                    offset={transposeOffset}
                    onSelect={setTransposeOffset}
                    aberto={tomPickerOpen}
                    onAbrir={setTomPickerOpen}
                    gatilho={tomAtual}
                  />
                </div>
                {/* Linha própria: o painel lateral é estreito e o botão não caberia ao lado do mostrador. */}
                <SalvarTom estado={estadoTom} songKey={songKey} offsetAtual={transposeOffset} onSalvar={salvarTomAtual} className="self-start max-w-full" />
              </div>
              <CampoPainel rotulo={t('cifra.rotuloTranspor')}>
                <PassoPainel
                  menos="-½" mais="+½"
                  rotuloMenos={t('cifra.transporMenos')} rotuloMais={t('cifra.transporMais')}
                  onMenos={() => setTransposeOffset(p => p - 1)} onMais={() => setTransposeOffset(p => p + 1)}
                  valor={transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset}
                  corValor={transposeOffset !== 0 ? '#cc3300' : '#002fa7'}
                />
              </CampoPainel>
              <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloVariacoes'))}>
                <select value={currentVersionSlug} onChange={(e) => handleVersionChange(e.target.value)} disabled={versionOptions.length <= 1} className={SELECT_PAINEL}>
                  {versionOptions.map(v => (<option key={v.id} value={v.slug}>{v.version_name || t('cifra.versaoPrincipal')}</option>))}
                </select>
              </CampoPainel>
            </PainelTarefa>

            <PainelTarefa titulo={t('cifra.grupoInstrumento')} chave="instrumento">
              <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloInstrumento'))}>
                <select value={selectedInstId} onChange={(e) => handleInstrumentChange(e.target.value)} className={SELECT_PAINEL}>
                  {PRESET_INSTRUMENTS.map(inst => (<option key={inst.id} value={inst.id}>{inst.name}</option>))}
                </select>
              </CampoPainel>
              <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloAfinacao'))}>
                <select value={selectedTuningId} onChange={(e) => setSelectedTuningId(e.target.value)} className={SELECT_PAINEL}>
                  {currentInst.tunings.map(tuning => (<option key={tuning.id} value={tuning.id}>{tuning.name.split(' (')[0]}</option>))}
                </select>
              </CampoPainel>
              <CampoPainel rotulo={t('cifra.rotuloPosicaoTab')}>
                <PassoPainel
                  menos={<ChevronLeft size={12} strokeWidth={3} aria-hidden />} mais={<ChevronRight size={12} strokeWidth={3} aria-hidden />}
                  rotuloMenos={t('cifra.posicaoAnterior')} rotuloMais={t('cifra.posicaoSeguinte')}
                  onMenos={() => setTabPosIdx(p => (p - 1 + TAB_POSITIONS.length) % TAB_POSITIONS.length)}
                  onMais={() => setTabPosIdx(p => (p + 1) % TAB_POSITIONS.length)}
                  valor={TAB_POSITIONS[tabPosIdx].label}
                  corValor="#005500"
                />
              </CampoPainel>
            </PainelTarefa>

            <PainelTarefa titulo={t('cifra.rotuloFerramentas')} chave="ferramentas">
              <BotaoTreinar
                gerada={cifraGerada}
                onClick={() => void handleTraining()}
                estado={treinoEstado}
                subtitulo={treinoEstado === 'sincronizado' ? t('cifra.treinarSincronizado')
                  : treinoEstado === 'carregando' ? t('cifra.treinarCarregando')
                  : sourceVideoUrl ? t('cifra.treinarSoVideo') : t('cifra.treinarSemSync')}
              />
              <ListaTarefas grupos={ferramentasGrupos} />
            </PainelTarefa>

            {/* Com o reprodutor fixado na direita, transporte, velocidade e BPM seriam o mesmo
                controle duas vezes. O loop A/B fica: o reprodutor fixado não tem. */}
            <PainelTarefa titulo={playerEncaixado ? t('cifra.rotuloLoopSecao') : t('cifra.grupoReproducao')} chave="reproducao">
                {!playerEncaixado && (<>
                <div className="flex flex-col gap-1">
                  <button onClick={handleToggleAutoScroll} aria-pressed={autoScroll} className={`bevel-out px-2 py-1 text-xs font-bold w-full border border-gray-400 active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white ${autoScroll ? 'bg-[#316ac5] text-white' : 'bg-[var(--color-winxp-panel)] text-[#002fa7] hover:bg-white'}`} title={t('cifra.rolarDica')}>
                    <span className="inline-flex items-center justify-center gap-1.5">
                      {autoScroll
                        ? (userSeeking ? <Hand size={13} strokeWidth={2.5} aria-hidden /> : <Pause size={13} strokeWidth={2.5} fill="currentColor" aria-hidden />)
                        : <Play size={13} strokeWidth={2.5} fill="currentColor" aria-hidden />}
                      {autoScroll ? (userSeeking ? t('cifra.ajustando') : t('cifra.parar')) : t('cifra.rolar')}
                    </span>
                  </button>
                  <div className="flex gap-0.5">
                    <button onClick={handleRestart} className={PAINEL_SALTO} title={t('cifra.inicioDica')} aria-label={t('cifra.inicioDica')}><SkipBack size={12} strokeWidth={2.5} aria-hidden /></button>
                    <button onClick={() => seekBySeconds(-NUDGE_SEC)} className={PAINEL_SALTO} title={t('cifra.voltarSegundos', { s: NUDGE_SEC })} aria-label={t('cifra.voltarSegundos', { s: NUDGE_SEC })}><Rewind size={12} strokeWidth={2.5} aria-hidden /></button>
                    <button onClick={() => seekBySeconds(NUDGE_SEC)} className={PAINEL_SALTO} title={t('cifra.avancarSegundos', { s: NUDGE_SEC })} aria-label={t('cifra.avancarSegundos', { s: NUDGE_SEC })}><FastForward size={12} strokeWidth={2.5} aria-hidden /></button>
                  </div>
                  {totalTime > 0 && (
                    <span className="bevel-in border border-[#7f9db9] bg-white py-0.5 font-mono text-[10px] font-bold text-[#002fa7] text-center tabular-nums">{fmtTime(elapsedDisplay)} / {fmtTime(totalTime)} {measuredBpm}</span>
                  )}
                </div>
                <CampoPainel rotulo={t('cifra.rotuloVelocidade')}>
                  <div className="flex gap-0.5" role="group" aria-label={t('cifra.velocidadeRolagem')}>
                    {([0.5, 1, 2] as const).map(m => (
                      <button key={m} onClick={() => setScrollMult(m)} aria-pressed={scrollMult === m} className={`flex-1 text-[10px] font-bold py-0.5 border leading-tight ${scrollMult === m ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`}>{m}×</button>
                    ))}
                  </div>
                </CampoPainel>
                </>)}
                <CampoPainel
                  rotulo={semDoisPontos(t('cifra.rotuloLoop'))}
                  direita={(loopA !== null || loopB !== null) && (
                    <button onClick={clearLoop} className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#cc3300] hover:underline" title={t('cifra.limparLoop')}>
                      <X size={10} strokeWidth={3} aria-hidden /> {t('cifra.limparLoopCurto')}
                    </button>
                  )}
                >
                  <div className="flex gap-0.5">
                    <button onClick={() => markLoop('a')} aria-pressed={loopA !== null} className={`flex-1 text-[10px] font-bold py-0.5 border leading-tight ${loopA !== null ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`} title={t('cifra.marcarA')}><span className="inline-flex items-center justify-center gap-0.5">A{loopA !== null && <Check size={10} strokeWidth={3} aria-hidden />}</span></button>
                    <button onClick={() => markLoop('b')} aria-pressed={loopB !== null} className={`flex-1 text-[10px] font-bold py-0.5 border leading-tight ${loopB !== null ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`} title={t('cifra.marcarB')}><span className="inline-flex items-center justify-center gap-0.5">B{loopB !== null && <Check size={10} strokeWidth={3} aria-hidden />}</span></button>
                  </div>
                  <p className="text-[11px] leading-snug text-[#33415c]">{t('cifra.loopExplica')}</p>
                </CampoPainel>
                {!playerEncaixado && (<>
                <CampoPainel
                  rotulo={<>BPM {bpmModified && <span className="text-[#cc3300]">*</span>}</>}
                  direita={cifra.bpm != null && <span className="text-[9px] text-gray-600">API: {cifra.bpm}</span>}
                >
                  <PassoPainel
                    menos="−" mais="+"
                    rotuloMenos={t('cifra.bpmMenos')} rotuloMais={t('cifra.bpmMais')}
                    onMenos={() => setLocalBpm(p => Math.max(20, (p ?? effectiveBpm ?? 100) - 1))}
                    onMais={() => setLocalBpm(p => Math.min(300, (p ?? effectiveBpm ?? 100) + 1))}
                    valor={effectiveBpm ?? '-'}
                    corValor={bpmModified ? '#cc3300' : '#005500'}
                  />
                  {(bpmModified || durationStr) && (
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      {durationStr ? (
                        <span className="inline-flex items-center gap-1 text-[9px] text-gray-600" title={durationFromVideo ? t('cifra.duracaoDoVideo') : t('cifra.duracaoDaApi')}>
                          <Clock size={10} aria-hidden /> {durationStr}
                          {durationFromVideo && <Video size={10} aria-hidden />}
                        </span>
                      ) : <span />}
                      {bpmModified && (
                        <button onClick={() => setLocalBpm(null)} className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#215dc6] hover:underline" title={t('cifra.restaurarBpmDica')}>
                          <RotateCcw size={10} aria-hidden /> {t('cifra.restaurar')}
                        </button>
                      )}
                    </div>
                  )}
                  <button disabled className="inline-flex items-center gap-1 self-start pt-0.5 text-[9px] text-gray-500 cursor-not-allowed" title={t('cifra.enviarBpmDica')}>
                    <Upload size={10} aria-hidden /> {t('cifra.enviarBpm')}
                  </button>
                </CampoPainel>
                </>)}
            </PainelTarefa>

            <PainelTarefa titulo={t('cifra.grupoAcoes')} chave="acoes">
              <ListaTarefas
                grupos={[[
                  { id: 'tabs', icone: showTabs ? <ChevronDown size={12} strokeWidth={3} aria-hidden /> : <ChevronRight size={12} strokeWidth={3} aria-hidden />,
                    rotulo: showTabs ? t('cifra.ocultarTabs') : t('cifra.mostrarTabs'), onClick: toggleTabs, desativada: tabsForcedHidden },
                  { id: 'favoritar', icone: <Heart size={12} className={isFavorited ? 'fill-red-500 text-red-500' : 'text-red-500'} aria-hidden />,
                    rotulo: isFavorited ? t('cifra.favoritado') : t('cifra.favoritar'), onClick: handleFavorite, desativada: isFavoriting,
                    dica: isFavorited ? t('cifra.removerFavorito') : t('cifra.favoritar'), ativa: isFavorited },
                ]]}
              />
            </PainelTarefa>
          </aside>
        ) : (
          <div className="bevel-out bg-[var(--color-winxp-panel)] p-1.5 flex flex-col gap-1.5 text-xs shrink-0">
            <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
              <CartaoTarefa titulo={t('cifra.grupoMusica')}>
                <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloTom'))}>
                  <div className="flex h-[22px] flex-wrap items-center gap-1">
                    <SeletorDeTom
                      songKey={songKey}
                      descricao={descricaoDoTom(deteccao, t)}
                      deteccao={deteccao}
                      offset={transposeOffset}
                      onSelect={setTransposeOffset}
                      aberto={tomPickerOpen}
                      onAbrir={setTomPickerOpen}
                      gatilho={tomAtual}
                    />
                    <SalvarTom estado={estadoTom} songKey={songKey} offsetAtual={transposeOffset} onSalvar={salvarTomAtual} />
                  </div>
                </CampoPainel>
                <CampoPainel rotulo={t('cifra.rotuloTranspor')}>
                  <PassoPainel
                    menos="-½" mais="+½"
                    rotuloMenos={t('cifra.transporMenos')} rotuloMais={t('cifra.transporMais')}
                    onMenos={() => setTransposeOffset(p => p - 1)} onMais={() => setTransposeOffset(p => p + 1)}
                    valor={transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset}
                    corValor={transposeOffset !== 0 ? '#cc3300' : '#002fa7'}
                  />
                </CampoPainel>
                <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloVariacoes'))}>
                  <select value={currentVersionSlug} onChange={(e) => handleVersionChange(e.target.value)} disabled={versionOptions.length <= 1} className={SELECT_PAINEL}>
                    {versionOptions.map(v => (<option key={v.id} value={v.slug}>{v.version_name || t('cifra.versaoPrincipal')}</option>))}
                  </select>
                </CampoPainel>
                {complexidade ? <SeloHarmonia complexidade={complexidade} onClick={() => navigate(grafoPath)} bloco /> : <span />}
              </CartaoTarefa>

              <CartaoTarefa titulo={t('cifra.grupoInstrumento')}>
                <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloInstrumento'))}>
                  <select value={selectedInstId} onChange={(e) => handleInstrumentChange(e.target.value)} className={SELECT_PAINEL}>
                    {PRESET_INSTRUMENTS.map(inst => (<option key={inst.id} value={inst.id}>{inst.name}</option>))}
                  </select>
                </CampoPainel>
                <CampoPainel rotulo={semDoisPontos(t('cifra.rotuloAfinacao'))}>
                  <select value={selectedTuningId} onChange={(e) => setSelectedTuningId(e.target.value)} className={SELECT_PAINEL}>
                    {currentInst.tunings.map(tuning => (<option key={tuning.id} value={tuning.id}>{tuning.name.split(' (')[0]}</option>))}
                  </select>
                </CampoPainel>
                <CampoPainel rotulo={t('cifra.rotuloPosicaoTab')}>
                  <PassoPainel
                    menos={<ChevronLeft size={12} strokeWidth={3} aria-hidden />} mais={<ChevronRight size={12} strokeWidth={3} aria-hidden />}
                    rotuloMenos={t('cifra.posicaoAnterior')} rotuloMais={t('cifra.posicaoSeguinte')}
                    onMenos={() => setTabPosIdx(p => (p - 1 + TAB_POSITIONS.length) % TAB_POSITIONS.length)}
                    onMais={() => setTabPosIdx(p => (p + 1) % TAB_POSITIONS.length)}
                    valor={TAB_POSITIONS[tabPosIdx].label}
                    corValor="#005500"
                  />
                </CampoPainel>
              </CartaoTarefa>

              <CartaoTarefa titulo={t('cifra.grupoReproducao')}>
                <div className="col-span-2">
                  {/* O rótulo é o tempo: "Rolar" repetiria o próprio botão. */}
                  <CampoPainel
                    rotulo={totalTime > 0
                      ? <span className="font-mono tabular-nums text-[#002fa7]">{fmtTime(elapsedDisplay)} / {fmtTime(totalTime)} {measuredBpm}</span>
                      : t('cifra.grupoReproducao')}
                  >
                    <div className="flex h-[22px] items-stretch gap-0.5">
                      <button onClick={handleRestart} className={`${PAINEL_SALTO} w-8 flex-none`} title={t('cifra.inicioDica')} aria-label={t('cifra.inicioDica')}><SkipBack size={12} strokeWidth={2.5} aria-hidden /></button>
                      <button onClick={() => seekBySeconds(-NUDGE_SEC)} className={`${PAINEL_SALTO} w-8 flex-none`} title={t('cifra.voltarSegundos', { s: NUDGE_SEC })} aria-label={t('cifra.voltarSegundos', { s: NUDGE_SEC })}><Rewind size={12} strokeWidth={2.5} aria-hidden /></button>
                      <button onClick={handleToggleAutoScroll} aria-pressed={autoScroll} className={`bevel-out inline-flex flex-1 items-center justify-center gap-1.5 px-2 text-xs font-bold border border-gray-400 active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white ${autoScroll ? 'bg-[#316ac5] text-white' : 'bg-[var(--color-winxp-panel)] text-[#002fa7] hover:bg-white'}`} title={t('cifra.rolarDica')}>
                        {autoScroll
                          ? (userSeeking ? <Hand size={12} strokeWidth={2.5} aria-hidden /> : <Pause size={12} strokeWidth={2.5} fill="currentColor" aria-hidden />)
                          : <Play size={12} strokeWidth={2.5} fill="currentColor" aria-hidden />}
                        {autoScroll ? (userSeeking ? t('cifra.ajustando') : t('cifra.parar')) : t('cifra.rolar')}
                      </button>
                      <button onClick={() => seekBySeconds(NUDGE_SEC)} className={`${PAINEL_SALTO} w-8 flex-none`} title={t('cifra.avancarSegundos', { s: NUDGE_SEC })} aria-label={t('cifra.avancarSegundos', { s: NUDGE_SEC })}><FastForward size={12} strokeWidth={2.5} aria-hidden /></button>
                    </div>
                  </CampoPainel>
                </div>
                <CampoPainel rotulo={t('cifra.rotuloVelocidade')}>
                  <div className="flex h-[22px] gap-0.5" role="group" aria-label={t('cifra.velocidadeRolagem')}>
                    {([0.5, 1, 2] as const).map(m => (
                      <button key={m} onClick={() => setScrollMult(m)} aria-pressed={scrollMult === m} className={`flex-1 text-[10px] font-bold border leading-tight ${scrollMult === m ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`}>{m}×</button>
                    ))}
                  </div>
                </CampoPainel>
                <CampoPainel
                  rotulo={semDoisPontos(t('cifra.rotuloLoop'))}
                  direita={(loopA !== null || loopB !== null) && (
                    <button onClick={clearLoop} className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#cc3300] hover:underline" title={t('cifra.limparLoop')}>
                      <X size={10} strokeWidth={3} aria-hidden /> {t('cifra.limparLoopCurto')}
                    </button>
                  )}
                >
                  <div className="flex h-[22px] gap-0.5">
                    <button onClick={() => markLoop('a')} aria-pressed={loopA !== null} className={`flex-1 text-[10px] font-bold border leading-tight ${loopA !== null ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`} title={t('cifra.marcarA')}><span className="inline-flex items-center justify-center gap-0.5">A{loopA !== null && <Check size={10} strokeWidth={3} aria-hidden />}</span></button>
                    <button onClick={() => markLoop('b')} aria-pressed={loopB !== null} className={`flex-1 text-[10px] font-bold border leading-tight ${loopB !== null ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 hover:bg-white'}`} title={t('cifra.marcarB')}><span className="inline-flex items-center justify-center gap-0.5">B{loopB !== null && <Check size={10} strokeWidth={3} aria-hidden />}</span></button>
                  </div>
                  <p className="text-[11px] leading-snug text-[#33415c]">{t('cifra.loopExplica')}</p>
                </CampoPainel>
                <CampoPainel
                  rotulo={<>BPM {bpmModified && <span className="text-[#cc3300]">*</span>}</>}
                  direita={bpmModified && (
                    <button onClick={() => setLocalBpm(null)} className="inline-flex items-center text-[#215dc6] hover:text-[#428eff]" title={t('cifra.restaurarBpmDica')} aria-label={t('cifra.restaurarBpmDica')}>
                      <RotateCcw size={10} aria-hidden />
                    </button>
                  )}
                >
                  <PassoPainel
                    menos="−" mais="+"
                    rotuloMenos={t('cifra.bpmMenos')} rotuloMais={t('cifra.bpmMais')}
                    onMenos={() => setLocalBpm(p => Math.max(20, (p ?? effectiveBpm ?? 100) - 1))}
                    onMais={() => setLocalBpm(p => Math.min(300, (p ?? effectiveBpm ?? 100) + 1))}
                    valor={effectiveBpm ?? '-'}
                    corValor={bpmModified ? '#cc3300' : '#005500'}
                  />
                </CampoPainel>
              </CartaoTarefa>
            </div>

            <CartaoTarefa titulo={t('cifra.rotuloFerramentas')} linha>
              <div className="w-[160px] shrink-0">
                <BotaoTreinar
                gerada={cifraGerada}
                  onClick={() => void handleTraining()}
                  estado={treinoEstado}
                  subtitulo={treinoEstado === 'sincronizado' ? t('cifra.treinarSincronizado')
                    : treinoEstado === 'carregando' ? t('cifra.treinarCarregando')
                    : sourceVideoUrl ? t('cifra.treinarSoVideo') : t('cifra.treinarSemSync')}
                />
              </div>
              <ListaTarefas horizontal grupos={[
                ...ferramentasGrupos,
                [
                  { id: 'tabs', icone: showTabs ? <ChevronDown size={12} strokeWidth={3} aria-hidden /> : <ChevronRight size={12} strokeWidth={3} aria-hidden />,
                    rotulo: showTabs ? t('cifra.ocultarTabs') : t('cifra.mostrarTabs'), onClick: toggleTabs, desativada: tabsForcedHidden },
                  { id: 'favoritar', icone: <Heart size={12} className={isFavorited ? 'fill-red-500 text-red-500' : 'text-red-500'} aria-hidden />,
                    rotulo: isFavorited ? t('cifra.favoritado') : t('cifra.favoritar'), onClick: handleFavorite, desativada: isFavoriting,
                    dica: isFavorited ? t('cifra.removerFavorito') : t('cifra.favoritar'), ativa: isFavorited },
                ],
              ]} />
              <div className="ml-auto flex items-center gap-2.5 self-start text-[10px] font-bold text-gray-600">
                <span className="flex items-center gap-1" title={t('cifra.visualizacoes')}><Eye size={11} className="text-[#215dc6]" aria-hidden /> {cifra.views || 1}</span>
                <span className="flex items-center gap-1" title={t('cifra.favoritos')}><Heart size={11} className="text-red-500" aria-hidden /> {cifra.favorited || 0}</span>
                <button onClick={cyclePosition} className="bevel-out inline-flex items-center bg-[var(--color-winxp-panel)] p-0.5 text-[#002fa7] border border-gray-400 hover:bg-white" title={t('cifra.moverPainel')} aria-label={t('cifra.moverPainel')}>{PANEL_ICONS[panelPosition]}</button>
              </div>
            </CartaoTarefa>
          </div>
        )}

        {/* Área de conteúdo: carousel + cifra */}
        <div className="flex-1 flex flex-col gap-2 min-w-0 min-h-0 pele:gap-0 pele:overflow-hidden pele:rounded-[26px] pele:bg-[var(--pele-folha)]">

        {/* Carousel de Acordes Superior */}
        {currentChords.length > 0 && (
          <div className="bevel-out bg-[var(--color-winxp-panel)] p-1.5 sm:p-2 shrink-0 flex flex-col gap-1 transition-all pele:rounded-none! pele:border-0! pele:bg-transparent pele:p-0 pele:pb-2 pele:pt-1">
            <div className="flex flex-wrap justify-between items-center gap-1 pele:flex-nowrap pele:px-4">
              {/* A afinação some no telefone: "Cebolão em Ré (A D F# A D)" quebrava o título
                  em duas linhas e espremia os controles, e a barra de baixo já mostra o
                  instrumento — a afinação inteira está a um toque, na folha. */}
              <button
                type="button"
                onClick={alternarFaixaDeAcordes}
                disabled={!isMobile}
                aria-expanded={faixaDeAcordes}
                className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-[#002fa7] pele:min-h-12 pele:gap-2 pele:text-base pele:text-[var(--pele-azul)]"
              >
                <Guitar size={13} strokeWidth={2.5} className="shrink-0 text-[#215dc6] pele:hidden" aria-hidden />
                <span className="shrink-0">{t('cifra.acordesTitulo')}</span>
                <span className="shrink-0 rounded-full bg-[#215dc6] px-1.5 text-[10px] leading-[16px] text-white tabular-nums pele:bg-transparent pele:px-0 pele:text-sm pele:font-normal pele:text-[var(--pele-apoio)]" title={t('cifra.acordesContagem', { n: currentChords.length })}>{currentChords.length}</span>
                <span className="hidden sm:inline truncate text-[10px] font-normal text-gray-600">{currentTuning.name}</span>
                <ChevronDown size={16} strokeWidth={2.5} className={`md:hidden shrink-0 transition-transform ${faixaDeAcordes ? 'rotate-180' : ''}`} aria-hidden />
              </button>
              <div className="flex gap-1 items-center relative shrink-0">
                {/* Diz o que o seletor decide sem precisar abrir: qual forma de cada acorde aparece primeiro. */}
                {!comTema && <>
                <label htmlFor="ordem-formas" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#33415c]">
                  <ArrowDownUp size={12} strokeWidth={2.5} className="text-[#215dc6]" aria-hidden />
                  <span className="hidden sm:inline">{t('cifra.ordemRotulo')}</span>
                </label>
                <select
                  id="ordem-formas"
                  value={voicingOrderMode}
                  onChange={e => trocarOrdem(e.target.value as VoicingOrderMode)}
                  className="h-[22px] max-w-[110px] cursor-pointer border border-[#7f9db9] bg-white px-1 text-[10px] font-bold text-[#002fa7] hover:border-[#215dc6]"
                  title={t('cifra.ordemFonteDica')}
                  aria-label={t('cifra.ordemFonteDica')}
                >
                  {VOICING_ORDER_MODES.map(m => (
                    <option key={m.value} value={m.value} title={t(m.dica)}>{t(m.rotulo)}</option>
                  ))}
                </select>
                </>}
                {isFilterActive && (
                  <button
                    onClick={() => { setVoicingFilter(DEFAULT_FILTER); setVariationIndices({}); setLockedVariations({}); setExcludedFromFilter({}); }}
                    className="inline-flex h-[22px] pele:h-10 pele:rounded-[10px] pele:text-xs items-center gap-1 border border-gray-400 bg-[#ece9d8] px-2 text-[10px] font-bold text-[#cc3300] hover:bg-white"
                    title={t('cifra.restaurarFiltrosDica')}
                  >
                    <RotateCcw size={11} strokeWidth={2.5} aria-hidden />
                    {t('cifra.restaurar')}
                  </button>
                )}
                <button
                  onClick={() => setFilterPopupOpen(p => !p)}
                  aria-expanded={filterPopupOpen}
                  className={`relative inline-flex h-[22px] pele:h-11 pele:rounded-full pele:border-0 pele:px-4 pele:gap-2 pele:text-sm items-center gap-1 border px-2 text-[10px] font-bold ${isFilterActive ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] text-black border-gray-400 hover:bg-white pele:text-[var(--pele-azul)]'}`}
                  title={t('cifra.filtrarDica')}
                >
                  <SlidersHorizontal size={11} strokeWidth={2.5} aria-hidden />
                  {t('cifra.filtros')}
                  {isFilterActive && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full border border-white bg-[#ffb000]" aria-hidden />}
                </button>
                {filterPopupOpen && (
                  <div className="fixed inset-0 z-30 pele:z-50 pele:bg-black/50" onClick={() => setFilterPopupOpen(false)} />
                )}
                {filterPopupOpen && (
                  <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[88vw] max-w-xs sm:absolute sm:left-auto sm:top-full sm:right-0 sm:translate-x-0 sm:translate-y-0 sm:mt-1 sm:w-60 z-40 bg-[#ece9d8] bevel-out shadow-lg pele:z-50 pele:rounded-[22px]! pele:bg-[var(--pele-folha)]! pele:shadow-2xl text-xs select-none max-h-[80vh] overflow-y-auto">
                    <div className="winxp-gradient-blue text-white px-2 py-1 sm:py-0.5 flex items-center justify-between font-bold pele:px-4 pele:py-2 pele:text-base">
                      <span>{t('cifra.filtrarVariacoes')}</span>
                      <button
                        onClick={() => setFilterPopupOpen(false)}
                        className="inline-flex items-center justify-center bg-red-600 border border-white border-r-gray-600 border-b-gray-600 px-1.5 py-0.5 sm:px-1 sm:py-0 text-white"
                        aria-label={t('comum.fechar')}
                      >
                        <X size={11} strokeWidth={3} aria-hidden />
                      </button>
                    </div>
                    <div className="p-2 pele:p-4 pele:text-sm">
                      {comTema && (
                        <label className="mb-3 flex flex-col gap-1.5 font-bold text-[#14326f]">
                          {t('cifra.ordemRotulo')}
                          <select
                            value={voicingOrderMode}
                            onChange={e => trocarOrdem(e.target.value as VoicingOrderMode)}
                            className="min-h-11 w-full border border-gray-400 bg-white px-3 text-base font-normal text-black"
                          >
                            {VOICING_ORDER_MODES.map(m => <option key={m.value} value={m.value}>{t(m.rotulo)}</option>)}
                          </select>
                        </label>
                      )}
                      <p className="font-bold text-gray-600 uppercase tracking-wider text-[9px] pele:text-xs mb-1">{t('cifra.ordenacao')}</p>
                      <label className="flex items-center gap-2 py-1.5 sm:py-0.5 px-1 pele:min-h-11 cursor-pointer hover:bg-white">
                        <input type="checkbox" checked={voicingFilter.proximity} className="accent-[#316ac5] w-4 h-4 sm:w-auto sm:h-auto"
                          onChange={e => { setVoicingFilter(f => ({ ...f, proximity: e.target.checked })); setVariationIndices({}); }} />
                        {t('cifra.acordesProximos')}
                      </label>
                      <label className="flex items-center gap-2 py-1.5 sm:py-0.5 px-1 pele:min-h-11 cursor-pointer hover:bg-white">
                        <input type="checkbox" checked={voicingFilter.maxNotes} className="accent-[#316ac5] w-4 h-4 sm:w-auto sm:h-auto"
                          onChange={e => { setVoicingFilter(f => ({ ...f, maxNotes: e.target.checked })); setVariationIndices({}); }} />
                        {t('cifra.maisNotas')}
                      </label>
                      <p className="font-bold text-gray-600 uppercase tracking-wider text-[9px] pele:text-xs mt-2 mb-1">{t('cifra.abafamentoInterno')}</p>
                      {([
                        ['any',       'cifra.abafQualquer'],
                        ['with_mute', 'cifra.abafCom'],
                        ['no_mute',   'cifra.abafSem'],
                      ] as const).map(([val, label]) => (
                        <label key={val} className="flex items-center gap-2 py-1.5 sm:py-0.5 px-1 pele:min-h-11 cursor-pointer hover:bg-white">
                          <input type="radio" name="muteFilter" className="accent-[#316ac5] w-4 h-4 sm:w-auto sm:h-auto"
                            checked={voicingFilter.muteFilter === val}
                            onChange={() => { setVoicingFilter(f => ({ ...f, muteFilter: val })); setVariationIndices({}); }} />
                          {t(label)}
                        </label>
                      ))}
                      <div className="border-t border-gray-400 mt-2 pt-2">
                        <label className="flex items-center gap-2 py-1.5 sm:py-0.5 px-1 pele:min-h-11 cursor-pointer hover:bg-white">
                          <input type="checkbox" checked={voicingFilter.prioritizeEasy} className="accent-[#316ac5] w-4 h-4 sm:w-auto sm:h-auto"
                            onChange={e => { setVoicingFilter(f => ({ ...f, prioritizeEasy: e.target.checked })); setVariationIndices({}); }} />
                          {t('cifra.priorizarFaceis')}
                        </label>
                        <p className="text-gray-600 px-1 text-[9px] pele:text-xs leading-tight mt-0.5">{t('cifra.priorizarFaceisNota')}</p>
                      </div>
                      <div className="border-t border-gray-400 mt-2 pt-2 flex justify-end">
                        <button
                          onClick={() => { setVoicingFilter(DEFAULT_FILTER); setVariationIndices({}); setLockedVariations({}); setExcludedFromFilter({}); }}
                          className="bevel-out bg-[#ece9d8] border border-gray-400 px-2 py-1 sm:py-0.5 hover:bg-white font-bold text-[10px] pele:min-h-11 pele:px-4 pele:text-sm"
                        >
                          {t('cifra.restaurarPadrao')}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className={`${faixaDeAcordes ? 'flex' : 'hidden'} gap-1 sm:gap-2 overflow-x-auto retro-scrollbar py-2 items-center pele:items-start pele:gap-2 pele:px-4 pele:pb-2 pele:pt-0 pele:no-scrollbar`}>
              {currentChords.map((chordName, idx) => {
                const { isChordLocked, isFav, favCount, toggleFav, isChordExcluded, toggleLock, toggleExclude, isCuratedForSong, handleCurateChord, asRecorded, handleNextVar, handlePrevVar, chordId, voicings, effectiveIdx, bestVoicing } = dadosDoAcorde(chordName, idx);
                if (comTema) {
                  return (
                    <AcordeMini
                      key={idx}
                      nome={chordName}
                      voicing={bestVoicing}
                      tuning={currentTuning}
                      selecionado={acordeAberto === chordName}
                      favorito={isFav}
                      fixado={isChordLocked}
                      onClick={() => {
                        if (acordeAberto === chordName) { setAcordeAberto(null); return; }
                        setAcordeAberto(chordName);
                        if (bestVoicing) void tocarForma(bestVoicing.frets);
                      }}
                    />
                  );
                }
                return (
                  <div key={idx} className="bg-white bevel-in p-0.5 sm:p-1 flex flex-col items-center shrink-0 min-w-[56px] sm:min-w-[70px]">
                    {asRecorded && (
                      <span className="text-[9px] pele:text-xs leading-none font-bold text-[var(--color-winxp-green)] mb-0.5" title={t('cifra.comoNaGravacaoDica')}>
                        {t('cifra.comoNaGravacao')}
                      </span>
                    )}
                    {bestVoicing ? (
                      <FretboardDiagram
                        voicing={bestVoicing}
                        tuning={currentTuning}
                        chordName={chordName}
                        compact={true}
                        isFavorite={isFav}
                        onToggleFavorite={toggleFav}
                        favoriteCount={favCount}
                        favoriteBusy={favoritingChordId === chordId}
                        isInCifra={false}
                        useFlats={false}
                        variationCurrentIndex={effectiveIdx}
                        variationTotal={voicings.length}
                        onNextVariation={handleNextVar}
                        onPrevVariation={handlePrevVar}
                        variationLocked={isChordLocked}
                        onInfoClick={() => setInfoPopupChord(chordName)}
                        infoActive={infoPopupChord === chordName}
                        onEditClick={() => bestVoicing && setEditorChord({ name: chordName, frets: bestVoicing.frets })}
                        onCurateClick={editorSession ? handleCurateChord : undefined}
                        isCurated={isCuratedForSong}
                        curateBusy={curatingChordId === chordId}
                      />
                    ) : (
                      <div className="py-2 text-center text-[#cc3300] text-[10px] font-bold max-w-[90px] break-words leading-tight">
                        {chordName}
                      </div>
                    )}
                    <div className="flex gap-0.5 mt-0.5">
                      <button
                        onClick={toggleLock}
                        className={`flex items-center gap-0.5 text-[9px] pele:text-xs font-bold px-1.5 py-0 border leading-tight pele:min-h-10 pele:px-4 pele:rounded-full pele:text-xs ${
                          isChordLocked
                            ? 'bg-[#316ac5] text-white border-[#316ac5]'
                            : 'bg-[#ece9d8] text-gray-500 border-gray-300 hover:bg-white'
                        }`}
                        title={isChordLocked ? t('cifra.soltarFixada') : t('cifra.fixarDica')}
                      >
                        <Pin size={9} className={isChordLocked ? 'fill-white' : ''} />
                        {isChordLocked ? t('cifra.fixado') : t('cifra.fixar')}
                      </button>
                      {isFilterActive && (
                        <button
                          onClick={toggleExclude}
                          className={`text-[9px] pele:text-xs font-bold px-1.5 py-0 border leading-tight ${
                            isChordExcluded
                              ? 'bg-[#c06000] text-white border-[#c06000]'
                              : 'bg-[#ece9d8] text-gray-500 border-gray-300 hover:bg-white'
                          }`}
                          title={isChordExcluded ? t('cifra.reaplicarFiltroDica') : t('cifra.ordemPadraoDica')}
                        >
                          {isChordExcluded ? t('cifra.usarPadrao') : t('cifra.usarFiltro')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {aberto && (
              <PainelDoAcorde
                nome={currentChords[indiceAberto]}
                forma={aberto.effectiveIdx + 1}
                total={aberto.voicings.length}
                comoNaGravacao={aberto.asRecorded}
                notas={[...new Set(aberto.bestVoicing?.notes.filter(n => n && n !== 'X'))].map(n => n.replace('#', '♯').replace('b', '♭')).join('  ')}
                temForma={!!aberto.bestVoicing}
                favorito={aberto.isFav}
                ocupado={favoritingChordId === aberto.chordId}
                fixado={aberto.isChordLocked}
                onAnterior={() => aberto.handlePrevVar()}
                onProxima={() => aberto.handleNextVar()}
                onOuvir={() => { if (aberto.bestVoicing) void tocarForma(aberto.bestVoicing.frets); }}
                onFavoritar={() => void aberto.toggleFav()}
                onFixar={aberto.toggleLock}
                onEditar={() => { if (aberto.bestVoicing) setEditorChord({ name: currentChords[indiceAberto], frets: aberto.bestVoicing.frets }); }}
                filtro={isFilterActive ? { fora: aberto.isChordExcluded, onAlternar: aberto.toggleExclude } : undefined}
                curadoria={editorSession ? { curada: aberto.isCuratedForSong, ocupada: curatingChordId === aberto.chordId, onCurar: () => void aberto.handleCurateChord() } : undefined}
              />
            )}
          </div>
        )}

        {/* Flutua no topo da tela em vez de entrar no fluxo: aparecer no play e sumir depois
            de 10 s empurrava a cifra, a coluna e o reprodutor fixo de uma vez. */}
        {autoScroll && lineMode && timingMedia?.recordingTranspose && (
          <div className="fixed left-1/2 top-3 z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 shadow-[0_4px_12px_rgba(0,0,0,0.25)] empty:hidden">
            <RecordingTransposeNotice key={`${artistSlug}/${songSlug}`}
              songKey={`${artistSlug}/${songSlug}`} recordingTranspose={timingMedia.recordingTranspose}
              currentTom={transposeOffset} onSelect={setTransposeOffset} />
          </div>
        )}

        {/* Cifra Content - Notepad Style */}
        <div ref={layoutCifraRef} className="cifra-synced-layout flex-1 min-h-0 flex gap-2">
          <div ref={contentRef} onPointerDown={handleLyricsPointerDown} onClick={handleLyricsChordClick} onMouseOver={handleLyricsMouseOver} onMouseLeave={schedulePopupClose} className={`relative flex-1 min-w-0 min-h-0 bevel-in ${cifraGerada ? 'cifra-gerada' : 'bg-white'} p-2 sm:p-4 pele:rounded-none! pele:border-0! pele:border-t! pele:border-[var(--pele-risco)]! pele:px-4 pele:py-4 retro-scrollbar font-mono text-sm leading-relaxed text-black overflow-x-hidden overflow-y-auto`} style={{ paddingLeft: bracketPadding }}>
            {/* No telefone o aviso vai para a barra: aqui ele cobria os acordes da primeira linha. */}
            {!isMobile && activeInstrumental && sectionMarker?.line === activeInstrumental.lineIndex && (
              <div className="absolute right-2 z-10 pointer-events-none" style={{ top: sectionMarker.top }}>
                {instrumentalIndicator(false)}
              </div>
            )}
            {repeatBrackets.map(({ range, lane, top, height }, index) => bracketLanes.has(range) && (
              <div
                key={index}
                role="img"
                aria-label={t('cifra.rolagemRepeticaoTotalAria', { count: range.count })}
                className="pointer-events-none absolute w-2 border-y border-l border-[#98acd0] text-[#385683]"
                style={{ top, height, left: isMobile ? 8 + lane * 8 : 8 + lane * 28 }}
              >
                <span className="absolute left-1 top-1 rounded-sm bg-[#eef3fa] px-0.5 text-[10px] font-bold leading-tight max-md:-left-1.5 max-md:-top-2.5 max-md:text-xs">
                  {t('cifra.rolagemRepeticaoTotal', { count: range.count })}
                </span>
              </div>
            ))}
            {/* A chave nova a cada treino fecha os créditos abertos: o foco passa a ser tocar. */}
            {cifraGerada && <SeloGerado key={trainingSession} />}
            {cifraSegments.map((seg, i) =>
              seg.type === 'tab' ? (
                showTabs ? (
                  <TabTransposerBlock
                    key={i}
                    originalText={seg.content}
                    targetStrings={currentTuning.strings}
                    targetLabel={`${currentInst.name} · ${currentTuning.name.split(' (')[0]}`}
                    extraSemitones={transposeOffset}
                    posIdx={tabPosIdx}
                    timingLines={seg}
                  />
                ) : null
              ) : (
                <div
                  key={i}
                  className="cifra-viewer-content"
                  dangerouslySetInnerHTML={seg.markup}
                />
              )
            )}

            {/* Dentro do container do conteúdo, e não depois dele: é aqui que a cifra
                termina de verdade, role a página ou role este painel. Quem acabou de tocar
                não deveria ter que voltar ao topo para achar a próxima. */}
            {naLista && <BarraDaLista pos={naLista} posicao="fim" />}
            {/* A última linha também precisa chegar à guia de leitura. */}
            {autoScroll && lineMode && <div aria-hidden style={{ height: `${(1 - READING_LINE) * 100}vh` }} />}
          </div>
          {((autoScroll && lineMode) || playerEncaixado || videoEncaixado) && (
            <SyncedChordsPanel visible={showSyncedChords} onToggle={toggleSyncedChords} mostrarAcordes={autoScroll && lineMode}
              rodape={(playerEncaixado || videoEncaixado) && (<>
                {/* Só reserva o lugar: a janela do vídeo segue este espaço sem sair de onde está no DOM. */}
                {videoEncaixado && <div ref={setEncaixeVideo} className="shrink-0" />}
                {playerEncaixado && <section className="overflow-hidden rounded-t-[4px] bevel-out bg-[var(--color-winxp-panel)] text-xs select-none shadow-[0_1px_0_#fff]">
                  <div className="flex items-center gap-1 bg-[linear-gradient(to_right,#ffffff_0%,#c6d3f7_100%)] py-1 pl-2 pr-1">
                    <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-[#215dc6]">{t('cifra.playerTitulo')}</span>
                    <button type="button" onClick={alternarPlayerFixo} title={t('cifra.playerSoltar')} aria-label={t('cifra.playerSoltar')}
                      className="flex h-[17px] w-[17px] items-center justify-center rounded-full border border-[#8daae8] bg-white text-[#215dc6] shadow-[inset_0_-2px_2px_rgba(141,170,232,0.45)] hover:text-[#428eff]">
                      <PinOff size={10} strokeWidth={2.5} aria-hidden />
                    </button>
                  </div>
                  {conteudoPlayer}
                </section>}
              </>)}
              beats={beats} strip={chordStrip} tuning={currentTuning} voicings={syncedVoicings} bpm={timingMedia?.bpm || localBpm || cifra?.bpm || null} degreeOf={syncedDegreeOf} frameRef={syncedPanelFrameRef} />
          )}
        </div>

        </div>{/* fim área de conteúdo */}

      </div>

      {/* Mini-card de acorde — segue o acorde apontado/clicado na letra */}
      {lyricsPopup && (
        <ChordHoverCard
          // Um card por acorde apontado: clicar em outro acorde com a engrenagem aberta
          // fecha e reabre no mesmo evento, e sem a chave o card novo herdaria o "preso".
          key={`${lyricsPopup.chord}@${Math.round(lyricsPopup.x)},${Math.round(lyricsPopup.top)}`}
          anchor={lyricsPopup}
          voicings={lyricsVoicings}
          index={lyricsVidx}
          tuning={currentTuning}
          containerRef={lyricsPopupRef}
          onMouseEnter={cancelPopupClose}
          onMouseLeave={schedulePopupClose}
          onPresoChange={marcarPopupPreso}
          onSelectIndex={(newIdx) => {
            setVariationIndices(prev => ({ ...prev, [lyricsPopup.chord]: newIdx }));
            const next = lyricsVoicings[newIdx];
            if (next) playLyricsChordSound(next);
          }}
        />
      )}

      {/* Source em vídeo — só monta o iframe depois que o músico pede. Além de ver
          a gravação, o player entrega a duração REAL, que substitui a dedução por
          BPM no mapa de tempo do auto-scroll. */}
      {showVideo && sourceVideoUrl && (
        <SourceVideoPanel
          key={`video-${trainingSession}`}
          audioStart={timingMedia?.audioStart}
          cuts={timingMedia?.cuts}
          autoPlay={trainingPlayback}
          onPlaybackReady={handleVideoPlaybackReady}
          compact={isMobile && trainingPlayback}
          discreto={isMobile && conferenciaAberta}
          mediaType={videoTiming?.mediaType === 'audio' && videoTiming.mediaUrl?.trim() ? 'audio' : 'youtube'}
          videoUrl={sourceVideoUrl}
          title={cifra.title}
          onClose={() => { setShowVideo(false); setTrainingPlayback(false); }}
          onDurationDetected={handleVideoDuration}
          onPlayingClockChange={handleVideoClock}
          onSeekReady={handleVideoSeekReady}
          encaixe={videoEncaixado ? encaixeVideo : null}
          onAlternarFixo={!isMobile && colunaDireitaCabe ? alternarVideoFixo : undefined}
        />
      )}

      {/* Permissão para medir a duração no YouTube. Aparece no primeiro "Rolar"
          de uma música sem duração conhecida — e só uma vez: a resposta, seja
          qual for, fica guardada. */}
      {askScrollConsent && (
        <YouTubeScrollConsentModal onAnswered={() => setAskScrollConsent(false)} />
      )}
      {scrollChooser && (
        <ScrollTimingDialog
          choices={scrollChooser.choices}
          initialChoice={scrollChooser.selected}
          onCancel={() => setScrollChooser(null)}
          onStart={confirmScrollTiming}
        />
      )}

      {/* Barra de posição — fixa na viewport para continuar alcançável durante o
          rolamento. Clique/arraste reposiciona; os traços são as seções da cifra.
          Mais larga no telefone (14px é alvo de mouse, não de polegar) e parando
          acima do transporte, que no mobile ocupa a largura toda. */}
      {/* Com tema, a linha de progresso do rodapé já faz isso, e a régua cobria o fim das frases. */}
      {!comTema && maxScroll > 0 && (autoScroll || loopA !== null || loopB !== null) && (
        <div
          ref={railRef}
          onPointerDown={handleRailPointerDown}
          onPointerMove={handleRailPointerMove}
          onPointerUp={handleRailPointerUp}
          onPointerCancel={handleRailPointerUp}
          className="fixed right-2 md:right-3 top-20 bottom-28 md:bottom-20 w-6 md:w-3.5 z-40 bg-[#d4d0c8] bevel-in cursor-pointer touch-none select-none"
          title={t('cifra.barraPosicaoDica')}
        >
          {(loopA !== null || loopB !== null) && (
            <div
              className="absolute left-0 right-0 bg-[#316ac5] opacity-40 min-h-[2px] pointer-events-none"
              style={{
                top: `${((loopA ?? 0) / maxScroll) * 100}%`,
                height: `${Math.max(2, (((loopB ?? maxScroll) - (loopA ?? 0)) / maxScroll) * 100)}%`,
              }}
            />
          )}
          {sections.map((s, i) => {
            const y = Math.max(0, s.startY - window.innerHeight * READING_LINE);
            return (
              <div
                key={`${s.label}-${i}`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (lineMode) seekToY(y);
                  else seekToTime(s.startTime);
                }}
                className={`absolute left-0 right-0 h-[3px] -mt-[1px] ${s.isInstrumental ? 'bg-[#996600]' : 'bg-[#666]'} opacity-60 hover:opacity-100 hover:h-[5px]`}
                style={{ top: `${Math.min(100, (y / maxScroll) * 100)}%` }}
                title={t('cifra.secaoEmTempo', { secao: s.label, tempo: fmtTime(s.startTime) })}
              />
            );
          })}
          <div
            className="absolute -left-1 -right-1 h-1 bg-[#cc3300] border border-white/60 pointer-events-none"
            style={{ top: `${scrollFrac * 100}%` }}
          />
        </div>
      )}

      {/* Transporte flutuante do desktop. No telefone quem manda é a MobileCifraBar. */}
      {!isMobile && !playerEncaixado && (
        <div data-barra-fixa className="fixed right-4 bottom-12 z-50 max-w-[calc(100vw-2rem)] bevel-out bg-[var(--color-winxp-panel)] border border-gray-500 shadow-xl text-xs select-none">
          {/* O pin fica no topo, como uma aba presa à barra. Só aparece onde a coluna de acordes cabe. */}
          {colunaDireitaCabe && (
            <button
              type="button"
              onClick={alternarPlayerFixo}
              className="absolute -top-[21px] right-2 inline-flex h-[21px] items-center gap-1 rounded-t-[4px] border border-b-0 border-gray-500 bg-[linear-gradient(to_bottom,#ffffff,#dfe6f7)] px-2 text-[10px] font-bold text-[#215dc6] hover:text-[#428eff]"
              title={t('cifra.playerFixar')}
            >
              <Pin size={11} strokeWidth={2.5} aria-hidden /> {t('cifra.playerFixarCurto')}
            </button>
          )}
          {conteudoPlayer}
        </div>
      )}

      {isMobile && scrollCue && <ScrollCue cue={scrollCue} innerRef={scrollCueRef} onUndo={undoScroll} />}

      {isMobile && !conferenciaAberta && (
        <MobileCifraBar
          aberto={folhaAberta}
          onAbrir={setFolhaAberta}
          rolando={autoScroll}
          timeline={autoScroll && lineMode && totalTime > 0 ? (<>
            {!comTema && instrumentalIndicator(true)}
            <Desdobra>{melodyDock}</Desdobra>
            {!comTema && linhaDeSecoes}
          </>
          ) : null}
          transporte={comTema ? <TransporteTema
            linha={lineMode && totalTime > 0 ? linhaDeSecoes : undefined}
            onIrPara={seekToTime}
            melodias={lineMode ? (['vocal', 'guitar'] as const).filter(parte => melodyParts[parte]).map(parte => ({
              id: parte, rotulo: t(parte === 'vocal' ? 'melody.showVocal' : 'melody.showGuitar'), ativa: melodyView[parte], onToggle: () => toggleMelody(parte),
            })) : []}
            letraEm={letraEm}
            loopTempos={loopTempos}
            {...doTransporte}
          /> : <TransporteMobile
            melodia={lineMode && (melodyParts.vocal || melodyParts.guitar)
              ? <MelodiaMenu partes={melodyParts} visao={melodyView} onAlternar={toggleMelody} cheio />
              : undefined}
            {...doTransporte}
          />}
          destinos={[
            {
              id: 'tom', tipo: 'folha', icone: <Music2 size={17} />, rotulo: t('cifra.folhaTom'),
              // O tom que soa agora, com o deslocamento ao lado quando não é o original —
              // "A +2" responde as duas perguntas: em que tom estou e o quanto mexi.
              valor: `${tomAtual}${transposeOffset !== 0 ? ` ${transposeOffset > 0 ? '+' : ''}${transposeOffset}` : ''}`,
              conteudo: (
                <>
                  <GrupoAjustes>
                    <LinhaAjuste rotulo={t('cifra.folhaTomDaMusica')} dica={descricaoDoTom(deteccao, t)}>
                      <span className="font-bold text-xs bg-white border border-gray-400 px-2 py-1 text-[#002fa7]">{tomAtual}</span>
                    </LinhaAjuste>
                    <LinhaAjuste rotulo={t('cifra.folhaAjusteFino')} dica={t('cifra.folhaAjusteFinoDica')}>
                      <Stepper
                        nome={t('cifra.folhaAjusteFinoNome')}
                        rotuloMenos="-½" rotuloMais="+½"
                        onMenos={() => setTransposeOffset(p => p - 1)}
                        onMais={() => setTransposeOffset(p => p + 1)}
                      >
                        <span className="text-[#cc3300]">{transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset}</span>
                      </Stepper>
                    </LinhaAjuste>
                    {transposeOffset !== 0 && (
                      <LinhaAjuste rotulo={t('cifra.folhaVoltarOriginal')}>
                        <BotaoFolha onClick={() => setTransposeOffset(0)}><RotateCcw size={13} /> {t('cifra.folhaZerar')}</BotaoFolha>
                      </LinhaAjuste>
                    )}
                    {/* Na folha do telefone o botão é `BotaoFolha`, e não o `SalvarTom` dos
                        painéis do desktop: aqui todo controle tem a mesma altura de toque e
                        o mesmo desenho, e um botãozinho de 10px destoaria da fila inteira. */}
                    {estadoTom === 'salvar' && (
                      <LinhaAjuste rotulo={t('cifra.folhaGuardarTom')} dica={t('cifra.folhaGuardarTomDica')}>
                        <BotaoFolha onClick={salvarTomAtual}><Heart size={13} className="fill-red-500 text-red-500" /> {t('cifra.folhaSalvar')}</BotaoFolha>
                      </LinhaAjuste>
                    )}
                    {estadoTom === 'guardado' && (
                      <LinhaAjuste rotulo={t('cifra.folhaTomFavoritos')} dica={t('cifra.folhaTomFavoritosDica')}>
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-600">
                          <Heart size={12} className="fill-red-500 text-red-500" /> {t('cifra.folhaGuardado')}
                        </span>
                      </LinhaAjuste>
                    )}
                  </GrupoAjustes>

                  {songKey && (
                    <GrupoAjustes titulo={t('cifra.folhaEscolherTom')}>
                      <GradeDeTons songKey={songKey} offset={transposeOffset} onSelect={setTransposeOffset} deteccao={deteccao} />
                    </GrupoAjustes>
                  )}
                </>
              ),
            },
            { id: 'rolagem', tipo: 'acao', icone: <Play size={17} />, rotulo: t('cifra.folhaRolagem'), ativo: autoScroll, onClick: handleToggleAutoScroll },
            {
              id: 'instrumento', tipo: 'folha', icone: <Guitar size={17} />, rotulo: t('cifra.folhaInstrumento'), rotuloCurto: t('cifra.folhaInstrumentoCurto'),
              valor: currentInst.name,
              conteudo: comTema ? (
                  <FolhaDoInstrumento
                    instrumento={currentInst}
                    afinacaoId={selectedTuningId}
                    onInstrumento={handleInstrumentChange}
                    onAfinacao={setSelectedTuningId}
                    posicao={TAB_POSITIONS[tabPosIdx].label}
                    onPosicao={passo => setTabPosIdx(p => (p + passo + TAB_POSITIONS.length) % TAB_POSITIONS.length)}
                  />
                ) : (
                  <GrupoAjustes>
                    <LinhaAjuste rotulo={t('cifra.folhaInstrumento')}>
                      <select value={selectedInstId} onChange={(e) => handleInstrumentChange(e.target.value)} className="bevel-in bg-white px-2 py-1.5 text-xs outline-none cursor-pointer max-w-[150px]">
                        {PRESET_INSTRUMENTS.map(inst => (<option key={inst.id} value={inst.id}>{inst.name}</option>))}
                      </select>
                    </LinhaAjuste>
                    <LinhaAjuste rotulo={t('cifra.folhaAfinacao')} dica={currentTuning.name}>
                      <select value={selectedTuningId} onChange={(e) => setSelectedTuningId(e.target.value)} className="bevel-in bg-white px-2 py-1.5 text-xs outline-none cursor-pointer max-w-[150px]">
                        {currentInst.tunings.map(tuning => (<option key={tuning.id} value={tuning.id}>{tuning.name.split(' (')[0]}</option>))}
                      </select>
                    </LinhaAjuste>
                    <LinhaAjuste rotulo={t('cifra.folhaPosicaoTab')} dica={t('cifra.folhaPosicaoTabDica')}>
                      <Stepper
                        nome={t('cifra.folhaPosicaoTabNome')}
                        rotuloMenos="◀" rotuloMais="▶"
                        onMenos={() => setTabPosIdx(p => (p - 1 + TAB_POSITIONS.length) % TAB_POSITIONS.length)}
                        onMais={() => setTabPosIdx(p => (p + 1) % TAB_POSITIONS.length)}
                      >
                        <span className="text-[#005500]">{TAB_POSITIONS[tabPosIdx].label}</span>
                      </Stepper>
                    </LinhaAjuste>
                  </GrupoAjustes>
              ),
            },
            {
              id: 'opcoes', tipo: 'folha', icone: <Ellipsis size={17} />, rotulo: t('cifra.folhaOpcoes'),
              conteudo: (
                <>
                  <GrupoAjustes titulo={t('cifra.folhaEstaCifra')}>
                    <LinhaAjuste rotulo={t('cifra.folhaVariacao')} dica={t('cifra.folhaVariacaoDica', { views: cifra.views || 1, favoritos: cifra.favorited || 0 })}>
                      <select value={currentVersionSlug} onChange={(e) => handleVersionChange(e.target.value)} disabled={versionOptions.length <= 1} className="bevel-in bg-white px-2 py-1.5 text-xs outline-none cursor-pointer max-w-[150px] disabled:opacity-60">
                        {versionOptions.map(v => (<option key={v.id} value={v.slug}>{v.version_name || t('cifra.versaoPrincipal')}</option>))}
                      </select>
                    </LinhaAjuste>
                    {complexidade && (
                      <LinhaAjuste rotulo={t('cifra.folhaHarmonia')} dica={contaDaHarmonia(t, complexidade)}>
                        <SeloHarmonia complexidade={complexidade} onClick={() => { setFolhaAberta(null); navigate(grafoPath); }} />
                      </LinhaAjuste>
                    )}
                    <LinhaAjuste rotulo={t('cifra.folhaTabs')} dica={t('cifra.folhaTabsDica')}>
                      <BotaoFolha ativo={!showTabs} onClick={toggleTabs} disabled={tabsForcedHidden}>
                        {showTabs ? t('cifra.folhaOcultar') : t('cifra.folhaMostrar')}
                      </BotaoFolha>
                    </LinhaAjuste>
                  </GrupoAjustes>

                  <GrupoAjustes titulo={t('cifra.folhaAndamento')}>
                    <LinhaAjuste rotulo="BPM" dica={durationStr ? t('cifra.folhaDuracao', { duracao: `${durationStr}${durationFromVideo ? ' 📺' : ''}` }) : (cifra.bpm != null ? t('cifra.folhaApiBpm', { bpm: cifra.bpm }) : undefined)}>
                      <Stepper
                        nome="BPM"
                        onMenos={() => setLocalBpm(p => Math.max(20, (p ?? effectiveBpm ?? 100) - 1))}
                        onMais={() => setLocalBpm(p => Math.min(300, (p ?? effectiveBpm ?? 100) + 1))}
                      >
                        <span className={bpmModified ? 'text-[#cc3300]' : 'text-[#005500]'}>{effectiveBpm ?? '-'}{bpmModified ? '*' : ''}</span>
                      </Stepper>
                    </LinhaAjuste>
                    {bpmModified && (
                      <LinhaAjuste rotulo={t('cifra.folhaRestaurarBpm')}>
                        <BotaoFolha onClick={() => setLocalBpm(null)}><RotateCcw size={13} /> {t('cifra.restaurar')}</BotaoFolha>
                      </LinhaAjuste>
                    )}
                  </GrupoAjustes>

                  <GrupoAjustes titulo={t('cifra.folhaAcoes')}>
                    <div className="grid grid-cols-2 gap-1.5 p-2">
                      <div className="col-span-2 grid">
                        <BotaoTreinar
                          gerada={cifraGerada}
                          onClick={() => void handleTraining()}
                          estado={treinoEstado}
                          subtitulo={treinoEstado === 'sincronizado' ? t('cifra.treinarSincronizado')
                            : treinoEstado === 'carregando' ? t('cifra.treinarCarregando')
                            : sourceVideoUrl ? t('cifra.treinarSoVideo') : t('cifra.treinarSemSync')}
                        />
                      </div>
                      {faltaConferir > 0 && (
                        <div className="col-span-2 grid">
                          <BotaoFolha onClick={() => abrirConferencia(null)}>
                            <AudioLines size={13} className="text-[#b45f06]" /> {rotuloDaConferencia(faltaConferir)}
                          </BotaoFolha>
                        </div>
                      )}
                      <div className="col-span-2 grid">
                        <BotaoFolha onClick={() => { setFolhaAberta(null); openScalePractice(); }} disabled={!deteccao}
                          title={deteccao ? undefined : t('treinoEscala.semTom')}>
                          <Guitar size={13} /> {t('treinoEscala.titulo')}
                        </BotaoFolha>
                      </div>
                      <div className="col-span-2 grid">
                        <BotaoFolha onClick={() => { setFolhaAberta(null); abrirRelatoCifra(); }} title={t('cifra.relatoDica')}>
                          <Bug size={13} className="text-[#b3261e]" /> {t('cifra.relatoBotao')}
                        </BotaoFolha>
                      </div>
                      <BotaoFolha onClick={handleFavorite} disabled={isFavoriting} ativo={isFavorited} title={isFavorited ? t('cifra.removerFavorito') : t('cifra.favoritar')}>
                        <Heart size={13} className={isFavorited ? 'fill-current' : ''} />
                        {isFavorited ? t('cifra.favoritado') : t('cifra.favoritar')}
                      </BotaoFolha>
                      <BotaoFolha onClick={() => { setFolhaAberta(null); setSeqModalOpen('save'); }} ativo={!!savedHash}>
                        <Save size={13} /> {savedHash ? t('cifra.seqSalvo') : t('cifra.seq')}
                      </BotaoFolha>
                      <BotaoFolha onClick={() => navigate(`/cifras/${artistSlug}/${songSlug}/timing`)}>
                        <Pencil size={13} /> {t('cifra.timing')}
                      </BotaoFolha>
                      <BotaoFolha onClick={() => { setFolhaAberta(null); navigate(grafoPath); }}>
                        <Share2 size={13} /> {t('cifra.grafo')}
                      </BotaoFolha>
                      <BotaoFolha onClick={() => { setFolhaAberta(null); navigate(mashupPath); }}>
                        <Blend size={13} /> {t('cifra.mashup')}
                      </BotaoFolha>
                      <BotaoFolha onClick={() => { setFolhaAberta(null); navigate(printPath); }}>
                        <Printer size={13} /> {t('cifra.imprimir')}
                      </BotaoFolha>
                      {sourceVideoUrl && (
                        <BotaoFolha ativo={showVideo} onClick={() => { setFolhaAberta(null); setShowVideo(v => !v); }}>
                          <Video size={13} /> {showVideo ? t('cifra.fecharVideo') : t('cifra.verVideo')}
                        </BotaoFolha>
                      )}
                    </div>
                  </GrupoAjustes>
                </>
              ),
            },
          ]}
        />
      )}

      {/* Linha de leitura — guia visual a 30% da viewport enquanto auto-scroll está ativo */}
      {autoScroll && (
        <div
          className={`fixed left-0 right-0 pointer-events-none z-40 border-t-2 ${userSeeking ? 'border-[#cc3300] opacity-50' : 'border-[#316ac5] opacity-30'}`}
          style={{ top: `${READING_LINE * 100}vh` }}
        />
      )}

      {editorChord && (
        <ChordEditorModal
          chordName={editorChord.name}
          tuning={currentTuning}
          instrument={currentInst}
          initialFrets={editorChord.frets}
          onApply={(frets) => setCustomVoicings(prev => ({ ...prev, [editorChord.name]: frets }))}
          onClose={() => setEditorChord(null)}
        />
      )}
    </div>
  );
};

