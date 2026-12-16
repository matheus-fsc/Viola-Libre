import { useSyncExternalStore } from 'react';
import { PRESET_INSTRUMENTS } from '../../engine/tunings';
import { usePeriodo } from '../../hooks/usePeriodo';
import { useT } from '../../i18n';
import { desenho } from './desenhosDeCordel';
import { aoMudarInstrumento, getPreferredInstrumentId, pedirInstrumento } from '../../utils/instrumentPreference';

/*
 * A xilogravura do início: o cenário da hora e, por cima, o instrumento da pessoa. Os desenhos
 * saem de scripts/cordel.py, e o telefone baixa só os dois que vai mostrar.
 */
export function QuadroDeCordel({ trocavel = false }: { trocavel?: boolean }) {
  const t = useT();
  const periodo = usePeriodo();
  const id = useSyncExternalStore(aoMudarInstrumento, getPreferredInstrumentId);
  const instrumento = PRESET_INSTRUMENTS.find(i => i.id === id && desenho(`${i.id}-dia`)) ?? PRESET_INSTRUMENTS[0];
  const cena = (
    <>
      <img src={desenho(periodo)} alt={trocavel ? 'Viola Libre' : ''} width={400} height={272} fetchPriority={trocavel ? 'high' : undefined} className="block h-auto w-full" />
      <img src={desenho(`${instrumento.id}-${periodo}`)} alt="" width={400} height={272} className="pointer-events-none absolute inset-0 h-full w-full" />
    </>
  );
  if (!trocavel) return <span className="relative block">{cena}</span>;
  return (
    <div className="vl-quadro relative -mx-3">
      <h1>{cena}</h1>
      {/* O próprio instrumento é o botão de troca. */}
      <button type="button" onClick={pedirInstrumento} aria-label={t('desktop.trocarInstrumento', { nome: instrumento.name })}
        className="absolute bottom-0 right-0 top-[12%] w-[28%] cursor-pointer rounded-md focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[var(--vs)]" />
    </div>
  );
}
