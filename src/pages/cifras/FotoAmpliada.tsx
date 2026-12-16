/*
 * A foto do artista em tela cheia, sem o recorte do perfil. Fecha no botão, no toque fora da
 * foto e no Esc. O crédito vem junto: a licença pede autor e licença onde a foto aparece.
 */
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';
import { useT } from '../../i18n';

export function FotoAmpliada({ url, alt, credito, onFechar }: {
  url: string;
  alt: string;
  credito: ReactNode;
  onFechar(): void;
}) {
  const t = useT();
  const { ref, props } = useDialog({ onClose: onFechar, label: alt });
  return createPortal(
    <div
      ref={ref}
      {...props}
      onClick={onFechar}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-3 bg-black/90 p-4 pt-[72px] pb-[max(1rem,env(safe-area-inset-bottom))] font-sans text-white"
    >
      <button
        type="button"
        onClick={onFechar}
        aria-label={t('comum.fechar')}
        className="absolute right-3 top-3 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40"
      >
        <X size={24} strokeWidth={2.5} aria-hidden />
      </button>
      <img src={url} alt={alt} onClick={e => e.stopPropagation()} className="min-h-0 max-w-full rounded-[8px] object-contain" />
      <p onClick={e => e.stopPropagation()} className="m-0 shrink-0 text-center text-sm leading-relaxed">{credito}</p>
    </div>,
    document.body,
  );
}
