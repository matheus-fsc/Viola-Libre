/*
 * A variação da nota no tempo: a linha é o que o afinador reconheceu, os pontos são as leituras
 * cruas do microfone. Cada trecho leva o nome da nota, então o eixo vertical pode ser só o
 * desvio em cents, que é o que interessa para afinar.
 */
import { useEffect, useRef, useState } from 'react';
import { HISTORICO_MS, type Amostra, type Historico, type NotaEscutada } from '../../engine/historicoDoAfinador';
import { useIdioma, useT } from '../../i18n';

/** Quanto tempo cabe na largura. */
const JANELA_MS = 10_000;
/** Falha menor que isto na mesma nota não interrompe a linha. */
const EMENDA_MS = 300;
const ALTURA = 200;
const TOPO = 24;
const BASE = 8;
const VERDE = '#227524';
const AZUL = '#2b5fc0';
const FORA = '#c2410c';

function desenhar(canvas: HTMLCanvasElement, historico: Historico, fim: number, nomeDaNota: (midi: number) => string) {
  const ctx = canvas.getContext('2d');
  const largura = canvas.clientWidth;
  if (!ctx || !largura) return;
  const escala = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(largura * escala)) {
    canvas.width = Math.round(largura * escala);
    canvas.height = Math.round(ALTURA * escala);
  }
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  ctx.clearRect(0, 0, largura, ALTURA);

  const x = (tempo: number) => largura - ((fim - tempo) / JANELA_MS) * largura;
  const y = (cents: number) => TOPO + ((50 - Math.max(-50, Math.min(50, cents))) / 100) * (ALTURA - TOPO - BASE);

  // Faixa verde: até 5 cents de desvio, o mesmo limite do ponteiro.
  ctx.fillStyle = '#dff1dc';
  ctx.fillRect(0, y(5), largura, y(-5) - y(5));
  ctx.lineWidth = 1;
  for (const cents of [-50, -25, 0, 25, 50]) {
    ctx.strokeStyle = cents === 0 ? '#6f9f6b' : '#d5dae3';
    ctx.beginPath();
    ctx.moveTo(0, Math.round(y(cents)) + 0.5);
    ctx.lineTo(largura, Math.round(y(cents)) + 0.5);
    ctx.stroke();
  }

  const visiveis = historico.amostras().filter(a => a.tempo <= fim && a.tempo >= fim - JANELA_MS);

  for (const a of visiveis) {
    if (a.bruta === null) continue;
    const base = a.nota ?? Math.round(a.bruta);
    const desvio = (a.bruta - base) * 100;
    // Longe da nota que venceu a votação: harmônico, salto de oitava ou barulho.
    const descartada = a.nota === null || Math.abs(desvio) > 50;
    ctx.fillStyle = descartada ? FORA : '#8b97ab';
    ctx.beginPath();
    ctx.arc(x(a.tempo), y(desvio), descartada ? 1.8 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  let ultimoRotulo = -Infinity;
  let ultima: Amostra | null = null;
  for (const a of visiveis) {
    if (a.nota === null) continue;
    const antes: Amostra | null = ultima;
    ultima = a;
    if (antes?.nota === a.nota && a.tempo - antes.tempo <= EMENDA_MS) {
      ctx.strokeStyle = Math.abs(a.cents) <= 5 ? VERDE : AZUL;
      ctx.beginPath();
      ctx.moveTo(x(antes.tempo), y(antes.cents));
      ctx.lineTo(x(a.tempo), y(a.cents));
      ctx.stroke();
      continue;
    }
    const inicio = Math.max(2, x(a.tempo));
    ctx.strokeStyle = '#aab4c5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(inicio, TOPO);
    ctx.lineTo(inicio, ALTURA - BASE);
    ctx.stroke();
    ctx.lineWidth = 3;
    if (inicio - ultimoRotulo > 30) {
      ctx.fillStyle = '#14326f';
      ctx.fillText(nomeDaNota(a.nota), inicio, 11);
      ultimoRotulo = inicio;
    }
  }
}

export function LinhaDoTempo({ historico, notas, ouvindo, nomeDaNota, onLimpar }: {
  historico: Historico;
  notas: NotaEscutada[];
  ouvindo: boolean;
  nomeDaNota(midi: number): string;
  onLimpar(): void;
}) {
  const t = useT();
  const locale = useIdioma();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [recuo, setRecuo] = useState(0);
  const nome = useRef(nomeDaNota);
  useEffect(() => { nome.current = nomeDaNota; });

  useEffect(() => {
    const alvo = canvas.current;
    if (!alvo) return;
    const pintar = () => {
      const ultima = historico.amostras().at(-1)?.tempo ?? 0;
      // Ouvindo, o gráfico anda com o relógio; parado, fica na última leitura menos o recuo.
      desenhar(alvo, historico, ouvindo ? performance.now() : ultima - recuo, midi => nome.current(midi));
    };
    pintar();
    const observador = new ResizeObserver(pintar);
    observador.observe(alvo);
    if (!ouvindo) return () => observador.disconnect();
    const relogio = window.setInterval(pintar, 50);
    return () => { window.clearInterval(relogio); observador.disconnect(); };
  }, [historico, ouvindo, recuo, notas]);

  const legenda = (cor: string, texto: string) => (
    <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: cor }} />{texto}</span>
  );

  return (
    <section className="bevel-in grid min-w-0 gap-2 bg-white p-3" aria-label={t('afinador.linhaTitulo')}>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[var(--pele-azul)]">{t('afinador.linhaTitulo')}</h2>
        {notas.length > 0 && (
          <button type="button" onClick={() => { setRecuo(0); onLimpar(); }} className="bevel-out min-h-9 cursor-pointer border border-gray-400 bg-[#ece9d8] px-3 text-xs font-bold hover:bg-white">
            {t('afinador.limpar')}
          </button>
        )}
      </div>
      <div className="relative">
        <canvas ref={canvas} role="img" aria-label={t('afinador.linhaAria')} className="block w-full" style={{ height: ALTURA }} />
        {!ouvindo && notas.length === 0 && (
          <p className="absolute inset-0 m-0 flex items-center justify-center px-6 text-center text-sm text-gray-700">{t('afinador.linhaVazia')}</p>
        )}
      </div>
      {!ouvindo && notas.length > 0 && (
        <input
          type="range"
          min={0}
          max={HISTORICO_MS - JANELA_MS}
          step={500}
          value={HISTORICO_MS - JANELA_MS - recuo}
          onChange={e => setRecuo(HISTORICO_MS - JANELA_MS - Number(e.target.value))}
          aria-label={t('afinador.voltarNoTempo')}
          className="h-8 w-full cursor-pointer accent-[#316ac5]"
        />
      )}
      <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-700">
        {legenda(AZUL, t('afinador.legendaReconhecida'))}
        {legenda('#8b97ab', t('afinador.legendaBruta'))}
        {legenda(FORA, t('afinador.legendaFora'))}
      </p>
      <h3 className="mt-1 text-sm font-bold text-[var(--pele-azul)]">{t('afinador.escutadas')}</h3>
      {notas.length === 0 ? <p className="m-0 text-sm text-gray-700">{t('afinador.semNotas')}</p> : (
        <ol className="m-0 flex list-none flex-row-reverse justify-end gap-1.5 overflow-x-auto p-0 pb-1">
          {notas.map(n => {
            const certa = Math.abs(n.cents) <= 5;
            return (
              <li key={n.id} className={`flex min-w-[60px] shrink-0 flex-col items-center rounded-[10px] px-2 py-1.5 tabular-nums ${certa ? 'bg-[#dff1dc] text-[#1c5f1e]' : 'bg-[var(--pele-claro)] text-[var(--pele-azul)]'}`}>
                <strong className="text-base leading-tight">{nomeDaNota(n.nota)}</strong>
                <span className="text-xs">{Math.round(n.cents).toLocaleString(locale, { signDisplay: 'exceptZero' })}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
