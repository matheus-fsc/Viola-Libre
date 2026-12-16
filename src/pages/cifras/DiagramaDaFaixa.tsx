import { midiToNoteName } from '../../engine/chordCalculator';
import { useVisualizationStore } from '../../stores/useVisualizationStore';
import type { Tuning, Voicing } from '../../engine/types';

const LARGURA = 116;
const GRADE = 80;
/** Folga maior à esquerda: ali cabe o número da casa, até com dois dígitos e um dedo na primeira corda. */
const ESQUERDA = 27;
const TOPO = 17;
const ALTURA_GRADE = 88;
const ALTURA = TOPO + ALTURA_GRADE + 4;
const TINTA = 'var(--pele-azul)';
const LINHA = 'var(--pele-grade)';

/**
 * O acorde na faixa do telefone. A grade tem sempre o mesmo tamanho e o mesmo lugar, comece na
 * pestana ou na 9ª casa: lado a lado, é a diferença entre as formas que tem de saltar, e não a
 * diferença entre os desenhos. Formas mais abertas apertam as casas em vez de crescer.
 */
export function DiagramaDaFaixa({ voicing, tuning }: { voicing: Voicing; tuning: Tuning }) {
  const invertido = useVisualizationStore(s => s.stringOrder) === 'inverted';
  const { frets, barre } = voicing;
  const cordas = tuning.strings.length;
  // A troca de instrumento pode deixar uma forma antiga disponível por um render.
  if (frets.length !== cordas) return null;

  const presas = frets.filter(f => f > 0);
  const maior = presas.length ? Math.max(...presas) : 1;
  const primeira = maior > 4 ? Math.min(...presas) : 1;
  const casas = Math.max(4, maior - primeira + 1);
  const passo = GRADE / Math.max(1, cordas - 1);
  const casa = ALTURA_GRADE / casas;
  const raio = Math.min(9, passo * 0.47, casa * 0.46);
  const x = (i: number) => ESQUERDA + (invertido ? cordas - 1 - i : i) * passo;
  const y = (fret: number) => TOPO + (fret - primeira + 0.5) * casa;

  const naPestana = (fret: number, i: number) => !!barre && fret === barre.fret
    && i >= Math.min(barre.startString, barre.endString) && i <= Math.max(barre.startString, barre.endString);

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} width={LARGURA} height={ALTURA} overflow="visible" aria-hidden="true">
      {Array.from({ length: casas }, (_, k) => (
        <line key={k} x1={ESQUERDA} x2={ESQUERDA + GRADE} y1={TOPO + (k + 1) * casa} y2={TOPO + (k + 1) * casa} stroke={LINHA} strokeWidth={1} />
      ))}
      {frets.map((_, i) => (
        <line key={i} x1={x(i)} x2={x(i)} y1={TOPO} y2={TOPO + ALTURA_GRADE} stroke={LINHA} strokeWidth={1.2} />
      ))}
      {primeira === 1
        ? <line x1={ESQUERDA} x2={ESQUERDA + GRADE} y1={TOPO} y2={TOPO} stroke={TINTA} strokeWidth={3.5} strokeLinecap="round" />
        : <>
            <line x1={ESQUERDA} x2={ESQUERDA + GRADE} y1={TOPO} y2={TOPO} stroke={LINHA} strokeWidth={1.2} />
            <text x={ESQUERDA - raio - 1.5} y={TOPO + casa / 2} textAnchor="end" dominantBaseline="central" fontSize={12} fontWeight="bold" fill={TINTA}>{primeira}</text>
          </>}
      {frets.map((fret, i) => {
        if (fret > 0) return null;
        const a = 2.8;
        return fret === 0
          ? <circle key={i} cx={x(i)} cy={7} r={3.2} fill="none" stroke={TINTA} strokeWidth={1.5} />
          : <path key={i} d={`M${x(i) - a} ${7 - a}l${a * 2} ${a * 2}m0 ${-a * 2}l${-a * 2} ${a * 2}`} stroke="var(--pele-apoio)" strokeWidth={1.5} strokeLinecap="round" />;
      })}
      {barre && (
        <line
          x1={x(barre.startString)} x2={x(barre.endString)} y1={y(barre.fret)} y2={y(barre.fret)}
          stroke="var(--pele-acento)" strokeWidth={raio * 2} strokeLinecap="round"
        />
      )}
      {/* O nome da nota em cada dedo solto; a pestana fica lisa, como uma barra só. */}
      {frets.map((fret, i) => fret > 0 && (
        <g key={i}>
          <circle cx={x(i)} cy={y(fret)} r={raio} fill="var(--pele-acento)" />
          {!naPestana(fret, i) && <text x={x(i)} y={y(fret)} dy="0.36em" textAnchor="middle" fontSize={raio * 1.35} fontWeight="bold" fill="#fff">{midiToNoteName(tuning.strings[i] + fret, false).replace('#', '♯')}</text>}
        </g>
      ))}
    </svg>
  );
}
