import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../../', import.meta.url));
const root = mkdtempSync(join(tmpdir(), 'mca-02-benchmark-'));
const scenarios = [
  ['src/shared/regras/inventory.js', 1],
  ['src/shared/regras/combat.js', 16],
  ['src/styles.css', 1],
];

function run(command, args, cwd = root, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'inherit'] });
    const chunks = [];
    child.stdout.on('data', chunk => chunks.push(chunk));
    child.once('error', reject);
    child.once('close', (code, signal) => {
      const stdout = Buffer.concat(chunks);
      if (code === 0) resolve(stdout);
      else reject(new Error(`${command} ${args.join(' ')} (saída ${code ?? signal})\n${stdout}`));
    });
    if (input) {
      child.stdin.once('error', reject);
      child.stdin.end(input);
    }
  });
}

const revision = (await run('git', ['rev-parse', 'HEAD'], source)).toString().trim();
const archive = await run('git', ['archive', revision], source);
await run('tar', ['-xf', '-'], root, archive);
cpSync(join(source, 'tools/mission-throughput'), join(root, 'tools/mission-throughput'), { recursive: true });
symlinkSync(join(source, 'node_modules'), join(root, 'node_modules'), 'dir');
await run('git', ['init', '-q']);
await run('git', ['add', '.']);
await run('git', ['-c', 'user.name=MCA', '-c', 'user.email=mca@example.invalid', 'commit', '-qm', 'Benchmark']);
console.log(JSON.stringify({ revision, root, node: process.version, npm: (await run('npm', ['--version'])).toString().trim(),
  platform: process.platform, arch: process.arch, parallelism: availableParallelism() }));

for (const [file, expectedFiles] of scenarios) {
  const path = join(root, file);
  const original = readFileSync(path);
  writeFileSync(path, Buffer.concat([original, Buffer.from('\n/* MCA-02 benchmark */\n')]));
  try {
    for (let index = 0; index < 10; index++) {
      const pair = { file, pair: index + 1, order: index % 2 === 0 ? ['fast', 'full'] : ['full', 'fast'] };
      for (const suite of pair.order) {
        const start = performance.now();
        const stdout = (await (suite === 'fast' ?
          run(process.execPath, ['tools/mission-throughput/runner.mjs', 'fast']) : run('npm', ['test']))).toString();
        pair[suite] = Math.round(performance.now() - start);
        if (suite === 'fast') {
          const reportPath = stdout.trimEnd().split('\n').at(-1);
          const report = JSON.parse(readFileSync(reportPath, 'utf8'));
          pair.report = reportPath;
          assert.equal(report.impact.mode, 'selected', report.impact.reason);
          assert.deepEqual(report.impact.changed, [file]);
          assert.equal(report.impact.tests.length, expectedFiles);
          assert.equal(report.tasks.find(task => task.name === 'test').status, 'PASS');
        }
      }
      console.log(JSON.stringify(pair));
    }
  } finally {
    writeFileSync(path, original);
  }
}
