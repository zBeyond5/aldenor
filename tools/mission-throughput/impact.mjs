import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { buildIdentity, reviewed } from './project.mjs';
import { moduleReader } from './modules.mjs';

const exec = promisify(execFile);
const decoder = new TextDecoder('utf-8', { fatal: true });
const unitTest = /^tests\/[^/]+\.test\.[cm]?js$/;
const core = /^core\/.+\.[cm]?js$/;
const browser = /^src\/(?:game\/[^/]+\.js|appearance\.js|title\.js|styles\.css|index\.template\.html)$/;
const support = /^tests\/support\/.+\.[cm]?js$/;
const defaultTest = /(?:^|\/)test\/.*\.[cm]?[jt]s$|(?:^|\/)(?:test|test-.+|.+[._-]test)\.[cm]?[jt]s$/;
const auditedConfig = {
  'package.json': 'b01bfda098b4c93b0d7a2deca909dbf8279c570b71c8459df3d029c3e5fb604f',
  'tsconfig.core.json': '102dfabb7b90a602aa8dfdf0f57d88adc8e94f6d9dcd44236033a5771db20ab8',
  'package-lock.json': '6cb9295902ce5d75143cd715a708c5fd6290d730e5f14f7e67fcd135f1609e44',
  'src/manifest.json': '52f276598af9eec0ad03dcefaab60ff4b171abea45821427993e63eade8239cf',
};

async function git(root, ...args) {
  const { stdout } = await exec('git', args, {
    cwd: root, encoding: 'buffer', maxBuffer: 16 * 1024 * 1024,
  });
  return decoder.decode(stdout);
}

function paths(output) {
  return output.split('\0').filter(Boolean);
}

async function diff(root, ...options) {
  const fields = paths(await git(root, 'diff', '--name-status', '-z', '--no-renames',
    '--no-ext-diff', ...options, '--'));
  const entries = [];
  for (let index = 0; index < fields.length; index += 2) {
    entries.push({ status: fields[index], file: fields[index + 1] });
  }
  return entries;
}

async function tracked(root) {
  const files = paths(await git(root, 'ls-files', '-z', '-v', '--cached'));
  for (const entry of files) {
    if (!entry.startsWith('H ')) throw new Error(`Entrada especial do índice: ${entry}`);
  }
  return files.map(entry => entry.slice(2));
}

function fileContent(root, file) {
  const filename = join(root, file);
  if (!lstatSync(filename).isFile()) throw new Error(`Arquivo não regular: ${file}`);
  return readFileSync(filename);
}

function hash(source) {
  return createHash('sha256').update(source).digest('hex');
}

function inspectTree(root, files, directory = '') {
  for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
    if (['.git', 'node_modules'].includes(entry.name)) continue;
    const file = directory ? `${directory}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Link simbólico fora do mapa de resolução: ${file}`);
    if (/(?:^|\/)(?:package\.json|\.npmrc)$/.test(file) && file !== 'package.json') {
      throw new Error(`Configuração de módulos fora da convenção: ${file}`);
    }
    if (entry.isDirectory()) {
      inspectTree(root, files, file);
    } else if ((file.startsWith('tests/support/') && !support.test(file)) ||
      (defaultTest.test(file) && !unitTest.test(file)) ||
      ((defaultTest.test(file) || core.test(file) || browser.test(file) || support.test(file)) && !files.has(file))) {
      throw new Error(`Descoberta de testes ou fontes fora da convenção: ${file}`);
    }
  }
}

function sourceFile(file) {
  return Object.hasOwn(reviewed, file) || unitTest.test(file) || support.test(file) ||
    core.test(file) || (browser.test(file) && file.endsWith('.js'));
}

function graph(root, files) {
  const reverse = new Map();
  const imports = moduleReader(root, files, sourceFile);
  for (const file of files) {
    if (!sourceFile(file)) continue;
    const rule = Object.hasOwn(reviewed, file) ? reviewed[file] : null;

    const source = fileContent(root, file);
    const dependencies = rule ? rule[1]([...files]) : imports(decoder.decode(source), file, files);
    if (rule && hash(source) !== rule[0]) throw new Error(`Dependências manuais precisam de revisão: ${file}`);
    for (const dependency of dependencies) {
      if (!files.has(dependency)) throw new Error(`Dependência ausente de ${file}: ${dependency}`);
      if (!reverse.has(dependency)) reverse.set(dependency, new Set());
      reverse.get(dependency).add(file);
    }
  }
  return reverse;
}

function affected(change, reverse) {
  const pathsByFile = new Map([[change, [change]]]);
  for (const [file, path] of pathsByFile) {
    for (const dependent of reverse.get(file) ?? []) {
      if (!pathsByFile.has(dependent)) pathsByFile.set(dependent, [...path, dependent]);
    }
  }
  return pathsByFile;
}

export async function analyze(root, base = 'HEAD', { select = true } = {}) {
  const result = { mode: 'full', base, revision: null, changed: [], tests: [], paths: {}, reason: null };
  try {
    result.revision = (await git(root, 'rev-parse', '--verify', '--end-of-options', `${base}^{commit}`)).trim();
    const [againstBase, staged, unstaged, untracked] = await Promise.all([
      diff(root, result.revision),
      diff(root, '--cached', 'HEAD'),
      diff(root),
      git(root, 'ls-files', '-z', '--others', '--exclude-standard'),
    ]);
    const others = paths(untracked);
    const changes = [...againstBase, ...staged, ...unstaged, ...others.map(file => ({ status: 'A', file }))];
    result.changed = [...new Set(changes.map(({ file }) => file))].sort();
    if (!select) return result;
    const uncertain = changes.find(({ status, file }) => !/^[AM]$/.test(status) ||
      !(core.test(file) || browser.test(file) || unitTest.test(file) || support.test(file)));
    if (uncertain) throw new Error(`Mudança sem cobertura seletiva: ${uncertain.status} ${uncertain.file}`);
    if (changes.length === 0) throw new Error('Sem mudanças em relação à base');
    if (modifiedNodeEnv()) throw new Error('Resolução do Node alterada pelo ambiente');

    const files = new Set([...await tracked(root), ...others]);
    inspectTree(root, files);
    for (const [file, digest] of Object.entries(auditedConfig)) {
      if (hash(fileContent(root, file)) !== digest) throw new Error(`Configuração alterada: ${file}`);
    }
    for (const file of Object.keys(reviewed)) {
      if (!files.has(file)) throw new Error(`Arquivo do mapa ausente: ${file}`);
    }
    const reverse = graph(root, files);
    const testPaths = new Map();
    for (const change of result.changed) {
      const impacted = [...affected(change, reverse)].filter(([file]) => unitTest.test(file));
      if (impacted.length === 0) throw new Error(`Nenhum teste dependente identificado para ${change}`);
      for (const [file, path] of impacted) {
        if (!testPaths.has(file) || path.length < testPaths.get(file).length) testPaths.set(file, path);
      }
    }
    const tests = [...testPaths.keys()].sort();
    result.mode = 'selected';
    result.tests = tests;
    result.paths = Object.fromEntries(tests.map(file => [file, testPaths.get(file)]));
  } catch (error) {
    result.reason = error.message;
  }
  return result;
}

export function knownScripts(root) {
  try {
    return hash(fileContent(root, 'package.json')) === auditedConfig['package.json'];
  } catch {
    return false;
  }
}

export function modifiedNodeEnv() {
  return Object.keys(process.env).some(name =>
    /^(?:NODE_OPTIONS|NODE_PATH|NODE_V8_COVERAGE|npm_config_node_options|npm_config_script_shell)$/i.test(name) &&
    Boolean(process.env[name]));
}

export function independentTypecheck(root) {
  try {
    return !modifiedNodeEnv() && knownScripts(root) &&
      hash(fileContent(root, 'tsconfig.core.json')) === auditedConfig['tsconfig.core.json'];
  } catch {
    return false;
  }
}

export function reuseBuild(root, unitLog, unitStartedAt) {
  try {
    return !modifiedNodeEnv() && knownScripts(root) &&
      [buildIdentity, 'build.js'].every(file => hash(fileContent(root, file)) === reviewed[file][0]) &&
      /^ok \d+ - (?:a build é determinística e contém o jogo completo|tests\/build-identity\.test\.js)\r?$/m
        .test(readFileSync(unitLog, 'utf8')) &&
      freshBuild(root, unitStartedAt);
  } catch {
    return false;
  }
}

function freshBuild(root, since) {
  const artifact = lstatSync(join(root, 'dist/index.html'));
  return artifact.isFile() && artifact.mtimeMs >= since;
}
