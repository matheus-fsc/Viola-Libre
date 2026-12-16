import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Sparkles, Loader2 } from 'lucide-react';
import { useT } from '../../i18n';
import { tipoDeFalha, type TipoDeFalha } from '../../services/falhaDeRede';
import { FalhaAoCarregar } from '../../components/FalhaAoCarregar';
import { useSeo } from '../../hooks/useSeo';
import { useYouTubeJsAllowed } from '../../hooks/useYouTubeJsAllowed';
import { YouTubeJsGate } from '../../components/YouTubeJsGate';
import { loadYouTubeApi, type YTPlayer } from '../../services/youtubeApi';
import { transposeChordString } from '../../engine/chordCalculator';
import { lerCifraGerada, lerPedido, type CifraGerada, type Pedido } from '../../services/gerar';

/** Abaixo disso o acorde aparece apagado: é o trecho em que o reconhecimento mais erra. */
const DUVIDOSO = 0.75;

type Acorde = CifraGerada['chords'][number];
interface Linha { inicio: number; fim: number; texto: string | null; acordes: { col: number; nome: string; duvidoso: boolean }[]; molde?: string; rotulo?: boolean }

/** Monta a cifra: cada frase da letra com os acordes que tocam nela, na coluna proporcional ao tempo. */
function montarLinhas(c: CifraGerada, tom: number): Linha[] {
  const acordes = c.chords.filter(a => a[2] !== '-');
  const nome = (a: Acorde) => (tom ? transposeChordString(a[2], tom, false) : a[2]);
  const dentro = (a: number, b: number) => acordes.filter(x => x[0] < b - 0.15 && x[1] > a + 0.15);
  const linhas: Linha[] = [];
  const instrumental = (a: number, b: number) => {
    const cs = dentro(a, b);
    if (!cs.length) return;
    let col = 0;
    const marcas = cs.filter((x, i) => i === 0 || x[2] !== cs[i - 1][2]).map(x => {
      const m = { col, nome: nome(x), duvidoso: x[3] < DUVIDOSO };
      col += m.nome.length + 2;
      return m;
    });
    linhas.push({ inicio: a, fim: b, texto: null, acordes: marcas });
  };
  let ultimo = 0;
  for (const [i, a, b] of c.phrases) {
    if (a - ultimo > 2.5) instrumental(ultimo, a);
    const texto = c.lines[i] ?? '';
    const largura = Math.max(texto.length, 1);
    let livre = 0;
    const marcas = dentro(a, b).map(x => {
      const n = nome(x);
      const col = Math.max(livre, Math.round(((Math.max(x[0], a) - a) / Math.max(b - a, 0.01)) * largura));
      livre = col + n.length + 1;
      return { col, nome: n, duvidoso: x[3] < DUVIDOSO };
    });
    linhas.push({ inicio: a, fim: b, texto, acordes: marcas });
    ultimo = b;
  }
  if (c.duration - ultimo > 2.5) instrumental(ultimo, c.duration);
  return linhas;
}

/**
 * Linhas da cifra publicada: cada linha do <pre>, com os acordes em <b>. O tempo vem das
 * frases do timing; rótulos ([Parte A]) e linhas vazias não têm tempo e não acendem.
 */
function linhasDaCifra(c: CifraGerada, tom: number): Linha[] {
  const tempos = new Map(c.timing!.phrases.map(p => [p.lineIndex, p]));
  const confianca = new Map(c.timing!.chordTimes.map(t => [`${t.lineIndex}:${t.chordIndex}`, t.confidence]));
  const html = c.cifra_html!.replace(/^<pre>|<\/pre>$/g, '');
  return html.split('\n').map((linha, i) => {
    const t = tempos.get(i);
    const partes: Linha['acordes'] = [];
    let texto = '', k = 0;
    // Texto e acordes intercalados, na ordem: o acorde vira marca na coluna em que estava.
    for (const pedaco of linha.split(/(<b>[^<]*<\/b>)/)) {
      const m = pedaco.match(/^<b>([^<]*)<\/b>$/);
      const limpo = (m ? m[1] : pedaco).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      if (m) {
        const nome = tom ? transposeChordString(limpo, tom, false) : limpo;
        partes.push({ col: texto.length, nome, duvidoso: (confianca.get(`${i}:${k++}`) ?? 1) < DUVIDOSO });
        texto += nome;
      } else texto += limpo;
    }
    const ehRotulo = /^\[.*\]$/.test(linha);
    return { inicio: t?.startTime ?? -1, fim: t?.endTime ?? -1, texto: partes.length ? null : linha, acordes: partes, molde: partes.length ? texto : undefined, rotulo: ehRotulo };
  });
}

const LinhaDeAcordes: React.FC<{ marcas: Linha['acordes'] }> = ({ marcas }) => {
  const partes: React.ReactNode[] = [];
  let cursor = 0;
  marcas.forEach((m, k) => {
    if (m.col > cursor) partes.push(' '.repeat(m.col - cursor));
    partes.push(<b key={k} className={m.duvidoso ? 'opacity-45' : undefined}>{m.nome}</b>);
    cursor = Math.max(cursor, m.col) + m.nome.length;
  });
  return <div className="text-[var(--color-winxp-blue-dark)] font-bold">{partes}</div>;
};

/** Linha de compassos ("| C   | Am  F |"): as barras ficam cinza, os acordes em destaque. */
const LinhaComBarras: React.FC<{ linha: Linha }> = ({ linha }) => {
  const partes: React.ReactNode[] = [];
  let cursor = 0;
  linha.acordes.forEach((m, k) => {
    if (m.col > cursor) partes.push(<span key={`s${k}`} className="text-gray-400">{linha.molde!.slice(cursor, m.col)}</span>);
    partes.push(<b key={k} className={`text-[var(--color-winxp-blue-dark)] ${m.duvidoso ? 'opacity-45' : ''}`}>{m.nome}</b>);
    cursor = m.col + m.nome.length;
  });
  partes.push(<span key="fim" className="text-gray-400">{linha.molde!.slice(cursor)}</span>);
  return <div>{partes}</div>;
};

export const GerarVerPage: React.FC = () => {
  const { videoId = '' } = useParams();
  const t = useT();
  const [cifra, setCifra] = useState<CifraGerada | null>(null);
  const [pedido, setPedido] = useState<Pedido | null | 'nenhum'>(null);
  const [falha, setFalha] = useState<Exclude<TipoDeFalha, 'inexistente'> | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [tom, setTom] = useState(0);
  const [agora, setAgora] = useState(0);
  const [seguir, setSeguir] = useState(true);
  const permitido = useYouTubeJsAllowed();
  const alvo = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const tocando = useRef(false);
  const linhasEl = useRef<(HTMLDivElement | null)[]>([]);

  useSeo({
    title: cifra ? t('gerar.tituloCifra', { musica: cifra.title, artista: cifra.artist }) : t('gerar.titulo'),
    description: t('gerar.descricaoSeo'),
    path: `/cifras/gerar/${videoId}`,
    // Conteúdo de máquina, sem revisão: não entra no índice como se fosse cifra do acervo.
    noindex: true,
  });

  useEffect(() => {
    let vivo = true;
    let timer = 0;
    const carregar = async () => {
      try {
        const c = await lerCifraGerada(videoId);
        if (vivo) setCifra(c);
      } catch {
        try {
          const p = await lerPedido(videoId);
          if (!vivo) return;
          setPedido(p);
          if (p.status === 'fila' || p.status === 'claimed') timer = window.setTimeout(carregar, 8000);
        } catch (err) {
          if (!vivo) return;
          const tipo = tipoDeFalha(err);
          if (tipo === 'inexistente') setPedido('nenhum');
          else setFalha(tipo);
        }
      }
    };
    carregar();
    return () => { vivo = false; window.clearTimeout(timer); };
  }, [videoId, tentativa]);

  useEffect(() => {
    if (!cifra || !permitido || !alvo.current) return;
    let vivo = true;
    loadYouTubeApi().then(YT => {
      if (!vivo || !alvo.current) return;
      player.current = new YT.Player(alvo.current, {
        videoId, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: { onStateChange: e => { tocando.current = e.data === 1; } },
      });
    }).catch(() => undefined);
    let raf = 0;
    const passo = () => {
      raf = requestAnimationFrame(passo);
      const p = player.current;
      if (p?.getCurrentTime) setAgora(p.getCurrentTime() || 0);
    };
    raf = requestAnimationFrame(passo);
    return () => { vivo = false; cancelAnimationFrame(raf); player.current?.destroy(); player.current = null; };
  }, [cifra, permitido, videoId]);

  // A cifra pronta (a mesma do acervo) quando vier; senão a montagem antiga, por frase.
  const linhas = useMemo(() => (cifra ? (cifra.cifra_html && cifra.timing ? linhasDaCifra(cifra, tom) : montarLinhas(cifra, tom)) : []), [cifra, tom]);
  const atual = linhas.findIndex(l => agora >= l.inicio - 0.05 && agora < l.fim);
  const acordeAgora = cifra?.chords.find(a => agora >= a[0] && agora < a[1]);

  useEffect(() => {
    if (seguir && tocando.current && atual >= 0) linhasEl.current[atual]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [atual, seguir]);

  const irPara = (s: number) => { player.current?.seekTo(s, true); player.current?.playVideo(); };

  const titulo = (
    <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center gap-2 font-bold text-sm mb-2 rounded-t select-none">
      <Sparkles size={16} aria-hidden="true" />
      <h1 className="font-bold text-sm truncate">{cifra ? `${cifra.title} · ${cifra.artist}` : t('gerar.titulo')}</h1>
      <Link to="/cifras/gerar" className="ml-auto text-[11px] font-normal underline shrink-0">{t('gerar.voltar')}</Link>
    </div>
  );

  if (!cifra) {
    const p = pedido && pedido !== 'nenhum' ? pedido : null;
    return (
      <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2">
        {titulo}
        <div className="bevel-out p-3 max-w-xl mx-auto w-full text-[12px] flex flex-col gap-2">
          {falha && <FalhaAoCarregar tipo={falha} titulo={t('cifra.falhaAoCarregar')} onRepetir={() => { setFalha(null); setTentativa(n => n + 1); }} />}
          {!falha && pedido === null && <p className="flex items-center gap-2"><Loader2 size={14} className="animate-spin" />{t('gerar.carregando')}</p>}
          {pedido === 'nenhum' && <p>{t('gerar.naoPedida')}</p>}
          {p && (p.status === 'failed'
            ? <p className="text-[var(--color-winxp-red)]">{t(p.reason === 'longo' ? 'gerar.longoDemais' : p.reason === 'indisponivel' ? 'gerar.indisponivel' : 'gerar.erroGeral')}</p>
            : <p className="flex items-center gap-2"><Loader2 size={14} className="animate-spin" />
                {p.status === 'claimed' ? t('gerar.gerandoAgora') : t('gerar.esperaFila', { posicao: p.position, minutos: Math.max(1, Math.round((p.eta_seconds ?? 0) / 60)) })}
              </p>)}
          <Link to="/cifras/gerar" className="underline text-[var(--color-winxp-blue)]">{t('gerar.voltar')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2 overflow-hidden">
      {titulo}
      <p className="bg-[#ffffe1] border border-[#c9b458] px-2 py-1 text-[11px] leading-snug mb-2">
        <strong>{t('gerar.avisoCifraForte')}</strong> {t('gerar.avisoCifra')}{' '}
        {cifra.letra === 'LRCLIB' ? t('gerar.letraBanco') : cifra.letra === 'whisper' ? t('gerar.letraMaquina') : t('gerar.semLetra')}
      </p>
      <div className="flex flex-col md:flex-row gap-2 min-h-0 flex-1">
        <div className="flex flex-col gap-2 md:w-[340px] shrink-0">
          <div className="bevel-in bg-black aspect-video w-full">
            {permitido ? <div ref={alvo} className="w-full h-full" /> : <YouTubeJsGate className="h-full bg-white" />}
          </div>
          <div className="bevel-out p-2 flex items-center gap-3 text-[11px]">
            <div className="text-center min-w-[90px]">
              <div className="text-gray-600">{t('gerar.acordeAgora')}</div>
              <div className={`font-mono font-bold text-3xl text-[var(--color-winxp-blue-dark)] ${acordeAgora && acordeAgora[3] < DUVIDOSO ? 'opacity-50' : ''}`}>
                {acordeAgora && acordeAgora[2] !== '-' ? (tom ? transposeChordString(acordeAgora[2], tom, false) : acordeAgora[2]) : '–'}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="flex items-center gap-1">{t('gerar.tom')}
                <select value={tom} onChange={e => setTom(Number(e.target.value))} className="bevel-in bg-white px-1">
                  {Array.from({ length: 13 }, (_, k) => k - 6).map(k => <option key={k} value={k}>{k > 0 ? `+${k}` : k}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={seguir} onChange={e => setSeguir(e.target.checked)} />{t('gerar.rolarJunto')}</label>
              <span className="text-gray-600">{[cifra.bpm && `${Math.round(cifra.bpm)} BPM`, cifra.compasso && `${cifra.compasso}/4`].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
        </div>
        <div className="bevel-in bg-white flex-1 min-h-[240px] overflow-auto p-2 font-mono text-[13px] leading-snug cifra-viewer-content" style={{ whiteSpace: "pre" }}>
          {linhas.map((l, k) => (
            <div key={k} ref={el => { linhasEl.current[k] = el; }} onClick={() => l.inicio >= 0 && irPara(l.inicio)}
                 className={`cursor-pointer px-1 border-l-[3px] ${k === atual ? 'bg-[#ece0ff] border-[#316ac5]' : 'border-transparent hover:bg-gray-50'}`}>
              {l.molde !== undefined ? <LinhaComBarras linha={l} />
                : l.rotulo ? <div className="font-bold text-gray-600 mt-1">{l.texto}</div>
                : <>
                    {l.texto === null && <div className="italic text-gray-500">[{t('gerar.instrumental')}]</div>}
                    <LinhaDeAcordes marcas={l.acordes} />
                    {l.texto !== null && <div>{l.texto || ' '}</div>}
                  </>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
