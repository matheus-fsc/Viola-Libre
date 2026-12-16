import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { z } from 'zod';
import { lerArtistaWiki, lerFotoDaLista, type ArtistaWiki } from './artistaWiki';
import { guardarCifra, lerCifra } from './cifraCache';
import {
  aguardarParaRepetir,
  ehManutencao,
  entrouEmManutencao,
  mensagemDaApi,
  saiuDaManutencao,
} from './manutencao';
import { BUSCA, comRepeticao } from './falhaDeRede';

/**
 * Um pedido abortado não é uma falha: é o resultado esperado de o usuário ter digitado mais
 * uma letra. Quem trata erro de busca precisa separar os dois, senão mostra "erro" toda vez
 * que a digitação continua.
 */
export const isAbortError = (err: unknown): boolean =>
  axios.isCancel(err) || (err instanceof Error && err.name === 'AbortError');

const api = axios.create({
  baseURL: import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE_URL || ''),
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Nenhuma leitura espera para sempre: sem isto, uma conexão presa deixava a tela em
 * "Carregando" até o Cloudflare desistir, quase dois minutos depois. Escrita fica de fora:
 * desistir dela não desfaz o que o servidor já pode ter gravado.
 */
const LIMITE_DE_LEITURA_MS = 20_000;
api.interceptors.request.use(config => {
  if ((config.method ?? 'get').toLowerCase() === 'get' && !config.timeout) config.timeout = LIMITE_DE_LEITURA_MS;
  return config;
});

/** Leitura que insiste: cada tentativa tem o próprio limite de tempo. */
const ler = async <T>(url: string): Promise<T> =>
  (await comRepeticao(timeout => api.get<T>(url, { timeout }))).data;

/** O mesmo para as buscas, que são mais lentas e podem ser abortadas. */
const lerBusca = async <T>(url: string, signal?: AbortSignal): Promise<T> =>
  (await comRepeticao(timeout => api.get<T>(url, { signal, timeout }), BUSCA.esperas, BUSCA.limites)).data;

/**
 * Janela de manutenção da API: repetir em silêncio em vez de mostrar erro.
 *
 * Durante o backup diário toda rota responde 503 com `{"status":"maintenance"}`. É uma
 * parada planejada de poucos minutos, e a requisição que falhou pode simplesmente ser
 * refeita quando a API voltar — sem reload, sem o usuário precisar fazer nada. O aviso na
 * tela (ver `AvisoDeManutencao`) existe só para a espera não parecer travamento.
 *
 * Só métodos IDEMPOTENTES são repetidos. O 503 vem antes de a aplicação rodar, então
 * repetir um POST seria seguro hoje — mas essa é uma garantia do middleware, não do
 * contrato, e ela some no dia em que a manutenção passar a ser parcial. Um `view`
 * duplicado é inofensivo; um toggle de favorito repetido desfaz o que o usuário pediu.
 * Escrita continua falhando como antes, e quem chama já trata isso mantendo o estado
 * local (ver o catch de `toggleChordFavorite`).
 */
/** A config original, com o contador de tentativas que o interceptor carimba nela. */
type RepetivelConfig = InternalAxiosRequestConfig & { _tentativas?: number };

api.interceptors.response.use(
  resposta => {
    // Respondeu: a janela acabou, se é que estava aberta.
    saiuDaManutencao();
    return resposta;
  },
  async (erro: unknown) => {
    const config = (erro as { config?: RepetivelConfig }).config;
    const resposta = (erro as { response?: { status?: number; data?: unknown } }).response;
    if (!config || !ehManutencao(resposta?.status, resposta?.data)) throw erro;

    entrouEmManutencao(mensagemDaApi(resposta?.data));

    const metodo = (config.method ?? 'get').toLowerCase();
    if (metodo !== 'get' && metodo !== 'head') throw erro;

    const jaTentou = config._tentativas ?? 0;
    if (!(await aguardarParaRepetir(jaTentou))) {
      // Esgotada a paciência, a janela deixa de ser a explicação: cinco minutos já não são
      // "poucos". Baixar o aviso devolve a tela ao caminho de erro normal, em vez de
      // deixar no ar uma promessa de volta rápida que a evidência não sustenta mais.
      saiuDaManutencao();
      throw erro;
    }
    config._tentativas = jaTentou + 1;
    return api.request(config);
  },
);

/**
 * Chave das rotas de escrita baratas: view, favorito, dificuldade e sync de favoritos.
 *
 * É pública por construção — vai no bundle e qualquer pessoa a lê no DevTools. O que
 * ela NÃO é mais é a chave que abre `/api/internal/*`: até 21/09/2026 era a mesma, e
 * isso dava a quem abrisse o console acesso a `worker/submit-artists` e
 * `worker/submit-songs`, ou seja, injeção de artistas e cifras no acervo. A chave
 * interna agora vive só no servidor e nos workers, e não deve aparecer neste
 * repositório nem no `.env` daqui.
 *
 * O prefixo `VITE_` não é decoração: o Vite só expõe ao cliente as variáveis que o
 * têm. Uma chave nomeada `VIOLA_PUBLIC_KEY` chega aqui como `undefined` e o `|| ''`
 * a transforma num 403 silencioso — o site segue de pé e simplesmente para de contar
 * views e de gravar favoritos, sem erro em lugar nenhum. Daí o aviso em dev.
 */
const CHAVE_PUBLICA: string = import.meta.env.VITE_VIOLA_PUBLIC_KEY || '';

if (import.meta.env.DEV && !CHAVE_PUBLICA) {
  console.warn(
    '[api] VITE_VIOLA_PUBLIC_KEY ausente — as rotas de escrita vão responder 403. ' +
      'Confira o .env: a variável PRECISA do prefixo VITE_ para chegar ao cliente.',
  );
}

/**
 * Cabeçalho de autenticação das rotas protegidas pela chave pública.
 *
 * Função, e não constante: o objeto é entregue ao axios, e devolver sempre o mesmo
 * deixaria um cabeçalho compartilhado ao alcance de qualquer interceptor.
 *
 * Um ponto só para todos os chamadores porque a alternativa já cobrou o preço: a
 * leitura de `import.meta.env` estava repetida em cinco lugares, e a renomeação da
 * variável quebrou os cinco de uma vez, sem que nada falhasse no build.
 */
export const cabecalhoChavePublica = (): Record<string, string> => ({
  'X-API-Key': CHAVE_PUBLICA,
});

// Tipagens
export interface Artist {
  id: number;
  name: string;
  slug: string;
  genre?: string | null;
  /** Foto e crédito, ausentes até a API passar a mandar na lista. Use `fotoDoArtista`. */
  imagem_url?: string | null;
  imagem_autor?: string | null;
  imagem_licenca?: string | null;
}

export interface Song {
  id: number;
  title: string;
  slug: string;
  version_name?: string;
  /** Contagens reais; ausentes até a API passar a mandá-las (ver mockArtistStats). */
  views?: number;
  favorited?: number;
}

export interface CifraDetail {
  id: number;
  title: string;
  content_html: string;
  views: number;
  favorited: number;
  difficulty: string | null;
  version_name: string;
  bpm?: number | null;
  duration?: number | null;
  /**
   * Link da source em vídeo (YouTube), semeado pelo worker de vídeo
   * (/api/internal/video/*). Opcional: a rota pública só devolve o campo para as
   * músicas já cobertas pelo seed — nas demais vem ausente/null.
   */
  video_url?: string | null;
  /** Quem achou a source ('cifraclub', 'youtube_search', …). Só para diagnóstico. */
  video_source?: string | null;
  /** Nome com acento ("João Bosco"), que o slug perdeu. */
  artist_name?: string | null;
  /** Gênero do artista no acervo; ausente até a API passar a mandar. */
  artist_genre?: string | null;
}

const cache = {
  artists: null as Artist[] | null,
  songs: {} as Record<string, Song[]>,
  cifras: {} as Record<string, CifraDetail>,
  topLikes: null as GlobalSearchResult[] | null,
  generos: null as string[] | null,
  artistasPorGenero: {} as Record<string, Artist[]>,
};

export interface ArtistPage {
  artists: Artist[];
  total: number;
  offset: number;
  limit: number;
}

// Services
// `signal` existe para que uma busca em andamento possa ser abortada quando o usuário digita
// de novo. Sem isso, duas respostas no ar competem e quem escreve o estado é a que chega por
// último, não a que foi pedida por último — a busca "acha outra coisa".
/** Teto da API por pedido; acima disso ela responde 422. */
export const ARTISTAS_POR_PEDIDO = 200;

/** Um `limit` acima do teto é dividido em vários pedidos e volta como uma página só. */
export const getArtistsPaginated = async (
  offset = 0,
  limit = 50,
  letra = '',
  q = '',
  signal?: AbortSignal
): Promise<ArtistPage> => {
  if (limit > ARTISTAS_POR_PEDIDO) {
    const pagina = (pulo: number) =>
      getArtistsPaginated(offset + pulo, Math.min(ARTISTAS_POR_PEDIDO, limit - pulo), letra, q, signal);
    // A primeira diz o total: uma busca com 8 resultados não dispara as outras nove.
    const primeira = await pagina(0);
    const fim = Math.min(limit, primeira.total - offset);
    const pulos: number[] = [];
    for (let p = ARTISTAS_POR_PEDIDO; p < fim; p += ARTISTAS_POR_PEDIDO) pulos.push(p);
    const resto = await Promise.all(pulos.map(pagina));
    return { ...primeira, limit, artists: [primeira, ...resto].flatMap(p => p.artists) };
  }
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  if (letra) params.set('letra', letra);
  if (q) params.set('q', q);
  return lerBusca<ArtistPage>(`/api/artistas?${params}`, signal);
};

export const getInitialArtists = async (): Promise<Artist[]> => {
  const { data } = await api.get<Artist[]>('/api/artistas/iniciais');
  return data;
};

export const getArtists = async (): Promise<Artist[]> => {
  if (cache.artists) return cache.artists;
  const { data } = await api.get<Artist[]>('/api/artistas');
  cache.artists = data;
  return data;
};

export const getSongs = async (artistSlug: string): Promise<Song[]> => {
  if (cache.songs[artistSlug]) return cache.songs[artistSlug];
  const data = await ler<Song[]>(`/api/artistas/${artistSlug}/musicas`);
  cache.songs[artistSlug] = data;
  return data;
};

/** A mini wiki do artista, ou null quando não há (404 é o caso comum, não um erro). */
export const getArtistaWiki = async (slug: string, signal?: AbortSignal): Promise<ArtistaWiki | null> => {
  const { data, status } = await api.get<unknown>(`/api/artistas/${slug}/wiki`, {
    signal,
    validateStatus: s => s === 200 || s === 404,
  });
  return status === 200 ? lerArtistaWiki(data, api.defaults.baseURL) : null;
};

export const fotoDoArtista = (artista: Artist) => lerFotoDaLista(artista, api.defaults.baseURL);

export interface GlobalSearchResult {
  id: number;
  title: string;
  slug: string;
  artist_name: string;
  artist_slug: string;
  version_name?: string;
}

export const searchSongsGlobal = async (query: string, signal?: AbortSignal): Promise<GlobalSearchResult[]> => {
  if (query.length < 2) return [];
  return lerBusca<GlobalSearchResult[]>(`/api/musicas/busca?q=${encodeURIComponent(query)}`, signal);
};

/**
 * Conta que quem buscou `termo` escolheu esta música. É o que alimenta o desempate por
 * popularidade da busca e a lista de mais buscadas.
 *
 * Dispara e esquece: é estatística, não funcionalidade, então nunca atrasa a navegação
 * nem mostra erro. O servidor só conta escolha que a própria busca ofereceu para o termo,
 * uma vez por pessoa, música e dia, e ignora robô.
 */
export const registrarEscolhaNaBusca = (termo: string, songId: number): void => {
  const q = termo.trim();
  if (q.length < 2) return;
  api.post('/api/busca/escolha', { q, song_id: songId }, { headers: cabecalhoChavePublica() })
    .catch(() => { /* sem rede ou rota fora do ar: a busca segue igual */ });
};

export const getTopSongs = async (): Promise<GlobalSearchResult[]> => {
  if (cache.songs['top']) return cache.songs['top'] as unknown as GlobalSearchResult[];
  const data = await ler<GlobalSearchResult[]>('/api/rankings/top-musicas');
  cache.songs['top'] = data as unknown as Song[];
  return data;
};

/**
 * As músicas mais escolhidas na busca nos últimos 30 dias (`busca_escolhas` no servidor).
 *
 * Guarda a PROMESSA, não só o resultado: a aba do "Em alta" e as sugestões do campo de
 * busca pedem a lista ao mesmo tempo na abertura da home, e sem isso seriam dois
 * requests. Falhou, esquece, para a próxima tentativa refazer.
 */
let maisBuscadasEmVoo: Promise<GlobalSearchResult[]> | null = null;
export const getMaisBuscadas = (): Promise<GlobalSearchResult[]> => {
  if (!maisBuscadasEmVoo) {
    maisBuscadasEmVoo = ler<GlobalSearchResult[]>('/api/rankings/mais-buscadas')
      .then(data => (Array.isArray(data) ? data : []))
      .catch(err => {
        maisBuscadasEmVoo = null;
        throw err;
      });
  }
  return maisBuscadasEmVoo;
};

export const getTopLikes = async (): Promise<GlobalSearchResult[]> => {
  if (cache.topLikes) return cache.topLikes;
  const data = await ler<GlobalSearchResult[]>('/api/rankings/top-likes');
  cache.topLikes = data;
  return data;
};

export const getGeneros = async (): Promise<string[]> => {
  if (cache.generos) return cache.generos;
  const data = await ler<string[]>('/api/generos');
  cache.generos = data;
  return data;
};

/**
 * Artistas em destaque de um gênero.
 *
 * A rota é `?genero=` e não `/{genero}/top` por causa da barra: "Gospel/Religioso" e
 * "Hip Hop/Rap" são nomes reais de gênero, e como segmento de caminho a barra era lida
 * como separador — nem codificada nem duplamente codificada ela casava com o nome
 * guardado. O resultado é que os dois gêneros devolviam lista vazia, e Gospel/Religioso
 * é o segundo maior do acervo. Na query string o problema não existe.
 */
export const getArtistsByGenre = async (genre: string): Promise<Artist[]> => {
  if (cache.artistasPorGenero[genre]) return cache.artistasPorGenero[genre];
  const data = await ler<Artist[]>(`/api/generos/top?genero=${encodeURIComponent(genre)}`);
  cache.artistasPorGenero[genre] = data;
  return data;
};


/**
 * A cifra, do lugar mais rápido que a tiver.
 *
 * Três camadas, nesta ordem:
 *
 *   1. memória — a mesma aba, já visitada. Instantâneo.
 *   2. disco (IndexedDB) — o que o músico mandou guardar. Devolve na hora e revalida por
 *      trás: a cifra aparece imediatamente e, se o acervo tiver mudado, a versão nova
 *      entra no cache para a próxima abertura. Nada pisca na tela.
 *   3. rede.
 *
 * Se a rede falhar e houver cópia no disco, a cópia vale. É o que faz uma roda continuar
 * quando o sinal do sítio some no meio da noite — e o que segurou este trabalho de pé
 * quando a API saiu do ar.
 */
export const getCifra = async (artistSlug: string, songSlug: string): Promise<CifraDetail> => {
  const safeSongSlug = songSlug.startsWith('/') ? songSlug.slice(1) : songSlug;
  const cacheKey = `${artistSlug}/${safeSongSlug}`;

  if (cache.cifras[cacheKey]) return cache.cifras[cacheKey];

  const daRede = async (): Promise<CifraDetail> => {
    const data = await ler<CifraDetail>(`/api/cifra/${artistSlug}/${safeSongSlug}`);
    cache.cifras[cacheKey] = data;
    // Só REFRESCA o que já estava guardado. Visitar uma cifra não é pedir para guardá-la:
    // o disco enche com o que o usuário escolheu salvar, não com o que passou por ele.
    void lerCifra(cacheKey).then(reg => { if (reg) void guardarCifra(cacheKey, data); });
    return data;
  };

  const guardada = await lerCifra(cacheKey);
  if (guardada) {
    cache.cifras[cacheKey] = guardada.dados;
    // Revalidação silenciosa: erro aqui não é erro nenhum, a cifra já foi entregue.
    void daRede().catch(() => {});
    return guardada.dados;
  }

  return daRede();
};

/**
 * Busca uma cifra para GUARDAR, sem passar pela memória da aba.
 *
 * Separada de `getCifra` porque as intenções são opostas: aquela quer a resposta mais
 * rápida, esta quer a cópia no disco. Devolve `false` sem barulho para a música que a API
 * não conhece — numa lista de quarenta, uma que falha não pode derrubar as outras 39.
 */
export const baixarCifraParaCache = async (artistSlug: string, songSlug: string): Promise<boolean> => {
  const safeSongSlug = songSlug.startsWith('/') ? songSlug.slice(1) : songSlug;
  try {
    const { data } = await api.get<CifraDetail>(`/api/cifra/${artistSlug}/${safeSongSlug}`);
    return await guardarCifra(`${artistSlug}/${safeSongSlug}`, data);
  } catch {
    return false;
  }
};

export const incrementView = async (artistSlug: string, songSlug: string): Promise<void> => {
  const safeSongSlug = songSlug.startsWith('/') ? songSlug.slice(1) : songSlug;
  await api.post(`/api/cifra/${artistSlug}/${safeSongSlug}/view`, {}, {
    headers: cabecalhoChavePublica(),
  });
};

// ---------------------------------------------------------------------------
// Identidade sem login
// ---------------------------------------------------------------------------
//
// O site não tem cadastro: este hash de 32 hex É o usuário, para o servidor. Ele é a
// única chave que liga alguém aos favoritos gravados lá (`/api/usuario/{hash}/favoritos`),
// e não existe nenhum jeito de recuperá-lo depois de perdido — não há e-mail para
// reenviar. Por isso três coisas passam a valer aqui:
//
//   1. A leitura valida antes de reaproveitar. Um valor truncado ou corrompido por outra
//      aba geraria requisições que o servidor recusa em silêncio (o `user_hash` cai no
//      422 do Pydantic), e o usuário veria favoritos sumindo sem motivo aparente.
//   2. `setUserHash` existe para a importação de backup restaurar a identidade antiga.
//      Sem isso, limpar o localStorage seria irreversível: a lista voltaria do arquivo,
//      mas o vínculo com o que está no servidor ficaria órfão para sempre.
//   3. O sorteio é criptográfico. Como o hash é a credencial inteira — quem o tem lê e
//      altera os favoritos daquele usuário, sem nenhuma segunda prova — ele precisa ser
//      imprevisível, e não só improvável de repetir. `Math.random()` no V8 é xorshift128+:
//      o estado interno é recuperável a partir de poucas saídas consecutivas, então quem
//      abrisse o site conseguiria derivar os hashes sorteados perto do seu e assumir a
//      identidade de outras pessoas.

const USER_HASH_KEY = 'viola_user_hash';

/** 32 caracteres hexadecimais — o mesmo formato que `actionSchema` exige no envio. */
export const userHashSchema = z.string().regex(/^[0-9a-f]{32}$/, 'Hash de usuário deve ter 32 caracteres hexadecimais');

export const isValidUserHash = (value: unknown): value is string => userHashSchema.safeParse(value).success;

/** 16 bytes de CSPRNG em hex — mesmos 32 caracteres que `userHashSchema` exige. */
const randomUserHash = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

/**
 * true enquanto o hash deste navegador nasceu nesta carga de página. Um hash que acabou
 * de ser sorteado não tem como ter nada no servidor: ninguém favoritou nada com ele ainda.
 */
let hashSorteadoAgora = false;

/**
 * O servidor não pode conhecer esta identidade: não há hash guardado, ou o guardado foi
 * sorteado agora. Não cria hash, ao contrário de `getUserHash`.
 *
 * Existe por causa dos robôs que renderizam JS: cada visita deles chega sem storage,
 * ganha um hash novo e perguntava ao servidor pelos favoritos de ninguém. Eram ~53 mil
 * requisições por dia em /api/usuario/favoritos, todas com resposta vazia.
 */
export const identidadeDesconhecidaDoServidor = (): boolean => {
  if (hashSorteadoAgora) return true;
  try {
    return !isValidUserHash(localStorage.getItem(USER_HASH_KEY));
  } catch {
    return true;
  }
};

export const getUserHash = (): string => {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(USER_HASH_KEY);
  } catch {
    // Modo privado / storage bloqueado: a identidade vira sessão-only.
  }
  if (isValidUserHash(stored)) return stored;

  const hash = randomUserHash();
  hashSorteadoAgora = true;
  try {
    localStorage.setItem(USER_HASH_KEY, hash);
  } catch { /* idem */ }
  return hash;
};

/**
 * Assume uma identidade vinda de um backup. Recusa hash malformado em vez de gravar
 * lixo: um arquivo adulterado não pode desligar o usuário dos próprios favoritos.
 */
export const setUserHash = (hash: string): boolean => {
  if (!isValidUserHash(hash)) return false;
  try {
    localStorage.setItem(USER_HASH_KEY, hash);
  } catch {
    return false;
  }
  // Identidade restaurada de backup: o servidor pode ter os favoritos dela.
  hashSorteadoAgora = false;
  return true;
};

// Zod Schemas
const actionSchema = z.object({
  artist_slug: z.string().min(1).regex(/^[a-zA-Z0-9-]+$/, "Slug do artista deve ter apenas letras, números e hifens"),
  song_slug: z.string().min(1).regex(/^[a-zA-Z0-9-]+$/, "Slug da música deve ter apenas letras, números e hifens"),
  user_hash: z.string().length(32, "O Hash do usuário deve ter exatamente 32 caracteres")
});

/** Estado da cifra no servidor depois do toggle. */
export interface CifraFavoriteResult {
  favorited: boolean;
  count: number | null;
}

/**
 * O toggle responde `{ favorited, count, message }`.
 *
 * Só o booleano é lido: a `message` existe para humano, e derivar estado de uma frase em
 * português (era o que se fazia antes de o campo existir) quebrava o coração do usuário a
 * cada ajuste de copy no backend, sem erro em lugar nenhum.
 */
const toggleResponseSchema = z.object({
  favorited: z.boolean(),
  count: z.number().nullable().catch(null),
});

export const favoriteCifra = async (artistSlug: string, songSlug: string): Promise<CifraFavoriteResult> => {
  const safeSongSlug = songSlug.startsWith('/') ? songSlug.slice(1) : songSlug;
  const hash = getUserHash();

  try {
    actionSchema.parse({
      artist_slug: artistSlug,
      song_slug: safeSongSlug,
      user_hash: hash
    });
  } catch (validationError) {
    console.error("Dados malformados, requisição abortada para poupar o servidor:", validationError);
    throw new Error("Dados inválidos. Não foi possível favoritar.", { cause: validationError });
  }

  const { data } = await api.post(`/api/cifra/${artistSlug}/${safeSongSlug}/favorite`, { user_hash: hash }, {
    headers: cabecalhoChavePublica(),
  });

  const parsed = toggleResponseSchema.safeParse(data);
  if (!parsed.success) {
    // Resposta fora do contrato é indistinguível de sucesso pela ótica do HTTP 200, mas
    // agir sobre ela seria pior que não agir: quem chama trata a exceção mantendo o
    // espelho local, que é a fonte da verdade de qualquer forma.
    throw new Error('Resposta inesperada do servidor ao favoritar.', { cause: parsed.error });
  }
  return parsed.data;
};

/** Uma cifra favoritada, como o servidor a devolve. */
export interface FavoritedSong extends GlobalSearchResult {
  /** ISO 8601 UTC. `null` em linhas antigas anteriores à coluna de data. */
  favorited_at?: string | null;
}

/**
 * As cifras que este `user_hash` favoritou, direto do servidor.
 *
 * É a única via de recuperação quando o localStorage some: por isso a importação de
 * backup restaura o hash *antes* de chamar aqui.
 *
 * Usa a rota com o hash no CORPO. A versão com o hash no path está deprecada porque path
 * vaza para access log, histórico do navegador e `Referer` — e aqui o hash é a credencial
 * inteira, já que não há login.
 */
export const getUserFavorites = async (userHash?: string): Promise<FavoritedSong[]> => {
  const hash = userHash ?? getUserHash();
  if (!isValidUserHash(hash)) return [];
  const { data } = await api.post<FavoritedSong[]>('/api/usuario/favoritos', { user_hash: hash });
  return Array.isArray(data) ? data : [];
};

export interface FavoriteRef {
  artist_slug: string;
  song_slug: string;
}

export interface SyncFavoritesResult {
  added: number;
  already_present: number;
  not_found: number;
}

/** O servidor recusa lotes acima disso com 422; fatiar aqui poupa a viagem. */
const SYNC_BATCH_LIMIT = 200;

/**
 * Empurra favoritos locais para o servidor. União idempotente: nunca remove nada lá.
 *
 * É o que fecha os dois buracos em que o favorito ficava só no navegador para sempre:
 * favoritar sem rede (o POST do toggle morre e não há retentativa) e importar um backup
 * cuja identidade já é a deste navegador. Sem esta rota o sync só puxava.
 */
export const syncFavoritesToServer = async (
  favorites: FavoriteRef[],
  userHash?: string
): Promise<SyncFavoritesResult> => {
  const hash = userHash ?? getUserHash();
  const total: SyncFavoritesResult = { added: 0, already_present: 0, not_found: 0 };
  if (!isValidUserHash(hash) || favorites.length === 0) return total;

  for (let i = 0; i < favorites.length; i += SYNC_BATCH_LIMIT) {
    const { data } = await api.post<SyncFavoritesResult>(
      `/api/usuario/${hash}/favoritos/sync`,
      { favorites: favorites.slice(i, i + SYNC_BATCH_LIMIT) },
      { headers: cabecalhoChavePublica() }
    );
    total.added += data?.added ?? 0;
    total.already_present += data?.already_present ?? 0;
    total.not_found += data?.not_found ?? 0;
  }
  return total;
};

export const updateDifficulty = async (artistSlug: string, songSlug: string, difficulty: string): Promise<void> => {
  const safeSongSlug = songSlug.startsWith('/') ? songSlug.slice(1) : songSlug;
  await api.post(`/api/cifra/${artistSlug}/${safeSongSlug}/difficulty`, { difficulty }, {
    headers: cabecalhoChavePublica(),
  });
};

// Sequências
export interface SequenciaData {
  artistSlug: string;
  songSlug: string;
  songTitle: string;
  transposeOffset: number;
  selectedInstId: string;
  selectedTuningId: string;
  voicingFilter: {
    proximity: boolean;
    maxNotes: boolean;
    muteFilter: 'any' | 'with_mute' | 'no_mute';
    prioritizeEasy: boolean;
  };
  variationIndices: Record<string, number>;
  lockedVariations: Record<string, number>;
  excludedFromFilter: Record<string, boolean>;
}

export interface RecentSequencia {
  hash: string;
  title: string;
  artistSlug: string;
  savedAt: string;
}

const SEQ_STORAGE_KEY = 'viola_sequences_v1';

export const getRecentSequencias = (): RecentSequencia[] => {
  try { return JSON.parse(localStorage.getItem(SEQ_STORAGE_KEY) || '[]'); }
  catch { return []; }
};

export const addRecentSequencia = (entry: RecentSequencia): void => {
  const list = getRecentSequencias().filter(s => s.hash !== entry.hash);
  list.unshift(entry);
  localStorage.setItem(SEQ_STORAGE_KEY, JSON.stringify(list.slice(0, 10)));
};

export const removeRecentSequencia = (hash: string): void => {
  const list = getRecentSequencias().filter(s => s.hash !== hash);
  localStorage.setItem(SEQ_STORAGE_KEY, JSON.stringify(list));
};

export const saveSequencia = async (data: SequenciaData): Promise<{ hash: string }> => {
  const { data: result } = await api.post<{ hash: string }>('/api/sequencias', data);
  return result;
};

export const loadSequencia = async (hash: string): Promise<{ data: SequenciaData; created_at: string; updated_at: string }> => {
  const { data: result } = await api.get<{ data: SequenciaData; created_at: string; updated_at: string }>(`/api/sequencias/${hash}`);
  return result;
};

export const updateSequencia = async (hash: string, data: SequenciaData): Promise<void> => {
  await api.put(`/api/sequencias/${hash}`, data);
};

export const deleteSequencia = async (hash: string): Promise<void> => {
  await api.delete(`/api/sequencias/${hash}`);
};

export default api;
