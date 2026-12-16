import { Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useT } from '../../../i18n';
import type { AvaliacaoMashup, ResumoAvaliacao } from '../../../services/mashupAvaliacao';

interface Props {
  resumo: ResumoAvaliacao | null;
  notaMotor: number;
  enviando: boolean;
  aoVotar: (voto: AvaliacaoMashup) => void;
}

const BOTAO = 'flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 border border-gray-400 px-2 text-xs font-bold disabled:cursor-default disabled:opacity-50';

/**
 * Casa ou não casa, e uma nota.
 *
 * O "casa?" vem primeiro e sozinho porque é a resposta que importa e a que todo mundo sabe
 * dar; a nota é refinamento e só abre depois. Botões grandes (36px de altura) para o polegar
 * no celular, que é onde a pessoa vai estar quando terminar de tocar.
 */
export function AvaliarMashup({ resumo, notaMotor, enviando, aoVotar }: Props) {
  const t = useT();
  const minha = resumo?.minha;
  const pressionado = (ativo: boolean) => ativo
    ? 'bevel-in bg-white'
    : 'bevel-out bg-[var(--color-winxp-panel)] hover:bg-white';

  return (
    <section className="bevel-out flex flex-col gap-2 bg-[var(--color-winxp-panel)] p-2" aria-labelledby="avaliar-mashup">
      <h2 id="avaliar-mashup" className="text-sm font-bold">{t('mashup.avaliarTitulo')}</h2>
      <p className="text-xs">{t('mashup.avaliarPergunta')}</p>
      <div className="flex gap-1.5">
        <button
          className={`${BOTAO} ${pressionado(minha?.casa === true)} text-[#157a3d]`}
          aria-pressed={minha?.casa === true}
          disabled={enviando}
          onClick={() => aoVotar({ casa: true, ...(minha?.nota && { nota: minha.nota }) })}
        >
          <ThumbsUp size={15} /> {t('mashup.casa')}
        </button>
        <button
          className={`${BOTAO} ${pressionado(minha?.casa === false)} text-[#a33]`}
          aria-pressed={minha?.casa === false}
          disabled={enviando}
          onClick={() => aoVotar({ casa: false, ...(minha?.nota && { nota: minha.nota }) })}
        >
          <ThumbsDown size={15} /> {t('mashup.naoCasa')}
        </button>
      </div>

      {minha && (
        <div className="flex items-center gap-1 text-xs">
          <span className="mr-1">{t('mashup.suaNota')}</span>
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              className="flex h-8 w-8 pele:w-11 cursor-pointer items-center justify-center disabled:cursor-default"
              disabled={enviando}
              aria-label={t('mashup.estrela', { n })}
              aria-pressed={minha.nota === n}
              onClick={() => aoVotar({ casa: minha.casa, nota: n })}
            >
              <Star size={20} className={(minha.nota ?? 0) >= n ? 'fill-[#e0a800] text-[#b38600]' : 'text-gray-500'} />
            </button>
          ))}
        </div>
      )}

      <div className="text-[11px] leading-snug text-gray-700">
        {resumo && !resumo.local && resumo.votos > 0 && (
          <p>
            {t('mashup.votosResumo', { votos: resumo.votos, pct: Math.round((resumo.casa / resumo.votos) * 100) })}
            {resumo.media !== null && <> · {t('mashup.mediaResumo', { media: resumo.media.toFixed(1) })}</>}
          </p>
        )}
        {resumo?.local && minha && <p>{t('mashup.votoSoLocal')}</p>}
        <p className="text-gray-500">{t('mashup.notaDoMotor', { pct: Math.round(notaMotor * 100) })}</p>
      </div>
    </section>
  );
}
