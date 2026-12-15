import { startTransition, useEffect, useId, useRef, useState } from 'react';
import { Music2 } from 'lucide-react';
import { useT } from '../../i18n';
import type { MelodyView } from '../../engine/melodyView';

/** Mesma duração da transição da chave (duration-150). */
const DURACAO_CHAVE_MS = 160;
/** Sem uso, o menu se recolhe sozinho. */
const FECHA_SOZINHO_MS = 5000;

interface MelodiaMenuProps {
  /** Partes que a gravação tem; só elas viram opção no menu. */
  partes: MelodyView;
  visao: MelodyView;
  onAlternar: (parte: keyof MelodyView) => void;
  /** Ocupa a célula inteira, com alvo de toque grande (barra do celular). */
  cheio?: boolean;
}

/**
 * Botão só com o símbolo de melodia. Abre um menu para cima com uma chave
 * por parte (voz, violão): ocupa uma fração do espaço dos botões soltos.
 */
export function MelodiaMenu({ partes, visao, onAlternar, cheio = false }: MelodiaMenuProps) {
  const t = useT();
  const [aberto, setAberto] = useState(false);
  // Cada interação reinicia a contagem; com o mouse em cima ela fica parada.
  const [interacao, setInteracao] = useState(0);
  const [sobre, setSobre] = useState(false);
  const raizRef = useRef<HTMLSpanElement>(null);
  const menuId = useId();
  // A chave anda na hora; a melodia (pesada de montar e desmontar) só muda
  // quando a animação acaba, para as duas coisas não disputarem o mesmo quadro.
  const [otimista, setOtimista] = useState<Partial<MelodyView>>({});
  const chaves: MelodyView = { ...visao, ...otimista };
  const visaoRef = useRef(visao);
  const timersRef = useRef<Partial<Record<keyof MelodyView, number>>>({});
  useEffect(() => { visaoRef.current = visao; }, [visao]);
  useEffect(() => () => Object.values(timersRef.current).forEach(id => window.clearTimeout(id)), []);
  const alternar = (parte: keyof MelodyView) => {
    const alvo = !chaves[parte];
    setOtimista(atual => ({ ...atual, [parte]: alvo }));
    window.clearTimeout(timersRef.current[parte]);
    timersRef.current[parte] = window.setTimeout(() => {
      startTransition(() => {
        if (visaoRef.current[parte] !== alvo) onAlternar(parte);
        setOtimista(({ [parte]: _feito, ...resto }) => resto);
      });
    }, DURACAO_CHAVE_MS);
  };
  const disponiveis = (['vocal', 'guitar'] as const).filter(parte => partes[parte]);
  const algumaAtiva = disponiveis.some(parte => chaves[parte]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raizRef.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto || sobre) return;
    const id = window.setTimeout(() => setAberto(false), FECHA_SOZINHO_MS);
    return () => window.clearTimeout(id);
  }, [aberto, sobre, interacao]);

  if (disponiveis.length === 0) return null;

  return (
    <span
      ref={raizRef}
      className={`relative ${cheio ? 'flex w-full' : 'inline-flex'}`}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setSobre(true); }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') setSobre(false); }}
      onPointerDown={() => setInteracao(n => n + 1)}
    >
      <button
        type="button"
        onClick={() => setAberto(a => !a)}
        aria-expanded={aberto}
        aria-controls={menuId}
        aria-label={t('melody.group')}
        title={t('melody.group')}
        className={`bevel-out inline-flex items-center justify-center px-2 border ${cheio ? 'w-full min-h-[44px]' : 'py-1.5 md:py-1'} ${algumaAtiva ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] text-[#002fa7] border-gray-400 hover:bg-white'}`}
      >
        <Music2 size={cheio ? 17 : 14} strokeWidth={2.5} aria-hidden />
      </button>
      <div
        id={menuId}
        role="group"
        aria-label={t('melody.group')}
        inert={!aberto}
        className={`absolute bottom-full left-0 z-50 mb-1.5 min-w-[132px] bevel-out border border-gray-500 bg-[var(--color-winxp-panel)] p-1 shadow-lg will-change-[opacity,transform] transition-[opacity,transform,visibility] motion-reduce:transition-none ${aberto ? 'visible translate-y-0 opacity-100 duration-150 ease-out' : 'invisible translate-y-1 opacity-0 duration-100 ease-in'}`}
      >
        <div className="px-1.5 pb-1 pt-0.5 text-[9px] font-bold tracking-wide text-[#002fa7]">{t('melody.toggle')}</div>
        {disponiveis.map(parte => {
          const ativa = chaves[parte];
          return (
            <button
              key={parte}
              type="button"
              onClick={() => alternar(parte)}
              aria-pressed={ativa}
              className="flex w-full items-center justify-between gap-3 px-1.5 py-1.5 md:py-1 text-[11px] font-bold text-[#002fa7] hover:bg-white"
            >
              {t(parte === 'vocal' ? 'melody.showVocal' : 'melody.showGuitar')}
              <span
                aria-hidden
                className={`relative h-3.5 w-7 shrink-0 rounded-full border transition-colors duration-150 motion-reduce:transition-none ${ativa ? 'border-[#316ac5] bg-[#316ac5]' : 'border-gray-400 bg-[#d4d0c8]'}`}
              >
                <span
                  className={`absolute top-1/2 left-0.5 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-white shadow transition-transform duration-150 motion-reduce:transition-none ${ativa ? 'translate-x-3.5' : 'translate-x-0'}`}
                />
              </span>
            </button>
          );
        })}
      </div>
    </span>
  );
}
