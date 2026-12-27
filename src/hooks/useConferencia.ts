import { useCallback, useMemo, useState } from 'react';
import { marcasPorLinha, passagensParaConferir } from '../engine/conferencia';
import { useT } from '../i18n';
import { enviarRespostas, faltaEnviar, guardarResposta, lerRespostas, type ResultadoDoEnvio } from '../services/conferenciaLocal';
import type { RespostaDeVerso, TimingContribution, VersoRevisado } from '../services/timingApi';

/** Dúvidas de um timing junto do que este navegador já respondeu. */
export function useConferencia(timing: TimingContribution | null) {
  const id = timing?.id ?? null;
  const [estado, setEstado] = useState(() => ({ id, respostas: lerRespostas(id), envio: 'ok' as ResultadoDoEnvio }));
  if (estado.id !== id) setEstado({ id, respostas: lerRespostas(id), envio: 'ok' });
  const { respostas, envio } = estado;

  const enviar = useCallback(async () => {
    if (!id || !faltaEnviar(lerRespostas(id)).length) return;
    const resultado = await enviarRespostas(id);
    setEstado(atual => atual.id === id ? { id, respostas: lerRespostas(id), envio: resultado } : atual);
  }, [id]);

  const responder = useCallback((verso: VersoRevisado, resposta: RespostaDeVerso) => {
    if (!id) return;
    guardarResposta(id, verso, resposta);
    setEstado(atual => atual.id === id ? { ...atual, respostas: lerRespostas(id) } : atual);
    void enviar();
  }, [id, enviar]);

  const respondidas = useMemo(() => new Set(Object.keys(respostas)), [respostas]);
  const review = timing?.review;
  const faltam = useMemo(() => passagensParaConferir(review, respondidas).length, [review, respondidas]);
  const marcas = useMemo(() => marcasPorLinha(review, respondidas), [review, respondidas]);
  return { review, respostas, respondidas, faltam, marcas, envio, responder, enviar };
}

/** "1 verso para conferir", "9 versos para conferir". */
export function useRotuloDaConferencia() {
  const t = useT();
  return (n: number) => n === 1 ? t('cifra.confUm') : t('cifra.confVarios', { n });
}
