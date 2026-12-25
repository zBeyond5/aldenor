import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

/* Pedido 2026-12-21: ao aceitar uma missão, "MISSÃO ACEITA" no meio
   da tela, 3 s opaco e depois 2 s ficando translúcido até sumir. */
test('missão aceita: placa central existe no template, sem bloquear toque', () => {
  const tpl = read('src/index.template.html');
  assert.match(tpl, /class="missao-aceita" id="missaoAceita"[^>]*hidden/);
  assert.match(tpl, /ma-titulo">MISSÃO ACEITA</);
  assert.match(tpl, /id="missaoAceitaNome"/);
  const css = read('src/styles/09-hud.css');
  const bloco = css.match(/\.missao-aceita\{([^}]*)\}/)[1];
  assert.match(bloco, /left:50%;top:50%;transform:translate\(-50%,-50%\)/);
  assert.match(bloco, /pointer-events:none/);
});

test('missão aceita: 3 s opaco + 2 s de fade contínuo (5 s no total)', () => {
  const css = read('src/styles/09-hud.css');
  const anim = css.match(/\.missao-aceita\.play\{animation:missao-aceita-fade ([\d.]+)s linear forwards\}/);
  assert.ok(anim, 'animação do fade presente');
  const total = Number(anim[1]);
  assert.equal(total, 5);
  const kf = css.slice(css.indexOf('@keyframes missao-aceita-fade'));
  const paradas = [...kf.matchAll(/(\d+)%\{opacity:([\d.]+)\}/g)]
    .map(m => ({ pct: Number(m[1]), opacity: Number(m[2]) }));
  assert.deepEqual(paradas, [
    { pct: 0, opacity: 1 },
    { pct: 60, opacity: 1 },   // 60% de 5 s = 3 s opaco
    { pct: 100, opacity: 0 },  // fade linear nos 2 s restantes
  ]);
  assert.equal(total * 0.6, 3);
  assert.equal(total * 0.4, 2);
  const js = read('src/game/ui/19-loja-objetivos-e-minimapa.js');
  assert.match(js, /\}, 5000\);/, 'esconde ao fim dos 5 s');
});

test('missão aceita: detector cobre todo aceite do jogo, sem anunciar no load', () => {
  const js = read('src/game/ui/19-loja-objetivos-e-minimapa.js');
  const cobertos = new Set([...js.matchAll(/"?(\w+)=[^"|]+\|?/g)]
    .map(m => m[1]).filter(id => id.includes('_') || ['slimes','goblins','shrooms'].includes(id)));
  // Todo id que alguma fonte marca "active" tem de estar no detector.
  const fontes = [
    'src/game/mundo/04-costa-e-minas.js',
    'src/game/mundo/05-grafo-e-dialogos.js',
    'src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js',
  ].map(read).join('\n');
  const aceites = new Set([
    ...[...fontes.matchAll(/setCostaMark\("(\w+)", "active"\)/g)].map(m => m[1]),
    ...[...fontes.matchAll(/S\.quests\.(\w+) = "active"/g)].map(m => m[1]),
  ]);
  assert.ok(aceites.size >= 11, 'aceites encontrados: ' + [...aceites].join(','));
  for (const id of aceites) assert.ok(cobertos.has(id), 'detector sem ' + id);
  // Transição para active anuncia; primeira leitura é linha de base.
  assert.match(js, /if \(lastQuestStates\) Object\.keys/);
  assert.match(js, /atual\[id\] === "active" && lastQuestStates\[id\] !== "active"/);
  assert.match(js, /detectarMissaoAceita\(\);/);
});
