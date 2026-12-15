import React, { useState, useMemo, useEffect } from 'react';
import { useT } from '../../i18n';
import { useParams, useNavigate } from 'react-router-dom';
import { getCifra, type CifraDetail } from '../../services/api';
import { TimingEditor } from '../../components/TimingEditor';
import type { TimingContribution } from '../../services/timingApi';
import { cifraTimingLines } from '../../services/cifraUtils';

const previewKey = (slug: string) => `viola_preview_timing_${slug}`;

export const TimingEditorPage: React.FC = () => {
  const t = useT();
  const { artistSlug, songSlug } = useParams<{ artistSlug: string; songSlug: string }>();
  const navigate = useNavigate();

  // O resultado guarda de qual música ele é: `loading` sai da comparação com a rota atual,
  // em vez de um setLoading(true) no começo do efeito, que custava um render em cascata.
  const chave = `${artistSlug}/${songSlug}`;
  const [resultado, setResultado] = useState<{ chave: string; cifra: CifraDetail | null } | null>(null);
  const loading = resultado?.chave !== chave;
  const cifra = loading ? null : resultado.cifra;

  useEffect(() => {
    if (!artistSlug || !songSlug) return;
    let cancelado = false;
    getCifra(artistSlug, songSlug)
      .then(c => { if (!cancelado) setResultado({ chave: `${artistSlug}/${songSlug}`, cifra: c }); })
      .catch(err => {
        console.error(err);
        if (!cancelado) setResultado({ chave: `${artistSlug}/${songSlug}`, cifra: null });
      });
    return () => { cancelado = true; };
  }, [artistSlug, songSlug]);

  const lines = useMemo(() => cifra ? cifraTimingLines(cifra.content_html) : [], [cifra]);

  const handlePreviewTiming = (t: TimingContribution | null) => {
    if (!songSlug) return;
    if (t) {
      localStorage.setItem(previewKey(chave), JSON.stringify(t));
      navigate(`/cifras/${artistSlug}/${songSlug}`);
    } else {
      localStorage.removeItem(previewKey(chave));
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--color-winxp-bg)] p-2 gap-2 overflow-hidden">
      <div className="winxp-gradient-blue text-white px-2 py-1 flex items-center justify-between font-bold text-sm shrink-0">
        <span className="truncate">
          ✏️ Contribuir Timing{cifra ? ` — ${cifra.title}` : ''}
        </span>
        <button
          onClick={() => navigate(`/cifras/${artistSlug}/${songSlug}`)}
          className="bevel-out bg-[var(--color-winxp-panel)] text-black px-2 py-0 text-xs active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white shrink-0 ml-2"
        >
          {t('cifra.timingVoltar')}
        </button>
      </div>

      {loading && (
        <p className="text-xs text-gray-500 text-center py-10">{t('cifra.carregando')}</p>
      )}

      {!loading && !cifra && (
        <p className="text-xs text-[#cc3300] text-center py-10">{t('cifra.timingNaoEncontrada')}</p>
      )}

      {!loading && cifra && (
        <div className="flex-1 min-h-0">
          <TimingEditor
            slug={songSlug || ''}
            artistSlug={artistSlug || ''}
            videoUrl={cifra.video_url}
            lines={lines}
            onPreviewTiming={handlePreviewTiming}
          />
        </div>
      )}
    </div>
  );
};
