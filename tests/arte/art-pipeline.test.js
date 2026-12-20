// Pipeline de arte Pedraverde B/C (fases 4-6+14): contrato do atlas,
// manifesto com procedencia, validacao binaria e determinismo offline.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const manifest = readJson(path.join(ROOT, 'assets/manifests/assets.json'));

test('manifesto: procedencia completa de todos os assets', () => {
  const required = ['id', 'author', 'origin', 'url', 'license', 'hash', 'resolution',
    'palette', 'biome', 'dimensions', 'anchor', 'layer', 'collision', 'animation',
    'transformations', 'approval', 'restrictions', 'sprite', 'atlases'];
  assert.ok(manifest.assets.length >= 60, 'biblioteca B+C substancial');
  const ids = new Set();
  for (const asset of manifest.assets) {
    for (const field of required) assert.ok(field in asset, `${asset.id} sem ${field}`);
    assert.ok(!ids.has(asset.id), `id duplicado ${asset.id}`);
    ids.add(asset.id);
    assert.deepStrictEqual(asset.anchor, [0.5, 1]);
    assert.strictEqual(asset.biome, 'pedraverde');
    assert.strictEqual(asset.dimensions.w % 16, 0);
    assert.strictEqual(asset.dimensions.h % 16, 0);
    assert.strictEqual(sha256(path.join(ROOT, asset.sprite)), asset.hash,
      `hash diverge: ${asset.id}`);
  }
  const pro = manifest.assets.filter((a) => a.variant === 'pro');
  const originals = manifest.assets.filter((a) => a.variant === 'hybrid-original');
  const signature = manifest.assets.filter((a) => a.variant === 'signature');
  assert.ok(pro.length >= 40 && originals.length >= 30);
  // Signature 2.0 (frentes D/E/F): so no atlas proprio, id normalizado
  assert.ok(signature.length >= 60, 'biblioteca Signature substancial');
  for (const asset of signature) {
    assert.match(asset.id, /^pedraverde\/signature\//);
    assert.deepStrictEqual(asset.atlases, ['pedraverde-signature'], asset.id);
  }
  for (const asset of pro) {
    assert.strictEqual(asset.license, 'CC0-1.0');
    assert.match(asset.url, /pixel-boy\.itch\.io\/ninja-adventure-asset-pack/);
    assert.ok(asset.source_hash, `${asset.id} sem hash da fonte`);
    // crate-01 tambem entra no Signature como compativel necessario
    assert.deepStrictEqual(asset.atlases, asset.id === 'pedraverde/crate-01'
      ? ['pedraverde-pro', 'pedraverde-hybrid', 'pedraverde-signature']
      : ['pedraverde-pro', 'pedraverde-hybrid']);
  }
  // originais essenciais sem equivalente licenciado legivel tambem
  // entram no B (placa/jardim/poco/barril/barraca); resto so no C
  const proExtra = new Set(['pedraverde/signpost-original',
    'pedraverde/flowers-original', 'pedraverde/well-original',
    'pedraverde/barrel-original', 'pedraverde/market-stall']);
  for (const asset of originals) {
    // well-original tambem entra no Signature (sem equivalente D/E/F)
    assert.deepStrictEqual(asset.atlases,
      asset.id === 'pedraverde/well-original'
        ? ['pedraverde-pro', 'pedraverde-hybrid', 'pedraverde-signature']
        : proExtra.has(asset.id)
          ? ['pedraverde-pro', 'pedraverde-hybrid'] : ['pedraverde-hybrid'],
      asset.id);
  }
  assert.ok(!ids.has('pedraverde/house-thatch'), 'casa de musgo rejeitada');
});

test('atlas: contrato de frames B e C', () => {
  for (const name of ['pedraverde-pro', 'pedraverde-hybrid', 'pedraverde-signature']) {
    const doc = readJson(path.join(ROOT, `assets/atlases/${name}.json`));
    assert.ok(fs.existsSync(path.join(ROOT, `assets/atlases/${name}.png`)));
    assert.strictEqual(doc.meta.tile_px, 16);
    const names = Object.keys(doc.frames);
    assert.ok(names.length >= 40);
    for (const [frameName, frame] of Object.entries(doc.frames)) {
      assert.deepStrictEqual(Object.keys(frame).sort(),
        ['anchor', 'biome', 'h', 'layer', 'w', 'x', 'y'], frameName);
      assert.deepStrictEqual(frame.anchor, [0.5, 1]);
      assert.strictEqual(frame.biome, 'pedraverde');
      assert.ok(['ground', 'decor', 'object', 'actor', 'overhead'].includes(frame.layer));
      assert.ok(frame.x + frame.w <= doc.meta.width && frame.y + frame.h <= doc.meta.height);
      assert.strictEqual(frame.w % 16, 0);
      assert.strictEqual(frame.h % 16, 0);
    }
  }
  const pro = readJson(path.join(ROOT, 'assets/atlases/pedraverde-pro.json'));
  const hybrid = readJson(path.join(ROOT, 'assets/atlases/pedraverde-hybrid.json'));
  for (const name of Object.keys(pro.frames)) {
    assert.ok(name in hybrid.frames, `C deve conter B adaptado: ${name}`);
  }
  assert.ok(Object.keys(hybrid.frames).length > Object.keys(pro.frames).length);
  // Signature: construcoes individualizadas + compativeis, sem barn/primitivas
  const sig = readJson(path.join(ROOT, 'assets/atlases/pedraverde-signature.json'));
  for (const id of ['house-lia', 'house-eldrin', 'forge-borin', 'market-stall',
    'memorial', 'mausoleum', 'tree-oak-01', 'tree-pine-01', 'lantern-post'])
    assert.ok(sig.frames[`pedraverde/signature/${id}`], `sem frame ${id}`);
  assert.ok(sig.frames['pedraverde/well-original'], 'poco compativel');
  assert.ok(!sig.frames['pedraverde/house-barn'], 'barn nao e casa Signature');
  assert.ok(!Object.keys(sig.frames).some((n) => n.includes('original-0')),
    'primitiva C nao entra no Signature');
});

test('validate.py: gate binario verde (paleta, alpha, costura, duplicata, licenca)', () => {
  const out = execFileSync('python3', ['tools/art/validate.py', '--json'],
    { cwd: ROOT, encoding: 'utf8' });
  const result = JSON.parse(out);
  assert.strictEqual(result.ok, true, JSON.stringify(result.errors));
  assert.ok(result.assets_bytes < 4 * 1024 * 1024);
});

test('catalogo visual e licencas presentes', () => {
  for (const file of ['assets/catalog/index.html', 'assets/catalog/contact-sheet.png',
    'assets/catalog/scene-pro.png', 'assets/catalog/scene-hybrid.png',
    'assets/catalog/scene-hybrid-390.png', 'assets/catalog/rejections.md']) {
    assert.ok(fs.statSync(path.join(ROOT, file)).size > 0, file);
  }
  const licenses = fs.readFileSync(path.join(ROOT, 'LICENSES.md'), 'utf8');
  assert.match(licenses, /CC0/);
  assert.match(licenses, /github\.com\/pixel-boy\/NinjaAdventure/);
  assert.match(licenses, /56f1c4f330c88af050e1ac06cf9d11f53d59e87885178adefc5c91eefbbae4b5/);
});

test('build offline deterministico: dois builds, mesmos bytes', () => {
  const dirs = [fs.mkdtempSync(path.join(os.tmpdir(), 'aldenor-art-a-')),
    fs.mkdtempSync(path.join(os.tmpdir(), 'aldenor-art-b-'))];
  try {
    for (const dir of dirs) {
      execFileSync('python3', ['tools/art/build.py', '--offline', '--out-root', dir],
        { cwd: ROOT, encoding: 'utf8' });
    }
    for (const file of ['assets/atlases/pedraverde-pro.png',
      'assets/atlases/pedraverde-pro.json', 'assets/atlases/pedraverde-hybrid.png',
      'assets/atlases/pedraverde-hybrid.json',
      'assets/atlases/pedraverde-signature.png',
      'assets/atlases/pedraverde-signature.json',
      'assets/manifests/assets.json',
      'assets/catalog/contact-sheet.png', 'assets/catalog/scene-hybrid.png']) {
      assert.strictEqual(sha256(path.join(dirs[0], file)),
        sha256(path.join(dirs[1], file)), `nao deterministico: ${file}`);
      assert.strictEqual(sha256(path.join(dirs[0], file)),
        sha256(path.join(ROOT, file)), `build offline diverge do commitado: ${file}`);
    }
  } finally {
    for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('benchmark rapido roda e valida', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aldenor-art-bench-'));
  try {
    const out = execFileSync('python3',
      ['tools/art/benchmark.py', '--quick', '--out-root', dir],
      { cwd: ROOT, encoding: 'utf8' });
    const result = JSON.parse(out);
    assert.strictEqual(result.validate_ok, true);
    assert.ok(result.atlases['pedraverde-hybrid'].bytes <= 400 * 1024);
    assert.ok(result.atlases['pedraverde-signature'].bytes <= 400 * 1024);
    assert.ok(result.crop_paste.us_per_frame > 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scripts executaveis e pack inteiro fora do repo', () => {
  for (const script of ['import', 'process', 'atlas', 'catalog', 'validate',
    'build', 'benchmark']) {
    const file = path.join(ROOT, `tools/art/${script}.py`);
    assert.ok(fs.existsSync(file), file);
    fs.accessSync(file, fs.constants.X_OK);
  }
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
  for (const file of walk(path.join(ROOT, 'assets'))) {
    assert.ok(!/\.(zip|7z|rar)$/i.test(file), `pack dentro de assets: ${file}`);
  }
});
