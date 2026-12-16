import { beforeEach, describe, expect, it } from 'vitest';
import { lerTema, useTemaStore } from './useTemaStore';

const guardado = new Map<string, string>();
beforeEach(() => {
  guardado.clear();
  globalThis.localStorage = {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => { guardado.set(k, v); },
  } as Storage;
});

describe('tema', () => {
  it('a escolha sobrevive à próxima visita', () => {
    expect(lerTema()).toBeNull();
    useTemaStore.getState().escolher('cordas');
    expect(lerTema()).toBe('cordas');
    expect(useTemaStore.getState().escolhido).toBe('cordas');
  });

  it('tema desconhecido volta ao padrão do aparelho', () => {
    guardado.set('viola_libre_tema', 'tema-que-saiu');
    expect(lerTema()).toBeNull();
  });
});
