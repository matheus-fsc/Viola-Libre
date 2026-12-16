/*
 * A folha "Instrumento" da cifra no telefone: os instrumentos numa fileira de deslizar e as
 * afinações como botões inteiros, com as notas à vista, no lugar de três caixas de seleção.
 */
import { useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { RetratoDoInstrumento } from '../../components/RetratoDoInstrumento';
import { PRESET_INSTRUMENTS } from '../../engine/tunings';
import type { Instrument } from '../../engine/types';
import { useT } from '../../i18n';

const SETA = 'flex h-12 w-14 shrink-0 cursor-pointer items-center justify-center bevel-out bg-[var(--color-winxp-panel)] text-[var(--pele-azul)]';

export function FolhaDoInstrumento({ instrumento, afinacaoId, onInstrumento, onAfinacao, posicao, onPosicao }: {
  instrumento: Instrument;
  afinacaoId: string;
  onInstrumento(id: string): void;
  onAfinacao(id: string): void;
  /** Onde a tab é escrita no braço, já em texto. */
  posicao: string;
  onPosicao(passo: 1 | -1): void;
}) {
  const t = useT();
  const fileira = useRef<HTMLDivElement>(null);
  // Abre com o instrumento de agora à vista, sem mexer na rolagem da página.
  useEffect(() => {
    const marcado = fileira.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (fileira.current && marcado) fileira.current.scrollLeft = marcado.offsetLeft - (fileira.current.clientWidth - marcado.offsetWidth) / 2;
  }, []);

  return (
    <div className="flex flex-col gap-4 pb-2 font-sans text-[var(--pele-letra)]">
      <div ref={fileira} role="group" aria-label={t('cifra.folhaInstrumento')} className="no-scrollbar relative -mx-2 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-3 py-1">
        {PRESET_INSTRUMENTS.map(inst => {
          const ativo = inst.id === instrumento.id;
          return (
            <button key={inst.id} type="button" aria-pressed={ativo} onClick={() => onInstrumento(inst.id)}
              className={`flex w-[104px] shrink-0 cursor-pointer snap-center flex-col items-center gap-1.5 rounded-[14px] border-2 px-1.5 pb-2 pt-2.5 ${ativo ? 'border-[var(--pele-acento)] bg-[var(--pele-folha)]' : 'border-transparent bg-[var(--pele-palido)]'}`}>
              <RetratoDoInstrumento id={inst.id} altura={104} />
              <span className={`flex min-h-[34px] items-center text-center text-sm leading-tight ${ativo ? 'font-bold text-[var(--pele-acento)]' : 'font-semibold'}`}>{inst.name}</span>
            </button>
          );
        })}
      </div>

      <div className="px-1">
        <h3 className="mb-1.5 text-sm font-bold">{t('cifra.folhaAfinacao')}</h3>
        <div className="flex flex-col gap-1.5" role="group" aria-label={t('cifra.folhaAfinacao')}>
          {instrumento.tunings.map(afinacao => {
            const ativa = afinacao.id === afinacaoId;
            const [, nome, notas] = /^(.*?)\s*(?:\((.*)\))?$/.exec(afinacao.name) ?? ['', afinacao.name, ''];
            return (
              <button key={afinacao.id} type="button" aria-pressed={ativa} onClick={() => onAfinacao(afinacao.id)}
                className={`flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-[14px] border-2 px-3 py-1.5 text-left ${ativa ? 'border-[var(--pele-acento)] bg-[var(--pele-folha)]' : 'border-transparent bg-[var(--pele-palido)]'}`}>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-tight">{nome}</span>
                  {notas && <span className="block text-sm text-[var(--pele-apoio)]">{notas}</span>}
                </span>
                {ativa && <Check size={22} strokeWidth={3} aria-hidden className="shrink-0 text-[var(--pele-acento)]" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3 px-1">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold">{t('cifra.folhaPosicaoTab')}</h3>
          <p className="text-[13px] leading-snug text-[var(--pele-apoio)]">{t('cifra.folhaPosicaoTabDica')}</p>
        </div>
        <button type="button" className={SETA} onClick={() => onPosicao(-1)} aria-label={`${t('cifra.folhaPosicaoTabNome')} −`}><ChevronLeft size={22} aria-hidden /></button>
        <strong className="min-w-16 text-center text-sm" aria-live="polite">{posicao}</strong>
        <button type="button" className={SETA} onClick={() => onPosicao(1)} aria-label={`${t('cifra.folhaPosicaoTabNome')} +`}><ChevronRight size={22} aria-hidden /></button>
      </div>
    </div>
  );
}
