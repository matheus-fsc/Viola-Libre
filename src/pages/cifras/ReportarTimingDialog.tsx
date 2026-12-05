import { useState } from 'react';
import { useDialog } from '../../hooks/useDialog';
import { useT, type Chave } from '../../i18n';
import { reportTiming, type MotivoRelato } from '../../services/timingApi';

const MOTIVOS: [MotivoRelato, Chave][] = [
  ['adiantado', 'cifra.reportarAdiantado'],
  ['atrasado', 'cifra.reportarAtrasado'],
  ['letra_errada', 'cifra.reportarLetraErrada'],
  ['sem_letra', 'cifra.reportarSemLetra'],
  ['outro', 'cifra.reportarOutro'],
];

const MAX_COMENTARIO = 300;

const formatarTempo = (segundos: number) => {
  const s = Math.max(0, Math.round(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Relato de timing com problema. O ponto do vídeo é o de quando a pessoa abriu o
 * diálogo: é ali que ela notou o erro, e é o dado que mais ajuda a corrigir.
 */
export function ReportarTimingDialog({ timingId, tempo, onClose }: {
  timingId: string;
  /** Segundo atual do vídeo, ou null quando a música não está tocando. */
  tempo: number | null;
  onClose: () => void;
}) {
  const t = useT();
  const { ref: dialogRef, props: dialogProps } = useDialog({ onClose, titleId: 'titulo-reportar-timing' });
  const [motivo, setMotivo] = useState<MotivoRelato | null>(null);
  const [comentario, setComentario] = useState('');
  const [estado, setEstado] = useState<'editando' | 'enviando' | 'enviado' | 'erro'>('editando');

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!motivo || estado === 'enviando') return;
    setEstado('enviando');
    try {
      await reportTiming(timingId, { motivo, tempo, comentario: comentario.trim() || undefined });
      setEstado('enviado');
    } catch {
      setEstado('erro');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        {...dialogProps}
        ref={dialogRef}
        onClick={evento => evento.stopPropagation()}
        className="bg-[#ece9d8] border-[3px] border-[#0058e6] shadow-2xl rounded-t-lg flex flex-col w-full max-w-md overflow-hidden"
      >
        <div className="bg-gradient-to-r from-[#0a246a] to-[#3a6ea5] text-white px-3 py-1.5 flex justify-between items-center rounded-t-sm border-b-2 border-[#002fa7] select-none">
          <span id="titulo-reportar-timing" className="font-bold text-sm tracking-wide font-mono">
            {t('cifra.reportarTitulo')}
          </span>
          <button type="button" onClick={onClose} aria-label={t('cifra.reportarCancelar')}
            className="bg-[#e04343] border border-white text-white w-6 h-6 flex items-center justify-center font-bold text-xs">
            ✕
          </button>
        </div>

        {estado === 'enviado' ? (
          <div className="p-4 flex flex-col gap-3 font-mono text-sm text-gray-800">
            <p role="status">{t('cifra.reportarObrigado')}</p>
            <button type="button" onClick={onClose}
              className="self-end bevel-out min-h-11 px-4 border border-gray-400 bg-[var(--color-winxp-panel)] font-bold hover:bg-white">
              OK
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-4 flex flex-col gap-3 font-mono text-sm text-gray-800">
            {tempo !== null && <p className="text-xs text-gray-600">{t('cifra.reportarNoTempo', { tempo: formatarTempo(tempo) })}</p>}
            <fieldset className="flex flex-col gap-1">
              {MOTIVOS.map(([valor, rotulo]) => (
                <label key={valor} className="flex min-h-9 items-center gap-2 cursor-pointer">
                  <input type="radio" name="motivo" value={valor} checked={motivo === valor}
                    onChange={() => setMotivo(valor)} className="h-4 w-4" />
                  {t(rotulo)}
                </label>
              ))}
            </fieldset>
            <label className="flex flex-col gap-1 text-xs">
              {t('cifra.reportarComentario')}
              <textarea value={comentario} maxLength={MAX_COMENTARIO} rows={2}
                onChange={evento => setComentario(evento.target.value)}
                className="border border-gray-400 bg-white p-2 text-base sm:text-sm" />
            </label>
            {estado === 'erro' && <p role="alert" className="text-xs text-[#b3261e]">{t('cifra.reportarErro')}</p>}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={onClose}
                className="bevel-out min-h-11 px-4 border border-gray-400 bg-[var(--color-winxp-panel)] font-bold hover:bg-white">
                {t('cifra.reportarCancelar')}
              </button>
              <button type="submit" disabled={!motivo || estado === 'enviando'}
                className="bevel-out min-h-11 px-4 border border-gray-400 bg-[var(--color-winxp-panel)] font-bold text-[#002fa7] hover:bg-white disabled:opacity-60">
                {t('cifra.reportarEnviar')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
