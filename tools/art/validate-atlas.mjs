// Valida atlases do contrato art pipeline (assets/atlases/*.png+json).
// Uso: node tools/art/validate-atlas.mjs [dir]  (exit 1 se inválido)
// Sem atlas = baseline válido (fallback por código), não é erro.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = process.argv[2] || join(root, 'assets/atlases');
const LAYERS = ['ground', 'transition', 'decor', 'object', 'actor', 'canopy', 'overhead', 'atmosphere'];

export function validateAtlasDir(atlasDir) {
  const errors = [], packs = [];
  if (!existsSync(atlasDir)) return { errors, packs };
  const files = readdirSync(atlasDir).filter((f) => /\.(png|json)$/.test(f)).sort();
  for (const f of files) {
    const pair = f.endsWith('.png') ? f.replace(/\.png$/, '.json')
                                    : f.replace(/\.json$/, '.png');
    if (!files.includes(pair)) errors.push(`sem par png+json: ${f}`);
  }
  for (const f of files.filter((x) => x.endsWith('.json'))) {
    let data;
    try { data = JSON.parse(readFileSync(join(atlasDir, f), 'utf8')); }
    catch (e) { errors.push(`${f}: JSON ilegível (${e.message})`); continue; }
    const pngPath = join(atlasDir, f.replace(/\.json$/, '.png'));
    if (!existsSync(pngPath)) continue;
    const png = readFileSync(pngPath);
    if (png.length < 24 || png.toString('ascii', 1, 4) !== 'PNG') {
      errors.push(`${f}: PNG inválido`); continue;
    }
    const iw = png.readUInt32BE(16), ih = png.readUInt32BE(20);
    if (iw > 2048 || ih > 2048) errors.push(`${f}: atlas ${iw}x${ih} > 2048 (memória mobile)`);
    if (!data.frames || !Object.keys(data.frames).length) {
      errors.push(`${f}: sem frames`); continue;
    }
    for (const [name, fr] of Object.entries(data.frames)) {
      if (![fr.x, fr.y, fr.w, fr.h].every(Number.isInteger) ||
          fr.w <= 0 || fr.h <= 0 || fr.x < 0 || fr.y < 0 ||
          fr.x + fr.w > iw || fr.y + fr.h > ih)
        errors.push(`${f}: frame fora/inválido ${name}`);
      if (fr.anchor !== undefined &&
          !(Array.isArray(fr.anchor)
            ? fr.anchor.length === 2 && fr.anchor.every((n) => typeof n === 'number')
            : typeof fr.anchor.x === 'number' && typeof fr.anchor.y === 'number'))
        errors.push(`${f}: anchor inválido ${name}`);
      if (fr.layer !== undefined && typeof fr.layer !== 'number' &&
          !LAYERS.includes(fr.layer))
        errors.push(`${f}: layer desconhecida ${name}=${fr.layer}`);
      if (!fr.biome) errors.push(`${f}: frame sem biome ${name}`);
    }
    for (const [name, an] of Object.entries(data.animations || data.meta?.animations || {})) {
      if (!Array.isArray(an.frames) || !an.frames.length)
        errors.push(`${f}: animação vazia ${name}`);
      else for (const fn of an.frames)
        if (!data.frames[fn]) errors.push(`${f}: animação ${name} sem frame ${fn}`);
      if (an.fps !== undefined && !(an.fps > 0 && an.fps <= 30))
        errors.push(`${f}: animação ${name} fps fora de 1..30`);
    }
    packs.push({ name: f.replace(/\.json$/, ''), frames: Object.keys(data.frames).length,
      animations: Object.keys(data.animations || data.meta?.animations || {}).length, width: iw, height: ih });
  }
  return { errors, packs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, packs } = validateAtlasDir(dir);
  if (!packs.length && !errors.length)
    console.log('nenhum atlas em assets/atlases — baseline (arte por código) é o fallback');
  for (const p of packs)
    console.log(`OK   ${p.name}: ${p.frames} frames, ${p.animations} animações, ${p.width}x${p.height}`);
  for (const e of errors) console.error('FAIL ' + e);
  if (errors.length) process.exit(1);
}
