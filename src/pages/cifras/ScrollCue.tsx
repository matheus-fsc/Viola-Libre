import type { RefObject } from 'react';
import { ChevronsDown, ChevronsUp, Undo2, X } from 'lucide-react';
import type { ScrollCueMode } from '../../engine/scrollGesture';
import { useT } from '../../i18n';

export interface ScrollCueState { mode: ScrollCueMode | 'undo'; time: string }

/** Ícone central do arraste no telefone. O deslocamento e a escala vêm do laço da rolagem, por ref. */
export function ScrollCue({ cue, innerRef, onUndo }: {
  cue: ScrollCueState; innerRef: RefObject<HTMLDivElement | null>; onUndo(): void;
}) {
  const t = useT();
  const { mode, time } = cue;
  const Icon = mode === 'down' ? ChevronsDown : mode === 'up' ? ChevronsUp : mode === 'undo' ? Undo2 : X;
  const label = mode === 'undo' ? t('cifra.rolagemVoltarPara', { tempo: time })
    : mode === 'cancel' ? t('cifra.rolagemCancelar') : time;
  const box = 'bevel-out border border-gray-500 shadow-xl flex flex-col items-center gap-1 px-4 py-3 font-bold text-xs';
  return (
    <div className="fixed inset-x-0 top-[38%] z-50 flex justify-center pointer-events-none md:hidden">
      <div ref={innerRef} className="will-change-transform">
        {mode === 'undo' ? (
          <button type="button" onClick={onUndo} key="undo"
            className={`${box} scroll-cue-pop pointer-events-auto bg-[#316ac5] text-white min-h-11`}>
            <Icon size={26} aria-hidden /> {label}
          </button>
        ) : (
          <div key={mode} role="status"
            className={`${box} scroll-cue-pop ${mode === 'cancel' ? 'bg-[#ece9d8] text-[#cc3300]' : 'bg-[#ffffe1] text-[#002fa7]'}`}>
            <Icon size={34} aria-hidden className={mode === 'down' ? 'scroll-cue-down' : mode === 'up' ? 'scroll-cue-up' : ''} />
            <span className="tabular-nums">{label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
