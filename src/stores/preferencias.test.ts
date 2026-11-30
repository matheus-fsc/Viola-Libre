import { beforeEach, describe, expect, it, vi } from 'vitest';

// Os dois stores leem o storage na carga do módulo, então cada caso instala o storage que
// quer e importa uma cópia nova. O ambiente é Node puro (ver vitest.config.ts): o
// `localStorage` daqui é um mapa, que é tudo que esses stores usam dele.
function instalarLocalStorage(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => { dados.set(k, v); },
  });
  return dados;
}

function storageBloqueado() {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new DOMException('bloqueado', 'SecurityError'); },
    setItem: () => { throw new DOMException('bloqueado', 'SecurityError'); },
  });
}

beforeEach(() => { vi.resetModules(); });

const notacao = async () => (await import('./useNotationStore')).useNotationStore;
const visualizacao = async () => (await import('./useVisualizationStore')).useVisualizationStore;

describe('notação', () => {
  // O acervo é de cifra brasileira; o idioma do aparelho não muda o rótulo.
  it('sem nada guardado, começa no padrão brasileiro', async () => {
    instalarLocalStorage();
    expect((await notacao()).getState().standard).toBe('pt-BR');
  });

  it('lembra a escolha', async () => {
    const dados = instalarLocalStorage();
    (await notacao()).getState().setStandard('intl');
    expect(dados.get('viola_libre_notacao')).toBe('intl');

    vi.resetModules();
    expect((await notacao()).getState().standard).toBe('intl');
  });

  it('ignora valor desconhecido no storage', async () => {
    instalarLocalStorage({ viola_libre_notacao: 'americano' });
    expect((await notacao()).getState().standard).toBe('pt-BR');
  });

  it('storage bloqueado não derruba a carga, e a troca vale na sessão', async () => {
    storageBloqueado();
    const store = await notacao();
    expect(store.getState().standard).toBe('pt-BR');
    store.getState().setStandard('intl');
    expect(store.getState().standard).toBe('intl');
  });
});

describe('ordem das cordas', () => {
  it('sem nada guardado, as três começam no padrão', async () => {
    instalarLocalStorage();
    const estado = (await visualizacao()).getState();
    expect([estado.stringOrder, estado.bracoOrder, estado.editorOrder]).toEqual(['standard', 'standard', 'standard']);
  });

  it('mantém a escolha antiga dos diagramas de acorde', async () => {
    instalarLocalStorage({ viola_libre_string_order: 'inverted' });
    const estado = (await visualizacao()).getState();
    expect(estado.stringOrder).toBe('inverted');
    expect(estado.bracoOrder).toBe('standard');
    expect(estado.editorOrder).toBe('standard');
  });

  it('cada lugar guarda a sua ordem sem mexer nos outros', async () => {
    const dados = instalarLocalStorage();
    const store = await visualizacao();
    store.getState().setBracoOrder('inverted');
    expect(store.getState().stringOrder).toBe('standard');
    expect(store.getState().editorOrder).toBe('standard');
    store.getState().setEditorOrder('inverted');
    expect(store.getState().stringOrder).toBe('standard');
    expect(dados.get('viola_libre_string_order_braco')).toBe('inverted');
    expect(dados.get('viola_libre_string_order_editor')).toBe('inverted');
    expect(dados.has('viola_libre_string_order')).toBe(false);

    vi.resetModules();
    const nova = (await visualizacao()).getState();
    expect([nova.stringOrder, nova.bracoOrder, nova.editorOrder]).toEqual(['standard', 'inverted', 'inverted']);
  });

  it('storage bloqueado não derruba a carga', async () => {
    storageBloqueado();
    const store = await visualizacao();
    expect(store.getState().stringOrder).toBe('standard');
    store.getState().setStringOrder('inverted');
    expect(store.getState().stringOrder).toBe('inverted');
  });
});
