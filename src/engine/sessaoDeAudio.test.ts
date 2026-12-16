import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sessaoDoMicrofone, sessaoParaTocar } from './sessaoDeAudio';

describe('sessão de áudio do iPhone', () => {
  const sessao = { type: 'auto' };
  beforeEach(() => { sessao.type = 'auto'; vi.stubGlobal('navigator', { audioSession: sessao }); });
  afterEach(() => { sessaoDoMicrofone(false); vi.unstubAllGlobals(); });

  it('toca como reprodução, que ignora a chave de silencioso', () => {
    sessaoParaTocar();
    expect(sessao.type).toBe('playback');
  });

  it('não derruba o microfone ao tocar, e volta a reproduzir depois', () => {
    sessaoDoMicrofone(true);
    sessaoParaTocar();
    expect(sessao.type).toBe('play-and-record');
    sessaoDoMicrofone(false);
    sessaoParaTocar();
    expect(sessao.type).toBe('playback');
  });

  it('não quebra onde a API não existe', () => {
    vi.stubGlobal('navigator', {});
    expect(() => { sessaoDoMicrofone(true); sessaoParaTocar(); }).not.toThrow();
  });
});
