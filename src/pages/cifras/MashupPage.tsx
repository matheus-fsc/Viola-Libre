/*
 * Mashup: duas músicas lidas trecho a trecho para descobrir onde uma cabe dentro da outra.
 *
 * A página só busca e desenha. Quem decide o encaixe é o `engine/mashup.ts`; quem corta a
 * cifra em seções é o `services/cifraSecoes.ts`. As duas músicas viajam pela URL
 * (`?a=artista/musica&b=artista/musica`), para o link de um mashup continuar valendo quando
 * o músico mandar para a banda.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Blend, ExternalLink, List, Search, Settings2, X } from 'lucide-react';
import { tSeo, useT, type Chave } from '../../i18n';
import { nomeDoTom } from '../../i18n/musica';
import { getCifra, isAbortError, searchSongsGlobal } from '../../services/api';
import type { CifraDetail, GlobalSearchResult } from '../../services/api';
import { extractYouTubeId, fetchBestTiming } from '../../services/timingApi';
import { secoesDaCifra } from '../../services/cifraSecoes';
import { prettifySlug } from '../../services/cifraFavorites';
import { avaliarMashup, lerAvaliacao, type AvaliacaoMashup, type ResumoAvaliacao } from '../../services/mashupAvaliacao';
import { analisarMashup, LIMIAR_EMENDAR } from '../../engine/mashup';
import type { AnaliseMashup, BlocoDoRoteiro, SecaoEmGraus } from '../../engine/mashup';
import { blocoTocavel, cronometrarRoteiro, type FraseCronometrada, type InstrumentalCronometrado } from '../../engine/mashupSync';
import { derivedToMedia } from '../../engine/mediaCuts';
import { useSeo } from '../../hooks/useSeo';
import { useYouTubeJsAllowed } from '../../hooks/useYouTubeJsAllowed';
import { useYouTubePlayer } from './mashup/useYouTubePlayer';
import { useMashupPlayer } from './mashup/useMashupPlayer';
import { PlayerDoMashup } from './mashup/PlayerDoMashup';
import { CifraFundida } from './mashup/CifraFundida';
import { AvaliarMashup } from './mashup/AvaliarMashup';
import { SugestoesDeMashup } from './mashup/SugestoesDeMashup';

/** "artista/musica[/versao]" → as duas partes que a API pede. */
function lerReferencia(valor: string | null): { artista: string; musica: string } | null {
  if (!valor) return null;
  const [artista, ...resto] = valor.split('/').filter(Boolean);
  return artista && resto.length ? { artista, musica: resto.join('/') } : null;
}

/** De onde veio o tempo de cada linha: do timing desta gravação, de nenhum, ou de outra. */
type Sincronia = 'ok' | 'ausente' | 'outra';

interface MusicaCarregada {
  ref: string;
  cifra: CifraDetail;
  bpm: number | null;
  /** O vídeo que o player toca: o do timing quando ele vale, senão o da cifra. */
  videoId: string | null;
  /** Frases do timing já no tempo do vídeo (cortes aplicados). Vazio quando não sincroniza. */
  frases: FraseCronometrada[];
  /** Tempos fortes (início de compasso) no tempo do vídeo: é neles que o player troca de música. */
  temposFortes: number[];
  instrumentais: InstrumentalCronometrado[];
  sincronia: Sincronia;
}

type Estado =
  | { tipo: 'vazio' }
  | { tipo: 'carregando' }
  | { tipo: 'erro' }
  | { tipo: 'pronto'; musica: MusicaCarregada };

/**
 * Cifra e timing de uma música.
 *
 * O timing é opcional de propósito: a maior parte do acervo ainda não tem, e o encaixe
 * harmônico, que é o que decide um mashup, sai só da cifra. Sem timing o andamento fica de
 * fora da conta e os blocos daquela música não sincronizam; a página diz isso em vez de
 * inventar um tempo.
 *
 * O timing já vem do artista certo, mas pode ser de outra gravação da música. A defesa é
 * comparar o vídeo do timing com o da cifra: se os dois existem e são diferentes, ele não serve
 * para sincronizar.
 */
function useMusica(valor: string | null): Estado {
  const [estado, setEstado] = useState<Estado>({ tipo: 'vazio' });
  useEffect(() => {
    const ref = lerReferencia(valor);
    if (!ref) {
      // Limpar a escolha é a mudança de entrada que este efeito existe para refletir.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEstado({ tipo: 'vazio' });
      return;
    }
    let vivo = true;
    setEstado({ tipo: 'carregando' });
    Promise.all([
      getCifra(ref.artista, ref.musica),
      fetchBestTiming(ref.artista, ref.musica).catch(() => null),
    ])
      .then(([cifra, timing]) => {
        if (!vivo) return;
        const videoDaCifra = cifra.video_url ? extractYouTubeId(cifra.video_url) : null;
        const videoDoTiming = timing?.mediaUrl ? extractYouTubeId(timing.mediaUrl) : null;
        const sincronia: Sincronia = !timing ? 'ausente'
          : !videoDoTiming || (videoDaCifra && videoDaCifra !== videoDoTiming) ? 'outra'
            : 'ok';
        const cortes = timing?.cuts ?? [];
        const frases = sincronia === 'ok'
          ? timing!.phrases.map(f => ({
            lineIndex: f.lineIndex,
            startTime: derivedToMedia(f.startTime, cortes),
            endTime: derivedToMedia(f.endTime, cortes),
          }))
          : [];
        const temposFortes = sincronia === 'ok' ? (timing!.downbeats ?? []).map(t => derivedToMedia(t, cortes)) : [];
        // Os instrumentais marcados no timing: é deles que vem o tempo das seções sem letra.
        const instrumentais: InstrumentalCronometrado[] = sincronia === 'ok'
          ? (timing!.instrumentalSections ?? []).flatMap(s => s.mediaTimestampStart == null || s.mediaTimestampEnd == null ? [] : [{
            inicio: derivedToMedia(s.mediaTimestampStart, cortes),
            fim: derivedToMedia(s.mediaTimestampEnd, cortes),
            linhaInicio: s.startLine,
            linhaFim: s.endLine,
          }])
          : [];
        setEstado({
          tipo: 'pronto',
          musica: {
            ref: valor!,
            cifra,
            bpm: (sincronia === 'ok' ? timing!.bpm : null) ?? cifra.bpm ?? null,
            videoId: sincronia === 'ok' ? videoDoTiming : videoDaCifra,
            frases,
            temposFortes,
            instrumentais,
            sincronia,
          },
        });
      })
      .catch(() => { if (vivo) setEstado({ tipo: 'erro' }); });
    return () => { vivo = false; };
  }, [valor]);
  return estado;
}

const BOTAO = 'bevel-out flex cursor-pointer items-center gap-1 bg-[var(--color-winxp-panel)] px-2 py-0.5 text-xs font-bold text-black hover:bg-white active:border-b-white active:border-l-gray-500 active:border-r-white active:border-t-gray-500';

const SEM_ROTEIRO: BlocoDoRoteiro[] = [];

function SeletorDeMusica({ rotulo, estado, aoEscolher, aoLimpar }: {
  rotulo: string;
  estado: Estado;
  aoEscolher: (ref: string) => void;
  aoLimpar: () => void;
}) {
  const t = useT();
  const [q, setQ] = useState('');
  const [itens, setItens] = useState<GlobalSearchResult[]>([]);
  const [buscou, setBuscou] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const termo = q.trim();

  useEffect(() => {
    if (termo.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      searchSongsGlobal(termo, ctrl.signal)
        .then(rs => { setItens((rs ?? []).slice(0, 8)); setFalhou(false); setBuscou(true); })
        .catch(err => {
          if (isAbortError(err)) return;
          setItens([]);
          setFalhou(true);
          setBuscou(true);
        });
    }, 300);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [termo]);

  const escolhida = estado.tipo === 'pronto' ? estado.musica : null;

  return (
    <div className="bevel-out flex min-w-0 flex-1 flex-col gap-1.5 bg-[var(--color-winxp-panel)] p-2">
      <span className="text-[11px] font-bold uppercase tracking-wide text-gray-600">{rotulo}</span>
      {escolhida ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 text-sm">
            <strong>{escolhida.cifra.title}</strong>
            <span className="text-gray-600"> · {prettifySlug(escolhida.ref.split('/')[0])}</span>
          </span>
          <span className="flex gap-1">
            <Link to={`/cifras/${escolhida.ref}`} className={BOTAO} title={t('mashup.abrirCifra')}>
              <ExternalLink size={12} />
            </Link>
            <button onClick={aoLimpar} className={BOTAO} title={t('mashup.trocarMusica')}>
              <X size={12} />
            </button>
          </span>
        </div>
      ) : estado.tipo === 'carregando' ? (
        <span className="text-xs text-gray-600">{t('comum.carregando')}</span>
      ) : (
        <>
          {estado.tipo === 'erro' && <span className="text-xs text-red-700">{t('mashup.erroCarregar')}</span>}
          <label className="bevel-in flex items-center gap-1 bg-white px-1.5 py-0.5">
            <Search size={12} className="text-gray-500" />
            <input
              value={q}
              onChange={e => { setQ(e.target.value); setBuscou(false); }}
              placeholder={t('mashup.buscar')}
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
          {termo.length >= 2 && (
            <ul className="bevel-in max-h-48 overflow-auto bg-white text-sm">
              {itens.map(s => (
                <li key={s.id}>
                  <button
                    onClick={() => { aoEscolher(`${s.artist_slug}/${s.slug}`); setQ(''); setItens([]); }}
                    className="w-full cursor-pointer px-2 py-1 text-left hover:bg-[#dce6f7]"
                  >
                    <strong>{s.title}</strong>
                    <span className="text-gray-600"> · {s.artist_name}</span>
                    {s.version_name && s.version_name !== 'Principal' && (
                      <span className="text-gray-400"> ({s.version_name})</span>
                    )}
                  </button>
                </li>
              ))}
              {buscou && itens.length === 0 && (
                <li className="px-2 py-1 text-gray-500">{t(falhou ? 'falha.busca' : 'mashup.semResultado')}</li>
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Graus({ secao }: { secao: SecaoEmGraus }) {
  return (
    <span className="font-mono text-[11px] text-gray-700">{secao.graus.join(' · ')}</span>
  );
}

function Resultado({ analise, a, b }: { analise: AnaliseMashup; a: MusicaCarregada; b: MusicaCarregada }) {
  const t = useT();
  const pct = (v: number) => Math.round(v * 100);
  const nomeB = b.cifra.title;
  const rotulo = (s: SecaoEmGraus) => s.label || t('mashup.semRotulo');

  const veredito = analise.nota >= 0.75 ? 'mashup.notaAlta' : analise.nota >= 0.5 ? 'mashup.notaMedia' : 'mashup.notaBaixa';
  const corNota = analise.nota >= 0.75 ? '#157a3d' : analise.nota >= 0.5 ? '#8a5a00' : '#a33';

  // Um par por rótulo: o mesmo refrão repetido três vezes, com uma volta a mais aqui e ali,
  // não vira três linhas. Fica a melhor nota, que é a primeira na ordem dos pares.
  const pares = useMemo(() => {
    const vistos = new Set<string>();
    return analise.pares.filter(p => {
      if (p.score < LIMIAR_EMENDAR) return false;
      const chave = `${analise.secoesA[p.a].label}#${analise.secoesB[p.b].label}`;
      if (vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    }).slice(0, 8);
  }, [analise]);

  const sinal = analise.transposicaoB > 0 ? `+${analise.transposicaoB}` : String(analise.transposicaoB);
  const andamento = analise.andamento;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="bevel-out bg-[var(--color-winxp-panel)] p-2">
          <div className="text-[11px] font-bold uppercase text-gray-600">{t('mashup.encaixe')}</div>
          <div className="text-2xl font-bold" style={{ color: corNota }}>{pct(analise.nota)}%</div>
          <div className="text-xs" style={{ color: corNota }}>{t(veredito)}</div>
        </div>
        <div className="bevel-out bg-[var(--color-winxp-panel)] p-2 text-xs">
          <div className="text-[11px] font-bold uppercase text-gray-600">{t('mashup.tom')}</div>
          <div className="text-sm">
            <strong className="text-[#002fa7]">{nomeDoTom(analise.tomA, t)}</strong>
            <span className="text-gray-500"> · </span>
            <strong className="text-[#157a3d]">{nomeDoTom(analise.tomB, t)}</strong>
          </div>
          <div>
            {analise.transposicaoB === 0
              ? t('mashup.mesmoTom', { musica: nomeB })
              : t('mashup.transpor', { musica: nomeB, n: sinal, tom: analise.tomA.key })}
          </div>
          {analise.modosDiferentes && <div className="mt-1 text-[#8a5a00]">{t('mashup.modosDiferentes')}</div>}
        </div>
        <div className="bevel-out bg-[var(--color-winxp-panel)] p-2 text-xs">
          <div className="text-[11px] font-bold uppercase text-gray-600">{t('mashup.andamento')}</div>
          {andamento ? (
            <>
              <div>
                {andamento.ajustePct === 0
                  ? t('mashup.andamentoIgual', { a: Math.round(andamento.bpmA), b: Math.round(andamento.bpmB) })
                  : t('mashup.andamentoAjuste', {
                    a: Math.round(andamento.bpmA),
                    b: Math.round(andamento.bpmB),
                    ajuste: andamento.ajustePct > 0 ? `+${andamento.ajustePct}` : String(andamento.ajustePct),
                  })}
              </div>
              {andamento.fator === 2 && <div className="text-gray-600">{t('mashup.andamentoDobro')}</div>}
              {andamento.fator === 0.5 && <div className="text-gray-600">{t('mashup.andamentoMetade')}</div>}
            </>
          ) : (
            [a, b].filter(m => !m.bpm).map(m => (
              <div key={m.ref} className="text-gray-600">{t('mashup.semTiming', { musica: m.cifra.title })}</div>
            ))
          )}
        </div>
      </div>


      <section className="bevel-out bg-[var(--color-winxp-panel)] p-2">
        <h2 className="mb-1 text-sm font-bold">{t('mashup.pares')}</h2>
        {pares.length === 0 ? (
          <p className="text-xs text-gray-600">{t('mashup.semPares')}</p>
        ) : (
          <table className="bevel-in w-full bg-white text-xs">
            <tbody>
              {pares.map(p => {
                const sa = analise.secoesA[p.a];
                const sb = analise.secoesB[p.b];
                return (
                  <tr key={`${p.a}-${p.b}`} className="border-b border-gray-200 align-top">
                    <td className="px-2 py-1">
                      <div className="font-bold text-[#002fa7]">{rotulo(sa)}</div>
                      <Graus secao={sa} />
                    </td>
                    <td className="px-2 py-1">
                      <div className="font-bold text-[#157a3d]">{rotulo(sb)}</div>
                      <Graus secao={sb} />
                    </td>
                    <td className="whitespace-nowrap px-2 py-1 text-right font-bold">{pct(p.score)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

type Aba = 'tocar' | 'analise';

/**
 * A página do mashup.
 *
 * Duas abas: «Tocar», com a cifra fundida e o player, e «Análise», com as notas e os trechos
 * que se encaixam. O player fica FORA das abas e nunca desmonta: trocar de aba no meio da
 * música não pode cortar o som nem recarregar os vídeos.
 *
 * Layout:
 *   • celular: player preso no topo (vídeos lado a lado), cifra rolando por baixo, avaliação
 *     no fim da cifra, onde a pessoa chega quando acaba de tocar;
 *   • computador: cifra à esquerda, coluna fixa à direita com os vídeos empilhados, o
 *     transporte e a avaliação sempre à mão.
 */
export function MashupPage() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const refA = params.get('a');
  const refB = params.get('b');
  const estadoA = useMusica(refA);
  const estadoB = useMusica(refB);
  const [aba, setAba] = useState<Aba>('tocar');
  const [editando, setEditando] = useState(false);
  const [deslocamento, setDeslocamento] = useState(0);
  const [seguir, setSeguir] = useState(true);

  useSeo({
    title: tSeo('mashup.seoTitle'),
    description: tSeo('mashup.seoDescription'),
    path: '/cifras/mashup',
    noindex: true,
  });

  const definir = (chave: 'a' | 'b', valor: string | null) => {
    const proximo = new URLSearchParams(params);
    if (valor) proximo.set(chave, valor);
    else proximo.delete(chave);
    setParams(proximo, { replace: true });
  };

  const inverter = () => {
    const proximo = new URLSearchParams();
    if (refB) proximo.set('a', refB);
    if (refA) proximo.set('b', refA);
    setParams(proximo, { replace: true });
  };

  const a = estadoA.tipo === 'pronto' ? estadoA.musica : null;
  const b = estadoB.tipo === 'pronto' ? estadoB.musica : null;
  const analise = useMemo(() => {
    if (!a || !b) return null;
    return analisarMashup(
      { titulo: a.cifra.title, secoes: secoesDaCifra(a.cifra.content_html), bpm: a.bpm },
      { titulo: b.cifra.title, secoes: secoesDaCifra(b.cifra.content_html), bpm: b.bpm },
    );
  }, [a, b]);

  const roteiro = analise?.roteiro ?? SEM_ROTEIRO;
  const tempos = useMemo(() => (analise && a && b
    ? cronometrarRoteiro(analise.roteiro, analise.secoesA, analise.secoesB, a, b)
    : []), [analise, a, b]);
  const tocavel = (i: number) => Boolean(tempos[i] && blocoTocavel(roteiro[i], tempos[i]));

  const permitido = useYouTubeJsAllowed();
  const ytA = useYouTubePlayer(a?.videoId ?? null, permitido);
  const ytB = useYouTubePlayer(b?.videoId ?? null, permitido);
  const maestro = useMashupPlayer({
    playerA: ytA.player,
    playerB: ytB.player,
    roteiro,
    tempos,
    ajustePct: analise?.andamento?.ajustePct ?? null,
  });
  // A convidada pode não ter vídeo: aí só a base precisa estar pronta.
  const prontos = (ytA.pronto || !a?.videoId) && (ytB.pronto || !b?.videoId) && (ytA.pronto || ytB.pronto);

  const [resumo, setResumo] = useState<ResumoAvaliacao | null>(null);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    if (!refA || !refB) return;
    let vivo = true;
    lerAvaliacao(refA, refB).then(r => { if (vivo) setResumo(r); });
    return () => { vivo = false; };
  }, [refA, refB]);
  const votar = (voto: AvaliacaoMashup) => {
    if (!refA || !refB) return;
    setEnviando(true);
    avaliarMashup(refA, refB, voto, analise?.nota)
      .then(setResumo)
      .finally(() => setEnviando(false));
  };

  const avisos = [a, b].flatMap(m => {
    if (!m || m.sincronia === 'ok') return [];
    return [t(m.sincronia === 'ausente' ? 'mashup.semSincronia' : 'mashup.timingDeOutra', { musica: m.cifra.title })];
  });

  // O rótulo é o da seção que está SOANDO: no bloco de mesma harmonia, primeiro a da base,
  // depois a da convidada.
  const rotuloAtual = (() => {
    const bloco = maestro.atual >= 0 ? roteiro[maestro.atual] : null;
    if (!bloco || !analise || !a || !b || !maestro.musica) return null;
    const daB = maestro.musica === 'b';
    const secao = daB ? analise.secoesB[bloco.b!] : analise.secoesA[bloco.a!];
    return `${secao.label || t('mashup.semRotulo')} · ${daB ? b.cifra.title : a.cifra.title}`;
  })();

  const mostrarSeletores = !a || !b || editando;
  const avaliar = analise && (
    <AvaliarMashup resumo={resumo} notaMotor={analise.nota} enviando={enviando} aoVotar={votar} />
  );
  const abas: { id: Aba; rotulo: Chave }[] = [
    { id: 'tocar', rotulo: 'mashup.abaTocar' },
    { id: 'analise', rotulo: 'mashup.abaAnalise' },
  ];

  return (
    <div className="pele-toque flex w-full flex-col gap-2 p-2 text-black sm:p-4 pele:gap-3 pele:p-0">
      <div className="bevel-out flex flex-wrap items-center gap-x-2 gap-y-1 bg-[var(--color-winxp-panel)] px-2 py-1.5">
        <Blend size={15} />
        <h1 className="text-sm font-bold">{t('mashup.titulo')}</h1>
        {a && b && (
          <span className="min-w-0 truncate text-sm">
            <strong className="text-[#002fa7]">{a.cifra.title}</strong>
            <span className="text-gray-500"> × </span>
            <strong className="text-[#157a3d]">{b.cifra.title}</strong>
            {analise && <span className="ml-2 text-xs font-bold text-gray-700">{Math.round(analise.nota * 100)}%</span>}
          </span>
        )}
        <Link to="/cifras/mashup/todos" className={`${BOTAO} ml-auto text-black no-underline pele:ml-0 pele:flex-1 pele:justify-center`}>
          <List size={12} /> {t('mashup.verTodos')}
        </Link>
        {a && b && (
          <button onClick={() => setEditando(v => !v)} className={`${BOTAO} pele:flex-1 pele:justify-center`} aria-expanded={editando}>
            <Settings2 size={12} /> {t('mashup.trocarMusicas')}
          </button>
        )}
      </div>

      {mostrarSeletores && (
        <>
          <p className="px-1 text-[11px] leading-snug text-gray-600 pele:text-[13px] pele:text-[var(--vs)]">{t('mashup.explicacao')}</p>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <SeletorDeMusica rotulo={t('mashup.musicaA')} estado={estadoA} aoEscolher={v => definir('a', v)} aoLimpar={() => definir('a', null)} />
            <button onClick={inverter} className={`${BOTAO} self-center`} title={t('mashup.inverter')} aria-label={t('mashup.inverter')}>
              <ArrowLeftRight size={14} />
            </button>
            <SeletorDeMusica rotulo={t('mashup.musicaB')} estado={estadoB} aoEscolher={v => definir('b', v)} aoLimpar={() => definir('b', null)} />
          </div>
        </>
      )}

      {a && b ? (
        analise ? (
          <>
            <div role="tablist" className="flex gap-1 border-b border-gray-400 px-1 pele:rounded-[14px] pele:border-0 pele:bg-[var(--vp)] pele:p-1">
              {abas.map(x => (
                <button
                  key={x.id}
                  role="tab"
                  aria-selected={aba === x.id}
                  onClick={() => setAba(x.id)}
                  className={`-mb-px cursor-pointer border border-gray-400 px-4 py-1.5 text-xs font-bold pele:mb-0 pele:flex-1 pele:rounded-[10px] pele:border-0 ${aba === x.id ? 'border-b-white bg-white pele:bg-[var(--vm)] pele:text-[var(--vn)]' : 'bg-[var(--color-winxp-panel)] hover:bg-white pele:bg-transparent pele:text-[var(--vs)]'}`}
                >
                  {t(x.rotulo)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-[minmax(0,1fr)_340px]">
              {/* O player vem primeiro no DOM para ficar no topo do celular; no computador o
                  grid o manda para a coluna da direita. É o mesmo nó nos dois layouts. */}
              <aside className={`${permitido ? 'sticky' : 'lg:sticky'} top-0 z-10 flex flex-col gap-2 shadow-md pele:rounded-[12px] lg:col-start-2 lg:row-start-1 lg:top-2 lg:shadow-none`}>
                <PlayerDoMashup
                  nomeA={a.cifra.title}
                  nomeB={b.cifra.title}
                  temVideoA={Boolean(a.videoId)}
                  temVideoB={Boolean(b.videoId)}
                  wrapA={ytA.ref}
                  wrapB={ytB.ref}
                  permitido={permitido}
                  prontos={prontos}
                  musicaAtual={maestro.musica}
                  rotuloAtual={rotuloAtual}
                  tocando={maestro.tocando}
                  podeTocar={maestro.temPassos}
                  velocidadeB={maestro.velocidadeB}
                  seguir={seguir}
                  avisos={avisos}
                  aoTocar={maestro.continuar}
                  aoPausar={maestro.pausar}
                  aoAnterior={maestro.anterior}
                  aoProximo={maestro.proximo}
                  aoSeguir={setSeguir}
                />
                <div className="hidden lg:block">{avaliar}</div>
              </aside>

              <main className="flex min-w-0 flex-col gap-2 lg:col-start-1 lg:row-start-1">
                {aba === 'tocar' ? (
                  <CifraFundida
                    analise={analise}
                    nomeA={a.cifra.title}
                    nomeB={b.cifra.title}
                    deslocamento={deslocamento}
                    aoDeslocar={passo => setDeslocamento(d => Math.max(-11, Math.min(11, d + passo)))}
                    tempos={tempos}
                    tocavel={tocavel}
                    atual={maestro.atual}
                    posicao={maestro.posicao}
                    musicaAtual={maestro.musica}
                    frasesA={a.frases}
                    frasesB={b.frases}
                    seguir={seguir}
                    aoTocar={maestro.tocarBloco}
                  />
                ) : (
                  <Resultado analise={analise} a={a} b={b} />
                )}
                <div className="lg:hidden">{avaliar}</div>
              </main>
            </div>
          </>
        ) : (
          <p className="px-1 text-sm">{t('mashup.semAnalise')}</p>
        )
      ) : estadoA.tipo === 'carregando' || estadoB.tipo === 'carregando' ? (
        <p className="px-1 text-sm text-gray-600 pele:text-[var(--vs)]">{t('mashup.carregando')}</p>
      ) : (
        <>
          <p className="px-1 text-sm text-gray-600 pele:text-[var(--vs)]">{t('mashup.escolhaDuas')}</p>
          <SugestoesDeMashup refA={refA} refB={refB} tituloDaEscolhida={(a ?? b)?.cifra.title} />
        </>
      )}
    </div>
  );
}
