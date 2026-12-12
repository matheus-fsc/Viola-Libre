import { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { useT, type Chave } from '../../i18n';

/**
 * Créditos do pipeline que gerou a cifra. Todas as peças têm licença permissiva
 * (MIT, ISC, BSD, Apache), que permite citar o nome; o yt-dlp fica de fora de
 * propósito: o site nunca serve o áudio, só o player do YouTube toca.
 */
const ETAPAS: { etapa: Chave; pecas: { nome: string; licenca: string; url: string }[] }[] = [
  { etapa: 'cifra.geradoVoz', pecas: [{ nome: 'Demucs', licenca: 'MIT', url: 'https://github.com/facebookresearch/demucs' }] },
  { etapa: 'cifra.geradoLetra', pecas: [
    { nome: 'LRCLIB', licenca: '', url: 'https://lrclib.net' },
    { nome: 'Whisper', licenca: 'MIT', url: 'https://github.com/openai/whisper' },
    { nome: 'stable-ts', licenca: 'MIT', url: 'https://github.com/jianfch/stable-ts' },
  ] },
  { etapa: 'cifra.geradoAcordes', pecas: [{ nome: 'BTC', licenca: 'MIT', url: 'https://github.com/jayg996/BTC-ISMIR19' }] },
  { etapa: 'cifra.geradoBatida', pecas: [{ nome: 'Beat This!', licenca: 'MIT', url: 'https://github.com/CPJKU/beat_this' }] },
  { etapa: 'cifra.geradoMelodia', pecas: [
    { nome: 'CREPE', licenca: 'MIT', url: 'https://github.com/maxrmorrison/torchcrepe' },
    { nome: 'Basic Pitch', licenca: 'Apache-2.0', url: 'https://github.com/spotify/basic-pitch' },
  ] },
  { etapa: 'cifra.geradoBase', pecas: [
    { nome: 'librosa', licenca: 'ISC', url: 'https://librosa.org' },
    { nome: 'PyTorch', licenca: 'BSD-3', url: 'https://pytorch.org' },
  ] },
];

export function SeloGerado() {
  const t = useT();
  const [aberto, setAberto] = useState(false);
  const [manifesto, setManifesto] = useState(false);
  return (
    <div className="mb-3 font-sans not-italic">
      <button
        type="button"
        onClick={() => setAberto(a => !a)}
        aria-expanded={aberto}
        className="group inline-flex items-center gap-1.5 rounded-full border border-[#1f5c3a]/25 bg-white/70 py-0.5 pl-1 pr-2 text-[11px] font-semibold text-[#1f5c3a] shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
      >
        <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[linear-gradient(135deg,#2f8f5b,#1f5c3a)] text-white">
          <Sparkles size={11} strokeWidth={2.5} aria-hidden />
        </span>
        {t('cifra.geradoSelo')}
        <ChevronDown size={12} strokeWidth={2.5} aria-hidden className={`transition-transform duration-150 motion-reduce:transition-none ${aberto ? 'rotate-180' : ''}`} />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} inert={!aberto}>
        <div className="overflow-hidden">
          <div className="mt-2 max-w-xl rounded-lg border border-[#1f5c3a]/15 bg-white/80 p-3 text-[11px] leading-snug text-[#26332b] shadow-sm backdrop-blur-sm">
            <p className="mb-2 text-[#4a5a50]">{t('cifra.geradoExplica')}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              {ETAPAS.map(({ etapa, pecas }) => (
                <div key={etapa} className="contents">
                  <dt className="font-semibold text-[#1f5c3a]">{t(etapa)}</dt>
                  <dd className="flex flex-wrap gap-x-2 gap-y-0.5">
                    {pecas.map(p => (
                      <a key={p.nome} href={p.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {p.nome}{p.licenca && <span className="ml-1 rounded bg-[#1f5c3a]/10 px-1 text-[9px] font-bold text-[#1f5c3a]">{p.licenca}</span>}
                      </a>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[10px] text-[#6b7a70]">
              {t('cifra.geradoAviso')}{' '}
              <button type="button" onClick={() => setManifesto(m => !m)} aria-expanded={manifesto} className="font-semibold text-[#1f5c3a] hover:underline">
                {manifesto ? t('cifra.geradoLerMenos') : t('cifra.geradoLerMais')}
              </button>
            </p>
            {/* Recado do autor: fica fechado para não competir com os créditos. */}
            <div className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${manifesto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} inert={!manifesto}>
              <div className="overflow-hidden">
                <p className="mt-2 border-l-2 border-[#3fbf8a] pl-2 text-[11px] italic leading-relaxed text-[#3a4a40]">{t('cifra.geradoManifesto')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
