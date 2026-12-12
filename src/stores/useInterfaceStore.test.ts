import { beforeEach, describe, expect, it, vi } from 'vitest';

function instalarLocalStorage(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => { dados.set(k, v); },
    removeItem: (k: string) => { dados.delete(k); },
    key: (i: number) => [...dados.keys()][i] ?? null,
    get length() { return dados.size; },
  });
  return dados;
}

beforeEach(() => { vi.resetModules(); });
const store = async () => (await import('./useInterfaceStore')).useInterfaceStore;

describe('interface da cifra', () => {
  it('sem nada guardado, tudo no padrão', async () => {
    instalarLocalStorage();
    const s = (await store()).getState();
    expect([s.playerFixo, s.videoFixo, s.acordesSincronizados, s.posicaoPainel]).toEqual([false, false, true, null]);
  });

  it('lembra as escolhas entre visitas', async () => {
    instalarLocalStorage();
    const s = (await store()).getState();
    s.setPlayerFixo(true);
    s.setVideoFixo(true);
    s.setAcordesSincronizados(false);
    s.setPosicaoPainel('right');
    vi.resetModules();
    const depois = (await store()).getState();
    expect([depois.playerFixo, depois.videoFixo, depois.acordesSincronizados, depois.posicaoPainel]).toEqual([true, true, false, 'right']);
  });

  it('restaurar apaga só o que é de interface', async () => {
    const dados = instalarLocalStorage({
      viola_player_fixo: '1',
      viola_painel_posicao: 'top',
      viola_painel_recolhido_musica: '1',
      viola_video_janela_desktop: '{}',
      'viola_recording_transpose_dismissed:a/b': '1',
      viola_libre_idioma: 'en',
      viola_libre_favs: '[]',
    });
    const s = (await store()).getState();
    s.restaurar();
    expect([...dados.keys()].sort()).toEqual(['viola_libre_favs', 'viola_libre_idioma']);
    expect((await store()).getState().playerFixo).toBe(false);
  });
});
