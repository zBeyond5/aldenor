#!/usr/bin/env node
/*
 * Gera tools/art-lab/catalog.json a partir de assets/manifests/assets.json.
 * Sem manifesto (ou manifesto vazio/ilegível) grava o catálogo de amostra
 * com fallback:true — a bancada continua utilizável antes dos assets reais.
 * Uso: node tools/art-lab/generate-catalog.mjs [caminho-do-manifesto] [saida]
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { montarCatalogo } = require('./art-lab.js');

const aqui = dirname(fileURLToPath(import.meta.url));
const raizRepo = resolve(aqui, '..', '..');

export function gerarCatalogo({ manifestoTexto = null, fonte = null } = {}) {
  let bruto = null;
  if (manifestoTexto) {
    try {
      bruto = JSON.parse(manifestoTexto);
    } catch {
      bruto = null; // manifesto ilegível cai para a amostra, sem derrubar a bancada
    }
  }
  return montarCatalogo(bruto, fonte);
}

export function gerarArquivoCatalogo({
  manifesto = join(raizRepo, 'assets', 'manifests', 'assets.json'),
  saida = join(aqui, 'catalog.json'),
} = {}) {
  const existe = existsSync(manifesto);
  const catalogo = gerarCatalogo({
    manifestoTexto: existe ? readFileSync(manifesto, 'utf8') : null,
    fonte: existe ? 'assets/manifests/assets.json' : 'assets/manifests/assets.json (ausente)',
  });
  writeFileSync(saida, JSON.stringify(catalogo, null, 2) + '\n');
  return catalogo;
}

const executadoDireto = process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (executadoDireto) {
  const [manifestoArg, saidaArg] = process.argv.slice(2);
  const catalogo = gerarArquivoCatalogo({
    manifesto: manifestoArg ? resolve(manifestoArg) : undefined,
    saida: saidaArg ? resolve(saidaArg) : undefined,
  });
  console.log(
    `catalog.json: ${catalogo.count} assets` +
    (catalogo.fallback ? ' (fallback: amostra, sem manifesto utilizável)' : ` de ${catalogo.generatedFrom}`),
  );
}
