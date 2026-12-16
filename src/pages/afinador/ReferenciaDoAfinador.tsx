/*
 * O Lá de referência e o desvio de cada corda. O desvio serve a quem quer uma corda fora do
 * temperamento de propósito: o afinador passa a chamar de "afinada" a altura que a pessoa escolheu.
 */
import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { DESVIO_MAX, LA_MAX, LA_MIN, LA_PADRAO } from '../../engine/alvosDoAfinador';
import { useIdioma, useT } from '../../i18n';

const BOTAO = 'bevel-out flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center border border-gray-400 bg-[#ece9d8] px-2 text-sm font-bold hover:bg-white disabled:cursor-default disabled:opacity-40';

function Ajuste({ rotulo, valor, texto, min, max, onChange }: {
  rotulo: string; valor: number; texto: string; min: number; max: number; onChange(v: number): void;
}) {
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={BOTAO} disabled={valor <= min} onClick={() => onChange(valor - 1)} aria-label={t('afinador.diminuir', { nome: rotulo })}><Minus size={18} aria-hidden /></button>
      <input type="range" min={min} max={max} step={1} value={valor} onChange={e => onChange(Number(e.target.value))}
        aria-label={rotulo} aria-valuetext={texto} className="h-11 min-w-0 flex-1 cursor-pointer accent-[#316ac5]" />
      <button type="button" className={BOTAO} disabled={valor >= max} onClick={() => onChange(valor + 1)} aria-label={t('afinador.aumentar', { nome: rotulo })}><Plus size={18} aria-hidden /></button>
    </div>
  );
}

export function ReferenciaDoAfinador({ la, desvios, cordas, onLa, onDesvio, onRestaurar }: {
  la: number;
  desvios: readonly number[];
  cordas: { rotulo: string; hertz: number }[];
  onLa(la: number): void;
  onDesvio(corda: number, cents: number): void;
  onRestaurar(): void;
}) {
  const t = useT();
  const locale = useIdioma();
  const [escolhida, setCorda] = useState(0);
  const corda = Math.min(escolhida, cordas.length - 1);
  const desvio = desvios[corda] ?? 0;
  const sinal = (v: number) => v.toLocaleString(locale, { signDisplay: 'exceptZero' });
  const mudou = la !== LA_PADRAO || desvios.some(d => d !== 0);

  return (
    <section className="bevel-in grid min-w-0 gap-3 bg-white p-3" aria-labelledby="afinador-referencia">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 id="afinador-referencia" className="text-sm font-bold text-[var(--pele-azul)]">{t('afinador.referencia')}</h2>
        {mudou && <button type="button" className={BOTAO} onClick={onRestaurar}>{t('afinador.restaurarPadrao')}</button>}
      </div>

      <div>
        <p className="m-0 flex items-baseline justify-between gap-2 text-sm">
          <span className="font-bold">{t('afinador.laDeReferencia')}</span>
          <strong className="text-lg tabular-nums text-[var(--pele-azul)]">{t('afinador.hertz', { valor: la })}</strong>
        </p>
        <Ajuste rotulo={t('afinador.laDeReferencia')} valor={la} texto={t('afinador.hertz', { valor: la })} min={LA_MIN} max={LA_MAX} onChange={onLa} />
      </div>

      <div className="border-t border-[var(--pele-risco)] pt-3">
        <p className="m-0 text-sm font-bold">{t('afinador.ajustePorCorda')}</p>
        <p className="m-0 mt-0.5 text-[13px] leading-snug text-gray-700">{t('afinador.ajustePorCordaNota')}</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label={t('afinador.ajustePorCorda')}>
          {cordas.map((c, i) => (
            <button key={i} type="button" aria-pressed={i === corda} onClick={() => setCorda(i)}
              className={`flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-[10px] border px-1 leading-tight tabular-nums ${i === corda ? 'border-[#316ac5] bg-[#316ac5] text-white' : 'border-gray-400 bg-white text-black'}`}>
              <span className="text-sm font-bold">{c.rotulo}</span>
              {(desvios[i] ?? 0) !== 0 && <span className="text-xs">{t('afinador.cents', { valor: sinal(desvios[i]) })}</span>}
            </button>
          ))}
        </div>
        <p className="m-0 mt-2 flex items-baseline justify-between gap-2 text-sm tabular-nums" aria-live="polite">
          <strong className="text-[var(--pele-azul)]">{t('afinador.cents', { valor: sinal(desvio) })}</strong>
          <span>{t('afinador.hertz', { valor: cordas[corda].hertz.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })}</span>
        </p>
        <Ajuste rotulo={cordas[corda].rotulo} valor={desvio} texto={t('afinador.cents', { valor: sinal(desvio) })} min={-DESVIO_MAX} max={DESVIO_MAX} onChange={v => onDesvio(corda, v)} />
      </div>
    </section>
  );
}
