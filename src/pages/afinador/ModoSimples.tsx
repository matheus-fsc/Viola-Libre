/*
 * O modo simples: as cordas do instrumento na tela. Tocar numa delas faz soar a nota certa e
 * liga o microfone; depois é só tocar a corda de verdade e seguir a palavra grande.
 */
import { Check, Volume2 } from 'lucide-react';
import { notasDaOrdem, segundaCorda } from '../../engine/alvosDoAfinador';
import { PRESET_INSTRUMENTS } from '../../engine/tunings';
import type { Instrument, Tuning } from '../../engine/types';
import { useT } from '../../i18n';

/** Até aqui (em cents) a corda está a um ajuste; além disso ela soa como outra nota. */
const PERTO = 70;

export function ModoSimples({ instrumento, afinacao, onInstrumento, onAfinacao, alvo, notaAlvo, cents, notaOuvida, afinadas, semMicrofone, aviso, nomeDaNota, onCorda, onNota }: {
  instrumento: Instrument;
  afinacao: Tuning;
  onInstrumento(i: Instrument): void;
  onAfinacao(t: Tuning): void;
  /** Índice da corda sendo afinada. */
  alvo: number | null;
  /** Numa ordem oitavada, a nota da corda (grossa ou fina) que está soando. */
  notaAlvo: number | null;
  cents: number | null;
  notaOuvida: number | null;
  /** `corda:nota` de cada corda que já ficou no ponto. */
  afinadas: ReadonlySet<string>;
  semMicrofone: boolean;
  /** A referência não é a padrão, e foi mudada em outra tela. */
  aviso: string | null;
  nomeDaNota(midi: number): string;
  onCorda(indice: number): void;
  /** Ouvir só uma das cordas da ordem. */
  onNota(corda: number, nota: number): void;
}) {
  const t = useT();
  const { strings } = afinacao;
  const rotulo = (i: number) => t('afinador.corda', { numero: strings.length - i, nota: nomeDaNota(strings[i]) });
  const certa = cents !== null && Math.abs(cents) <= 5;
  const posicao = cents === null ? 50 : Math.min(98, Math.max(2, 50 + cents));
  const longe = alvo !== null && cents !== null && Math.abs(cents) > PERTO;

  const notasDa = (i: number) => notasDaOrdem(instrumento.id, i, strings[i]);
  /** "grossa" e "fina" saem da altura: no charango a primeira da ordem é a fina. */
  const nomeDaCorda = (i: number, nota: number) => t(nota === Math.min(...notasDa(i)) ? 'afinador.grossa' : 'afinador.fina');
  const oitavada = alvo !== null && notasDa(alvo).length > 1;
  const unissono = alvo !== null && segundaCorda(instrumento.id, alvo) === 0;

  const palavra = alvo === null ? null
    : cents === null ? t('afinador.ouvindo', { corda: rotulo(alvo) })
    : certa ? t('afinador.afinada')
    : t(cents < 0 ? 'afinador.aperte' : 'afinador.afrouxe');

  const campo = 'flex min-w-0 flex-col gap-1 text-xs font-bold text-[var(--pele-apoio)]';
  const seletor = 'bevel-in min-h-11 w-full min-w-0 cursor-pointer bg-white px-2 text-sm font-normal text-black';
  return (
    <section className="bevel-out grid min-w-0 gap-4 bg-[#ece9d8] p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-2">
        <label className={campo}>
          {t('afinador.instrumento')}
          <select className={seletor} value={instrumento.id} onChange={e => {
            const novo = PRESET_INSTRUMENTS.find(i => i.id === e.target.value);
            if (novo) onInstrumento(novo);
          }}>
            {PRESET_INSTRUMENTS.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </label>
        <label className={campo}>
          {t('afinador.afinacao')}
          <select className={seletor} value={afinacao.id} onChange={e => {
            const nova = instrumento.tunings.find(x => x.id === e.target.value);
            if (nova) onAfinacao(nova);
          }}>
            {instrumento.tunings.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            {!instrumento.tunings.some(x => x.id === afinacao.id) && <option value={afinacao.id}>{t('acordes.afinacaoPersonalizada')}</option>}
          </select>
        </label>
      </div>

      <div className={`bevel-in grid min-h-[168px] content-center gap-3 p-4 text-center transition-colors motion-reduce:transition-none ${certa ? 'bg-[#dff1dc]' : 'bg-white'}`}>
        {palavra === null ? (
          <p className="m-0 text-base leading-relaxed text-[var(--pele-letra)]">{t('afinador.escolhaCorda')}</p>
        ) : (
          <>
            <p aria-live="polite" className={`m-0 text-[28px] font-bold leading-tight ${certa ? 'text-[#1c5f1e]' : 'text-[var(--pele-azul)]'}`}>{palavra}</p>
            <div aria-hidden className="relative mx-1 h-9 rounded-full bg-[var(--pele-claro)]">
              <span className="absolute inset-y-0 left-1/2 w-[10%] -translate-x-1/2 rounded-full bg-[#b9dfb4]" />
              {cents !== null && (
                <span
                  style={{ left: `${posicao}%` }}
                  className={`absolute top-1 h-7 w-7 -translate-x-1/2 rounded-full border-2 border-white shadow transition-[left] duration-150 ease-out motion-reduce:transition-none ${certa ? 'bg-[#227524]' : 'bg-[#316ac5]'}`}
                />
              )}
            </div>
            <p className="m-0 min-h-5 text-sm text-[var(--pele-apoio)]">
              {semMicrofone ? t('afinador.microfoneParado')
                : oitavada && cents !== null && !longe && notaAlvo !== null ? t('afinador.cordaDoPar', { nome: nomeDaCorda(alvo, notaAlvo), nota: nomeDaNota(notaAlvo) })
                : unissono && cents === null ? t('afinador.parUnissono')
                : longe && notaOuvida !== null ? t('afinador.longe', { nota: nomeDaNota(notaOuvida), alvo: nomeDaNota(notaAlvo ?? strings[alvo!]) }) : ''}
            </p>
            {oitavada && (
              <div className="grid grid-cols-2 gap-2">
                {notasDa(alvo).map(nota => (
                  <button key={nota} type="button" onClick={() => onNota(alvo, nota)} aria-label={t('afinador.ouvirCorda', { nome: `${nomeDaCorda(alvo, nota)} (${nomeDaNota(nota)})` })}
                    className="bevel-out flex min-h-11 cursor-pointer items-center justify-center gap-1.5 border border-gray-400 bg-[#ece9d8] px-2 text-sm font-bold text-[var(--pele-azul)] hover:bg-white">
                    <Volume2 size={18} aria-hidden className="shrink-0" />{nomeDaCorda(alvo, nota)} {nomeDaNota(nota)}
                    {afinadas.has(`${alvo}:${nota}`) && <Check size={18} strokeWidth={3.5} aria-hidden className="shrink-0 text-[#227524]" />}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {aviso && <p className="m-0 text-[13px] font-bold text-[#8a4b00]">{aviso}</p>}
      </div>

      {/* O braço: uma coluna por corda, da mais grave para a mais aguda, e a coluna inteira é o alvo do toque. */}
      <div className="relative flex overflow-hidden rounded-[14px] bg-[linear-gradient(90deg,#3a2217,#573524_50%,#3a2217)] px-1">
        {[30, 62].map(p => <span key={p} aria-hidden className="pointer-events-none absolute inset-x-0 h-[3px] bg-[#cdb98a]/60" style={{ top: `${p}%` }} />)}
        {strings.map((midi, i) => {
          const ativa = i === alvo;
          const pronta = notasDa(i).every(nota => afinadas.has(`${i}:${nota}`));
          const segunda = segundaCorda(instrumento.id, i);
          const cor = ativa ? 'bg-[#ffd479]' : 'bg-[#d9dce2]';
          const grossura = 1.5 + (strings.length - 1 - i) * 0.6;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onCorda(i)}
              aria-pressed={ativa}
              aria-label={`${t('afinador.tocarCorda', { corda: rotulo(i) })}${pronta ? `, ${t('afinador.jaAfinada')}` : ''}`}
              className={`relative flex h-[232px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-between border-0 py-3 ${ativa ? 'bg-white/15' : 'bg-transparent active:bg-white/10'}`}
            >
              {segunda === null
                ? <span aria-hidden className={`absolute inset-y-0 left-1/2 -translate-x-1/2 ${cor}`} style={{ width: grossura }} />
                : (
                  // Ordem dupla: duas cordas juntas, e a da oitava acima mais fina.
                  <span aria-hidden className="absolute inset-y-0 left-1/2 flex -translate-x-1/2 gap-[7px]">
                    <span className={cor} style={{ width: segunda < 0 ? 1.2 : grossura }} />
                    <span className={cor} style={{ width: segunda > 0 ? 1.2 : grossura }} />
                  </span>
                )}
              <span className="relative rounded-full bg-[#2a170e] px-1.5 text-[13px] font-bold text-white">{strings.length - i}</span>
              {ativa && <Volume2 size={20} aria-hidden className="relative rounded-full bg-[#2a170e] p-0.5 text-[#ffd479]" />}
              <span className={`relative flex h-11 w-11 max-w-full items-center justify-center rounded-full text-[15px] font-bold ${pronta ? 'bg-[#227524] text-white' : ativa ? 'bg-[#ffd479] text-[#2a170e]' : 'bg-white text-[var(--pele-azul)]'}`}>
                {nomeDaNota(midi)}
                {pronta && <Check size={16} strokeWidth={3.5} aria-hidden className="absolute -right-0.5 -top-1.5 rounded-full bg-white p-0.5 text-[#227524]" />}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
