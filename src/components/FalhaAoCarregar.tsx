import { useEffect, type ReactNode } from 'react';
import { useT } from '../i18n';
import { useLatest } from '../hooks/useLatest';
import type { TipoDeFalha } from '../services/falhaDeRede';

/**
 * O que aparece quando a API não entrega: o que falhou, por que, e o que fazer.
 *
 * Um componente só para todas as telas porque cada uma improvisava a sua, e várias
 * improvisavam errado: rede caída virava "nenhuma cifra deste artista".
 *
 * Sem internet, refaz o pedido sozinho quando o navegador avisa que a conexão voltou.
 */
export function FalhaAoCarregar({ tipo, titulo, onRepetir, children }: {
  tipo: Exclude<TipoDeFalha, 'inexistente'>;
  titulo: string;
  onRepetir: () => void;
  /** Outras saídas, ao lado do "Tentar de novo". */
  children?: ReactNode;
}) {
  const t = useT();
  const repetir = useLatest(onRepetir);
  useEffect(() => {
    if (tipo !== 'semInternet') return;
    const voltou = () => repetir.current();
    window.addEventListener('online', voltou);
    return () => window.removeEventListener('online', voltou);
  }, [tipo, repetir]);

  return (
    <div role="alert" className="mx-auto flex w-full max-w-xl flex-col gap-2 rounded-[4px] border border-[#cc3300] bg-[#ffe9c9] p-3 text-sm text-black vidro:rounded-[14px]">
      <strong className="text-[#a32900]">{titulo}</strong>
      <p className="m-0">{t(`falha.${tipo}`)}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <button type="button" onClick={onRepetir} className="min-h-11 cursor-pointer rounded-[4px] bg-[#316ac5] px-4 font-bold text-white vidro:rounded-xl vidro:bg-[var(--pele-acento)]">
          {t('explorador.tentarDeNovo')}
        </button>
        {children}
      </div>
    </div>
  );
}
