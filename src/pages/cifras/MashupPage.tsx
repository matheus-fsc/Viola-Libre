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
import { ArrowLeftRight, Blend, ExternalLink, Search, X } from 'lucide-react';
import { tSeo, useT } from '../../i18n';
import { nomeDoTom } from '../../i18n/musica';
import { getCifra, isAbortError, searchSongsGlobal } from '../../services/api';
import type { CifraDetail, GlobalSearchResult } from '../../services/api';
import { fetchBestTiming } from '../../services/timingApi';
import { secoesDaCifra } from '../../services/cifraSecoes';
import { prettifySlug } from '../../services/cifraFavorites';
import { analisarMashup, LIMIAR_EMENDAR } from '../../engine/mashup';
import type { AnaliseMashup, BlocoDoRoteiro, SecaoEmGraus } from '../../engine/mashup';
import { useSeo } from '../../hooks/useSeo';

/** "artista/musica[/versao]" → as duas partes que a API pede. */
function lerReferencia(valor: string | null): { artista: string; musica: string } | null {
  if (!valor) return null;
  const [artista, ...resto] = valor.split('/').filter(Boolean);
  return artista && resto.length ? { artista, musica: resto.join('/') } : null;
}

interface MusicaCarregada {
  ref: string;
  cifra: CifraDetail;
  bpm: number | null;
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
 * fora da conta, e a página diz isso em vez de inventar um BPM.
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
      fetchBestTiming(ref.musica).catch(() => null),
    ])
      .then(([cifra, timing]) => {
        if (vivo) setEstado({ tipo: 'pronto', musica: { ref: valor!, cifra, bpm: timing?.bpm ?? cifra.bpm ?? null } });
      })
      .catch(() => { if (vivo) setEstado({ tipo: 'erro' }); });
    return () => { vivo = false; };
  }, [valor]);
  return estado;
}

const BOTAO = 'bevel-out flex cursor-pointer items-center gap-1 bg-[var(--color-winxp-panel)] px-2 py-0.5 text-xs font-bold text-black hover:bg-white active:border-b-white active:border-l-gray-500 active:border-r-white active:border-t-gray-500';

/** Cores dos blocos: a base em azul, a convidada em verde, as duas juntas em roxo. */
const COR_DO_BLOCO: Record<BlocoDoRoteiro['modo'], { borda: string; fundo: string; texto: string }> = {
  a: { borda: '#002fa7', fundo: '#dce6f7', texto: '#002fa7' },
  b: { borda: '#157a3d', fundo: '#dcefe2', texto: '#157a3d' },
  sobrepor: { borda: '#6b21a8', fundo: '#ece0f5', texto: '#6b21a8' },
};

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
  const termo = q.trim();

  useEffect(() => {
    if (termo.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      searchSongsGlobal(termo, ctrl.signal)
        .then(rs => { setItens((rs ?? []).slice(0, 8)); setBuscou(true); })
        .catch(err => {
          if (isAbortError(err)) return;
          setItens([]);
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
                <li className="px-2 py-1 text-gray-500">{t('mashup.semResultado')}</li>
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
  const nomeA = a.cifra.title;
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
        <h2 className="text-sm font-bold">{t('mashup.roteiro')}</h2>
        <p className="mb-2 text-[11px] text-gray-600">{t('mashup.roteiroDica')}</p>
        <ol className="flex flex-col gap-1">
          {analise.roteiro.map((bloco, i) => {
            const cor = COR_DO_BLOCO[bloco.modo];
            const secaoA = bloco.a !== undefined ? analise.secoesA[bloco.a] : null;
            const secaoB = bloco.b !== undefined ? analise.secoesB[bloco.b] : null;
            const modo = bloco.modo === 'a' ? 'mashup.blocoA' : bloco.modo === 'b' ? 'mashup.blocoB' : 'mashup.blocoSobrepor';
            return (
              <li
                key={i}
                className="border-l-4 px-2 py-1 text-xs"
                style={{ borderColor: cor.borda, background: cor.fundo }}
              >
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-bold" style={{ color: cor.texto }}>{t(modo)}</span>
                  {secaoA && <span><strong>{nomeA}</strong> · {rotulo(secaoA)}</span>}
                  {secaoA && secaoB && <span className="text-gray-500">+</span>}
                  {secaoB && <span><strong>{nomeB}</strong> · {rotulo(secaoB)}</span>}
                  {bloco.score !== undefined && (
                    <span className="ml-auto text-gray-500">{t('mashup.pct', { pct: pct(bloco.score) })}</span>
                  )}
                </div>
                {bloco.modo === 'sobrepor' && secaoB && (
                  <div className="text-gray-700">{t('mashup.sobreporDica', { a: nomeA, b: nomeB })}</div>
                )}
                <div className="font-mono font-bold text-black">{bloco.acordes.join('  ')}</div>
              </li>
            );
          })}
        </ol>
      </section>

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

export function MashupPage() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const refA = params.get('a');
  const refB = params.get('b');
  const estadoA = useMusica(refA);
  const estadoB = useMusica(refB);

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

  return (
    <div className="flex w-full flex-col gap-2 overflow-auto p-2 text-black sm:p-4">
      <div className="bevel-out flex items-center gap-2 bg-[var(--color-winxp-panel)] px-2 py-1.5">
        <Blend size={15} />
        <h1 className="text-sm font-bold">{t('mashup.titulo')}</h1>
      </div>
      <p className="px-1 text-[11px] leading-snug text-gray-600">{t('mashup.explicacao')}</p>

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <SeletorDeMusica rotulo={t('mashup.musicaA')} estado={estadoA} aoEscolher={v => definir('a', v)} aoLimpar={() => definir('a', null)} />
        <button onClick={inverter} className={`${BOTAO} self-center`} title={t('mashup.inverter')} aria-label={t('mashup.inverter')}>
          <ArrowLeftRight size={14} />
        </button>
        <SeletorDeMusica rotulo={t('mashup.musicaB')} estado={estadoB} aoEscolher={v => definir('b', v)} aoLimpar={() => definir('b', null)} />
      </div>

      {a && b ? (
        analise ? <Resultado analise={analise} a={a} b={b} /> : <p className="px-1 text-sm">{t('mashup.semAnalise')}</p>
      ) : estadoA.tipo === 'carregando' || estadoB.tipo === 'carregando' ? (
        <p className="px-1 text-sm text-gray-600">{t('mashup.carregando')}</p>
      ) : (
        <p className="px-1 text-sm text-gray-600">{t('mashup.escolhaDuas')}</p>
      )}
    </div>
  );
}
