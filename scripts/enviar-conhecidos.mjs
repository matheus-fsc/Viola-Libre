#!/usr/bin/env node
/**
 * Mashups conhecidos na internet: confere a lista contra o acervo e, com --enviar, manda
 * para a API.
 *
 *   node scripts/enviar-conhecidos.mjs [--api URL] [--lista arquivo] [--enviar]
 *
 * A lista (padrão: scripts/mashups-conhecidos.json) é curada à mão: cada par tem a fonte
 * onde alguém já publicou o mashup. Formato da rota:
 *   { pares: [{ a: "artista/musica", b: "artista/musica", fonte, url, titulo? }] }
 *
 * Sempre grava public/mashups-conhecidos.json (fora do git), no formato de
 * GET /api/mashups/populares: é a prévia que o front mostra enquanto a rota não está no ar.
 *
 * - --api      de onde ler o catálogo (padrão: VITE_API_BASE_URL ou o domínio público).
 * - --enviar   POST /api/internal/mashups/conhecidos no endereço de VIOLA_API_INTERNA, com a
 *              chave interna em VIOLA_INTERNAL_KEY (cabeçalho X-API-Key). A chave nunca é impressa.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const API_INTERNA = (process.env.VIOLA_API_INTERNA || '').replace(/\/$/, '');
const ROTA_INTERNA = '/api/internal/mashups/conhecidos';

function argumento(nome, padrao) {
  const i = process.argv.indexOf(nome);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : padrao;
}

const api = argumento('--api', process.env.VITE_API_BASE_URL || 'https://api.violalibre.com.br').replace(/\/$/, '');
const arquivo = resolve(raiz, argumento('--lista', 'scripts/mashups-conhecidos.json'));
const enviar = process.argv.includes('--enviar');

const { pares } = JSON.parse(await readFile(arquivo, 'utf8'));
const resposta = await fetch(`${api}/api/timings/catalogo`);
if (!resposta.ok) throw new Error(`catálogo: HTTP ${resposta.status}`);
const { items } = await resposta.json();
const acervo = new Map(items.map(i => [i.cifra, { cifra: i.cifra, titulo: i.title, artista: i.artist }]));

const faltam = [...new Set(pares.flatMap(p => [p.a, p.b]).filter(c => !acervo.has(c)))];
if (faltam.length) console.warn(`fora do acervo (ficam de fora da prévia; a API recusa com 422): ${faltam.join(', ')}`);
const validos = pares.filter(p => acervo.has(p.a) && acervo.has(p.b) && p.a !== p.b && /^https?:\/\//.test(p.url));

const previa = validos.map(p => ({
  a: acervo.get(p.a),
  b: acervo.get(p.b),
  votos: 0,
  casa: 0,
  media: null,
  ultima: null,
  conhecido: { fonte: p.fonte, url: p.url, ...(p.titulo && { titulo: p.titulo }) },
}));
const saida = resolve(raiz, 'public/mashups-conhecidos.json');
await writeFile(saida, JSON.stringify({ total: previa.length, pares: previa }));
console.log(`conhecidos: ${validos.length} de ${pares.length} pares no acervo → ${saida}`);

if (enviar) {
  const chave = process.env.VIOLA_INTERNAL_KEY;
  if (!chave) throw new Error('--enviar precisa da chave interna em VIOLA_INTERNAL_KEY');
  if (!API_INTERNA) throw new Error('--enviar precisa do endereço da API interna em VIOLA_API_INTERNA');
  const envio = await fetch(`${API_INTERNA}${ROTA_INTERNA}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': chave },
    body: JSON.stringify({ pares: validos.map(({ a, b, fonte, url, titulo }) => ({ a, b, fonte, url, ...(titulo && { titulo }) })) }),
  });
  const corpo = await envio.text();
  if (!envio.ok) {
    const motivo = envio.status === 403 ? 'chave interna recusada (ou chamada fora da tailnet)' : corpo.slice(0, 500);
    throw new Error(`envio: HTTP ${envio.status}: ${motivo}`);
  }
  console.log(`enviado: ${corpo.slice(0, 200)}`);
}
