/**
 * Os mashups da comunidade: o que as pessoas montaram e avaliaram, mais os conhecidos.
 *
 * A lista não é calculada pela máquina. O motor sabe quando duas harmonias casam, mas não
 * sabe se as letras cabem juntas (um rap ao lado de um louvor casa na harmonia e não casa em
 * mais nada). Aqui só entra par que alguém montou e avaliou, ou que alguém já publicou na
 * internet. Quem quer descobrir um par novo vai para a página de comparar.
 *
 * Três ordens, todas da API: mais votados, mais bem avaliados e avaliados por último. A
 * busca filtra o que já chegou, pelos dois lados (título ou artista da base ou da convidada).
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Blend, Search } from 'lucide-react';
import { tSeo, useIdioma, useT } from '../../i18n';
import { isAbortError } from '../../services/api';
import { listarPopulares, type OrdemDosPopulares, type ParPopular } from '../../services/mashupPopulares';
import { useSeo } from '../../hooks/useSeo';
import { CartaoDePar } from './mashup/CartaoDePar';

const BOTAO = 'bevel-out flex min-h-8 cursor-pointer items-center gap-1 bg-[var(--color-winxp-panel)] px-2 text-xs hover:bg-white';
/** Quantos pares pedir por vez: o máximo da rota, para a busca ter onde procurar. */
const PAGINA = 200;

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

interface Lista {
  pares: ParPopular[];
  total: number;
}

export function MashupsPage() {
  const t = useT();
  const idioma = useIdioma();
  const [ordem, setOrdem] = useState<OrdemDosPopulares>('votos');
  // O resultado lembra a ordem que o pediu: trocando de aba, a lista vira undefined
  // (carregando) até chegar a da ordem nova. null: nem a API nem o arquivo responderam.
  const [resultado, setResultado] = useState<{ ordem: OrdemDosPopulares; lista: Lista | null } | null>(null);
  const lista = resultado?.ordem === ordem ? resultado.lista : undefined;
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [busca, setBusca] = useState('');

  useSeo({ title: tSeo('mashups.seoTitle'), description: tSeo('mashups.seoDescription'), path: '/cifras/mashup/todos', noindex: true });

  useEffect(() => {
    const controle = new AbortController();
    listarPopulares({ ordem, limit: PAGINA }, controle.signal)
      .then(pagina => setResultado({ ordem, lista: pagina && { pares: pagina.pares, total: pagina.total } }))
      .catch(e => { if (!isAbortError(e)) setResultado({ ordem, lista: null }); });
    return () => controle.abort();
  }, [ordem]);

  const carregarMais = () => {
    if (!lista) return;
    setCarregandoMais(true);
    listarPopulares({ ordem, limit: PAGINA, offset: lista.pares.length })
      .then(pagina => { if (pagina) setResultado({ ordem, lista: { pares: [...lista.pares, ...pagina.pares], total: pagina.total } }); })
      .finally(() => setCarregandoMais(false));
  };

  const visiveis = useMemo(() => {
    if (!lista) return [];
    const termo = normalizar(busca.trim());
    if (!termo) return lista.pares;
    return lista.pares.filter(p => normalizar(`${p.a.titulo} ${p.a.artista} ${p.b.titulo} ${p.b.artista}`).includes(termo));
  }, [lista, busca]);

  const abas: { id: OrdemDosPopulares; rotulo: string }[] = [
    { id: 'votos', rotulo: t('mashups.maisVotados') },
    { id: 'media', rotulo: t('mashups.melhorAvaliados') },
    { id: 'recentes', rotulo: t('mashups.recentes') },
  ];

  return (
    <div className="pele-toque flex w-full flex-col gap-2 p-2 text-black sm:p-4 pele:gap-3 pele:p-0">
      <div className="bevel-out flex flex-wrap items-center gap-x-2 gap-y-1 bg-[var(--color-winxp-panel)] px-2 py-1.5">
        <Blend size={15} />
        <h1 className="text-sm font-bold pele:text-lg">{t('mashups.titulo')}</h1>
        {lista && lista.total > 1 && <span className="text-xs text-gray-700">{t('mashups.resumo', { pares: lista.total.toLocaleString(idioma) })}</span>}
        <Link to="/cifras/mashup" className={`${BOTAO} ml-auto text-black no-underline pele:w-full pele:justify-center pele:bg-[var(--pele-acento)] pele:font-bold pele:text-white`}>
          <Blend size={12} /> {t('mashups.montarUm')}
        </Link>
      </div>

      <p className="px-1 text-[11px] leading-snug text-gray-600 pele:text-[13px] pele:text-[var(--vs)]">{t('mashups.explicacao')}</p>

      <label className="bevel-in flex min-h-8 items-center gap-1.5 bg-white px-2">
        <Search size={13} className="text-gray-500" aria-hidden />
        <input
          type="search"
          value={busca}
          onChange={e => setBusca(e.target.value)}
          placeholder={t('mashups.buscar')}
          aria-label={t('mashups.buscar')}
          className="min-w-0 flex-1 border-0 bg-transparent py-1 text-sm outline-none"
        />
      </label>

      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-gray-400 px-1 pele:rounded-[14px] pele:border-0 pele:bg-[var(--vp)] pele:p-1">
        {abas.map(aba => (
          <button
            key={aba.id}
            role="tab"
            aria-selected={ordem === aba.id}
            onClick={() => setOrdem(aba.id)}
            className={`-mb-px shrink-0 cursor-pointer border border-gray-400 px-3 py-1 text-xs pele:mb-0 pele:flex-1 pele:rounded-[10px] pele:border-0 pele:px-1 ${ordem === aba.id ? 'border-b-white bg-white font-bold pele:bg-[var(--vm)] pele:text-[var(--vn)]' : 'bg-[var(--color-winxp-panel)] hover:bg-white pele:bg-transparent pele:text-[var(--vs)]'}`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      {lista === undefined && <p className="px-1 text-sm pele:text-[var(--vs)]">{t('mashups.carregando')}</p>}
      {(lista === null || (lista && lista.pares.length === 0)) && (
        <div className="bevel-in flex flex-col items-start gap-2 bg-white p-3 text-sm">
          <p>{t('mashups.vazio')}</p>
          <Link to="/cifras/mashup" className={`${BOTAO} text-black no-underline`}><Blend size={12} /> {t('mashups.montarUm')}</Link>
        </div>
      )}
      {lista && lista.pares.length > 0 && visiveis.length === 0 && <p className="bevel-in bg-white p-3 text-sm">{t('mashups.nenhum')}</p>}

      {visiveis.length > 0 && (
        <ul className="bevel-out m-0 grid list-none gap-0 overflow-hidden bg-white p-0 lg:grid-cols-2 lg:gap-x-2">
          {visiveis.map(par => <CartaoDePar key={`${par.a.cifra}|${par.b.cifra}`} par={par} />)}
        </ul>
      )}

      {lista && lista.pares.length < lista.total && (
        <button className={`${BOTAO} self-center`} onClick={carregarMais} disabled={carregandoMais}>
          {carregandoMais ? t('mashups.carregando') : t('mashups.mostrarMais')}
        </button>
      )}
    </div>
  );
}
