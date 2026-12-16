/*
 * O tipo da sessão de áudio no iPhone (Audio Session API, Safari 16.4+). Todo navegador do iOS
 * usa o mesmo motor: sem isto, o Web Audio conta como som ambiente e a chave de silencioso o
 * cala, embora o vídeo do YouTube ao lado toque. Nos outros aparelhos a API não existe.
 */
type Tipo = 'playback' | 'play-and-record';

let microfoneAberto = false;

function definir(tipo: Tipo) {
  const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!sessao || sessao.type === tipo) return;
  try { sessao.type = tipo; } catch { /* sem a troca, vale o padrão do aparelho */ }
}

/** Antes de tocar. Com o microfone aberto não muda: "só reprodução" cortaria a captura. */
export function sessaoParaTocar() {
  if (!microfoneAberto) definir('playback');
}

export function sessaoDoMicrofone(aberto: boolean) {
  microfoneAberto = aberto;
  // Ao fechar, ou se a permissão for negada, a nota que está soando continua fora do silencioso.
  definir(aberto ? 'play-and-record' : 'playback');
}
