// Cifra gerada a partir de um vídeo do YouTube que não tem cifra no acervo.
//
// O site só escolhe o vídeo: título e duração são conferidos no YouTube pelo servidor, e o
// processamento roda nos workers. O resultado é só tempo (acordes, letra, batida); quem
// toca é sempre o player do YouTube, nunca um áudio servido por nós.
import api from './api';

export type EstadoPedido = 'fila' | 'claimed' | 'done' | 'failed';

export interface Pedido {
  video_id: string;
  title: string | null;
  channel: string | null;
  status: EstadoPedido;
  position: number;
  eta_seconds: number | null;
  reason: 'longo' | 'indisponivel' | 'erro' | null;
  retry_at: number | null;
  /** Etapa atual (índice em `stages`) enquanto está gerando; null fora disso. */
  stage?: number | null;
  stages?: string[];
  /** Endereço da música no acervo depois de pronta (/artista/musica/). */
  song_url?: string | null;
  /** false quando nenhum worker deu sinal há meia hora: o pedido fica guardado, mas parado. */
  processando?: boolean;
}

export interface VideoEncontrado {
  video_id: string;
  title: string;
  channel: string;
  duration: number | null;
  pedido?: Pedido;
}

export interface ItemDoPainel {
  video_id: string;
  title: string | null;
  channel: string | null;
}

export interface Painel {
  gerando: ItemDoPainel[];
  fila: ItemDoPainel[];
  prontas: ItemDoPainel[];
  processando?: boolean;
}

export interface CifraGerada {
  video_id: string;
  duration: number;
  title: string;
  artist: string;
  /** 'LRCLIB' (banco de letras), 'whisper' (transcrição automática) ou 'nenhuma'. */
  letra: string;
  lines: string[];
  /** [índice da linha, início, fim] em segundos. */
  phrases: [number, number, number][];
  /** [início, fim, acorde, confiança 0..1]; '-' é trecho sem acorde. */
  chords: [number, number, string, number][];
  downbeats: number[];
  bpm: number | null;
  compasso: number | null;
  /** Só no protótipo local: a mesma cifra (HTML com <b>acorde</b>) e timing que a API publica no acervo. */
  cifra_html?: string;
  timing?: { phrases: { lineIndex: number; startTime: number; endTime: number }[]; chordTimes: { time: number; lineIndex: number; chordIndex: number; chord: string; confidence: number }[] };
}

export const LIMITE_SEGUNDOS = 20 * 60;

/** Onde abrir a cifra pronta: no acervo, quando ela já entrou lá; senão na visualização própria. */
export const destinoDaCifra = (p: Pick<Pedido, 'video_id' | 'song_url'>): string =>
  // Sem a barra final: o visualizador lê o resto do caminho como o nome da música.
  p.song_url ? `/cifras${p.song_url.replace(/\/+$/, '')}` : `/cifras/gerar/${p.video_id}`;

export const buscarVideos = async (q: string, signal?: AbortSignal): Promise<VideoEncontrado[]> =>
  (await api.get<VideoEncontrado[]>('/api/gerar/busca', { params: { q }, signal })).data;

export const solicitar = async (videoId: string): Promise<Pedido> =>
  (await api.post<Pedido>('/api/gerar/pedidos', { video_id: videoId })).data;

export const lerPedido = async (videoId: string): Promise<Pedido> =>
  (await api.get<Pedido>(`/api/gerar/pedidos/${encodeURIComponent(videoId)}`)).data;

export const lerPainel = async (): Promise<Painel> => (await api.get<Painel>('/api/gerar/painel')).data;

export const lerCifraGerada = async (videoId: string): Promise<CifraGerada> =>
  (await api.get<CifraGerada>(`/api/gerar/resultado/${encodeURIComponent(videoId)}`)).data;

/** Aceita o id puro ou qualquer link do YouTube (watch, youtu.be, shorts, embed). */
export const idDoVideo = (texto: string): string | null => {
  const t = texto.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  const m = t.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
};

/** Pedidos feitos neste navegador, para o painel mostrar "os seus" primeiro. */
const CHAVE_MEUS = 'viola:gerar-meus-pedidos';

export const meusPedidos = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE_MEUS) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 50) : [];
  } catch {
    return [];
  }
};

export const lembrarPedido = (videoId: string): void => {
  try {
    localStorage.setItem(CHAVE_MEUS, JSON.stringify([videoId, ...meusPedidos().filter(v => v !== videoId)].slice(0, 50)));
  } catch {
    // Sem armazenamento o painel geral continua mostrando o pedido.
  }
};

// ── Bastidor (só editores) ──────────────────────────────────────────────────────

export interface TrabalhoEmAndamento {
  video_id: string;
  title: string | null;
  channel: string | null;
  duration: number | null;
  worker: string;
  stage: number;
  stage_name: string | null;
  stages: string[];
  started_at: number;
  heartbeat_at: number | null;
  /** Sem heartbeat há mais de ~2,5 min: o worker provavelmente caiu. */
  stale: boolean;
  attempts: number;
}

export interface Progresso {
  now: number;
  working: TrabalhoEmAndamento[];
  /** `error` é uma frase fixa por categoria: a API nunca devolve o erro cru (hardware, caminhos). */
  failures: { video_id: string; title: string | null; kind: string; error: string; at: number; attempts: number; retry_at: number | null }[];
  counts: Partial<Record<EstadoPedido, number>>;
  done_24h: number;
}

/** Rota protegida pelo login de editor: mostra nome de worker e erro cru. */
export const lerProgresso = async (token: string): Promise<Progresso> =>
  (await api.get<Progresso>('/api/gerar/progresso', { headers: { Authorization: `Bearer ${token}` } })).data;
