import { useEffect, useState } from 'react';
import { TriangleAlert, X } from 'lucide-react';
import { recordingTargetTom, transposeNotice } from '../../engine/recordingTranspose';
import { useT } from '../../i18n';
import type { RecordingTranspose } from '../../services/timingApi';

/** Tempo na tela antes de o aviso se recolher sozinho. */
const SOME_SOZINHO_MS = 10_000;
const FADE_MS = 300;

// O aviso desmonta a cada pausa; sem esta memória ele voltaria a cada play.
// Recolher sozinho vale para a visita; o X continua guardando de vez.
const recolhidosNaVisita = new Set<string>();

export function RecordingTransposeNotice({ songKey, recordingTranspose, currentTom, onSelect }: {
  songKey: string;
  recordingTranspose: RecordingTranspose;
  currentTom: number;
  onSelect: (tom: number) => void;
}) {
  const t = useT();
  const storageKey = `viola_recording_transpose_dismissed:${songKey}`;
  const [dismissed, setDismissed] = useState(() => {
    if (recolhidosNaVisita.has(songKey)) return true;
    try { return localStorage.getItem(storageKey) === '1'; } catch { return false; }
  });
  const [saindo, setSaindo] = useState(false);
  const [sobre, setSobre] = useState(false);
  const notice = transposeNotice(recordingTranspose, currentTom);
  const visivel = !dismissed && !!notice;

  useEffect(() => {
    if (!visivel || sobre) return;
    const id = window.setTimeout(() => setSaindo(true), SOME_SOZINHO_MS);
    return () => window.clearTimeout(id);
  }, [visivel, sobre]);

  useEffect(() => {
    if (!saindo) return;
    const id = window.setTimeout(() => {
      recolhidosNaVisita.add(songKey);
      setDismissed(true);
    }, FADE_MS);
    return () => window.clearTimeout(id);
  }, [saindo, songKey]);

  if (!visivel) return null;
  const dismiss = () => {
    setDismissed(true);
    // O aviso não pode impedir a leitura quando o navegador bloqueia o armazenamento.
    try { localStorage.setItem(storageKey, '1'); } catch { /* A escolha vale nesta sessão. */ }
  };
  return (
    <div
      onPointerEnter={e => { if (e.pointerType === 'mouse') setSobre(true); }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') setSobre(false); }}
      className={`flex flex-wrap items-center gap-2 rounded-sm border border-[#d9a400] bg-[#fff6d6] px-2 py-1 text-[10px] font-bold text-[#6b4a00] shadow-[inset_0_1px_0_#fffbe9] transition-opacity duration-300 ease-out motion-reduce:transition-none ${saindo ? 'opacity-0' : 'opacity-100'}`}
    >
      <TriangleAlert size={14} strokeWidth={2.5} className="shrink-0 fill-[#ffd34d] text-[#a86f00]" aria-hidden />
      <span role="status">{t(notice.label, { semitones: notice.semitones, tones: notice.semitones / 2 })}</span>
      <button type="button" onClick={() => onSelect(recordingTargetTom(recordingTranspose))}
        className="bevel-out bg-[#ece9d8] px-2 py-0.5 text-[#002fa7] hover:bg-white">
        {t('cifra.gravacaoAplicar')}
      </button>
      <button type="button" onClick={dismiss} aria-label={t('cifra.gravacaoDispensar')} title={t('cifra.gravacaoDispensar')}
        className="ml-auto inline-flex items-center p-0.5 text-[#6b4a00] hover:bg-white">
        <X size={12} strokeWidth={3} aria-hidden />
      </button>
    </div>
  );
}
