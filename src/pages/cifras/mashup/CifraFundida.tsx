import { memo, useEffect, useMemo, useRef } from 'react';
import { Minus, Play, Plus } from 'lucide-react';
import { useT } from '../../../i18n';
import { formatCifraChordHtml, reflowCifraHtml } from '../../../services/cifraUtils';
import { sanitizeCifraHtml } from '../../../services/sanitizeCifraHtml';
import { transposeChordString } from '../../../engine/chordCalculator';
import type { AnaliseMashup, SecaoEmGraus } from '../../../engine/mashup';
import type { BlocoCronometrado, FraseCronometrada } from '../../../engine/mashupSync';
import type { PosicaoNosVideos } from './useMashupPlayer';
import { COR_DA_MUSICA, COR_DO_BLOCO } from './cores';
import '../../../components/Cifras.css';

interface Props {
  analise: AnaliseMashup;
  nomeA: string;
  nomeB: string;
  deslocamento: number;
  aoDeslocar: (passo: number) => void;
  tempos: BlocoCronometrado[];
  tocavel: (i: number) => boolean;
  atual: number;
  posicao: PosicaoNosVideos;
  musicaAtual: 'a' | 'b' | null;
  frasesA: FraseCronometrada[];
  frasesB: FraseCronometrada[];
  seguir: boolean;
  aoTocar: (i: number) => void;
}

function relogio(s: number): string {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

/**
 * O HTML da seção, transposto e quebrado no mesmo formato do visualizador.
 *
 * `reflowCifraHtml` é quem cola o acorde na palavra para a linha poder quebrar no celular sem
 * o acorde escorregar, e é ele também que carimba `data-timing-line` em cada linha: é por
 * esse carimbo que a linha cantada agora acende.
 */
function htmlDaSecao(secao: SecaoEmGraus, semitons: number): string {
  const texto = (secao.texto ?? []).join('\n');
  return sanitizeCifraHtml(reflowCifraHtml(formatCifraChordHtml(texto, semitons), secao.linhaTexto ?? 0));
}

/**
 * O HTML de uma seção, que NÃO renderiza de novo enquanto o texto é o mesmo.
 *
 * Sem o `memo`, cada volta do relógio do player (5 por segundo) rerenderizava a cifra e o
 * React reaplicava o `innerHTML`, trocando os nós: a classe da linha cantada, posta direto no
 * DOM, sumia antes de aparecer na tela.
 */
const HtmlDaSecao = memo(function HtmlDaSecao({ html, musica, className }: { html: string; musica: 'a' | 'b'; className: string }) {
  // Linha sem espaço (a pauta de uma tablatura) rola para o lado em vez de quebrar no meio:
  // o `break-word` do visualizador picava "E|-3-3---5-|" em pedaços soltos na coluna estreita.
  return (
    <div
      className={`${className} overflow-x-auto ![overflow-wrap:normal] ![word-wrap:normal]`}
      data-musica={musica}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

/** A linha da cifra que está sendo cantada no instante `tempo`, pelas frases do timing. */
function linhaNoTempo(frases: FraseCronometrada[], tempo: number | null): number | null {
  if (tempo === null) return null;
  const frase = frases.find(f => tempo >= f.startTime && tempo < f.endTime);
  return frase ? frase.lineIndex : null;
}

/**
 * As duas músicas numa cifra só, na ordem do roteiro e num tom só.
 *
 * Cada bloco traz o rótulo e a cor de quem canta. Nos blocos "as duas juntas" as duas letras
 * ficam lado a lado no computador e uma sobre a outra no celular: a harmonia é a mesma, então
 * qualquer uma das duas linhas de acorde serve para tocar.
 */
export function CifraFundida(p: Props) {
  const t = useT();
  const { analise } = p;
  const raiz = useRef<HTMLDivElement | null>(null);
  const semitonsA = p.deslocamento;
  const semitonsB = analise.transposicaoB + p.deslocamento;

  const blocos = useMemo(() => analise.roteiro.map(bloco => ({
    bloco,
    secaoA: bloco.a !== undefined ? analise.secoesA[bloco.a] : null,
    secaoB: bloco.b !== undefined ? analise.secoesB[bloco.b] : null,
    htmlA: bloco.a !== undefined ? htmlDaSecao(analise.secoesA[bloco.a], semitonsA) : '',
    htmlB: bloco.b !== undefined ? htmlDaSecao(analise.secoesB[bloco.b], semitonsB) : '',
  })), [analise, semitonsA, semitonsB]);

  const linhaA = linhaNoTempo(p.frasesA, p.posicao.a);
  const linhaB = linhaNoTempo(p.frasesB, p.posicao.b);

  // A linha cantada acende por classe, direto no DOM: o HTML da cifra entra pronto por
  // `dangerouslySetInnerHTML`, e regerá-lo a cada 200 ms do relógio seria jogar trabalho fora.
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    el.querySelectorAll('.cifra-line-playing').forEach(n => n.classList.remove('cifra-line-playing'));
    if (p.atual < 0) return;
    const acesas: Element[] = [];
    for (const [musica, linha] of [['a', linhaA], ['b', linhaB]] as const) {
      if (linha === null) continue;
      const alvo = el.querySelector(`[data-mashup-bloco="${p.atual}"] [data-musica="${musica}"] [data-timing-line="${linha}"]`);
      if (alvo) {
        alvo.classList.add('cifra-line-playing');
        acesas.push(alvo);
      }
    }
    if (p.seguir && acesas[0]) acesas[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [p.atual, linhaA, linhaB, p.seguir, blocos]);

  // Mudou de bloco sem linha conhecida ainda: traz o cabeçalho do bloco para a vista.
  useEffect(() => {
    if (!p.seguir || p.atual < 0) return;
    raiz.current?.querySelector(`[data-mashup-bloco="${p.atual}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [p.atual, p.seguir]);

  const tomDoMashup = transposeChordString(analise.tomA.key, p.deslocamento, analise.tomA.preferFlats);
  const rotulo = (s: SecaoEmGraus | null) => (s ? s.label || t('mashup.semRotulo') : '');

  return (
    <div ref={raiz} className="flex flex-col gap-2">
      <div className="bevel-out flex flex-wrap items-center gap-2 bg-[var(--color-winxp-panel)] px-2 py-1 text-xs">
        <span>{t('mashup.tomDoMashup')}</span>
        <button className="bevel-out flex h-7 w-7 pele:w-11 cursor-pointer items-center justify-center bg-[var(--color-winxp-panel)] hover:bg-white" onClick={() => p.aoDeslocar(-1)} aria-label={t('mashup.descerTom')} title={t('mashup.descerTom')}>
          <Minus size={13} />
        </button>
        <strong className="min-w-8 text-center text-sm text-[#002fa7]">{tomDoMashup}</strong>
        <button className="bevel-out flex h-7 w-7 pele:w-11 cursor-pointer items-center justify-center bg-[var(--color-winxp-panel)] hover:bg-white" onClick={() => p.aoDeslocar(1)} aria-label={t('mashup.subirTom')} title={t('mashup.subirTom')}>
          <Plus size={13} />
        </button>
      </div>

      <p className="px-1 text-[11px] leading-snug text-gray-600 pele:text-[13px] pele:text-[var(--vs)]">{t('mashup.roteiroDica')}</p>

      <ol className="flex flex-col gap-2">
        {blocos.map(({ bloco, secaoA, secaoB, htmlA, htmlB }, i) => {
          const cor = COR_DO_BLOCO[bloco.modo];
          const ativo = i === p.atual;
          const tempo = p.tempos[i];
          const trecho = bloco.modo === 'b' ? tempo.b : tempo.a;
          const modo = bloco.modo === 'a' ? 'mashup.blocoA' : bloco.modo === 'b' ? 'mashup.blocoB' : 'mashup.blocoSobrepor';
          return (
            <li
              key={i}
              data-mashup-bloco={i}
              // Preso no topo no celular está o player; a margem impede o cabeçalho de sumir atrás dele.
              className="scroll-mt-56 border-l-4 bg-white pele:overflow-hidden pele:rounded-[14px] lg:scroll-mt-2"
              style={{ borderColor: cor.borda, boxShadow: ativo ? `0 0 0 2px ${cor.borda}` : undefined }}
              data-soando={ativo ? p.musicaAtual ?? undefined : undefined}
            >
              <header className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2 py-1 text-xs" style={{ background: cor.fundo }}>
                <button
                  className="bevel-out flex h-7 w-7 pele:w-11 shrink-0 cursor-pointer items-center justify-center bg-[var(--color-winxp-panel)] hover:bg-white disabled:cursor-default disabled:opacity-40"
                  onClick={() => p.aoTocar(i)}
                  disabled={!p.tocavel(i)}
                  aria-label={t('mashup.tocarDaqui')}
                  title={t('mashup.tocarDaqui')}
                >
                  <Play size={13} />
                </button>
                <span className="font-bold" style={{ color: cor.texto }}>{t(modo)}</span>
                {secaoA && <span><strong style={{ color: COR_DA_MUSICA.a }}>{p.nomeA}</strong> · {rotulo(secaoA)}</span>}
                {secaoA && secaoB && <span className="text-gray-500">+</span>}
                {secaoB && <span><strong style={{ color: COR_DA_MUSICA.b }}>{p.nomeB}</strong> · {rotulo(secaoB)}</span>}
                <span className="ml-auto whitespace-nowrap text-gray-600">
                  {trecho ? `${relogio(trecho.inicio)}–${relogio(trecho.fim)}` : t('mashup.semTrecho')}
                </span>
              </header>
              {bloco.modo === 'sobrepor' && bloco.b !== undefined ? (
                <div className="grid gap-x-4 gap-y-2 p-2 md:grid-cols-2">
                  <div>
                    <div className="mb-0.5 text-[11px] font-bold" style={{ color: COR_DA_MUSICA.a }}>{p.nomeA}</div>
                    <HtmlDaSecao className="cifra-viewer-content" musica="a" html={htmlA} />
                  </div>
                  <div className="border-t border-dashed border-gray-300 pt-2 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                    <div className="mb-0.5 text-[11px] font-bold" style={{ color: COR_DA_MUSICA.b }}>{p.nomeB}</div>
                    <HtmlDaSecao className="cifra-viewer-content" musica="b" html={htmlB} />
                  </div>
                </div>
              ) : (
                <HtmlDaSecao
                  className="cifra-viewer-content p-2"
                  musica={bloco.modo === 'b' ? 'b' : 'a'}
                  html={bloco.modo === 'b' ? htmlB : htmlA}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
