import { spawn } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, independentTypecheck, knownScripts, reuseBuild } from './impact.mjs';

const profiles = new Set(['fast', 'checkpoint', 'final']);
const usage = 'Uso: node tools/mission-throughput/runner.mjs fast|checkpoint|final [--base <ref>]';
const root = fileURLToPath(new URL('../../', import.meta.url));

function cli(args) {
  const [profile, flag, ref] = args;
  if (profiles.has(profile) && args.length === 1) return { profile, base: 'HEAD' };
  if (profiles.has(profile) && args.length === 3 && flag === '--base' && ref) return { profile, base: ref };
  throw new Error(usage);
}

function task(name, args, command = 'npm') {
  return {
    name, command: [command, ...args], status: 'NOT RUN', reason: 'Fora do perfil',
    durationMs: null, exitCode: null, signal: null, stdout: null, stderr: null,
  };
}

async function run(result, output, classify) {
  const start = performance.now();
  process.stderr.write(`→ ${result.name}\n`);
  const fds = [];
  try {
    for (const stream of ['stdout', 'stderr']) {
      const filename = `${result.name}.${stream}.log`;
      fds.push(openSync(join(output, filename), 'wx'));
      result[stream] = filename;
    }
    const [command, ...args] = result.command;
    const child = spawn(command, args, { cwd: root, stdio: ['ignore', ...fds] });
    const error = await new Promise(resolve => {
      let spawnError;
      child.on('error', failure => { spawnError = failure; });
      child.on('close', (code, signal) => {
        result.exitCode = code;
        result.signal = signal;
        resolve(spawnError);
      });
    });
    result.status = result.exitCode === 0 && !result.signal && !error ? 'PASS' : 'FAIL';
    result.reason = error?.message ?? (result.signal ? `Sinal ${result.signal}` : null);
  } catch (error) {
    result.status = 'FAIL';
    result.reason = error.message;
  } finally {
    for (const fd of fds) closeSync(fd);
    result.durationMs = Math.round(performance.now() - start);
  }
  classify?.(result, output);
  const reason = result.reason ? ` · ${result.reason.replace(/[\r\n]+/g, ' ')}` : '';
  process.stderr.write(`← ${result.name} ${result.status} (${result.durationMs} ms)${reason}\n`);
}

function classifySmoke(smoke, output) {
  try {
    const diagnostic = 'smoke-diagnostic.json';
    const evidence = JSON.parse(readFileSync(join(output, diagnostic), 'utf8'));
    smoke.diagnostic = diagnostic;
    if (evidence.playwrightReport) smoke.playwrightReport = evidence.playwrightReport;
    smoke.reason = evidence.code;
    if (smoke.status === 'FAIL' && smoke.exitCode === 2 && evidence.status === 'BLOCKED_ENV') {
      smoke.status = 'BLOCKED_ENV';
    } else if (smoke.status === 'PASS' && evidence.status !== 'PASS') {
      smoke.status = 'FAIL';
    }
  } catch {
    smoke.status = 'FAIL';
    smoke.reason ??= 'Diagnóstico do Playwright ausente ou ilegível';
  }
}

function markdown(report) {
  const { profile, status, impact, tasks, durationMs } = report;
  const code = value => `<code>${String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/[\r\n]/g, ' ')}</code>`;
  const evidence = task => ['stdout', 'stderr'].filter(stream => task[stream])
    .concat(['diagnostic', 'playwrightReport'].filter(key => task[key]))
    .map(stream => `[${stream}](${task[stream]})`).join(' · ') || '—';
  return [
    `# Mission Throughput · ${profile.toUpperCase()} · ${status}`, '',
    `Duração total de ${durationMs} ms. Base ${code(impact.base)} (${code(impact.revision ?? 'indisponível')}).`, '',
    `Suíte unitária ${impact.mode === 'selected' ? 'selecionada por impacto' : 'completa'}.`,
    ...(impact.reason ? [`Motivo ${code(impact.reason)}.`] : []),
    '', '| Etapa | Estado | ms | Saída | Evidências |',
    '| --- | --- | ---: | --- | --- |',
    ...tasks.map(item => {
      const exit = item.exitCode ?? item.signal ?? '—';
      const reason = item.reason ? ` · ${code(item.reason).replace(/\|/g, '&#124;')}` : '';
      return `| ${item.name} | ${item.status}${reason} | ${item.durationMs ?? '—'} | ${exit} | ${evidence(item)} |`;
    }),
    '', '## Arquivos modificados', '',
    ...(impact.changed.length ? impact.changed.map(file => `- ${code(file)}`) : ['—']),
    '', '## Caminhos de impacto dos testes', '',
    ...(impact.tests.length ? impact.tests.map(test => `- ${impact.paths[test].map(code).join(' → ')}`) : ['—']),
    '',
  ].join('\n');
}

async function main() {
  const start = performance.now();
  const { profile, base } = cli(process.argv.slice(2));
  const output = mkdtempSync(join(tmpdir(), 'mission-throughput-'));
  const analysisStart = performance.now();
  const analysis = await analyze(root, base, { select: profile === 'fast' });
  const analysisMs = Math.round(performance.now() - analysisStart);
  const impact = profile === 'fast' ? analysis : {
    ...analysis, mode: 'full', tests: [], paths: {},
    reason: [`Suíte completa no perfil ${profile.toUpperCase()}`, analysis.reason].filter(Boolean).join('. '),
  };

  const selected = impact.mode === 'selected' ? ['--', ...impact.tests] : [];
  const tap = profile !== 'fast' && knownScripts(root) ? ['--', '--test-reporter=tap'] : [];
  const unit = task('test', ['test', ...selected, ...tap]);
  const typecheck = task('typecheck', ['run', 'typecheck:core']);
  const build = task('build', ['run', 'build']);
  const smoke = task('smoke', ['tools/mission-throughput/smoke.mjs', output], process.execPath);
  if (profile === 'fast') {
    process.stderr.write(impact.mode === 'selected' ?
      `FAST · ${impact.tests.length} arquivo(s) de teste\n` : `FAST · suíte completa · ${impact.reason}\n`);
  }
  const tasks = [typecheck, unit, build, smoke];

  if (profile === 'fast') {
    await run(unit, output);
  } else {
    const unitStartedAt = Date.now();
    if (independentTypecheck(root)) {
      await Promise.all([run(typecheck, output), run(unit, output)]);
    } else {
      await run(typecheck, output);
      await run(unit, output);
    }
    if (unit.status === 'PASS' && reuseBuild(root, join(output, unit.stdout), unitStartedAt)) {
      Object.assign(build, { command: null, status: 'PASS', reason: 'Artefato produzido pelo teste de identidade',
        durationMs: 0, stdout: unit.stdout, stderr: unit.stderr, sourceTask: 'test' });
      process.stderr.write('← build PASS (artefato da suíte unitária)\n');
    } else {
      await run(build, output);
    }
    if (profile === 'final') {
      if (build.status === 'PASS') {
        await run(smoke, output, classifySmoke);
      } else {
        smoke.reason = 'Build falhou';
      }
    }
  }

  const failed = tasks.find(item => item.status === 'FAIL');
  const blocked = tasks.some(item => item.status === 'BLOCKED_ENV');
  const status = failed ? 'FAIL' : tasks.every(item => item.status === 'PASS') ? 'PASS' : 'PARCIAL';
  let exitCode = 0;
  if (failed) exitCode = failed.exitCode || 1;
  else if (blocked || (profile === 'final' && status !== 'PASS')) exitCode = 2;
  const report = {
    schemaVersion: 2, profile, status, exitCode, node: process.version, impact, analysisMs, tasks,
    durationMs: Math.round(performance.now() - start),
  };
  writeFileSync(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  writeFileSync(join(output, 'report.md'), markdown(report));
  writeSync(1, `${profile.toUpperCase()} ${status} (${report.durationMs} ms)\n${join(output, 'report.md')}\n${join(output, 'report.json')}\n`);
  process.exitCode = exitCode;
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
