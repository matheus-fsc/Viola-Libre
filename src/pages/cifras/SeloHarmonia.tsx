import type { ComplexidadeHarmonica, NivelHarmonico } from '../../engine/complexidadeHarmonica';
import { useT, type Chave } from '../../i18n';
import { contaDaHarmonia } from './contaDaHarmonia';

const NIVEL: Record<NivelHarmonico, { rotulo: Chave; cor: string; fundo: string; barras: number }> = {
  simples: { rotulo: 'cifra.harmoniaSimples', cor: '#157a3d', fundo: '#dcefe2', barras: 1 },
  intermediaria: { rotulo: 'cifra.harmoniaIntermediaria', cor: '#002fa7', fundo: '#dce6f7', barras: 2 },
  avancada: { rotulo: 'cifra.harmoniaAvancada', cor: '#8a5a00', fundo: '#f5ead2', barras: 3 },
  muitoAvancada: { rotulo: 'cifra.harmoniaMuitoAvancada', cor: '#6b21a8', fundo: '#ece0f5', barras: 4 },
};

/** Selo com o nível da harmonia; leva ao grafo, onde a conta fica visível. */
export function SeloHarmonia({ complexidade, onClick, compacto = false, mostrarConta = false }: {
  complexidade: ComplexidadeHarmonica;
  onClick?: () => void;
  compacto?: boolean;
  /** Escreve a conta ao lado, em vez de só na dica (na página do grafo, onde há espaço). */
  mostrarConta?: boolean;
}) {
  const t = useT();
  const nivel = NIVEL[complexidade.nivel];
  const dica = contaDaHarmonia(t, complexidade);
  const conteudo = (
    <>
      <span aria-hidden className="flex items-end gap-[1px] h-2.5">
        {[1, 2, 3, 4].map(i => (
          <span key={i} className="w-[3px]" style={{ height: `${25 * i}%`, background: i <= nivel.barras ? nivel.cor : '#c8c8c8' }} />
        ))}
      </span>
      <span className={compacto ? 'sr-only sm:not-sr-only' : ''}>{t(nivel.rotulo)}</span>
    </>
  );
  const classe = 'inline-flex items-center gap-1 border px-1.5 py-0 text-[10px] font-bold leading-4 whitespace-nowrap';
  const estilo = { color: nivel.cor, background: nivel.fundo, borderColor: nivel.cor };
  return onClick ? (
    <button type="button" onClick={onClick} title={`${dica} ${t('cifra.harmoniaVerGrafo')}`} aria-label={`${t(nivel.rotulo)}. ${dica} ${t('cifra.harmoniaVerGrafo')}`} className={`${classe} hover:brightness-95`} style={estilo}>
      {conteudo}
    </button>
  ) : (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span title={dica} className={classe} style={estilo}>{conteudo}</span>
      {mostrarConta && <span className="text-[11px] text-gray-600">{dica}</span>}
    </span>
  );
}
