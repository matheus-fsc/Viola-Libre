/**
 * O que escolher quando falta música: a busca diz "procure", isto diz "experimente".
 *
 * • Uma música escolhida: as que mais combinam com ela, do índice de mashups. A escolhida
 *   fica no lado em que a pessoa a pôs, e a sugestão entra no outro.
 * • Nenhuma: os melhores pares do acervo inteiro.
 *
 * Sem índice (ainda não gerado, ou a API fora), não mostra nada: a busca continua servindo.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Sparkles } from 'lucide-react';
import { useT } from '../../../i18n';
import { carregarIndiceEmCache, type IndiceAberto } from '../../../services/mashupIndice';
import { LinhaDoPar } from './ParesDoIndice';

const QUANTAS = 12;

function linkDoMashup(a: string, b: string): string {
  return `/cifras/mashup?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`;
}

export function SugestoesDeMashup({ refA, refB }: { refA: string | null; refB: string | null }) {
  const t = useT();
  const [indice, setIndice] = useState<IndiceAberto | null>(null);

  useEffect(() => {
    let vivo = true;
    carregarIndiceEmCache().then(i => { if (vivo) setIndice(i); });
    return () => { vivo = false; };
  }, []);

  const escolhida = refA ?? refB;
  const lado: 'a' | 'b' = refA ? 'a' : 'b';
  const familiaDe = useMemo(() => new Map(indice?.familias.map(f => [f.id, f]) ?? []), [indice]);

  const pares = useMemo(() => {
    if (!indice) return [];
    if (!escolhida) return indice.pares.slice(0, QUANTAS);
    return indice.pares.filter(p => p.base.cifra === escolhida || p.convidada.cifra === escolhida).slice(0, QUANTAS);
  }, [indice, escolhida]);

  if (!indice) return null;

  const tituloDaEscolhida = escolhida
    ? indice.pares.flatMap(p => [p.base, p.convidada]).find(m => m.cifra === escolhida)?.titulo
    : undefined;

  return (
    <section className="bevel-out flex flex-col bg-white">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-gray-300 bg-[#f3eefb] px-2 py-1.5">
        <Sparkles size={13} className="text-[#6b21a8]" aria-hidden />
        <h2 className="text-xs font-bold">
          {escolhida
            ? t('mashup.combinamCom', { titulo: tituloDaEscolhida ?? t('mashup.estaMusica') })
            : t('mashup.melhoresDoAcervo')}
        </h2>
        <Link to="/cifras/mashup/todos" className="ml-auto inline-flex items-center gap-1 text-xs text-[#002fa7]">
          <List size={12} /> {t('mashup.verTodos')}
        </Link>
      </header>
      {pares.length === 0 ? (
        <p className="p-2 text-xs text-gray-600">{t('mashup.semParceiros')}</p>
      ) : (
        <ul className="m-0 list-none p-0">
          {pares.map(par => {
            const outra = par.base.cifra === escolhida ? par.convidada.cifra : par.base.cifra;
            const para = escolhida
              ? (lado === 'a' ? linkDoMashup(escolhida, outra) : linkDoMashup(outra, escolhida))
              : undefined;
            return (
              <LinhaDoPar
                key={`${par.base.cifra}|${par.convidada.cifra}`}
                par={par}
                familia={familiaDe.get(par.familia)}
                para={para}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
