import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useT } from '../../../i18n';
import { YouTubeJsGate } from '../../../components/YouTubeJsGate';
import { COR_DA_MUSICA } from './cores';

interface Props {
  nomeA: string;
  nomeB: string;
  temVideoA: boolean;
  temVideoB: boolean;
  wrapA: (el: HTMLDivElement | null) => void;
  wrapB: (el: HTMLDivElement | null) => void;
  permitido: boolean;
  prontos: boolean;
  /** Qual das duas está soando agora: nunca as duas. */
  musicaAtual: 'a' | 'b' | null;
  rotuloAtual: string | null;
  tocando: boolean;
  podeTocar: boolean;
  velocidadeB: number;
  seguir: boolean;
  avisos: string[];
  aoTocar: () => void;
  aoPausar: () => void;
  aoAnterior: () => void;
  aoProximo: () => void;
  aoSeguir: (valor: boolean) => void;
}

const BOTAO = 'bevel-out flex h-8 w-9 pele:w-11 cursor-pointer items-center justify-center bg-[var(--color-winxp-panel)] text-black hover:bg-white disabled:cursor-default disabled:opacity-40 active:border-b-white active:border-l-gray-500 active:border-r-white active:border-t-gray-500';

function Video({ nome, cor, ativo, temVideo, wrap }: {
  nome: string;
  cor: string;
  ativo: boolean;
  temVideo: boolean;
  wrap: (el: HTMLDivElement | null) => void;
}) {
  const t = useT();
  return (
    <figure className="m-0 flex min-w-0 flex-col gap-0.5">
      <figcaption className="truncate text-[11px] font-bold" style={{ color: cor }}>{nome}</figcaption>
      <div
        className="relative aspect-video w-full overflow-hidden bg-black"
        // A moldura colorida diz, sem precisar ler, qual das duas está soando agora.
        style={{ outline: ativo ? `3px solid ${cor}` : '1px solid #888', outlineOffset: ativo ? 0 : -1 }}
      >
        <div ref={wrap} className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />
        {!temVideo && (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-300">{t('mashup.semVideo')}</span>
        )}
      </div>
    </figure>
  );
}

/**
 * Os dois vídeos e o transporte do mashup.
 *
 * No celular ele fica preso no topo da tela, com os vídeos lado a lado, para a cifra rolar
 * por baixo; no computador vira a coluna da direita, com os vídeos um sobre o outro. É o
 * MESMO elemento nos dois casos, só o layout muda: remontar trocaria os iframes e cortaria o
 * som no meio da música.
 */
export function PlayerDoMashup(p: Props) {
  const t = useT();
  const musica = p.tocando ? p.musicaAtual : null;
  return (
    <div className="bevel-out flex flex-col gap-1.5 bg-[var(--color-winxp-panel)] p-1.5">
      {p.permitido ? (
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
          <Video nome={p.nomeA} cor={COR_DA_MUSICA.a} ativo={musica === 'a'} temVideo={p.temVideoA} wrap={p.wrapA} />
          <Video nome={p.nomeB} cor={COR_DA_MUSICA.b} ativo={musica === 'b'} temVideo={p.temVideoB} wrap={p.wrapB} />
        </div>
      ) : (
        <YouTubeJsGate compact className="bevel-in bg-white" />
      )}

      <div className="flex items-center gap-1">
        <button className={BOTAO} onClick={p.aoAnterior} disabled={!p.prontos || !p.podeTocar} title={t('mashup.anterior')} aria-label={t('mashup.anterior')}>
          <SkipBack size={15} />
        </button>
        <button
          className={`${BOTAO} w-11 pele:w-14 pele:bg-[var(--pele-acento)] pele:text-white`}
          onClick={p.tocando ? p.aoPausar : p.aoTocar}
          disabled={!p.prontos || !p.podeTocar}
          title={p.tocando ? t('mashup.pausar') : t('mashup.tocarMashup')}
          aria-label={p.tocando ? t('mashup.pausar') : t('mashup.tocarMashup')}
        >
          {p.tocando ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <button className={BOTAO} onClick={p.aoProximo} disabled={!p.prontos || !p.podeTocar} title={t('mashup.proximo')} aria-label={t('mashup.proximo')}>
          <SkipForward size={15} />
        </button>
        <span className="ml-1 min-w-0 flex-1 truncate text-xs" aria-live="polite">
          {p.rotuloAtual ? t('mashup.tocandoAgora', { bloco: p.rotuloAtual }) : ''}
        </span>
      </div>

      {p.velocidadeB !== 1 && musica === 'b' && (
        <p className="text-[11px] text-gray-600">{t('mashup.velocidadeConvidada', { vel: p.velocidadeB })}</p>
      )}

      <label className="flex items-center gap-1.5 text-[11px] pele:min-h-10 pele:gap-2.5 pele:text-sm">
        <input type="checkbox" className="pele:h-5 pele:w-5" checked={p.seguir} onChange={e => p.aoSeguir(e.target.checked)} />
        {t('mashup.seguirCifra')}
      </label>
      {p.avisos.map(aviso => <p key={aviso} className="text-[11px] leading-snug text-[#8a5a00]">{aviso}</p>)}
    </div>
  );
}
