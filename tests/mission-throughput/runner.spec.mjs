import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import {
  appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { analyze } from '../../tools/mission-throughput/impact.mjs';

const exec = promisify(execFile);
const source = fileURLToPath(new URL('../../', import.meta.url));
const runnerPath = 'tools/mission-throughput/runner.mjs';

async function fixture(t, prepare = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'mca-fixture-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of ['build.js', 'package.json', 'package-lock.json', 'playwright.config.js', 'tsconfig.core.json', 'core', 'src',
    'tests', 'tools/mission-throughput']) {
    cpSync(join(source, path), join(root, path), {
      recursive: true,
      filter: entry => entry !== join(source, 'tests/mission-throughput'),
    });
  }

  const modules = join(root, 'node_modules');
  const playwright = join(modules, '@playwright/test');
  mkdirSync(playwright, { recursive: true });
  symlinkSync(join(source, 'node_modules/typescript'), join(modules, 'typescript'), 'dir');
  writeFileSync(join(playwright, 'package.json'), JSON.stringify({ version: '1.55.1' }));
  writeFileSync(join(playwright, 'index.js'), [
    'exports.defineConfig = config => config;',
    'exports.chromium = { async launch(options) {',
    '  if (options.chromiumSandbox !== true) throw Error("sandbox desativado");',
    '  if (process.env.MCA_PROBE) throw Error(process.env.MCA_PROBE);',
    '  return { version: () => "fixture", async close() {} };',
    '} };',
  ].join('\n'));
  writeFileSync(join(playwright, 'cli.js'), [
    'const args = process.argv.slice(2);',
    'const config = require(args[args.indexOf("--config") + 1]);',
    'if (config.use.launchOptions.chromiumSandbox !== true) process.exit(17);',
    'if (process.env.MCA_FAIL === "smoke") {',
    '  console.error("sandbox_host_linux.cc:41 Operation not permitted");',
    '  process.exit(17);',
    '}',
    'const stats = { expected: 12, skipped: Number(process.env.MCA_SKIP || 0), unexpected: 0, flaky: 0 };',
    'require("node:fs").writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ stats, errors: [] }));',
  ].join('\n'));
  const bin = join(root, '.fixture/bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'npm'), [
    '#!/usr/bin/env node',
    'const args = process.argv.slice(2);',
    'console.log(JSON.stringify(args));',
    'if (process.env.MCA_BUILD_REUSE && args[0] === "test") {',
    '  require("node:fs").mkdirSync("dist", { recursive: true });',
    '  require("node:fs").writeFileSync("dist/index.html", "fixture");',
    '  console.log("ok 1 - a build é determinística e contém o jogo completo");',
    '}',
    'console.error("fixture stderr");',
    'const failure = process.env.MCA_FAIL;',
    'if (failure && args.includes(failure)) process.exitCode = 17;',
    '',
  ].join('\n'), { mode: 0o755 });
  writeFileSync(join(root, '.gitignore'), '.fixture/\nnode_modules/\ndist/\n');

  const git = (...args) => exec('git', args, { cwd: root });
  await git('init', '-q');
  prepare(root);
  await git('add', '.');
  await git('-c', 'user.name=MCA', '-c', 'user.email=mca@example.invalid', 'commit', '-qm', 'Fixture');
  return { root, bin, git };
}

async function invoke(t, { root, bin }, profile, overrides, ...args) {
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, ...overrides };
  const outcome = await exec(process.execPath, [runnerPath, profile, ...args], { cwd: root, env })
    .then(result => ({ ...result, code: 0 }), error => error);
  const [, markdown, json] = outcome.stdout.trim().split('\n');
  assert.ok(json && markdown, JSON.stringify({ code: outcome.code, signal: outcome.signal, stdout: outcome.stdout, stderr: outcome.stderr }));
  t.after(() => rmSync(dirname(json), { recursive: true, force: true }));
  return { outcome, report: JSON.parse(readFileSync(json, 'utf8')), markdown, json };
}

test('seleciona imports transitivos e caminhos do bundle a partir de uma alteração staged', async t => {
  const { root, git } = await fixture(t, cwd => {
    writeFileSync(join(cwd, 'core/leaf.js'), 'export const probe = 1;\n');
    appendFileSync(join(cwd, 'src/shared/regras/tier2.js'), "\nexport { probe }\n  from './leaf.js';\n");
  });
  appendFileSync(join(root, 'core/leaf.js'), '// staged\n');
  await git('add', 'core/leaf.js');
  const impact = await analyze(root, 'HEAD');
  assert.equal(impact.mode, 'selected', impact.reason);
  assert.deepEqual(impact.changed, ['core/leaf.js']);
  assert.deepEqual(impact.paths['tests/shared/combat-core.test.js'],
    ['core/leaf.js', 'src/shared/regras/tier2.js', 'src/shared/regras/combat.js', 'tests/shared/combat-core.test.js']);
  assert.ok(!impact.tests.includes('tests/shared/inventory-core.test.js'));

  appendFileSync(join(root, 'src/styles.css'), '\n/* interface */\n');
  assert.deepEqual((await analyze(root)).paths['tests/shared/build-identity.test.js'],
    ['src/styles.css', 'build.js', 'tests/shared/build-identity.test.js']);
});

test('faz fallback para mudanças desconhecidas, dinâmicas, renomeações e base inválida', async t => {
  const { root, git } = await fixture(t);
  const filename = join(root, 'src/shared/regras/inventory.js');
  const original = readFileSync(filename);
  appendFileSync(filename, '\nconst load = name => import(name);\n');
  assert.match((await analyze(root)).reason, /Carregamento opaco ou dinâmico/);
  writeFileSync(filename, original);
  const additionalTest = 'tests/nested/probe.test.mts';
  mkdirSync(join(root, 'tests/nested'));
  writeFileSync(join(root, additionalTest), '');
  await git('add', additionalTest);
  await git('-c', 'user.name=MCA', '-c', 'user.email=mca@example.invalid', 'commit', '-qm', 'Outro teste');
  appendFileSync(filename, '// local\n');
  assert.match((await analyze(root)).reason, /Descoberta de testes ou fontes fora da convenção/);
  rmSync(join(root, additionalTest));
  await git('add', '-u', additionalTest);
  await git('-c', 'user.name=MCA', '-c', 'user.email=mca@example.invalid', 'commit', '-qm', 'Remove outro teste');
  writeFileSync(join(root, 'unknown.config'), '{}');
  assert.match((await analyze(root)).reason, /Mudança sem cobertura seletiva.*unknown\.config/);
  rmSync(join(root, 'unknown.config'));
  renameSync(filename, join(root, 'core/moved.js'));
  assert.match((await analyze(root)).reason, /Mudança sem cobertura seletiva.*D core\/inventory\.js/);
  await git('add', '-A');
  assert.match((await analyze(root)).reason, /Mudança sem cobertura seletiva.*D core\/inventory\.js/);
  const invalid = await analyze(root, '--invalid-ref');
  assert.equal(invalid.mode, 'full');
  assert.equal(invalid.revision, null);
});

test('FAST usa a seleção, captura os dois fluxos e preserva código de falha', async t => {
  const repo = await fixture(t);
  appendFileSync(join(repo.root, 'src/shared/regras/inventory.js'), '\n// local\n');
  const { outcome, report, markdown, json } = await invoke(t, repo, 'fast', { MCA_FAIL: 'test' }, '--base', 'HEAD');
  assert.equal(outcome.code, 17);
  assert.equal(report.status, 'FAIL');
  const unit = report.tasks.find(item => item.name === 'test');
  assert.deepEqual(unit.command, ['npm', 'test', '--', 'tests/shared/inventory-core.test.js']);
  assert.deepEqual(JSON.parse(readFileSync(join(dirname(json), unit.stdout), 'utf8')), unit.command.slice(1));
  assert.equal(readFileSync(join(dirname(json), unit.stderr), 'utf8').trim(), 'fixture stderr');
  assert.equal(unit.exitCode, 17);
  assert.match(readFileSync(markdown, 'utf8'), /inventory\.js.*inventory-core\.test\.js/);
  assert.match(readFileSync(markdown, 'utf8'), /NOT RUN/);
});

test('CHECKPOINT fica parcial e FINAL exige build e smoke bem-sucedidos', async t => {
  const repo = await fixture(t);
  const checkpoint = await invoke(t, repo, 'checkpoint', {});
  assert.equal(checkpoint.outcome.code, 0);
  assert.equal(checkpoint.report.status, 'PARCIAL');
  assert.deepEqual(checkpoint.report.tasks.map(task => task.status), ['PASS', 'PASS', 'PASS', 'NOT RUN']);

  const failed = await invoke(t, repo, 'final', { MCA_FAIL: 'build' });
  assert.equal(failed.outcome.code, 17);
  assert.equal(failed.report.status, 'FAIL');
  assert.equal(failed.report.tasks.at(-1).reason, 'Build falhou');

  const final = await invoke(t, repo, 'final', { MCA_BUILD_REUSE: '1' });
  assert.equal(final.outcome.code, 0, JSON.stringify(final.report));
  assert.equal(final.report.status, 'PASS');
  assert.equal(final.report.tasks[2].command, null);
  assert.equal(final.report.tasks[2].sourceTask, 'test');
  assert.equal(final.report.tasks[2].stdout, final.report.tasks[1].stdout);
});

test('resolve ESM/CJS literais reais, comentários entre tokens e imports em templates', async t => {
  const { root } = await fixture(t, cwd => {
    writeFileSync(join(cwd, 'core/leaf.mjs'), 'export const probe = 1;\n');
    writeFileSync(join(cwd, 'core/hub.cjs'), "module.exports = require(/* cjs */ './leaf.mjs');\n");
    writeFileSync(join(cwd, 'tests/impact.test.mjs'), [
      "import /* esm */ value from '../core/hub.cjs';",
      "const note = /import(name) require(path)/;",
      "const result = `probe ${import('../core/leaf.mjs')}`;",
    ].join('\n'));
  });
  appendFileSync(join(root, 'core/leaf.mjs'), '// local\n');
  const impact = await analyze(root);
  assert.equal(impact.mode, 'selected', impact.reason);
  assert.deepEqual(impact.tests, ['tests/impact.test.mjs']);
  assert.deepEqual(impact.paths['tests/impact.test.mjs'], ['core/leaf.mjs', 'tests/impact.test.mjs']);
});

test('faz fallback para caminhos absolutos, URLs, aliases, loaders indiretos e resolução desconhecida', async t => {
  const { root } = await fixture(t);
  const inventory = join(root, 'src/shared/regras/inventory.js');
  const original = readFileSync(inventory, 'utf8');
  const cases = [
    [`import(${JSON.stringify(inventory)});`, /absoluto/],
    ["import('file:///tmp/module.js');", /absoluto/],
    ["import('#alias');", /alias/],
    ["import('./quests');", /resolução/],
    ["require('./absent.js');", /resolução/],
    ["const read = require; read('./quests.js');", /opaco/],
    ["module['require']('./quests.js');", /opaco/],
    ['const path = "quests"; import(`./${path}.js`);', /dinâmico/],
    ['const text = `note ${import(name)}`;', /dinâmico/],
    ["requ\\u0069re(variable);", /dinâmico/],
    ["import('node:fs');", /externo/],
    ["globalThis['requ' + 'ire']('./quests.js');", /opaco/],
  ];
  for (const [line, reason] of cases) {
    writeFileSync(inventory, `${original}\n${line}\n`);
    const impact = await analyze(root);
    assert.equal(impact.mode, 'full', line);
    assert.match(impact.reason, reason, line);
  }
});

test('considera mudanças que se cancelam, fontes ignoradas, config, exclusões e arquivos novos', async t => {
  const { root, git } = await fixture(t, cwd => appendFileSync(join(cwd, '.gitignore'), 'ignored*/\n/tests/support/save-codec\n'));
  const inventory = join(root, 'src/shared/regras/inventory.js');
  const original = readFileSync(inventory);
  appendFileSync(inventory, '\n// staged\n');
  await git('add', 'src/shared/regras/inventory.js');
  writeFileSync(inventory, original);
  assert.deepEqual((await analyze(root)).changed, ['src/shared/regras/inventory.js']);
  const extra = join(root, 'tests/additional.test.cjs');
  writeFileSync(extra, "require('../core/inventory.js');\n");
  assert.deepEqual((await analyze(root)).tests, ['tests/additional.test.cjs', 'tests/shared/inventory-core.test.js']);
  rmSync(extra);
  const orphan = join(root, 'core/orphan.js');
  writeFileSync(orphan, 'module.exports = 1;\n');
  assert.match((await analyze(root)).reason, /Nenhum teste dependente.*orphan/);
  rmSync(orphan);
  mkdirSync(join(root, 'ignored'), { recursive: true });
  writeFileSync(join(root, 'ignored/extra.test.js'), '');
  assert.match((await analyze(root)).reason, /Descoberta.*ignored/);
  rmSync(join(root, 'ignored/extra.test.js'));
  writeFileSync(join(root, 'ignored/package.json'), '{}');
  assert.match((await analyze(root)).reason, /Configuração de módulos/);
  rmSync(join(root, 'ignored/package.json'));
  const shadow = join(root, 'tests/support/save-codec');
  writeFileSync(shadow, 'module.exports = {};\n');
  assert.match((await analyze(root)).reason, /Descoberta.*tests\/support\/save-codec/);
  rmSync(shadow);
  await git('update-index', '--assume-unchanged', 'src/shared/regras/quests.js');
  assert.match((await analyze(root)).reason, /Entrada especial do índice/);
  await git('update-index', '--no-assume-unchanged', 'src/shared/regras/quests.js');
  appendFileSync(join(root, 'package-lock.json'), ' ');
  assert.match((await analyze(root)).reason, /Mudança sem cobertura seletiva.*package-lock/);
  await git('restore', 'package-lock.json');
  rmSync(inventory);
  assert.match((await analyze(root)).reason, /Mudança sem cobertura seletiva.*D core\/inventory/);
});

test('FINAL reprova bloqueios, falhas reais e smoke incompleto com evidência distinta', async t => {
  const repo = await fixture(t);
  for (const [message, cause] of [
    ["Executable doesn't exist at /fixture/chromium", 'CHROMIUM_MISSING'],
    ['Host system is missing dependencies to run browsers', 'CHROMIUM_DEPENDENCIES'],
    ['Exec format error', 'CHROMIUM_INCOMPATIBLE'],
    ['sandbox_host_linux.cc:41 shutdown: Operation not permitted', 'CHROMIUM_SANDBOX'],
  ]) {
    const { outcome, report, json } = await invoke(t, repo, 'final', { MCA_PROBE: message });
    assert.equal(outcome.code, 2);
    assert.equal(report.status, 'PARCIAL');
    assert.equal(report.tasks.at(-1).status, 'BLOCKED_ENV');
    assert.equal(report.tasks.at(-1).reason, cause);
    const diagnostic = JSON.parse(readFileSync(join(dirname(json), report.tasks.at(-1).diagnostic), 'utf8'));
    assert.equal(diagnostic.phase, 'launch');
  }
  for (const [env, cause] of [
    [{ MCA_FAIL: 'smoke' }, 'SMOKE_FAILED'],
    [{ MCA_SKIP: '1' }, 'SMOKE_INCOMPLETE'],
    [{ MCA_PROBE: 'launch failed for unknown reason' }, 'CHROMIUM_LAUNCH_UNKNOWN'],
  ]) {
    const { outcome, report } = await invoke(t, repo, 'final', env);
    assert.equal(outcome.code, env.MCA_FAIL === 'smoke' ? 17 : 1);
    assert.equal(report.status, 'FAIL');
    assert.equal(report.tasks.at(-1).reason, cause);
  }
  rmSync(join(repo.root, 'node_modules/@playwright/test'), { recursive: true });
  const missing = await invoke(t, repo, 'final', {});
  assert.equal(missing.outcome.code, 2);
  assert.equal(missing.report.tasks.at(-1).reason, 'PLAYWRIGHT_MISSING');
});
