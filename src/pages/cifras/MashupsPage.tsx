/**
 * Todos os mashups do acervo, para navegar sem saber o que procurar.
 *
 * Duas leituras do mesmo índice. "Por família" junta os pares pela passagem rara que eles
 * dividem (I → II → IV junta Sujeito de Sorte, Palpite e Duvião): é como um músico pensa,
 * "o que mais anda por aqui?". "Ranking" é a lista corrida, do melhor par para o pior.
 *
 * Cada par leva direto ao player do mashup. A busca filtra pelos dois lados (título ou
 * artista da base ou da convidada), então "belchior" mostra todo par em que ele entra.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Blend, ChevronDown, ChevronUp, Play, Search, Users } from 'lucide-react';
import { tSeo, useIdioma, useT } from '../../i18n';
import { isAbortError } from '../../services/api';
import { carregarIndice, type FamiliaDoIndice, type IndiceAberto, type ParDoIndice } from '../../services/mashupIndice';
import { useSeo } from '../../hooks/useSeo';
import { COR_DA_MUSICA } from './mashup/cores';

type Visao = 'familias' | 'ranking';

const BOTAO = 'bevel-out flex min-h-8 cursor-pointer items-center gap-1 bg-[var(--color-winxp-panel)] px-2 text-xs hover:bg-white';
const NOTAS_MINIMAS = [0, 0.7, 0.8] as const;
/** Pares por página no ranking, e pares mostrados de cada família antes de abrir. */
const PAGINA = 50;
const PREVIA_DA_FAMILIA = 3;
/** A partir de quanto de diferença de andamento vale avisar. */
const AVISO_DE_ANDAMENTO = 8;

function linkDoPar(par: ParDoIndice): string {
  return `/cifras/mashup?a=${encodeURIComponent(par.base.cifra)}&b=${encodeURIComponent(par.convidada.cifra)}`;
}

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

function corDaNota(nota: number): string {
  if (nota >= 0.8) return '#157a3d';
  if (nota >= 0.7) return '#5a7a00';
  return '#8a5a00';
}

/** A passagem em graus: "I → II → IV", com os trechos desconectados separados por um ponto. */
function Passagem({ trechos, pequena = false }: { trechos: string[][]; pequena?: boolean }) {
  const t = useT();
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 font-mono ${pequena ? 'text-[11px]' : 'text-sm'}`} title={t('mashups.passagem')}>
      {trechos.map((trecho, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <span className="text-gray-400">·</span>}
          {trecho.map((grau, j) => (
            <span key={j} className="inline-flex items-center gap-1">
              {j > 0 && <span className="text-gray-400" aria-hidden>→</span>}
              <strong className="text-[#6b21a8]">{grau}</strong>
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

function LinhaDoPar({ par, familia }: { par: ParDoIndice; familia?: FamiliaDoIndice }) {
  const t = useT();
  const pct = Math.round(par.nota * 100);
  return (
    <li>
      <Link
        to={linkDoPar(par)}
        className="group flex items-center gap-2 border-b border-gray-200 px-2 py-1.5 text-black no-underline hover:bg-[#eef3ff]"
        aria-label={t('mashups.ouvir', { a: par.base.titulo, b: par.convidada.titulo })}
      >
        <span className="w-10 shrink-0 text-right text-sm font-bold tabular-nums" style={{ color: corDaNota(par.nota) }}>{pct}%</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm leading-snug">
            <span className="min-w-0">
              <strong style={{ color: COR_DA_MUSICA.a }}>{par.base.titulo}</strong>
              <span className="text-xs text-gray-600"> {par.base.artista}</span>
            </span>
            <span className="text-xs text-gray-500">{t('mashups.com')}</span>
            <span className="min-w-0">
              <strong style={{ color: COR_DA_MUSICA.b }}>{par.convidada.titulo}</strong>
              <span className="text-xs text-gray-600"> {par.convidada.artista}</span>
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-600">
            {familia && <Passagem trechos={familia.trechos} pequena />}
            {par.votos && par.votos.votos > 0 && (
              <span className="inline-flex items-center gap-1"><Users size={11} /> {t('mashups.votos', { casa: par.votos.casa, votos: par.votos.votos })}</span>
            )}
            {par.ajuste !== null && Math.abs(par.ajuste) >= AVISO_DE_ANDAMENTO && (
              <span className="text-[#8a5a00]">{t('mashups.andamentoDiferente', { pct: Math.round(Math.abs(par.ajuste)) })}</span>
            )}
          </span>
        </span>
        <Play size={15} className="shrink-0 text-gray-400 group-hover:text-[#002fa7]" aria-hidden />
      </Link>
    </li>
  );
}

function CartaoDaFamilia({ familia, pares }: { familia: FamiliaDoIndice; pares: ParDoIndice[] }) {
  const t = useT();
  const [aberta, setAberta] = useState(false);
  const visiveis = aberta ? pares : pares.slice(0, PREVIA_DA_FAMILIA);
  // Conta só o que está na tela: com a busca ativa, a família mostra uma parte dos pares.
  const musicas = new Set(pares.flatMap(p => [p.base.cifra, p.convidada.cifra])).size;
  return (
    <section className="bevel-out flex flex-col bg-white">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-300 bg-[#f3eefb] px-2 py-1.5">
        <Passagem trechos={familia.trechos} />
        <span className="text-xs text-gray-600">{t('mashups.paresDaFamilia', { pares: pares.length, musicas })}</span>
      </header>
      <ul className="m-0 list-none p-0">
        {visiveis.map(par => <LinhaDoPar key={`${par.base.cifra}|${par.convidada.cifra}`} par={par} />)}
      </ul>
      {pares.length > PREVIA_DA_FAMILIA && (
        <button className="flex min-h-8 cursor-pointer items-center justify-center gap-1 bg-transparent text-xs text-[#002fa7] hover:bg-[#eef3ff]" onClick={() => setAberta(v => !v)} aria-expanded={aberta}>
          {aberta ? <><ChevronUp size={13} /> {t('mashups.verMenos')}</> : <><ChevronDown size={13} /> {t('mashups.verTodosDaFamilia', { n: pares.length })}</>}
        </button>
      )}
    </section>
  );
}

export function MashupsPage() {
  const t = useT();
  const idioma = useIdioma();
  const [indice, setIndice] = useState<IndiceAberto | null | undefined>(undefined);
  const [visao, setVisao] = useState<Visao>('familias');
  const [busca, setBusca] = useState('');
  const [notaMinima, setNotaMinima] = useState<number>(0);
  const [limite, setLimite] = useState(PAGINA);

  useSeo({ title: tSeo('mashups.seoTitle'), description: tSeo('mashups.seoDescription'), path: '/cifras/mashup/todos', noindex: true });

  useEffect(() => {
    const controle = new AbortController();
    carregarIndice(controle.signal)
      .then(setIndice)
      .catch(e => { if (!isAbortError(e)) setIndice(null); });
    return () => controle.abort();
  }, []);

  const filtrados = useMemo(() => {
    if (!indice) return [];
    const termo = normalizar(busca.trim());
    return indice.pares.filter(p => p.nota >= notaMinima && (!termo
      || normalizar(`${p.base.titulo} ${p.base.artista} ${p.convidada.titulo} ${p.convidada.artista}`).includes(termo)));
  }, [indice, busca, notaMinima]);

  const familias = useMemo(() => {
    if (!indice) return [];
    const porId = new Map<number, ParDoIndice[]>();
    for (const par of filtrados) {
      const lista = porId.get(par.familia) ?? [];
      lista.push(par);
      porId.set(par.familia, lista);
    }
    return indice.familias.filter(f => porId.has(f.id)).map(f => ({ familia: f, pares: porId.get(f.id)! }));
  }, [indice, filtrados]);

  const familiaDe = useMemo(() => new Map(indice?.familias.map(f => [f.id, f]) ?? []), [indice]);

  const abas: { id: Visao; rotulo: string }[] = [
    { id: 'familias', rotulo: t('mashups.porFamilia') },
    { id: 'ranking', rotulo: t('mashups.ranking') },
  ];

  return (
    <div className="flex w-full flex-col gap-2 p-2 text-black sm:p-4">
      <div className="bevel-out flex flex-wrap items-center gap-x-2 gap-y-1 bg-[var(--color-winxp-panel)] px-2 py-1.5">
        <Blend size={15} />
        <h1 className="text-sm font-bold">{t('mashups.titulo')}</h1>
        {indice && (
          <span className="text-xs text-gray-700">
            {t('mashups.resumo', { pares: indice.pares.length.toLocaleString(idioma), familias: indice.familias.length.toLocaleString(idioma) })}
          </span>
        )}
        <Link to="/cifras/mashup" className={`${BOTAO} ml-auto text-black no-underline`}>
          <Blend size={12} /> {t('mashups.compararDuas')}
        </Link>
      </div>

      <p className="px-1 text-[11px] leading-snug text-gray-600">{t('mashups.explicacao')}</p>

      {indice === undefined && <p className="px-1 text-sm">{t('mashups.carregando')}</p>}
      {indice === null && <p className="bevel-in bg-white p-3 text-sm">{t('mashups.semIndice')}</p>}

      {indice && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="bevel-in flex min-h-8 flex-1 items-center gap-1.5 bg-white px-2">
              <Search size={13} className="text-gray-500" aria-hidden />
              <input
                type="search"
                value={busca}
                onChange={e => { setBusca(e.target.value); setLimite(PAGINA); }}
                placeholder={t('mashups.buscar')}
                aria-label={t('mashups.buscar')}
                className="min-w-0 flex-1 border-0 bg-transparent py-1 text-sm outline-none"
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              {t('mashups.notaMinima')}
              <select
                value={notaMinima}
                onChange={e => { setNotaMinima(Number(e.target.value)); setLimite(PAGINA); }}
                className="bevel-in min-h-8 bg-white px-1 text-xs"
              >
                {NOTAS_MINIMAS.map(n => <option key={n} value={n}>{n === 0 ? t('mashups.qualquerNota') : `${Math.round(n * 100)}%`}</option>)}
              </select>
            </label>
          </div>

          <div role="tablist" className="flex gap-1 border-b border-gray-400 px-1">
            {abas.map(aba => (
              <button
                key={aba.id}
                role="tab"
                aria-selected={visao === aba.id}
                onClick={() => setVisao(aba.id)}
                className={`-mb-px cursor-pointer border border-gray-400 px-3 py-1 text-xs ${visao === aba.id ? 'border-b-white bg-white font-bold' : 'bg-[var(--color-winxp-panel)] hover:bg-white'}`}
              >
                {aba.rotulo}
              </button>
            ))}
          </div>

          {filtrados.length === 0 && <p className="bevel-in bg-white p-3 text-sm">{t('mashups.nenhum')}</p>}

          {visao === 'familias' && (
            <div className="grid gap-2 lg:grid-cols-2">
              {familias.slice(0, limite).map(({ familia, pares }) => <CartaoDaFamilia key={familia.id} familia={familia} pares={pares} />)}
            </div>
          )}

          {visao === 'ranking' && filtrados.length > 0 && (
            <ul className="bevel-out m-0 list-none bg-white p-0">
              {filtrados.slice(0, limite).map(par => (
                <LinhaDoPar key={`${par.base.cifra}|${par.convidada.cifra}`} par={par} familia={familiaDe.get(par.familia)} />
              ))}
            </ul>
          )}

          {(visao === 'familias' ? familias.length : filtrados.length) > limite && (
            <button className={`${BOTAO} self-center`} onClick={() => setLimite(l => l + PAGINA)}>{t('mashups.mostrarMais')}</button>
          )}

          <p className="px-1 text-[11px] text-gray-500">
            {t('mashups.geradoEm', { data: new Date(indice.geradoEm).toLocaleDateString(idioma) })}
          </p>
        </>
      )}
    </div>
  );
}
