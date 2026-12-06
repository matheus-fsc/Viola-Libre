import api, { cabecalhoChavePublica } from './api';

export type CategoriaRelato = 'acordes' | 'letra' | 'formatacao' | 'tom' | 'video' | 'timing' | 'site' | 'outro';

/** Dados técnicos que acompanham o relato; a pessoa vê tudo antes de enviar. */
export interface ContextoRelato {
  instrumento?: string;
  afinacao?: string;
  transposicao?: number;
  tom?: string;
  modo?: string;
  largura?: number;
  altura?: number;
  navegador?: string;
  idioma?: string;
  tempoVideo?: number;
  rota?: string;
}

/** Relato de problema numa cifra (botão de bug da página da cifra). */
export async function reportarCifra(relato: {
  cifra: string;
  categoria: CategoriaRelato;
  descricao: string;
  contexto?: ContextoRelato;
}): Promise<void> {
  // A chave pública obriga o preflight do navegador, como no voto e no relato de timing.
  await api.post('/api/cifra-reports', relato, { headers: cabecalhoChavePublica() });
}

/** Navegador e sistema em poucas palavras, sem a string inteira do agente. */
export function navegadorResumido(ua: string): string {
  const navegador = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Outro';
  const sistema = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Outro';
  return `${navegador} / ${sistema}`;
}
