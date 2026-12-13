import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
const configDigest = '71173f3da2aee56514421f29efd5d4aad3e8a262bfa8474fb263bc589ec7283a';

function launchFailure(message) {
  if (/Executable doesn't exist at/i.test(message)) return 'CHROMIUM_MISSING';
  if (/missing dependencies to run browsers|error while loading shared libraries|cannot open shared object file/i.test(message)) {
    return 'CHROMIUM_DEPENDENCIES';
  }
  if (/exec format error|illegal instruction|unsupported (?:cpu|architecture)|GLIBC_.*not found/i.test(message)) {
    return 'CHROMIUM_INCOMPATIBLE';
  }
  if (/no usable sandbox|running as root without --no-sandbox|failed to move to new namespace|sandbox_host_linux\.cc[^\r\n]*operation not permitted/i.test(message)) {
    return 'CHROMIUM_SANDBOX';
  }
  return null;
}

async function smoke(output) {
  const evidence = { phase: 'configuration', playwright: null, chromium: null };
  function finish(status, code, reason) {
    writeFileSync(join(output, 'smoke-diagnostic.json'), JSON.stringify({ ...evidence, status, code, reason }, null, 2) + '\n');
    if (status !== 'PASS') {
      console.error(reason);
      if (status === 'BLOCKED_ENV') process.exitCode = 2;
      else process.exitCode = Number.isInteger(evidence.suiteExitCode) ? evidence.suiteExitCode : 1;
    }
  }

  try {
    const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
    if (scripts?.['test:smoke'] !== 'playwright test' || scripts?.['pretest:smoke'] !== 'node build.js' ||
      scripts?.['posttest:smoke']) {
      return finish('FAIL', 'SMOKE_SCRIPTS', 'Scripts de smoke fora do contrato auditado');
    }
    const config = readFileSync(join(root, 'playwright.config.js'));
    if (createHash('sha256').update(config).digest('hex') !== configDigest || process.env.PW_TEST_CONNECT_WS_ENDPOINT) {
      return finish('FAIL', 'SMOKE_CONFIG', 'Configuração de smoke fora do contrato Chromium local com sandbox ativo');
    }
    evidence.phase = 'playwright';
    try {
      evidence.playwright = require('@playwright/test/package.json').version;
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
      return finish('BLOCKED_ENV', 'PLAYWRIGHT_MISSING', error.message);
    }
    const { chromium } = require('@playwright/test');
    const cli = require.resolve('@playwright/test/cli');
    evidence.phase = 'launch';
    try {
      const browser = await chromium.launch({ chromiumSandbox: true, timeout: 10_000 });
      evidence.chromium = browser.version();
      await browser.close();
    } catch (error) {
      const reason = launchFailure(error.message);
      return finish(reason ? 'BLOCKED_ENV' : 'FAIL', reason ?? 'CHROMIUM_LAUNCH_UNKNOWN', error.message);
    }

    evidence.phase = 'suite';
    const configPath = fileURLToPath(new URL('./playwright-sandbox.config.cjs', import.meta.url));
    const reporter = 'playwright-report.json';
    const reportPath = join(output, reporter);
    const child = spawn(process.execPath, [cli, 'test', '--config', configPath,
      '--forbid-only', '--reporter=json', '--output', join(output, 'playwright-artifacts')], {
      cwd: root, stdio: 'inherit', env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: reportPath },
    });
    const execution = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code, signal) => resolve({ code, signal }));
    });
    if (existsSync(reportPath)) evidence.playwrightReport = reporter;
    if (execution.code !== 0) {
      evidence.suiteExitCode = execution.code;
      evidence.suiteSignal = execution.signal;
      return finish('FAIL', 'SMOKE_FAILED', 'Playwright terminou sem passar a suíte');
    }
    const { stats, errors } = JSON.parse(readFileSync(reportPath, 'utf8'));
    evidence.stats = stats;
    if (!stats || stats.expected < 1 || stats.unexpected !== 0 || stats.skipped !== 0 ||
      stats.flaky !== 0 || !Array.isArray(errors) || errors.length !== 0) {
      return finish('FAIL', 'SMOKE_INCOMPLETE', 'O relatório do Playwright não comprova a execução bem-sucedida da suíte inteira');
    }
    finish('PASS', null, null);
  } catch (error) {
    finish('FAIL', 'SMOKE_ERROR', error.message);
  }
}

await smoke(process.argv[2]);
