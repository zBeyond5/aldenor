// Regressão jogável completa num comando (r39, backlog 10):
// build, suíte, typecheck do Core, world-data, auditorias
// (contraste/mapas/economia), foco e prova coop de dois
// navegadores e código morto (r49). --smoke inclui o Playwright; --rapida pula
// navegador. Resumo por portão com tempo; exit 1 se algo falhar.
// Uso: node tools/provas/regressao.mjs [--smoke] [--rapida]
import { spawnSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const gates = [
  ['build', ['node', 'build.js']],
  ['suite', ['node', '--test']],
  ['typecheck:core', ['npm', 'run', '--silent', 'typecheck:core']],
  ['typecheck:server', ['npm', 'run', '--silent', 'typecheck:server']],
  ['world-data --check', ['node', 'src/coop/protocolo/gen-world-data.mjs', '--check']],
  ['contraste', ['node', 'tools/auditoria/auditoria-contraste.mjs']],
  ['mapas', ['node', 'tools/auditoria/auditoria-mapas.mjs']],
  ['quests', ['node', 'tools/auditoria/auditoria-quests.mjs']],
  ['economia', ['node', 'tools/simulacoes/sim-economia.mjs']],
  ['codigo-morto', ['node', 'tools/auditoria/auditoria-morto.mjs']],
];
if (!args.has('--rapida')) {
  gates.push(['foco', ['node', 'tools/auditoria/auditoria-foco.mjs']]);
  gates.push(['fps', ['node', 'tools/auditoria/auditoria-fps.mjs']]); // r217 orçamento retrato
  gates.push(['prova-coop-loja', ['node', 'tools/provas/prova-coop-loja.mjs']]);
}
if (args.has('--smoke')) {
  gates.push(['smoke', ['npx', 'playwright', 'test']]);
  gates.push(['primeira-hora', ['node', 'tools/auditoria/primeira-hora.mjs']]); // r51
}

let failed = 0;
const t0 = Date.now();
for (const [name, cmd] of gates) {
  const start = Date.now();
  const r = spawnSync(cmd[0], cmd.slice(1), { encoding: 'utf8', timeout: 600000 });
  const secs = ((Date.now() - start) / 1000).toFixed(1);
  const ok = r.status === 0;
  if (!ok) failed++;
  const tail = (r.stdout || '').trim().split('\n').slice(-2).join(' | ');
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} (${secs}s) ${tail.slice(0, 160)}`);
  if (!ok) {
    console.log((r.stdout || '').slice(-3000));
    console.error((r.stderr || '').slice(-3000));
  }
}
console.log(`regressao: ${gates.length - failed}/${gates.length} portoes verdes em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(failed ? 1 : 0);
