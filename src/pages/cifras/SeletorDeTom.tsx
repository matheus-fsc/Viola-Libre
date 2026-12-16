/*
 * Escolher o tom pela lista, em vez de só somar meio tom de cada vez.
 *
 * O estado da transposição continua sendo o deslocamento em semitons — é ele que move
 * acordes, tabs e diagramas. Aqui a lista só traduz "quero em Lá" para o deslocamento
 * correspondente, então nada muda no motor.
 *
 * A lista sai do próprio tom da música e mantém o sufixo dela: numa cifra em Em as opções
 * são Em, Fm, F#m…, não E, F, F#. Tom maior e tom menor não são a mesma lista.
 */
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../../i18n';
import { ChevronDown, ChevronLeft, ChevronRight, Heart, X } from 'lucide-react';
import { transposeChordString } from '../../engine/chordCalculator';
import { shortestTranspose } from '../../engine/transposeKey';
import type { DeteccaoTom } from '../../engine/detectKey';
import { TonsPossiveis } from './TonsPossiveis';
import type { EstadoTomSalvo } from './tomSalvo';

/**
 * O tom é da PESSOA, não da cifra: o mesmo arquivo serve a quem canta em Sol e a quem
 * canta em Si. Guardar isso na estante é o que faz a música abrir no tom certo da próxima
 * vez — e o botão só aparece quando há divergência entre a tela e o que está guardado,
 * para não virar mais um controle permanente disputando espaço com os que se usa sempre.
 *
 * Salvar não pede confirmação nem espera rede: escreve no localStorage e a lista de
 * /favoritos, que lê a mesma store, muda no mesmo instante.
 */
export function SalvarTom({ estado, songKey, offsetAtual, onSalvar, className = '' }: {
  estado: EstadoTomSalvo;
  songKey: string;
  offsetAtual: number;
  onSalvar(): void;
  className?: string;
}) {
  const t = useT();
  if (estado === null) return null;

  if (estado === 'guardado') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[9px] text-gray-500 leading-none ${className}`}
        title={t('cifra.tomGuardadoDica')}
      >
        <Heart size={9} className="fill-red-500 text-red-500 shrink-0" />
        {t('cifra.tomGuardadoRotulo')}
      </span>
    );
  }

  const alvo = transposeChordString(songKey, offsetAtual, false);
  return (
    <button
      onClick={onSalvar}
      className={`inline-flex items-center gap-1 bevel-out bg-[var(--color-winxp-panel)] px-1.5 py-0.5 text-[10px] font-bold text-black leading-tight hover:bg-white cursor-pointer active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white ${className}`}
      title={t('cifra.tomSalvarDica', { tom: alvo || t('cifra.tomEsteTom') })}
    >
      <Heart size={10} className="fill-red-500 text-red-500 shrink-0" />
      <span className="truncate">{t('cifra.tomSalvarBotao')}{alvo ? ` ${alvo}` : ''}</span>
    </button>
  );
}

/**
 * A fita vai de −5 a +6: abaixar à esquerda, original no meio, subir à direita.
 *
 * São os 12 tons sem repetir nenhum — passar de +6 já é a mesma nota que −5 pelo outro
 * lado. Fica uma casa fora do centro exato, mas o alternativa seria repetir o trítono nas
 * duas pontas com o mesmo nome, o que parece defeito.
 */
const OFFSETS = Array.from({ length: 12 }, (_, i) => i - 5);

interface GradeProps {
  /** Tom original da música, sempre tríade — vem do `detectKey`. */
  songKey: string;
  /** Deslocamento atual, em semitons. */
  offset: number;
  onSelect(offset: number): void;
  /** Frase do `descricaoDoTom`. Aparece sob a fita quando há ressalva a fazer. */
  descricao?: string;
  /** A leitura completa. Quando vem, a fita ganha o painel de confiança e campo harmônico. */
  deteccao?: DeteccaoTom | null;
}

/** A grade em si, sem posicionamento — serve solta numa folha ou dentro de um popover. */
export function GradeDeTons({ songKey, offset, onSelect, descricao, deteccao }: GradeProps) {
  const t = useT();
  const atual = shortestTranspose(offset);

  return (
    <div className="p-1.5">
      <div className="flex items-stretch gap-px pele:grid pele:grid-cols-6 pele:gap-1">
        {OFFSETS.map(o => {
          const rotulo = transposeChordString(songKey, o, false);
          const selecionado = o === atual;
          const original = o === 0;
          return (
            <button
              key={o}
              onClick={() => onSelect(o)}
              aria-pressed={selecionado}
              /* flex-1 + min-w-0: as casas dividem a largura disponível em vez de
                 estourar, então a mesma fita serve no popover e na folha do telefone.
                 Sem padding lateral: numa tela de 296px sobram ~22px por casa, e "D#"
                 ocupa 19 — o respiro tem que vir do gap, não de dentro da casa. */
              className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 border leading-none cursor-pointer pele:min-h-12 ${
                selecionado
                  ? 'bg-[#316ac5] text-white border-[#316ac5]'
                  : original
                    ? 'bg-white border-[#002fa7] text-black hover:bg-[#c2d7f2]'
                    : 'bg-[#ece9d8] border-gray-400 text-black hover:bg-white'
              }`}
              title={original
                ? t('cifra.tomOpcaoOriginal', { tom: rotulo })
                : t(Math.abs(o) > 1 ? 'cifra.tomOpcaoSemitons' : 'cifra.tomOpcaoSemitom', { tom: rotulo, n: `${o > 0 ? '+' : ''}${o}` })}
            >
              <span className="text-[11px] font-bold truncate max-w-full">{rotulo || '?'}</span>
              {/* O original leva um marcador desenhado, não um caractere: alinha igual em qualquer fonte. */}
              {original
                ? <span aria-hidden className={`my-[2px] h-1.5 w-1.5 rounded-full ${selecionado ? 'bg-white' : 'bg-[#002fa7]'}`} />
                : <span className={`text-[8px] font-normal ${selecionado ? 'text-white/75' : 'text-gray-500'}`}>{`${o > 0 ? '+' : ''}${o}`}</span>}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between px-0.5 pt-1 text-[9px] text-gray-500 select-none">
        <span className="inline-flex items-center gap-0.5"><ChevronLeft size={10} strokeWidth={2.5} aria-hidden />{t('cifra.tomAbaixar')}</span>
        <span className="inline-flex items-center gap-1 text-[#002fa7]"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#002fa7]" />{t('cifra.tomOriginal')}</span>
        <span className="inline-flex items-center gap-0.5">{t('cifra.tomSubir')}<ChevronRight size={10} strokeWidth={2.5} aria-hidden /></span>
      </div>
      {/* A ressalva vem DEPOIS da fita, não antes: quem abriu isto quer trocar o tom, e
          esse é o controle. O aviso informa quem for ler, sem atrasar quem só quer clicar. */}
      {descricao && !deteccao && (
        <p className="px-0.5 pt-1.5 text-[9px] leading-snug text-gray-600 border-t border-[#d4d0c8] mt-1">
          {descricao}
        </p>
      )}
      {/* Havendo a leitura completa, ela substitui a frase: o painel diz a mesma coisa e
          ainda mostra em cima de que a leitura se apoia. */}
      {deteccao && <TonsPossiveis deteccao={deteccao} />}
    </div>
  );
}

interface SeletorProps extends GradeProps {
  aberto: boolean;
  onAbrir(aberto: boolean): void;
  /** Como o mostrador aparece fechado. */
  gatilho: ReactNode;
}

/**
 * Mostrador clicável + diálogo. Usado nos painéis do desktop; no telefone a folha do Tom
 * já é o container, então lá se usa a `GradeDeTons` direto.
 *
 * O diálogo é centralizado na viewport e montado no body (portal): o painel lateral é
 * estreito e colante, e pendurado nele uma fita de 420px seria recortada ou ficaria
 * numa camada abaixo do player flutuante.
 */
export function SeletorDeTom({ songKey, offset, onSelect, aberto, onAbrir, gatilho, descricao, deteccao }: SeletorProps) {
  const t = useT();
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onAbrir(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, onAbrir]);

  const desabilitado = !songKey;

  return (
    <div className="inline-flex">
      <button
        onClick={() => !desabilitado && onAbrir(!aberto)}
        disabled={desabilitado}
        aria-expanded={aberto}
        aria-haspopup="dialog"
        className="inline-flex h-[22px] min-w-[20px] items-center gap-0.5 border border-[#7f9db9] bg-white pl-1.5 pr-1 text-xs font-bold text-[#002fa7] cursor-pointer hover:border-[#215dc6] hover:bg-[#eef3fd] disabled:cursor-default disabled:pr-1.5 disabled:hover:bg-white"
        title={desabilitado ? t('cifra.tomDesconhecido') : descricao ?? t('cifra.tomEscolher')}
      >
        {gatilho}
        {!desabilitado && <ChevronDown size={11} strokeWidth={2.5} className={`text-[#215dc6] transition-transform duration-150 motion-reduce:transition-none ${aberto ? 'rotate-180' : ''}`} aria-hidden />}
      </button>

      {/* No body, fora do painel: o painel lateral é colante e forma a própria camada, e dali
          o diálogo e o fundo escuro ficavam por baixo do player flutuante e da barra de tarefas. */}
      {aberto && createPortal(
        <>
          <div className="fixed inset-0 z-[60] bg-black/30" onClick={() => onAbrir(false)} aria-hidden />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('cifra.tomEscolher')}
            /* Altura limitada + rolagem interna: o painel "avançado" cresce bastante, e sem
               teto o diálogo passava do alto e do pé da tela — com a barra de título fora de
               alcance, já que ele é posicionado pelo CENTRO. A folha do telefone sempre teve
               isso (`max-h-[75vh]` + `overflow-y-auto`); aqui faltava. A barra de título fica
               `shrink-0` para o × continuar sempre visível enquanto se rola o conteúdo. */
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] w-[420px] max-w-[94vw] max-h-[85vh] flex flex-col bg-[#ece9d8] bevel-out shadow-xl select-none"
          >
            <div className="shrink-0 winxp-gradient-blue text-white px-2 py-0.5 flex items-center justify-between font-bold text-xs">
              <span className="flex items-baseline gap-1.5">
                {t('cifra.tomDialogo')}
                <span className="font-mono text-[11px] font-normal text-white/85">{gatilho}</span>
              </span>
              <button
                onClick={() => onAbrir(false)}
                className="inline-flex items-center justify-center bg-red-600 border border-white border-r-gray-600 border-b-gray-600 px-1 py-px text-white"
                aria-label={t('comum.fechar')}
              >
                <X size={11} strokeWidth={3} aria-hidden />
              </button>
            </div>
            <div className="overflow-y-auto retro-scrollbar">
              <GradeDeTons songKey={songKey} offset={offset} descricao={descricao} deteccao={deteccao} onSelect={o => { onSelect(o); onAbrir(false); }} />
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
