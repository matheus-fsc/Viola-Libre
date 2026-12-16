/*
 * A faixa de acordes no telefone com tema: só nome e desenho em cada acorde, e as ações num
 * painel único, do acorde tocado. Antes cada diagrama repetia seis botões, e eles disputavam a
 * tela com a letra.
 */
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Pin, ShieldCheck, SlidersHorizontal, Star, Volume2 } from 'lucide-react';
import type { Tuning, Voicing } from '../../engine/types';
import { useT } from '../../i18n';
import { DiagramaDaFaixa } from './DiagramaDaFaixa';

export function AcordeMini({ nome, voicing, tuning, selecionado, favorito, fixado, onClick }: {
  nome: string;
  voicing: Voicing | null | undefined;
  tuning: Tuning;
  selecionado: boolean;
  favorito: boolean;
  fixado: boolean;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={selecionado}
      className={`flex w-[124px] shrink-0 cursor-pointer flex-col items-center gap-2 rounded-[16px] border-2 pb-2 pt-2.5 ${selecionado ? 'border-[var(--pele-acento)] bg-[var(--pele-claro)]' : 'border-transparent bg-[var(--pele-palido)] active:bg-[var(--pele-claro)]'}`}
    >
      <span className="flex max-w-full items-center gap-1 px-1.5 text-base font-bold leading-none text-[var(--pele-azul)]">
        <span className="truncate">{nome}</span>
        {fixado && <Pin size={12} className="shrink-0 fill-current" aria-hidden />}
        {favorito && <Star size={12} className="shrink-0 fill-[#e0a100] text-[#e0a100]" aria-hidden />}
      </span>
      {voicing ? <DiagramaDaFaixa voicing={voicing} tuning={tuning} /> : <span className="py-6 text-sm text-gray-600">?</span>}
    </button>
  );
}

function Acao({ rotulo, ligado, disabled, onClick, children }: {
  rotulo: string;
  ligado?: boolean;
  disabled?: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={ligado}
      className={`flex min-h-[52px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] px-0.5 text-xs font-bold disabled:opacity-40 ${ligado ? 'bg-[var(--pele-azul)] text-white' : 'text-[var(--pele-azul)] active:bg-white'}`}
    >
      {children}
      <span className="max-w-full truncate leading-none">{rotulo}</span>
    </button>
  );
}

export function PainelDoAcorde(p: {
  nome: string;
  /** Posição da forma mostrada, a partir de 1. */
  forma: number;
  total: number;
  comoNaGravacao: boolean;
  /** As notas da forma, sem repetir: o desenho da faixa é pequeno demais para escrevê-las. */
  notas: string;
  temForma: boolean;
  favorito: boolean;
  ocupado: boolean;
  fixado: boolean;
  onAnterior(): void;
  onProxima(): void;
  onOuvir(): void;
  onFavoritar(): void;
  onFixar(): void;
  onEditar(): void;
  /** Só com um filtro ligado: tira este acorde do filtro. */
  filtro?: { fora: boolean; onAlternar(): void };
  /** Só para editores. */
  curadoria?: { curada: boolean; ocupada: boolean; onCurar(): void };
}) {
  const t = useT();
  const seta = 'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[var(--pele-azul)] disabled:opacity-30';
  const parado = p.fixado || p.total < 2;
  return (
    <section aria-label={p.nome} className="mx-3 rounded-[18px] bg-[var(--pele-claro)] p-2">
      <div className="flex items-center gap-2">
        <button type="button" onClick={p.onAnterior} disabled={parado} className={seta} aria-label={t('acordes.variacaoAnterior')}><ChevronLeft size={22} aria-hidden /></button>
        <p className="m-0 min-w-0 flex-1 text-center leading-tight" aria-live="polite">
          <strong className="block truncate text-lg text-[var(--pele-azul)]">{p.nome}</strong>
          <span className="text-[13px] text-[var(--pele-apoio)]">
            {p.comoNaGravacao ? t('cifra.comoNaGravacao') : t('cifra.formaDe', { n: p.forma, total: p.total })}
          </span>
          {p.notas && <span className="block text-sm font-bold tracking-wide text-[var(--pele-azul)]">{p.notas}</span>}
        </p>
        <button type="button" onClick={p.onProxima} disabled={parado} className={seta} aria-label={t('acordes.variacaoProxima')}><ChevronRight size={22} aria-hidden /></button>
      </div>
      <div className="mt-1 grid auto-cols-fr grid-flow-col gap-1">
        <Acao rotulo={t('cifra.acordeOuvir')} onClick={p.onOuvir} disabled={!p.temForma}><Volume2 size={20} aria-hidden /></Acao>
        <Acao rotulo={t('cifra.acordeFavorito')} ligado={p.favorito} onClick={p.onFavoritar} disabled={p.ocupado || !p.temForma}><Star size={20} className={p.favorito ? 'fill-current' : ''} aria-hidden /></Acao>
        <Acao rotulo={t(p.fixado ? 'cifra.fixado' : 'cifra.fixar')} ligado={p.fixado} onClick={p.onFixar}><Pin size={20} aria-hidden /></Acao>
        <Acao rotulo={t('cifra.editar')} onClick={p.onEditar} disabled={!p.temForma}><Pencil size={20} aria-hidden /></Acao>
        {p.filtro && <Acao rotulo={t('cifra.filtros')} ligado={!p.filtro.fora} onClick={p.filtro.onAlternar}><SlidersHorizontal size={20} aria-hidden /></Acao>}
        {p.curadoria && <Acao rotulo={t('cifra.acordeCurar')} ligado={p.curadoria.curada} disabled={p.curadoria.ocupada} onClick={p.curadoria.onCurar}><ShieldCheck size={20} aria-hidden /></Acao>}
      </div>
    </section>
  );
}
