import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PedidoProgresso } from './PedidoProgresso';
import { Sparkles, Search, Clock, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { useT } from '../../i18n';
import { useSeo } from '../../hooks/useSeo';
import { isAbortError } from '../../services/api';
import {
  buscarVideos, destinoDaCifra, idDoVideo, lembrarPedido, lerPainel, LIMITE_SEGUNDOS, meusPedidos, solicitar,
  type Painel, type Pedido, type VideoEncontrado,
} from '../../services/gerar';

const duracao = (s: number | null | undefined) =>
  s == null ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

const botaoPrincipal = 'bevel-out bg-[#316ac5] text-white px-3 py-1 text-[12px] font-bold min-h-[32px] hover:brightness-110 disabled:opacity-50 inline-flex items-center gap-1';

const Miniatura: React.FC<{ id: string; className?: string }> = ({ id, className = '' }) => (
  <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy"
       className={`aspect-video object-cover bg-black shrink-0 ${className}`} />
);

/** Situação de um vídeo que já tem pedido, como etiqueta curta. */
const Etiqueta: React.FC<{ pedido: Pedido }> = ({ pedido }) => {
  const t = useT();
  const [cor, texto] =
    pedido.status === 'done' ? ['text-[var(--color-winxp-green)] border-[var(--color-winxp-green)]', t('gerar.jaGerada')]
    : pedido.status === 'claimed' ? ['text-[var(--color-winxp-blue)] border-[var(--color-winxp-blue)]', t('gerar.gerandoAgora')]
    : pedido.status === 'fila' ? ['text-[var(--color-winxp-blue)] border-[var(--color-winxp-blue)]', t('gerar.naFila', { posicao: pedido.position })]
    : ['text-[var(--color-winxp-red)] border-[var(--color-winxp-red)]', t('gerar.falhou')];
  return <span className={`inline-block mt-1 border px-1.5 text-[10px] font-bold ${cor}`}>{texto}</span>;
};

export const GerarPage: React.FC = () => {
  const t = useT();
  useSeo({ title: t('gerar.titulo'), description: t('gerar.descricaoSeo'), path: '/cifras/gerar' });

  const [params] = useSearchParams();
  const [termo, setTermo] = useState(() => params.get('q') ?? '');
  const [resultados, setResultados] = useState<VideoEncontrado[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Janela do pedido aberto: abre ao solicitar e ao clicar num pedido em andamento.
  const [janela, setJanela] = useState<{ id: string; titulo: string } | null>(null);
  const abortar = useRef<AbortController | null>(null);

  const atualizarPainel = useCallback(() => {
    lerPainel().then(setPainel).catch(() => undefined);
  }, []);

  useEffect(() => {
    atualizarPainel();
    // Andar da fila sem recarregar a página; pausa quando a aba está escondida.
    const id = window.setInterval(() => { if (!document.hidden) atualizarPainel(); }, 5000);
    return () => window.clearInterval(id);
  }, [atualizarPainel]);

  const buscar = async (e?: React.FormEvent, texto?: string) => {
    e?.preventDefault();
    const q = (texto ?? termo).trim();
    if (q.length < 2) return;
    abortar.current?.abort();
    const controle = new AbortController();
    abortar.current = controle;
    setBuscando(true);
    setErro(null);
    try {
      setResultados(await buscarVideos(idDoVideo(q) ?? q, controle.signal));
    } catch (err) {
      if (isAbortError(err)) return;
      const status = (err as { response?: { status?: number } }).response?.status;
      setErro(status === 503 ? t('gerar.buscaIndisponivel') : status === 429 ? t('gerar.devagar') : t('gerar.buscaFalhou'));
    } finally {
      if (abortar.current === controle) setBuscando(false);
    }
  };

  // Veio da busca do acervo ou da área de trabalho com um termo: já busca no YouTube.
  const inicial = useRef(params.get('q'));
  useEffect(() => {
    if (inicial.current) void buscar(undefined, inicial.current);
    inicial.current = null;
    // Só na entrada; buscas seguintes vêm do formulário.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pedir = async (video: VideoEncontrado) => {
    setEnviando(video.video_id);
    setAviso(null);
    try {
      const pedido = await solicitar(video.video_id);
      lembrarPedido(video.video_id);
      setJanela({ id: video.video_id, titulo: video.title });
      setResultados(r => r?.map(v => (v.video_id === video.video_id ? { ...v, pedido } : v)) ?? r);
      atualizarPainel();
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      setAviso(status === 422 ? t('gerar.longoDemais') : status === 429 ? t('gerar.filaCheia') : t('gerar.pedidoFalhou'));
    } finally {
      setEnviando(null);
    }
  };

  const meus = new Set(meusPedidos());
  const grupo = (titulo: string, itens: Painel['fila'], icone: React.ReactNode, pronto = false) =>
    itens.length > 0 && (
      <div>
        <h3 className="text-[11px] font-bold uppercase text-gray-600 mt-2 mb-1 flex items-center gap-1">{icone}{titulo} ({itens.length})</h3>
        <ul className="flex flex-col divide-y divide-gray-300">
          {itens.map((v, i) => (
            <li key={v.video_id} className="flex items-center gap-2 py-1.5">
              <Miniatura id={v.video_id} className="w-16" />
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-bold truncate">{v.title || v.video_id}</div>
                <div className="text-[11px] text-gray-600 truncate">
                  {!pronto && titulo === t('gerar.grupoFila') ? `${i + 1}ª · ` : ''}{v.channel}
                  {meus.has(v.video_id) && <span className="ml-1 text-[var(--color-winxp-blue)] font-bold">· {t('gerar.seuPedido')}</span>}
                </div>
              </div>
              {pronto
                ? <button className={botaoPrincipal} onClick={() => setJanela({ id: v.video_id, titulo: v.title || v.video_id })}>{t('gerar.abrir')}</button>
                : meus.has(v.video_id) && <button className={botaoPrincipal} onClick={() => setJanela({ id: v.video_id, titulo: v.title || v.video_id })}>{t('gerar.acompanhar')}</button>}
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2 overflow-y-auto">
      <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center gap-2 font-bold text-sm mb-2 rounded-t select-none">
        <Sparkles size={16} aria-hidden="true" />
        <h1 className="font-bold text-sm">{t('gerar.titulo')}</h1>
        <span className="text-[10px] font-normal bg-white/20 px-1">beta</span>
        <Link to="/cifras" className="ml-auto text-[11px] font-normal underline">{t('gerar.voltarAcervo')}</Link>
      </div>

      <div className="flex flex-col gap-2 max-w-3xl w-full mx-auto">
        <p className="bg-[#ffffe1] border border-[#c9b458] px-2 py-1.5 text-[12px] leading-snug">
          <strong>{t('gerar.avisoForte')}</strong> {t('gerar.avisoTexto')}
        </p>
        {painel?.processando === false && (
          <p role="status" className="bg-[#fde8e8] border border-[var(--color-winxp-red)] px-2 py-1.5 text-[12px] leading-snug">
            <strong>{t('gerar.semProcessamentoForte')}</strong> {t('gerar.semProcessamentoTexto')}
          </p>
        )}

        <section className="bevel-out bg-[var(--color-winxp-bg)] p-2">
          <h2 className="text-[12px] font-bold text-[var(--color-winxp-blue-dark)] mb-1">{t('gerar.passo1')}</h2>
          <form onSubmit={buscar} className="flex gap-1" role="search">
            <input value={termo} onChange={e => setTermo(e.target.value)} placeholder={t('gerar.placeholder')}
                   aria-label={t('gerar.placeholder')} enterKeyHint="search" maxLength={200}
                   className="bevel-in bg-white flex-1 min-w-0 px-2 py-1 text-[13px] min-h-[32px]" />
            <button className={botaoPrincipal} disabled={buscando}>
              {buscando ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} {t('gerar.buscar')}
            </button>
          </form>
          {erro && <p className="text-[12px] text-[var(--color-winxp-red)] mt-1">{erro}</p>}
        </section>

        {resultados && (
          <section className="bevel-out bg-[var(--color-winxp-bg)] p-2">
            <h2 className="text-[12px] font-bold text-[var(--color-winxp-blue-dark)] mb-1">{t('gerar.passo2')}</h2>
            {aviso && <p className="text-[12px] text-[var(--color-winxp-red)] mb-1">{aviso}</p>}
            {resultados.length === 0 ? <p className="text-[12px] text-gray-600">{t('gerar.nada')}</p> : (
              <ul className="bevel-in bg-white flex flex-col divide-y divide-gray-200">
                {resultados.map(v => {
                  const longo = (v.duration ?? 0) > LIMITE_SEGUNDOS;
                  const p = v.pedido;
                  const podePedir = !p || p.status === 'failed';
                  return (
                    <li key={v.video_id} className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-1.5">
                      <Miniatura id={v.video_id} className="w-24 sm:w-32" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-bold leading-tight">{v.title}</div>
                        <div className="text-[11px] text-gray-600">{v.channel}{v.duration ? ` · ${duracao(v.duration)}` : ''}</div>
                        {p && <Etiqueta pedido={p} />}
                        {longo && <div className="text-[11px] text-[var(--color-winxp-red)]">{t('gerar.longoDemais')}</div>}
                      </div>
                      <div className="w-full sm:w-auto flex justify-end">
                        {p?.status === 'done' ? (
                          <Link to={destinoDaCifra(p)} className={botaoPrincipal}>{t('gerar.abrir')}</Link>
                        ) : p && !podePedir ? (
                          <button className={botaoPrincipal} onClick={() => setJanela({ id: v.video_id, titulo: v.title })}>{t('gerar.acompanhar')}</button>
                        ) : podePedir ? (
                          <button className={botaoPrincipal} disabled={longo || enviando === v.video_id} onClick={() => pedir(v)}>
                            {enviando === v.video_id && <Loader2 size={14} className="animate-spin" />}
                            {p?.status === 'failed' ? t('gerar.solicitarDeNovo') : t('gerar.solicitar')}
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        <section className="bevel-out bg-[var(--color-winxp-bg)] p-2">
          <h2 className="text-[12px] font-bold text-[var(--color-winxp-blue-dark)]">{t('gerar.passo3')}</h2>
          <p className="text-[11px] text-gray-600">{t('gerar.tempoMedio')}</p>
          <div className="bevel-in bg-white px-2 pb-2 mt-1">
            {!painel || (!painel.gerando.length && !painel.fila.length && !painel.prontas.length)
              ? <p className="text-[12px] text-gray-600 pt-2">{t('gerar.painelVazio')}</p>
              : <>
                  {grupo(t('gerar.grupoGerando'), painel.gerando, <Loader2 size={12} className="animate-spin" />)}
                  {grupo(t('gerar.grupoFila'), painel.fila, <Clock size={12} />)}
                  {grupo(t('gerar.grupoProntas'), painel.prontas, <CheckCircle2 size={12} />, true)}
                </>}
          </div>
        </section>
        {janela && <PedidoProgresso videoId={janela.id} titulo={janela.titulo} onClose={() => setJanela(null)} />}
        <p className="text-[10px] text-gray-600 flex items-start gap-1"><AlertTriangle size={12} className="shrink-0 mt-px" />{t('gerar.rodape')}</p>
      </div>
    </div>
  );
};
