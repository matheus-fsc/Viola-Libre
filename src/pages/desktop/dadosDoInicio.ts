import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMaisBuscadas } from '../../hooks/useMaisBuscadas';
import {
  getTopSongs,
  getTopLikes,
  getArtistsPaginated,
  searchSongsGlobal,
  getMaisBuscadas,
  isAbortError,
  type Artist,
  type GlobalSearchResult,
} from '../../services/api';
import { guardarUltimaLista, lerUltimaLista } from '../../utils/ultimaLista';

/*
 * Os dados da tela inicial, sem desenho nenhum: a busca e o "em alta" são os mesmos em todos
 * os temas, e cada tema só decide como mostrá-los.
 */

export type TopMode = 'vistas' | 'curtidas' | 'buscadas';

const TOP_FETCHERS: Record<TopMode, () => Promise<GlobalSearchResult[]>> = {
  vistas: getTopSongs,
  curtidas: getTopLikes,
  buscadas: getMaisBuscadas,
};

/** A lista que o aparelho guardou da última vez, por aba. */
const listasGuardadas = (): Partial<Record<TopMode, GlobalSearchResult[]>> =>
  Object.fromEntries(Object.keys(TOP_FETCHERS).map(m => [m, lerUltimaLista(m)]).filter(([, l]) => l.length > 0));

/**
 * O ranking da aba escolhida. Busca sob demanda: quem nunca abre "curtidas" não paga por ela,
 * e alternar de novo não refaz o request. Abre com a lista da última visita e troca quando a
 * nova chega; se a API estiver fora, a antiga fica.
 *
 * `hasAny` separa "ainda carregando" de "não tem nada". `falhou` é o pedido da aba atual que
 * deu errado, para quem quiser oferecer `tentar` em vez de sumir.
 */
export function useTopSongs(mode: TopMode) {
  const [lists, setLists] = useState(listasGuardadas);
  const [falhas, setFalhas] = useState<Partial<Record<TopMode, boolean>>>({});
  const requested = useRef<Set<TopMode>>(new Set());

  // Sem flag `cancelled` de propósito. Com o StrictMode do main.tsx o efeito roda, sofre
  // cleanup e roda de novo; o ref (que sobrevive ao ciclo) barraria a segunda passada,
  // e um `cancelled` da primeira mataria o único request em voo: o painel nunca carregaria.
  // O ref já deduplica, e setState depois de desmontar é no-op no React 18+.
  const buscar = useCallback((qual: TopMode) => {
    if (requested.current.has(qual)) return;
    requested.current.add(qual);
    TOP_FETCHERS[qual]()
      .then(data => {
        const lista = Array.isArray(data) ? data : [];
        guardarUltimaLista(qual, lista);
        setLists(prev => ({ ...prev, [qual]: lista }));
        setFalhas(prev => ({ ...prev, [qual]: false }));
      })
      .catch(() => {
        // Libera pra tentar de novo se o usuário voltar nesta aba.
        requested.current.delete(qual);
        setFalhas(prev => ({ ...prev, [qual]: true }));
      });
  }, []);
  useEffect(() => buscar(mode), [mode, buscar]);

  return {
    lists,
    songs: (lists[mode] ?? []).slice(0, 10),
    hasAny: Object.values(lists).some(l => l.length > 0),
    falhou: falhas[mode] === true,
    tentar: () => {
      setFalhas(prev => ({ ...prev, [mode]: false }));
      buscar(mode);
    },
  };
}

/** `songId` só nas músicas: é o que a escolha na busca registra. */
type Sugestao = { to: string; titulo: string; sub?: string; songId?: number };

/**
 * Sugestões enquanto se digita, para a pessoa escolher sem trocar de tela.
 *
 * Aborta o pedido anterior a cada tecla: sem isso duas respostas competem e quem escreve a
 * lista é a que chega por último, não a que foi pedida por último. É o mesmo defeito que o
 * explorador tinha, e aqui ele apareceria pior — a lista pisca a cada letra.
 */
function useSugestoes(q: string, modo: 'artistas' | 'musicas'): { itens: Sugestao[]; carregando: boolean; falhou: boolean } {
  const [itens, setItens] = useState<Sugestao[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [falhou, setFalhou] = useState(false);

  const termo = q.trim();
  const curtoDemais = termo.length < 2;

  useEffect(() => {
    if (curtoDemais) return;

    const ctrl = new AbortController();
    // Sinalizar "buscando" é justamente o trabalho deste efeito; não há como derivar isso.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCarregando(true);
    setFalhou(false);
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
          // Falhar não é "não tem": sem separar, a tela oferecia gerar uma cifra que existe.
          setItens([]);
          setFalhou(true);
          setCarregando(false);
        });
    }, 300);

    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [termo, modo, curtoDemais]);

  // Derivado, não zerado por efeito: apagar o campo esconde a lista no mesmo render, sem o
  // frame intermediário em que as sugestões antigas ainda aparecem sob um campo vazio.
  return { itens: curtoDemais ? [] : itens, carregando: carregando && !curtoDemais, falhou: falhou && !curtoDemais };
}

/** O estado da busca da tela inicial. `foco` vai no <form>. */
export function useBuscaInicial() {
  const [q, setQ] = useState('');
  const [modo, setModo] = useState<'artistas' | 'musicas'>('musicas');
  const navigate = useNavigate();
  const { itens: sugestoes, carregando, falhou } = useSugestoes(q, modo);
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

  // Só fecha quando o foco sai do formulário inteiro: clicar numa sugestão move o foco para o
  // link dela, e fechar ali sumiria com o link antes do clique valer.
  const foco = {
    onFocus: () => setFocado(true),
    onBlur: (e: React.FocusEvent<HTMLFormElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocado(false);
    },
  };

  return { q, setQ, modo, setModo, sugestoes, carregando, falhou, buscadas, mostrarBuscadas, submit, foco };
}
