/**
 * O que escolher quando falta música: a busca diz "procure", isto diz "experimente".
 *
 * Vem dos mashups da comunidade (o que as pessoas montaram e avaliaram, mais os conhecidos
 * da internet), nunca do cálculo: a harmonia pode casar onde a letra não casa.
 *
 * • Uma música escolhida: os pares em que ela já entrou. Ela fica no lado em que a pessoa a
 *   pôs, e a outra música do par entra no lado vazio.
 * • Nenhuma: os pares mais votados.
 *
 * Sem nada para mostrar, some: a busca continua servindo.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Sparkles } from 'lucide-react';
import { useT } from '../../../i18n';
import { isAbortError } from '../../../services/api';
import { listarPopulares, type ParPopular } from '../../../services/mashupPopulares';
import { CartaoDePar } from './CartaoDePar';

const QUANTAS = 12;

function linkDoMashup(a: string, b: string): string {
  return `/cifras/mashup?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`;
}

export function SugestoesDeMashup({ refA, refB, tituloDaEscolhida }: {
  refA: string | null;
  refB: string | null;
  /** O título da música já escolhida, para o cabeçalho. */
  tituloDaEscolhida?: string;
}) {
  const t = useT();
  const escolhida = refA ?? refB;
  const lado: 'a' | 'b' = refA ? 'a' : 'b';
  const [pares, setPares] = useState<ParPopular[]>([]);

  useEffect(() => {
    const controle = new AbortController();
    listarPopulares({ limit: QUANTAS, ...(escolhida && { musica: escolhida }) }, controle.signal)
      .then(pagina => setPares(pagina?.pares ?? []))
      .catch(e => { if (!isAbortError(e)) setPares([]); });
    return () => controle.abort();
  }, [escolhida]);

  if (pares.length === 0) return null;

  return (
    <section className="bevel-out flex flex-col bg-white">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-gray-300 bg-[#f3eefb] px-2 py-1.5">
        <Sparkles size={13} className="text-[#6b21a8]" aria-hidden />
        <h2 className="text-xs font-bold">
          {escolhida ? t('mashup.jaMontaramCom', { titulo: tituloDaEscolhida ?? t('mashup.estaMusica') }) : t('mashup.maisVotados')}
        </h2>
        <Link to="/cifras/mashup/todos" className="ml-auto inline-flex items-center gap-1 text-xs text-[#002fa7]">
          <List size={12} /> {t('mashup.verTodos')}
        </Link>
      </header>
      <ul className="m-0 list-none p-0">
        {pares.map(par => {
          const outra = par.a.cifra === escolhida ? par.b.cifra : par.a.cifra;
          const para = escolhida ? (lado === 'a' ? linkDoMashup(escolhida, outra) : linkDoMashup(outra, escolhida)) : undefined;
          return <CartaoDePar key={`${par.a.cifra}|${par.b.cifra}`} par={par} para={para} />;
        })}
      </ul>
    </section>
  );
}
