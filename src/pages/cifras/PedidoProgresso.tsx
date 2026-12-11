import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import { useT, type Chave } from '../../i18n';
import { useDialog } from '../../hooks/useDialog';
import { destinoDaCifra, lerPedido, type Pedido } from '../../services/gerar';

const ETAPA: Record<string, Chave> = {
  baixando: 'gerar.etapaBaixando', separando: 'gerar.etapaSeparando', batida: 'gerar.etapaBatida',
  acordes: 'gerar.etapaAcordes', letra: 'gerar.etapaLetra', melodia: 'gerar.etapaMelodia', publicando: 'gerar.etapaPublicando',
};

interface Props {
  videoId: string;
  titulo: string;
  onClose: () => void;
}

/**
 * Janela do pedido de quem clicou em "Solicitar": posição na fila, depois a etapa do
 * pipeline em que a música está, e por fim o botão para abrir a cifra.
 */
export const PedidoProgresso: React.FC<Props> = ({ videoId, titulo, onClose }) => {
  const t = useT();
  const navigate = useNavigate();
  const { ref, props } = useDialog({ onClose, titleId: 'titulo-pedido' });
  const [pedido, setPedido] = useState<Pedido | null>(null);

  useEffect(() => {
    let vivo = true;
    let timer = 0;
    const ler = async () => {
      try {
        const p = await lerPedido(videoId);
        if (!vivo) return;
        setPedido(p);
        if (p.status === 'fila' || p.status === 'claimed') timer = window.setTimeout(ler, 3000);
      } catch {
        if (vivo) timer = window.setTimeout(ler, 6000);
      }
    };
    ler();
    return () => { vivo = false; window.clearTimeout(timer); };
  }, [videoId]);

  const etapas = pedido?.stages ?? Object.keys(ETAPA);
  const etapa = pedido?.stage ?? 0;
  const pct = !pedido ? 0
    : pedido.status === 'done' || pedido.status === 'failed' ? 100
    : pedido.status === 'claimed' ? Math.round(((etapa + 0.5) / etapas.length) * 100)
    : 3;
  const texto = !pedido ? t('gerar.carregando')
    : pedido.status === 'done' ? t(pedido.song_url ? 'gerar.popupPronta' : 'gerar.popupProntaSimples')
    : pedido.status === 'failed' ? t(pedido.reason === 'longo' ? 'gerar.longoDemais' : pedido.reason === 'indisponivel' ? 'gerar.indisponivel' : 'gerar.erroGeral')
    : pedido.status === 'claimed' ? t('gerar.popupEtapa', { etapa: ETAPA[etapas[etapa]] ? t(ETAPA[etapas[etapa]]) : etapas[etapa], n: etapa + 1, total: etapas.length })
    : pedido.processando === false ? t('gerar.esperaSemProcessamento', { posicao: pedido.position || 1 })
    : pedido.position > 0 ? t('gerar.esperaFila', { posicao: pedido.position, minutos: Math.max(1, Math.round((pedido.eta_seconds ?? 0) / 60)) })
    : t('gerar.popupComecando');

  return (
    <div className="fixed inset-0 z-[1000] bg-black/30 flex items-center justify-center p-3" onClick={onClose}>
      <div ref={ref} {...props} onClick={e => e.stopPropagation()}
           className="w-full max-w-[420px] bg-[#ece9d8] border-[3px] border-[#0058e6] rounded-t-lg shadow-2xl">
        <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center gap-2 font-bold text-sm select-none">
          <Sparkles size={14} aria-hidden="true" />
          <h2 id="titulo-pedido" className="text-sm font-bold">{t('gerar.popupTitulo')}</h2>
          <button onClick={onClose} aria-label={t('gerar.popupFechar')}
                  className="ml-auto bg-[#cc3300] border border-white rounded-sm w-5 h-5 flex items-center justify-center"><X size={12} /></button>
        </div>
        <div className="p-3 flex flex-col gap-3 text-[12px]">
          <div className="flex gap-2 items-center">
            <img src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`} alt="" className="w-24 aspect-video object-cover bg-black shrink-0" />
            <b className="leading-tight">{pedido?.title || titulo}</b>
          </div>

          {/* Barra em blocos, como a do Windows XP; anima enquanto espera na fila. */}
          <div className="bevel-in bg-white h-5 p-[2px]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={texto}>
            <div className={`h-full transition-[width] duration-700 ${pedido?.status === 'failed' ? 'bg-[var(--color-winxp-red)]'
                 : 'bg-[repeating-linear-gradient(90deg,#2fb12f_0_9px,transparent_9px_11px)]'} ${pedido?.status === 'fila' ? 'animate-pulse' : ''}`}
                 style={{ width: `${pedido?.status === 'fila' ? 12 : pct}%` }} />
          </div>

          {pedido?.status === 'claimed' && (
            <ol className="grid grid-cols-7 gap-0.5" aria-hidden="true">
              {etapas.map((nome, i) => (
                <li key={nome} className={`text-center text-[9px] leading-tight py-0.5 border ${
                  i < etapa ? 'bg-[#d8f0d8] border-[var(--color-winxp-green)] text-[var(--color-winxp-green)]'
                  : i === etapa ? 'bg-[#316ac5] border-[#316ac5] text-white font-bold'
                  : 'bg-gray-100 border-gray-300 text-gray-500'}`}>{ETAPA[nome] ? t(ETAPA[nome]) : nome}</li>
              ))}
            </ol>
          )}

          <p aria-live="polite" className={pedido?.status === 'failed' ? 'text-[var(--color-winxp-red)]' : ''}>{texto}</p>
          {(pedido?.status === 'fila' || pedido?.status === 'claimed') && <p className="text-[11px] text-gray-600">{t('gerar.popupPodeFechar')}</p>}

          <div className="flex justify-end gap-2">
            {pedido?.status === 'done' && (
              <button className="bevel-out bg-[#316ac5] text-white px-3 py-1 font-bold min-h-[32px]"
                      onClick={() => navigate(destinoDaCifra(pedido))}>{t('gerar.popupVer')}</button>
            )}
            <button className="bevel-out bg-[var(--color-winxp-panel)] px-3 py-1 font-bold min-h-[32px]" onClick={onClose}>
              {pedido?.status === 'done' ? t('gerar.popupDepois') : t('gerar.popupFechar')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
