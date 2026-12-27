import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
vi.mock('./api', () => ({
  default: { post: (...args: unknown[]) => post(...args) },
  cabecalhoChavePublica: () => ({ 'X-API-Key': 'teste' }),
}));

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const verso = { lineIndex: 4, startTime: 52.22 };
const erroHttp = (status: number) => Object.assign(new Error('http'), { isAxiosError: true, response: { status } });
let dados: Map<string, string>;

/** Módulo novo com o mesmo armazenamento: o equivalente a recarregar a página. */
const recarregar = () => { vi.resetModules(); return import('./conferenciaLocal'); };

beforeEach(() => {
  dados = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => { dados.set(k, v); },
  });
  post.mockReset().mockResolvedValue({ data: { status: 'pendente', answers: 1 } });
});

describe('identidadeAnonima', () => {
  it('é um uuid que se mantém entre visitas', async () => {
    const id = (await recarregar()).identidadeAnonima();
    expect(id).toMatch(UUID);
    expect((await recarregar()).identidadeAnonima()).toBe(id);
  });

  it('vale durante a visita com o armazenamento bloqueado', async () => {
    const bloqueado = () => { throw new Error('bloqueado'); };
    vi.stubGlobal('localStorage', { getItem: bloqueado, setItem: bloqueado });
    const m = await recarregar();
    expect(m.identidadeAnonima()).toMatch(UUID);
    expect(m.identidadeAnonima()).toBe(m.identidadeAnonima());
    m.guardarResposta('t', verso, 'certo');
    expect(Object.values(m.lerRespostas('t'))).toHaveLength(1);
  });

  it('funciona sem crypto.randomUUID', async () => {
    vi.stubGlobal('crypto', { getRandomValues: (b: Uint8Array) => b.fill(255) });
    expect((await recarregar()).identidadeAnonima()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    vi.unstubAllGlobals();
  });
});

describe('respostas da conferência', () => {
  it('envia no formato do contrato, com a chave pública', async () => {
    const m = await recarregar();
    m.guardarResposta('t/1', verso, 'antes');
    expect(await m.enviarRespostas('t/1')).toBe('ok');
    expect(post.mock.calls).toEqual([['/api/timings/t%2F1/conferencias',
      { lineIndex: 4, startTime: 52.22, answer: 'antes', voter: m.identidadeAnonima() }, { headers: { 'X-API-Key': 'teste' } }]]);
    expect(m.faltaEnviar(m.lerRespostas('t/1'))).toEqual([]);
    await m.enviarRespostas('t/1');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('guarda a resposta quando a rede falha e envia depois de recarregar', async () => {
    const m = await recarregar();
    post.mockRejectedValueOnce(new Error('rede'));
    m.guardarResposta('t', verso, 'depois');
    expect(await m.enviarRespostas('t')).toBe('falhou');
    const depois = await recarregar();
    expect(depois.faltaEnviar(depois.lerRespostas('t'))).toMatchObject([{ ...verso, resposta: 'depois' }]);
    expect(await depois.enviarRespostas('t')).toBe('ok');
    expect(depois.faltaEnviar(depois.lerRespostas('t'))).toEqual([]);
  });

  it('desiste do verso que o servidor não tem mais e segue com os outros', async () => {
    const m = await recarregar();
    post.mockRejectedValueOnce(erroHttp(422));
    m.guardarResposta('t', verso, 'certo');
    m.guardarResposta('t', { lineIndex: 9, startTime: 80 }, 'certo');
    expect(await m.enviarRespostas('t')).toBe('mudou');
    expect(Object.values(m.lerRespostas('t'))).toEqual([{ lineIndex: 9, startTime: 80, resposta: 'certo', enviada: true }]);
  });

  it('resposta trocada durante o envio chega por último', async () => {
    const m = await recarregar();
    let liberar = () => {};
    post.mockImplementationOnce(() => new Promise<{ data: object }>(r => { liberar = () => r({ data: {} }); }));
    m.guardarResposta('t', verso, 'certo');
    const primeiro = m.enviarRespostas('t');
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    m.guardarResposta('t', verso, 'nao_canta');
    const segundo = m.enviarRespostas('t');
    liberar();
    expect(await Promise.all([primeiro, segundo])).toEqual(['ok', 'ok']);
    expect(post.mock.calls.map(c => (c[1] as { answer: string }).answer)).toEqual(['certo', 'nao_canta']);
    expect(m.faltaEnviar(m.lerRespostas('t'))).toEqual([]);
  });

  it('ignora lixo no armazenamento', async () => {
    dados.set('viola_conferencia:a', '{quebrado');
    dados.set('viola_conferencia:b', JSON.stringify({ x: null, y: { ...verso, resposta: 'talvez', enviada: true } }));
    const m = await recarregar();
    expect(m.lerRespostas('a')).toEqual({});
    expect(m.lerRespostas('b')).toEqual({});
    expect(m.lerRespostas(null)).toEqual({});
  });
});
