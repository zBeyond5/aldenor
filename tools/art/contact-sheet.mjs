// Folha de contato de um atlas p/ gate de olho (zoom, fundo xadrez).
// Uso: node tools/art/contact-sheet.mjs [pedraverde-pro] [saida.html]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const name = process.argv[2] || 'pedraverde-pro';
const jsonPath = join(root, 'assets/atlases', name + '.json');
if (!existsSync(jsonPath)) {
  console.error(`sem atlas ${name} em assets/atlases — nada a inspecionar`);
  process.exit(1);
}
const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
const cells = Object.entries(data.frames).sort().map(([n, f]) => `
  <figure><div class="spr" style="width:${f.w * 4}px;height:${f.h * 4}px;
    background-image:url(${name}.png);
    background-position:-${f.x * 4}px -${f.y * 4}px;
    background-size:${'auto'}"></div>
  <figcaption>${n}<br>${f.w}x${f.h} · ${f.layer || 'object'} · ${f.biome || ''}</figcaption></figure>`)
  .join('');
// background-size precisa escalar o atlas inteiro x4: injeta via CSS var
const html = `<!doctype html><meta charset="utf-8"><title>${name} — folha de contato</title>
<style>body{background:#171210;color:#f3e9d2;font-family:monospace}
main{display:flex;flex-wrap:wrap;gap:16px}figure{margin:0;text-align:center}
.spr{image-rendering:pixelated;background-repeat:no-repeat;
background-color:#2a2118;outline:1px solid #C9A66B;margin:auto}
figcaption{font-size:11px;margin-top:4px}</style>
<h1>${name} (${Object.keys(data.frames).length} frames, zoom 4x)</h1>
<main>${cells}</main>
<script>
// escala o atlas inteiro p/ casar com o background-position x4
const img=new Image();img.onload=()=>document.querySelectorAll('.spr')
.forEach(el=>el.style.backgroundSize=(img.naturalWidth*4)+'px '+(img.naturalHeight*4)+'px');
img.src='${name}.png';</script>`;
const out = process.argv[3] || join(root, 'assets/atlases', name + '-contato.html');
writeFileSync(out, html);
console.log(out);
