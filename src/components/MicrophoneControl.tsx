import { useT } from '../i18n';
import type { useLocalPitch } from '../hooks/useLocalPitch';

type Props = Pick<ReturnType<typeof useLocalPitch>, 'status' | 'start' | 'stop'>;

export function MicrophoneControl({ status, start, stop }: Props) {
  const t = useT();
  const active = status === 'listening' || status === 'requesting';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={active ? stop : start}
        className="bevel-out min-h-9 border border-gray-400 bg-[#ece9d8] px-3 py-1 text-xs font-bold hover:bg-white pele:min-h-12 pele:w-full pele:bg-[var(--pele-acento)]! pele:text-base pele:text-white"
      >
        {t(active ? 'microfone.pausar' : 'microfone.ativar')}
      </button>
      <span role="status" className="text-xs text-gray-700">
        {status !== 'idle' && t(`microfone.${status}`)}
      </span>
    </div>
  );
}
