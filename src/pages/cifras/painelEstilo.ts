/** Os rótulos antigos do painel terminavam em dois-pontos; nas seções novas, não. */
export const semDoisPontos = (texto: string) => texto.replace(/\s*:\s*$/, '');

export const SELECT_PAINEL = 'bevel-in w-full cursor-pointer border border-[#7f9db9] bg-white px-1 py-0.5 text-[11px] text-black outline-none focus-visible:border-[#215dc6] disabled:cursor-default disabled:opacity-60';
