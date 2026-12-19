#!/usr/bin/env node
/*
 * Servidor estático mínimo para o laboratório de arte.
 * Serve a RAIZ do repo (para ../../assets/... e ../../dist/index.html
 * resolverem) em http://localhost:4173/tools/art-lab/ .
 * Somente leitura, sem cache, com trava contra path traversal.
 * Uso: node tools/art-lab/serve.mjs [porta]
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
export const RAIZ_REPO = resolve(aqui, '..', '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

export function resolverCaminho(raiz, urlPath) {
  let decodificado;
  try {
    decodificado = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const relativo = normalize(decodificado.replace(/^\/+/, ''));
  if (relativo.startsWith('..' + sep) || relativo === '..') return null;
  const absoluto = join(raiz, relativo);
  if (absoluto !== raiz && !absoluto.startsWith(raiz + sep)) return null;
  return absoluto;
}

export function createArtLabServer(raiz = RAIZ_REPO) {
  return createServer(async (req, res) => {
    const responder = (status, tipo, corpo) => {
      res.writeHead(status, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : corpo);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      responder(405, 'text/plain; charset=utf-8', 'Método não suportado');
      return;
    }
    const url = new URL(req.url || '/', 'http://localhost');
    let caminho = resolverCaminho(raiz, url.pathname);
    if (!caminho) {
      responder(403, 'text/plain; charset=utf-8', 'Fora da raiz do repo');
      return;
    }
    try {
      const info = await stat(caminho);
      if (info.isDirectory()) caminho = join(caminho, 'index.html');
      const corpo = await readFile(caminho);
      responder(200, MIME[extname(caminho).toLowerCase()] || 'application/octet-stream', corpo);
    } catch {
      responder(404, 'text/plain; charset=utf-8', `Não encontrado: ${url.pathname}`);
    }
  });
}

const executadoDireto = process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (executadoDireto) {
  const porta = Number(process.argv[2] || process.env.PORT || 4173);
  createArtLabServer().listen(porta, () => {
    console.log(`Laboratório de arte: http://localhost:${porta}/tools/art-lab/`);
    console.log('Ctrl+C para parar. Nada aqui é servido para o jogo/produção.');
  });
}
