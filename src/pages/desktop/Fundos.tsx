import { useEffect, useRef } from 'react';
import { usePeriodo } from '../../hooks/usePeriodo';
import { useAnimacoesDesligadas } from '../../stores/useDesempenhoStore';
import type { Tema } from '../../stores/useTemaStore';
import './fundos.css';

/**
 * Papel de parede: a colina do XP redesenhada em SVG.
 *
 * A "Bliss" original é uma fotografia da Microsoft e não pode ser embutida num projeto
 * publicado sob AGPL. Redesenhá-la resolve o direito autoral e é melhor tecnicamente: não
 * há download, e vetor não pixeliza em tela nenhuma. O ArtistList já desenha as bandeiras
 * de gênero assim — é o idioma da casa.
 *
 * Só a cena, sem posicionamento: quem chama decide onde ela mora. O desfoque de fundo das
 * outras abas embrulha isto num elemento com `filter`, e elemento filtrado vira bloco
 * contentor de descendente `fixed` — um `fixed` aqui dentro se ancoraria no lugar errado.
 */
const BlissScene: React.FC = () => (
  <svg width="100%" height="100%" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="vl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c5fbe" />
          <stop offset="45%" stopColor="#4b95dd" />
          <stop offset="80%" stopColor="#a8d4f2" />
          <stop offset="100%" stopColor="#d8ecfa" />
        </linearGradient>
        <linearGradient id="vl-hill" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#9ccf4a" />
          <stop offset="40%" stopColor="#6fae2c" />
          <stop offset="100%" stopColor="#3f7a17" />
        </linearGradient>
        <linearGradient id="vl-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8fc44a" />
          <stop offset="100%" stopColor="#5d9a28" />
        </linearGradient>
        {/* Nuvem de cúmulo é borda macia — mas blur demais vira névoa, não nuvem. */}
        <filter id="vl-cloud" x="-40%" y="-60%" width="180%" height="240%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <rect width="1200" height="800" fill="url(#vl-sky)" />

      {/* Deslocadas pro centro/direita: a coluna de ícones mora na esquerda e nuvem atrás
          de label branca custa legibilidade. */}
      <g fill="#ffffff" filter="url(#vl-cloud)">
        <g opacity="0.92">
          <ellipse cx="470" cy="140" rx="92" ry="26" />
          <ellipse cx="432" cy="122" rx="52" ry="24" />
          <ellipse cx="508" cy="120" rx="60" ry="21" />
        </g>
        <g opacity="0.8">
          <ellipse cx="905" cy="98" rx="112" ry="24" />
          <ellipse cx="952" cy="82" rx="64" ry="21" />
          <ellipse cx="856" cy="84" rx="52" ry="18" />
        </g>
        <g opacity="0.45">
          <ellipse cx="690" cy="268" rx="96" ry="15" />
          <ellipse cx="1120" cy="205" rx="84" ry="14" />
        </g>
      </g>

      {/* Colina de trás: dá profundidade e evita o horizonte reto de gráfico. */}
      <path d="M0 560 C 220 500, 430 512, 660 548 C 850 578, 1030 566, 1200 528 L1200 800 L0 800 Z"
            fill="url(#vl-hill-far)" opacity="0.85" />
      {/* Colina principal, com a curva em S que é a assinatura da imagem original. */}
      <path d="M0 660 C 260 556, 520 596, 760 640 C 950 675, 1080 668, 1200 632 L1200 800 L0 800 Z"
            fill="url(#vl-hill)" />
      {/* Realce de luz raspando o topo da colina. */}
      <path d="M0 660 C 260 556, 520 596, 760 640 C 950 675, 1080 668, 1200 632"
            fill="none" stroke="#c3e77a" strokeWidth="3" opacity="0.5" />
  </svg>
);

/** A mesma colina, com nuvens que andam e o céu da hora que o aparelho marca. */
const CeuDoHorario: React.FC = () => {
  const periodo = usePeriodo();
  return (
    <div className="vl-ceu" data-periodo={periodo}>
      <div className="vl-ceu-estrelas" />
      <div className="vl-ceu-astro" />
      {/* Atraso negativo: a página já abre com nuvens no meio do caminho. */}
      <span className="vl-ceu-nuvem" style={{ left: '8%', top: '9%', animationDuration: '190s', animationDelay: '-90s' }} />
      <span className="vl-ceu-nuvem" style={{ left: '62%', top: '24%', animationDuration: '260s', animationDelay: '-150s' }} />
      <span className="vl-ceu-nuvem" style={{ left: '30%', top: '42%', animationDuration: '220s', animationDelay: '-60s' }} />
      <svg className="vl-ceu-colinas" viewBox="0 0 375 260" preserveAspectRatio="none">
        <path fill="var(--colina-longe)" d="M0 120 C90 60 180 70 375 130 V260 H0Z" />
        <path fill="var(--colina-meio)" d="M0 170 C120 90 250 110 375 190 V260 H0Z" />
        <path fill="var(--colina-perto)" d="M0 190 C80 180 220 130 375 215 V260 H0Z" />
      </svg>
    </div>
  );
};

/**
 * Seis cordas que vibram ao toque.
 *
 * O desenho só roda enquanto alguma corda se mexe: parada, a tela não gasta nada. Os gestos
 * são ouvidos na janela porque o fundo fica atrás de tudo e nunca recebe o toque.
 */
const CordasVivas: React.FC<{ parado?: boolean }> = ({ parado = false }) => {
  const telaRef = useRef<HTMLCanvasElement>(null);
  const imovel = useAnimacoesDesligadas() || parado;

  useEffect(() => {
    const tela = telaRef.current;
    const g = tela?.getContext('2d');
    if (!tela || !g) return;
    const cordas = [0, 1, 2, 3, 4, 5].map(i => ({ x: 0.1 + i * 0.16, grossura: 4 - i * 0.5, giro: 30 + i * 8, forca: 0, tempo: 0 }));
    let largura = 0, altura = 0, quadro = 0, anterior = 0;
    let ultimoX: number | null = null;

    const desenhar = () => {
      g.clearRect(0, 0, largura, altura);
      for (const c of cordas) {
        const desvio = c.forca * Math.sin(c.tempo * c.giro);
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const x = c.x * largura + desvio * (Math.sin(Math.PI * u) + 0.35 * Math.sin(3 * Math.PI * u));
          if (i) g.lineTo(x, u * altura); else g.moveTo(x, 0);
        }
        g.lineWidth = c.grossura;
        g.strokeStyle = `rgba(255, 226, 170, ${0.34 + Math.min(0.5, c.forca / 12)})`;
        g.stroke();
      }
    };
    const passo = (agora: number) => {
      const dt = Math.min(0.05, (agora - anterior) / 1000);
      anterior = agora;
      for (const c of cordas) {
        c.tempo += dt;
        c.forca = c.forca < 0.15 ? 0 : c.forca * Math.exp(-1.3 * dt);
      }
      desenhar();
      quadro = cordas.some(c => c.forca > 0) ? requestAnimationFrame(passo) : 0;
    };
    const tocar = (corda: (typeof cordas)[number], forca: number) => {
      corda.forca = forca;
      corda.tempo = 0;
      if (!quadro) { anterior = performance.now(); quadro = requestAnimationFrame(passo); }
    };
    const medir = () => {
      const escala = Math.min(2, window.devicePixelRatio || 1);
      largura = tela.clientWidth;
      altura = tela.clientHeight;
      tela.width = largura * escala;
      tela.height = altura * escala;
      g.setTransform(escala, 0, 0, escala, 0, 0);
      desenhar();
    };
    const aoTocar = (e: PointerEvent) => {
      const x = e.clientX / largura;
      tocar(cordas.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)), 13);
      ultimoX = x;
    };
    const aoMover = (e: PointerEvent) => {
      const x = e.clientX / largura;
      if (ultimoX !== null) for (const c of cordas) if ((ultimoX - c.x) * (x - c.x) < 0) tocar(c, 9);
      ultimoX = x;
    };

    const observador = new ResizeObserver(medir);
    observador.observe(tela);
    if (!imovel) {
      window.addEventListener('pointerdown', aoTocar, { passive: true });
      window.addEventListener('pointermove', aoMover, { passive: true });
    }
    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
      window.removeEventListener('pointerdown', aoTocar);
      window.removeEventListener('pointermove', aoMover);
    };
  }, [imovel]);

  return <div className="vl-cordas"><canvas ref={telaRef} /></div>;
};

/** Atrás do quadro em xilogravura: papel liso da cor do céu da hora. */
const PapelDeCordel: React.FC = () => <div className="vl-papel absolute inset-0" />;

/** O papel de parede do tema. Preenche quem o contém; `parado` é para o fundo desfocado das abas. */
export const FundoDoTema: React.FC<{ tema: Tema; parado?: boolean }> = ({ tema, parado = false }) => (
  <div className={`absolute inset-0 ${parado ? 'vl-fundo-parado' : ''}`}>
    {tema === 'cordel' ? <PapelDeCordel /> : tema === 'ceu' ? <CeuDoHorario /> : tema === 'cordas' ? <CordasVivas parado={parado} /> : <BlissScene />}
  </div>
);
