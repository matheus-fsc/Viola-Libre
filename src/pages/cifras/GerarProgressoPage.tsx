import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Lock, AlertTriangle } from 'lucide-react';
import { useT, type Chave } from '../../i18n';
import { useSeo } from '../../hooks/useSeo';
import { useEditorSession } from '../../services/authApi';
import { EditorLoginModal } from '../../components/EditorLoginModal';
import { lerProgresso, type Progresso } from '../../services/gerar';

const ETAPA: Record<string, Chave> = {
  baixando: 'gerar.etapaBaixando', separando: 'gerar.etapaSeparando', batida: 'gerar.etapaBatida',
  acordes: 'gerar.etapaAcordes', letra: 'gerar.etapaLetra', melodia: 'gerar.etapaMelodia', publicando: 'gerar.etapaPublicando',
};

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Bastidor do "gerar de um vídeo": que música cada worker está gerando e em que etapa,
 * a partir dos heartbeats. Só para editores: a API recusa (401) sem o login.
 */
export const GerarProgressoPage: React.FC = () => {
  const t = useT();
  useSeo({ title: t('gerar.progressoTitulo'), description: t('gerar.progressoTitulo'), path: '/cifras/gerar/progresso', noindex: true });
  const sessao = useEditorSession();
  const [dados, setDados] = useState<Progresso | null>(null);
  const [erro, setErro] = useState<'sessao' | 'rede' | null>(null);
  const [login, setLogin] = useState(false);
  // Relógio local entre uma leitura e outra, para o tempo decorrido andar a cada segundo.
  const [desvio, setDesvio] = useState(0);
  const [agoraLocal, setAgoraLocal] = useState(() => Date.now() / 1000);

  useEffect(() => {
    if (!sessao) return;
    let vivo = true;
    const ler = async () => {
      if (document.hidden) return;
      try {
        const d = await lerProgresso(sessao.token);
        if (!vivo) return;
        setDados(d);
        setDesvio(d.now - Date.now() / 1000);
        setErro(null);
      } catch (err) {
        if (!vivo) return;
        setErro((err as { response?: { status?: number } }).response?.status === 401 ? 'sessao' : 'rede');
      }
    };
    ler();
    const id = window.setInterval(ler, 3000);
    return () => { vivo = false; window.clearInterval(id); };
  }, [sessao]);

  useEffect(() => {
    const id = window.setInterval(() => setAgoraLocal(Date.now() / 1000), 1000);
    return () => window.clearInterval(id);
  }, []);
  const agora = agoraLocal + desvio;

  const titulo = (
    <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center gap-2 font-bold text-sm mb-2 rounded-t select-none">
      <Activity size={16} aria-hidden="true" />
      <h1 className="font-bold text-sm">{t('gerar.progressoTitulo')}</h1>
      <Link to="/cifras/gerar" className="ml-auto text-[11px] font-normal underline">{t('gerar.voltar')}</Link>
    </div>
  );

  if (!sessao || erro === 'sessao') {
    return (
      <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2">
        {titulo}
        <div className="bevel-out p-4 max-w-md mx-auto w-full text-[12px] flex flex-col items-center gap-2 text-center">
          <Lock size={24} aria-hidden="true" />
          <p>{erro === 'sessao' ? t('gerar.progressoSessao') : t('gerar.progressoRestrito')}</p>
          <button className="bevel-out bg-[#316ac5] text-white px-3 py-1 text-[12px] font-bold min-h-[32px]" onClick={() => setLogin(true)}>
            {t('gerar.progressoEntrar')}
          </button>
        </div>
        {login && <EditorLoginModal onClose={() => setLogin(false)} onLoginSuccess={() => { setLogin(false); setErro(null); }} isAuthenticated={false} />}
      </div>
    );
  }

  const c = dados?.counts ?? {};
  return (
    <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2 overflow-y-auto">
      {titulo}
      <div className="flex flex-col gap-2 max-w-4xl w-full mx-auto">
        <div className="bevel-out p-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
          <span><b>{dados?.working.length ?? '–'}</b> {t('gerar.progressoGerando')}</span>
          <span><b>{c.fila ?? 0}</b> {t('gerar.progressoNaFila')}</span>
          <span><b>{dados?.done_24h ?? 0}</b> {t('gerar.progressoProntas24h')}</span>
          <span><b>{c.failed ?? 0}</b> {t('gerar.progressoEmEspera')}</span>
          {erro === 'rede' && <span className="text-[var(--color-winxp-red)]">{t('gerar.progressoSemConexao')}</span>}
        </div>

        {dados && dados.working.length === 0 && (
          <p className="bevel-in bg-white p-3 text-[12px] text-gray-600">{t('gerar.progressoNada')}</p>
        )}

        {dados?.working.map(j => {
          const desde = j.heartbeat_at ? agora - j.heartbeat_at : null;
          return (
            <section key={j.video_id} className={`bevel-in bg-white p-2 flex flex-col gap-2 ${j.stale ? 'outline outline-2 outline-[var(--color-winxp-red)]' : ''}`}>
              <div className="flex gap-2 items-start">
                <img src={`https://i.ytimg.com/vi/${j.video_id}/mqdefault.jpg`} alt="" className="w-28 aspect-video object-cover bg-black shrink-0" />
                <div className="min-w-0 flex-1 text-[12px]">
                  <div className="font-bold leading-tight">{j.title || j.video_id}</div>
                  <div className="text-gray-600">{j.channel}{j.duration ? ` · ${relogio(j.duration)}` : ''}</div>
                  <div className="text-gray-600 font-mono text-[11px] mt-0.5">
                    {t('gerar.progressoWorker', { worker: j.worker })} · {t('gerar.progressoHa', { tempo: relogio(Math.max(0, agora - j.started_at)) })}
                    {j.attempts > 0 && ` · ${t('gerar.progressoTentativa', { n: j.attempts + 1 })}`}
                  </div>
                </div>
              </div>
              {/* Uma casa por etapa: feita, atual (piscando) e por vir. */}
              <ol className="grid grid-cols-7 gap-0.5" aria-label={t('gerar.progressoEtapas')}>
                {j.stages.map((nome, i) => (
                  <li key={nome} aria-current={i === j.stage ? 'step' : undefined}
                      className={`text-center text-[10px] leading-tight px-0.5 py-1 border ${
                        i < j.stage ? 'bg-[#d8f0d8] border-[var(--color-winxp-green)] text-[var(--color-winxp-green)]'
                        : i === j.stage ? `bg-[#316ac5] border-[#316ac5] text-white font-bold ${j.stale ? '' : 'animate-pulse'}`
                        : 'bg-gray-100 border-gray-300 text-gray-500'}`}>
                    {ETAPA[nome] ? t(ETAPA[nome]) : nome}
                  </li>
                ))}
              </ol>
              <div className={`text-[11px] ${j.stale ? 'text-[var(--color-winxp-red)] font-bold' : 'text-gray-600'}`}>
                {j.stale && <AlertTriangle size={12} className="inline mr-1" aria-hidden="true" />}
                {desde == null ? t('gerar.progressoSemSinal') : t(j.stale ? 'gerar.progressoParado' : 'gerar.progressoUltimoSinal', { tempo: relogio(desde) })}
              </div>
            </section>
          );
        })}

        {dados && dados.failures.length > 0 && (
          <section className="bevel-out p-2">
            <h2 className="text-[12px] font-bold text-[var(--color-winxp-blue-dark)] mb-1">{t('gerar.progressoFalhas')}</h2>
            <ul className="bevel-in bg-white divide-y divide-gray-200 text-[11px]">
              {dados.failures.map(f => (
                <li key={f.video_id} className="p-1.5">
                  <div className="font-bold">{f.title || f.video_id} <span className="font-normal text-gray-600">· {t('gerar.progressoTentativas', { n: f.attempts })}</span></div>
                  <div className="text-[11px] text-[var(--color-winxp-red)]">{f.error}</div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};
