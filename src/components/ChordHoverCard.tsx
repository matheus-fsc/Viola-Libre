import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { useInterfaceStore, type TamanhoCardAcorde } from '../stores/useInterfaceStore';
import { useT } from '../i18n';
import type { Voicing, Tuning } from '../engine/types';
import { MiniFretboard } from './MiniFretboard';

/** Retângulo do acorde na letra, em coordenadas de viewport. */
export interface ChordAnchor {
  chord: string;
  /** Centro horizontal do acorde. */
  x: number;
  /** Topo do acorde — o card tenta abrir logo acima disto. */
  top: number;
  /** Base do acorde — usada quando não há espaço acima e o card vira para baixo. */
  bottom: number;
}

interface ChordHoverCardProps {
  anchor: ChordAnchor;
  voicings: Voicing[];
  index: number;
  tuning: Tuning;
  onSelectIndex: (index: number) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  /**
   * Avisa quando a engrenagem de tamanho abre ou fecha. Aberta, o card fica preso:
   * tirar o mouse não fecha, e só um clique fora (ou rolar) o tira da tela.
   */
  onPresoChange?: (preso: boolean) => void;
  /** Ref repassada ao nó raiz — o CifraViewer usa para o clique-fora. */
  containerRef?: React.MutableRefObject<HTMLDivElement | null>;
}

/** Largura do card, do braço e do nome em cada tamanho (Preferências ou a engrenagem do card). */
const TAMANHOS: Record<TamanhoCardAcorde, { card: number; braco: number; nome: number; notas: number }> = {
  p: { card: 104, braco: 92, nome: 12, notas: 9 },
  m: { card: 136, braco: 122, nome: 14, notas: 10 },
  g: { card: 176, braco: 160, nome: 17, notas: 12 },
};
/** Folga entre o acorde e o card. Curta o bastante para o ponteiro atravessar. */
const GAP = 6;
/** Respiro mínimo em relação às bordas da viewport. */
const MARGIN = 4;

/**
 * Mini-card de acorde que segue o acorde apontado na letra da cifra.
 *
 * O posicionamento é medido, não estimado: o card se mede depois de montado e
 * decide se abre acima ou abaixo do acorde. A versão anterior assumia uma altura
 * fixa (148px) que nunca batia com a real — a altura muda com a janela de
 * trastes, com a linha de notas e com a barra de variações — e o card ficava
 * pairando longe do acorde, com o vão engolindo o ponteiro no caminho.
 */
export const ChordHoverCard: React.FC<ChordHoverCardProps> = ({
  anchor,
  voicings,
  index,
  tuning,
  onSelectIndex,
  onMouseEnter,
  onMouseLeave,
  onPresoChange,
  containerRef,
}) => {
  const t = useT();
  const tamanho = useInterfaceStore(s => s.tamanhoCardAcorde);
  const setTamanho = useInterfaceStore(s => s.setTamanhoCardAcorde);
  const [ajustando, setAjustando] = useState(false);
  const medida = TAMANHOS[tamanho];
  useEffect(() => {
    onPresoChange?.(ajustando);
    return () => onPresoChange?.(false);
  }, [ajustando, onPresoChange]);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const setRefs = useCallback((node: HTMLDivElement | null) => {
    nodeRef.current = node;
    if (containerRef) containerRef.current = node;
  }, [containerRef]);

  useLayoutEffect(() => {
    const el = nodeRef.current;
    if (!el) return;

    const place = () => {
      const { width, height } = el.getBoundingClientRect();
      const left = Math.max(MARGIN, Math.min(anchor.x - width / 2, window.innerWidth - width - MARGIN));
      const above = anchor.top - height - GAP;
      const top = above >= MARGIN
        ? above
        : Math.max(MARGIN, Math.min(anchor.bottom + GAP, window.innerHeight - height - MARGIN));
      setPos(prev => (prev && prev.left === left && prev.top === top ? prev : { left, top }));
    };

    place();
    // Trocar de variação muda a janela de trastes e, com ela, a altura do card.
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [anchor.chord, anchor.x, anchor.top, anchor.bottom]);

  const voicing = voicings[index] ?? null;

  // Notas vindas do próprio voicing: o motor já escolhe sustenido ou bemol
  // conforme o acorde. A leitura antiga por índice MIDI forçava sustenido sempre.
  const uniqueNotes = voicing
    ? [...new Set(voicing.notes.filter(n => n && n !== 'X'))]
        .map(n => n.replace('#', '♯').replace('b', '♭'))
        .join(' ')
    : '';

  const step = (delta: number) => {
    const total = voicings.length;
    if (total === 0) return;
    onSelectIndex((index + delta + total) % total);
  };

  const navButton = "inline-flex h-[18px] w-[22px] items-center justify-center rounded-[4px] border border-[#8daae8]/70 bg-white/70 text-[#215dc6] hover:bg-white hover:text-[#428eff] active:bg-[#dfe8fb]";

  return (
    <div
      ref={setRefs}
      // Vidro claro em vez do relevo bege do XP: solto sobre a letra, o card opaco
      // parecia uma caixa colada. A letra atrás aparece desfocada e o acorde segue legível.
      className={`chord-hover-card fixed z-50 select-none overflow-hidden rounded-[6px] border border-white/70
        bg-[rgba(246,249,255,0.78)] backdrop-blur-md backdrop-saturate-150
        shadow-[0_8px_24px_rgba(20,40,90,0.22),0_0_0_1px_rgba(33,93,198,0.18)]
        ${pos ? 'chord-hover-card-entra' : ''}`}
      style={{
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        width: medida.card,
        // Só aparece depois de medido — evita o flash no canto superior esquerdo.
        visibility: pos ? 'visible' : 'hidden',
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="relative px-5 py-1 border-b border-[#215dc6]/10 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.75),rgba(255,255,255,0.25))] text-center">
        <span className="font-bold font-mono text-[#002fa7] leading-none" style={{ fontSize: medida.nome }}>{anchor.chord}</span>
        {/* Só com mouse: no toque o card abre por clique e a engrenagem disputaria o dedo. */}
        <button type="button" onClick={() => setAjustando(a => !a)} aria-expanded={ajustando}
          title={t('cifra.cardTamanho')} aria-label={t('cifra.cardTamanho')}
          className={`absolute right-1 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full p-0.5 pointer-fine:inline-flex ${ajustando ? 'bg-[#215dc6] text-white' : 'text-[#215dc6]/60 hover:bg-white/80 hover:text-[#215dc6]'}`}>
          <Settings size={11} strokeWidth={2.5} aria-hidden />
        </button>
      </div>
      {ajustando && (
        <div role="group" aria-label={t('cifra.cardTamanho')} className="flex items-center gap-0.5 border-b border-[#215dc6]/10 px-1 py-1">
          {(['p', 'm', 'g'] as const).map(opcao => (
            <button key={opcao} type="button" onClick={() => setTamanho(opcao)} aria-pressed={tamanho === opcao}
              title={t(`cifra.cardTamanho_${opcao}`)}
              className={`flex-1 rounded-[4px] border py-0.5 text-[10px] font-bold uppercase ${tamanho === opcao
                ? 'border-[#215dc6] bg-[#215dc6] text-white'
                : 'border-[#8daae8]/70 bg-white/70 text-[#215dc6] hover:bg-white'}`}>
              {opcao}
            </button>
          ))}
        </div>
      )}

      <div className="pt-1 flex justify-center">
        {voicing ? (
          <MiniFretboard voicing={voicing} tuning={tuning} width={medida.braco} />
        ) : (
          <div className="h-[74px] flex items-center justify-center text-[10px] text-gray-600">
            {t('cifra.semPosicao')}
          </div>
        )}
      </div>

      {uniqueNotes && (
        <div className="px-1 pt-0.5">
          <span className="font-semibold tracking-wide text-[#33415c] text-center font-mono leading-tight block" style={{ fontSize: medida.notas }}>
            {uniqueNotes}
          </span>
        </div>
      )}

      {voicings.length > 1 && (
        <div className="flex items-center justify-between px-1 pt-0.5 pb-1 gap-0.5">
          <button className={navButton} onClick={() => step(-1)} title={t('cifra.variacaoAnterior')} aria-label={t('cifra.variacaoAnterior')}><ChevronLeft size={12} strokeWidth={3} aria-hidden /></button>
          <span className="text-[9px] font-bold text-[#33415c] tabular-nums">{index + 1}/{voicings.length}</span>
          <button className={navButton} onClick={() => step(1)} title={t('cifra.variacaoProxima')} aria-label={t('cifra.variacaoProxima')}><ChevronRight size={12} strokeWidth={3} aria-hidden /></button>
        </div>
      )}
    </div>
  );
};
