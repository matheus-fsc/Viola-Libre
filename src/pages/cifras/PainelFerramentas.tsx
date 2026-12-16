import { useId, useState, type ReactNode } from 'react';
import { ChevronRight, ChevronsUp, Target } from 'lucide-react';
import { useT } from '../../i18n';

/*
 * Peças do painel lateral da cifra, no molde do painel de tarefas do Windows XP
 * (a coluna de "Tarefas" do Explorer): seções com cabeçalho em degradê e botão
 * redondo de recolher, corpo lavanda, controles alinhados.
 */

function lerRecolhido(chave: string): boolean {
  try { return localStorage.getItem(`viola_painel_recolhido_${chave}`) === '1'; } catch { return false; }
}

/** Seção recolhível do painel. `chave` guarda a escolha entre visitas. */
export function PainelTarefa({ titulo, chave, extra, children }: {
  titulo: string;
  chave: string;
  /** Detalhe à direita do título (ex.: um contador), antes do botão. */
  extra?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const [recolhido, setRecolhido] = useState(() => lerRecolhido(chave));
  const corpoId = useId();
  const alternar = () => {
    setRecolhido(atual => {
      const proximo = !atual;
      try { localStorage.setItem(`viola_painel_recolhido_${chave}`, proximo ? '1' : '0'); } catch { /* Vale nesta sessão. */ }
      return proximo;
    });
  };

  return (
    <section className="shrink-0 overflow-hidden rounded-t-[4px] shadow-[0_1px_0_#fff]">
      <button
        type="button"
        onClick={alternar}
        aria-expanded={!recolhido}
        aria-controls={corpoId}
        title={recolhido ? t('cifra.secaoExpandir', { secao: titulo }) : t('cifra.secaoRecolher', { secao: titulo })}
        className="group flex w-full items-center gap-1 bg-[linear-gradient(to_right,#ffffff_0%,#c6d3f7_100%)] py-1 pl-2 pr-1 text-left"
      >
        <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-[#215dc6] group-hover:text-[#428eff]">{titulo}</span>
        {extra}
        <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full border border-[#8daae8] bg-white text-[#215dc6] shadow-[inset_0_-2px_2px_rgba(141,170,232,0.45)] group-hover:text-[#428eff]">
          <ChevronsUp
            size={10}
            strokeWidth={3}
            aria-hidden
            className={`transition-transform duration-200 motion-reduce:transition-none ${recolhido ? 'rotate-180' : ''}`}
          />
        </span>
      </button>
      {/* grid-rows 0fr→1fr anima a altura real do conteúdo, sem medir nada. */}
      <div
        id={corpoId}
        inert={recolhido}
        className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${recolhido ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-col gap-2 border-x border-b border-white bg-[#d6dff7] px-2 py-2">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Versão do painel de tarefas para o painel horizontal: sem recolher, lado a lado. */
export function CartaoTarefa({ titulo, children, linha = false, className = '' }: {
  titulo: string;
  children: ReactNode;
  /** Conteúdo numa linha só (faixa de ferramentas); sem isso, grade de duas colunas. */
  linha?: boolean;
  className?: string;
}) {
  return (
    <section className={`flex min-w-0 flex-col overflow-hidden rounded-t-[4px] shadow-[0_1px_0_#fff] ${className}`}>
      <div className="bg-[linear-gradient(to_right,#ffffff_0%,#c6d3f7_100%)] px-2 py-0.5 text-[10px] font-bold text-[#215dc6]">{titulo}</div>
      <div className={`flex-1 border-x border-b border-white bg-[#d6dff7] px-2 py-1.5 ${linha ? 'flex flex-wrap items-center gap-x-4 gap-y-2' : 'grid grid-cols-2 content-start items-end gap-x-3 gap-y-2'}`}>
        {children}
      </div>
    </section>
  );
}

/** Rótulo de campo do painel. Os textos antigos terminavam em dois-pontos; aqui não. */
export function RotuloPainel({ children, direita }: { children: ReactNode; direita?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-1">
      <span className="text-[10px] font-bold text-[#33415c]">{children}</span>
      {direita}
    </div>
  );
}

/** Campo do painel: rótulo em cima, controle embaixo. */
export function CampoPainel({ rotulo, direita, children }: { rotulo: ReactNode; direita?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <RotuloPainel direita={direita}>{rotulo}</RotuloPainel>
      {children}
    </div>
  );
}

/** Passo − valor +, com o valor num visor rebaixado entre os dois botões. */
export function PassoPainel({ menos, mais, rotuloMenos, rotuloMais, onMenos, onMais, valor, corValor = '#002fa7', titulo }: {
  menos: ReactNode;
  mais: ReactNode;
  rotuloMenos: string;
  rotuloMais: string;
  onMenos: () => void;
  onMais: () => void;
  valor: ReactNode;
  corValor?: string;
  titulo?: string;
}) {
  const botao = 'bevel-out flex w-7 shrink-0 items-center justify-center border border-gray-400 bg-[#ece9d8] text-[11px] font-bold text-[#002fa7] hover:bg-white active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';
  return (
    <div className="flex h-[22px] items-stretch gap-0.5" title={titulo}>
      <button type="button" onClick={onMenos} className={botao} aria-label={rotuloMenos} title={rotuloMenos}>{menos}</button>
      <output className="bevel-in flex min-w-0 flex-1 items-center justify-center border border-[#7f9db9] bg-white font-mono text-[11px] font-bold" style={{ color: corValor }}>
        {valor}
      </output>
      <button type="button" onClick={onMais} className={botao} aria-label={rotuloMais} title={rotuloMais}>{mais}</button>
    </div>
  );
}

export interface Ferramenta {
  id: string;
  icone: ReactNode;
  rotulo: string;
  onClick: () => void;
  dica?: string;
  desativada?: boolean;
  /** Estado ligado (ex.: vídeo aberto): ganha um marcador ao lado do texto. */
  ativa?: boolean;
  /** Sublinhado sempre, como link de verdade: para ações que tiram a pessoa do fluxo (ex.: reportar erro). */
  link?: boolean;
}

/** Lista de tarefas: links com ícone, em blocos separados por um fio. */
export function ListaTarefas({ grupos, horizontal = false }: { grupos: Ferramenta[][]; horizontal?: boolean }) {
  const visiveis = grupos.filter(grupo => grupo.length > 0);
  return (
    <div className={horizontal ? 'flex items-start' : undefined}>
      {visiveis.map((grupo, i) => (
        <ul key={i} className={i === 0 ? (horizontal ? 'min-w-[104px]' : undefined)
          : horizontal ? 'ml-2 min-w-[104px] border-l border-[#b4c3ec] pl-2' : 'mt-1.5 border-t border-[#b4c3ec] pt-1.5'}>
          {grupo.map(item => (
            <li key={item.id}>
              <button
                type="button"
                onClick={item.onClick}
                disabled={item.desativada}
                title={item.dica}
                aria-pressed={item.ativa}
                className="group/item flex w-full items-center gap-2 py-1 text-left text-[12px] leading-tight text-[#215dc6] disabled:cursor-not-allowed disabled:text-gray-500"
              >
                <span className="flex w-4 shrink-0 justify-center group-disabled/item:opacity-50 [&>svg]:h-[15px] [&>svg]:w-[15px]">{item.icone}</span>
                <span className={`min-w-0 flex-1 truncate ${item.link
                  ? 'text-[#b3261e] underline decoration-[#b3261e]/60 underline-offset-2 group-enabled/item:group-hover/item:decoration-[#b3261e]'
                  : 'group-enabled/item:group-hover/item:text-[#428eff] group-enabled/item:group-hover/item:underline'}`}>
                  {item.rotulo}
                </span>
                {item.ativa && <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3c9a3c] shadow-[0_0_0_1px_#fff]" />}
              </button>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export type EstadoTreino = 'sincronizado' | 'semTiming' | 'carregando';

const ESTILO_TREINO: Record<EstadoTreino, string> = {
  // Verde do botão Iniciar do XP: o treino segue a gravação.
  sincronizado: 'border-[#2f7a2f] bg-[linear-gradient(to_bottom,#6fcf6f_0%,#3fae3f_45%,#2f932f_100%)] pele:bg-none pele:bg-[#257a2a] pele:border-transparent',
  // Âmbar: sem timing, o treino abre o vídeo com a rolagem estimada pela duração.
  semTiming: 'border-[#a86400] bg-[linear-gradient(to_bottom,#ffc25c_0%,#f09a1a_45%,#d97f00_100%)] pele:bg-none pele:bg-[#b35900] pele:border-transparent',
  // Azul neutro enquanto o timing ainda chega, para não piscar âmbar.
  carregando: 'border-[#2a55b8] bg-[linear-gradient(to_bottom,#7aa5f0_0%,#4a7fe0_45%,#3366cc_100%)] pele:bg-none pele:bg-[#2b62c4] pele:border-transparent',
};

/**
 * Chamada principal das ferramentas: o treino com a música. A cor diz o que
 * ele vai fazer: verde segue a gravação, âmbar abre o vídeo com a rolagem estimada.
 */
/** Cifra gerada sincronizada: verde mata da marca com brilho turquesa, combinando com o fundo dela. */
const ESTILO_GERADA = 'border-[#174a2e] bg-[linear-gradient(135deg,#3fbf8a_0%,#2f8f5b_45%,#1f5c3a_100%)] pele:bg-none pele:bg-[#1f7a4d] pele:border-transparent';

export function BotaoTreinar({ onClick, estado, subtitulo, gerada = false }: { onClick: () => void; estado: EstadoTreino; subtitulo: string; gerada?: boolean }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      title={subtitulo}
      className={`group flex w-full items-center gap-2 rounded-[4px] border px-2 py-1.5 text-left max-md:min-h-14 max-md:gap-3 max-md:px-3 pele:rounded-[14px] pele:shadow-none pele:[&_*]:[text-shadow:none] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_1px_2px_rgba(0,0,0,0.25)] transition-[filter] hover:brightness-110 active:brightness-95 active:shadow-[inset_0_1px_3px_rgba(0,0,0,0.35)] ${gerada && estado === 'sincronizado' ? ESTILO_GERADA : ESTILO_TREINO[estado]}`}
    >
      <span className="flex h-6 w-6 max-md:h-9 max-md:w-9 shrink-0 items-center justify-center rounded-full bg-white/20 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.45)]">
        <Target size={14} strokeWidth={2.5} className="max-md:h-5 max-md:w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[11px] max-md:text-base font-bold [text-shadow:0_1px_1px_rgba(0,0,0,0.35)]">{t('cifra.treinar')}</span>
        <span className="block truncate text-[9px] max-md:text-[13px] text-white/95 [text-shadow:0_1px_1px_rgba(0,0,0,0.25)]">{subtitulo}</span>
      </span>
      <ChevronRight size={13} strokeWidth={3} aria-hidden className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </button>
  );
}
