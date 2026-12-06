import { useState } from 'react';
import { isAxiosError } from 'axios';
import { useDialog } from '../../hooks/useDialog';
import { useT, type Chave } from '../../i18n';
import { reportarCifra, type CategoriaRelato, type ContextoRelato } from '../../services/relatoCifraApi';

const CATEGORIAS: [CategoriaRelato, Chave][] = [
  ['acordes', 'cifra.relatoAcordes'],
  ['letra', 'cifra.relatoLetra'],
  ['formatacao', 'cifra.relatoFormatacao'],
  ['tom', 'cifra.relatoTom'],
  ['video', 'cifra.relatoVideo'],
  ['timing', 'cifra.relatoTiming'],
  ['site', 'cifra.relatoSite'],
  ['outro', 'cifra.relatoOutro'],
];

const MAX_DESCRICAO = 1000;

/**
 * Relato de problema na cifra aberta. Os dados técnicos ficam visíveis antes do envio
 * e podem ser desligados: quem reporta sabe exatamente o que sai do navegador.
 */
export function ReportarCifraDialog({ cifra, contexto, onClose }: {
  /** `artista/musica`, como na URL da cifra. */
  cifra: string;
  contexto: ContextoRelato;
  onClose: () => void;
}) {
  const t = useT();
  const { ref: dialogRef, props: dialogProps } = useDialog({ onClose, titleId: 'titulo-reportar-cifra' });
  const [categoria, setCategoria] = useState<CategoriaRelato | null>(null);
  const [descricao, setDescricao] = useState('');
  const [incluirDados, setIncluirDados] = useState(true);
  const [estado, setEstado] = useState<'editando' | 'enviando' | 'enviado' | 'erro' | 'limite'>('editando');
  const pronto = categoria !== null && descricao.trim().length >= 3;

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!pronto || estado === 'enviando') return;
    setEstado('enviando');
    try {
      await reportarCifra({ cifra, categoria, descricao: descricao.trim(), contexto: incluirDados ? contexto : undefined });
      setEstado('enviado');
    } catch (erro) {
      setEstado(isAxiosError(erro) && erro.response?.status === 429 ? 'limite' : 'erro');
    }
  };

  const dados = Object.entries(contexto).filter(([, valor]) => valor !== undefined && valor !== '');

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        {...dialogProps}
        ref={dialogRef}
        onClick={evento => evento.stopPropagation()}
        className="bg-[#ece9d8] border-[3px] border-[#0058e6] shadow-2xl rounded-t-lg flex flex-col w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-hidden"
      >
        <div className="bg-gradient-to-r from-[#0a246a] to-[#3a6ea5] text-white px-3 py-1.5 flex justify-between items-center rounded-t-sm border-b-2 border-[#002fa7] select-none">
          <span id="titulo-reportar-cifra" className="font-bold text-sm tracking-wide font-mono">
            {t('cifra.relatoTitulo')}
          </span>
          <button type="button" onClick={onClose} aria-label={t('cifra.relatoCancelar')}
            className="bg-[#e04343] border border-white text-white w-6 h-6 flex items-center justify-center font-bold text-xs">
            ✕
          </button>
        </div>

        {estado === 'enviado' || estado === 'limite' ? (
          <div className="p-4 flex flex-col gap-3 font-mono text-sm text-gray-800">
            <p role="status">{t(estado === 'enviado' ? 'cifra.relatoObrigado' : 'cifra.relatoLimite')}</p>
            <button type="button" onClick={onClose}
              className="self-end bevel-out min-h-11 px-4 border border-gray-400 bg-[var(--color-winxp-panel)] font-bold hover:bg-white">
              OK
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-4 flex flex-col gap-3 overflow-y-auto font-mono text-sm text-gray-800">
            <p className="text-xs text-gray-600 break-all">{cifra}</p>
            <fieldset className="grid gap-1 sm:grid-cols-2">
              {CATEGORIAS.map(([valor, rotulo]) => (
                <label key={valor} className="flex min-h-9 items-center gap-2 cursor-pointer text-xs">
                  <input type="radio" name="categoria" value={valor} checked={categoria === valor}
                    onChange={() => setCategoria(valor)} className="h-4 w-4 shrink-0" />
                  {t(rotulo)}
                </label>
              ))}
            </fieldset>
            <label className="flex flex-col gap-1 text-xs">
              {t('cifra.relatoDescricao')}
              <textarea value={descricao} maxLength={MAX_DESCRICAO} rows={3} required
                onChange={evento => setDescricao(evento.target.value)}
                className="border border-gray-400 bg-white p-2 text-base sm:text-sm" />
            </label>
            <label className="flex min-h-9 items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={incluirDados} onChange={evento => setIncluirDados(evento.target.checked)}
                className="h-4 w-4" />
              {t('cifra.relatoIncluirDados')}
            </label>
            {incluirDados && dados.length > 0 && (
              <details className="text-xs border border-gray-400 bg-white p-2">
                <summary className="cursor-pointer font-bold">{t('cifra.relatoDados')}</summary>
                <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
                  {dados.map(([chave, valor]) => (
                    <div key={chave} className="contents">
                      <dt className="text-gray-600">{chave}</dt>
                      <dd className="break-all">{String(valor)}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
            {estado === 'erro' && <p role="alert" className="text-xs text-[#b3261e]">{t('cifra.relatoErro')}</p>}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={onClose}
                className="bevel-out min-h-11 px-4 border border-gray-400 bg-[var(--color-winxp-panel)] font-bold hover:bg-white">
                {t('cifra.relatoCancelar')}
              </button>
              <button type="submit" disabled={!pronto || estado === 'enviando'}
                className="bevel-out min-h-11 px-4 border border-gray-400 bg-[var(--color-winxp-panel)] font-bold text-[#002fa7] hover:bg-white disabled:opacity-60">
                {t('cifra.relatoEnviar')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
