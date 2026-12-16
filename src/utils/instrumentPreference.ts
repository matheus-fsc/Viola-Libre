const PREFERRED_INSTRUMENT_KEY = 'viola_libre_preferred_instrument';
const MUDOU = 'viola:instrumento';
const PEDIR = 'viola:escolher-instrumento';

/** Avisa quando o instrumento preferido muda, em qualquer tela. */
export function aoMudarInstrumento(avisar: () => void): () => void {
  window.addEventListener(MUDOU, avisar);
  return () => window.removeEventListener(MUDOU, avisar);
}

/** Abre a pergunta "qual é o seu instrumento?", que mora no App. */
export const pedirInstrumento = () => { window.dispatchEvent(new Event(PEDIR)); };
export function aoPedirInstrumento(abrir: () => void): () => void {
  window.addEventListener(PEDIR, abrir);
  return () => window.removeEventListener(PEDIR, abrir);
}

export function getPreferredInstrumentId(): string | null {
  try {
    return localStorage.getItem(PREFERRED_INSTRUMENT_KEY);
  } catch {
    return null;
  }
}

export function setPreferredInstrumentId(id: string): void {
  try {
    localStorage.setItem(PREFERRED_INSTRUMENT_KEY, id);
  } catch {
    // localStorage indisponível (modo privado etc.) — preferência só dura a sessão
  }
  window.dispatchEvent(new Event(MUDOU));
}
