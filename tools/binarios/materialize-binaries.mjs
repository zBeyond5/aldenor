// Materializa os PNGs do repo a partir de tools/binaries/png-archive.json.
// A rota snapshot do GitHub (MCP push_files) só sobe UTF-8; sem isto um
// checkout limpo da branch publicada não builda nem testa (atlas e ícones
// PWA são PNG). Idempotente: só escreve o que falta ou diverge do hash.
// Remover junto com o arquivo quando um push convencional publicar os PNGs.
import { readFileSync, writeFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const archive = JSON.parse(readFileSync(join(root, 'tools/binaries/png-archive.json'), 'utf8'));
let written = 0;
for (const entry of archive.files) {
  const target = join(root, entry.path);
  if (existsSync(target)) {
    const current = createHash('sha256').update(readFileSync(target)).digest('hex');
    if (current === entry.sha256) continue;
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, Buffer.from(entry.base64, 'base64'));
  written++;
}
if (written) console.log(`materialize-binaries: ${written} PNG(s) restaurado(s)`);

// Snapshot também perde o bit executável; restaura nos scripts de arte.
for (const name of ['atlas', 'benchmark', 'build', 'catalog', 'common', 'import',
  'originals', 'pack_atlas', 'process', 'signature', 'validate']) {
  const script = join(root, `tools/art/${name}.py`);
  if (existsSync(script)) chmodSync(script, 0o755);
}
