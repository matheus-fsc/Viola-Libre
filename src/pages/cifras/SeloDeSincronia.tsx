import { ArrowLeftRight, AudioLines, CircleCheck, Flag } from 'lucide-react';
import { useRotuloDaConferencia } from '../../hooks/useConferencia';
import { useT } from '../../i18n';

/** Entrada para a conferência, com o número de versos que faltam. */
export interface EntradaDaConferencia {
  faltam: number;
  onAbrir(): void;
}

/**
 * Em que sincronia a cifra está, e o que dá para fazer com ela. O visto verde fica para o que uma
 * pessoa ajustou; a automática é neutra, porque ninguém garantiu que ela está certa.
 */
export function SeloDeSincronia({ rotulo, automatica, conferir, onTrocar, onReportar, toque = false }: {
  rotulo: string;
  automatica: boolean;
  conferir?: EntradaDaConferencia;
  onTrocar(): void;
  onReportar?(): void;
  /** No telefone: alvos de 44px e textos curtos, tudo numa linha. */
  toque?: boolean;
}) {
  const t = useT();
  const rotuloDaConferencia = useRotuloDaConferencia();
  const Icone = automatica ? AudioLines : CircleCheck;
  const cores = automatica ? 'border-[#8daae8] bg-[#eef3fc]' : 'border-[#3c8a3c] bg-[#e7f5e4]';
  const divisao = automatica ? 'border-[#8daae8]' : 'border-[#3c8a3c]/50';
  const acao = `inline-flex shrink-0 items-center justify-center gap-1 border-l hover:bg-white active:bg-white ${divisao} ${toque ? 'min-h-11 min-w-11 px-2' : 'min-h-6 px-1.5'}`;
  const trocarSoIcone = toque && !!conferir;
  return (
    <span className={`inline-flex max-w-full items-stretch border font-bold leading-none ${cores} ${toque ? 'text-[11px]' : 'text-[10px]'}`}>
      <span title={automatica ? t('cifra.linhaSincronizadaAutoDica') : undefined}
        className={`inline-flex min-w-0 items-center gap-1 px-1.5 ${automatica ? 'text-[#1d3f7a]' : 'text-[#1e5c1e]'}`}>
        <Icone size={13} strokeWidth={2.75} className="shrink-0" aria-hidden />
        <span className="truncate py-1">{rotulo}</span>
      </span>
      {conferir && (
        <button type="button" onClick={conferir.onAbrir} aria-label={rotuloDaConferencia(conferir.faltam)}
          className={`${acao} bg-[#fff4d6] text-[#7a4300]`}>
          {toque ? t('cifra.confCurto', { n: conferir.faltam }) : rotuloDaConferencia(conferir.faltam)}
        </button>
      )}
      <button type="button" onClick={onTrocar} className={`${acao} text-[#002fa7]`}
        title={t('cifra.rolagemTimingTitulo')} aria-label={trocarSoIcone ? t('cifra.rolagemTrocarTiming') : undefined}>
        <ArrowLeftRight size={12} strokeWidth={2.75} aria-hidden />
        {!trocarSoIcone && t('cifra.rolagemTrocarTiming')}
      </button>
      {onReportar && (
        <button type="button" onClick={onReportar} className={`${acao} text-[#8a2a00]`}
          title={t('cifra.reportarTiming')} aria-label={t('cifra.reportarTiming')}>
          <Flag size={12} strokeWidth={2.75} aria-hidden />
        </button>
      )}
    </span>
  );
}
