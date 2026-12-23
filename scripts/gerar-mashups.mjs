#!/usr/bin/env node
/**
 * Gera o índice de todos os mashups do acervo e, com --enviar, manda para a API.
 *
 *   node scripts/gerar-mashups.mjs [--api URL] [--saida arquivo] [--cache pasta] [--enviar]
 *
 * O cálculo é o mesmo motor da página (src/engine/mashupIndice.ts), carregado pelo próprio
 * Vite: o motor é TypeScript e assim não há uma segunda implementação para divergir.
 *
 * - --api      de onde ler catálogo e cifras (padrão: VITE_API_BASE_URL ou o domínio público).
 *              Pelo endereço interno (VIOLA_API_INTERNA) não há limite de requisições.
 * - --saida    onde gravar o índice (padrão: public/mashups-indice.json, fora do git).
 *
 * O índice é ferramenta de curadoria, não lista pública: a harmonia casa onde a letra pode
 * não casar. A página de mashups mostra só o que as pessoas avaliaram e os conhecidos.
 * - --cache    pasta para guardar as cifras baixadas entre uma execução e outra.
 * - --enviar   manda o índice para a rota interna da API. Rotas internas só aceitam chamadas
 *              da rede interna, então o envio vai para VIOLA_API_INTERNA, com a chave em
 *              VIOLA_INTERNAL_KEY (cabeçalho X-API-Key). A chave nunca é impressa.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const API_INTERNA = (process.env.VIOLA_API_INTERNA || '').replace(/\/$/, '');
const ROTA_INTERNA = '/api/internal/mashups/indice';

function argumento(nome, padrao) {
  const i = process.argv.indexOf(nome);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : padrao;
}

const api = (argumento('--api', process.env.VITE_API_BASE_URL || 'https://api.violalibre.com.br')).replace(/\/$/, '');
const saida = resolve(raiz, argumento('--saida', 'public/mashups-indice.json'));
const cache = argumento('--cache', null);
const enviar = process.argv.includes('--enviar');

async function json(url, tentativas = 4) {
  for (let t = 0; ; t++) {
    const resposta = await fetch(url);
    if (resposta.ok) return resposta.json();
    // Limite de requisições do domínio público: espera e tenta de novo.
    if (resposta.status === 429 && t < tentativas) {
      await new Promise(r => setTimeout(r, 2000 * (t + 1)));
      continue;
    }
    throw new Error(`${resposta.status} em ${url}`);
  }
}

async function cifra(caminho) {
  const arquivo = cache && join(cache, caminho.replace('/', '__') + '.json');
  if (arquivo) {
    try { return JSON.parse(await readFile(arquivo, 'utf8')); } catch { /* ainda não baixada */ }
  }
  const dados = await json(`${api}/api/cifra/${caminho}`);
  if (arquivo) await writeFile(arquivo, JSON.stringify(dados));
  return dados;
}

/** Roda `tarefa` sobre cada item com no máximo `limite` ao mesmo tempo. */
async function emParalelo(itens, limite, tarefa) {
  const resultados = new Array(itens.length);
  let proximo = 0;
  await Promise.all(Array.from({ length: limite }, async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      resultados[i] = await tarefa(itens[i]).catch(() => null);
    }
  }));
  return resultados;
}

const inicio = Date.now();
if (cache) await mkdir(cache, { recursive: true });

const { items } = await json(`${api}/api/timings/catalogo`);
console.log(`catálogo: ${items.length} músicas com timing`);
const cifras = await emParalelo(items, API_INTERNA && api === API_INTERNA ? 16 : 4, item => cifra(item.cifra));
console.log(`cifras: ${cifras.filter(Boolean).length} lidas`);

const vite = await createServer({ root: raiz, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' });
try {
  const { secoesDaCifra } = await vite.ssrLoadModule('/src/services/cifraSecoes.ts');
  const { montarIndice } = await vite.ssrLoadModule('/src/engine/mashupIndice.ts');
  const { VERSAO_MOTOR } = await vite.ssrLoadModule('/src/engine/mashup.ts');

  const acervo = items.flatMap((item, i) => cifras[i]?.content_html ? [{
    cifra: item.cifra,
    titulo: item.title,
    artista: item.artist,
    bpm: item.bpm,
    video: item.mediaUrl,
    secoes: secoesDaCifra(cifras[i].content_html),
  }] : []);
  const indice = { ...montarIndice(acervo), versaoMotor: VERSAO_MOTOR };
  await mkdir(dirname(saida), { recursive: true });
  await writeFile(saida, JSON.stringify(indice));
  console.log(`índice: ${indice.musicas.length} músicas, ${indice.pares.length} pares, ${indice.familias.length} famílias → ${saida} (${((Date.now() - inicio) / 1000).toFixed(0)} s)`);

  if (enviar) {
    const chave = process.env.VIOLA_INTERNAL_KEY;
    if (!chave) throw new Error('--enviar precisa da chave interna em VIOLA_INTERNAL_KEY');
    if (!API_INTERNA) throw new Error('--enviar precisa do endereço da API interna em VIOLA_API_INTERNA');
    const resposta = await fetch(`${API_INTERNA}${ROTA_INTERNA}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': chave },
      body: JSON.stringify(indice),
    });
    const corpo = await resposta.text();
    if (!resposta.ok) {
      const motivo = resposta.status === 403 ? 'chave interna recusada (ou chamada fora da tailnet)' : corpo.slice(0, 300);
      throw new Error(`envio falhou: ${resposta.status} ${motivo}`);
    }
    console.log(`enviado: ${corpo.slice(0, 200)}`);
  }
} finally {
  await vite.close();
}
