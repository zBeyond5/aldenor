// Missão 08 — regressões de UI/UX (progressive disclosure, sem jargão).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readCss } = require('../support/css.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');

test('menu principal: Continuar/Nova/Cooperativo/Configurações, sem Carregar', () => {
  const t = read('src/index.template.html');
  const nav = t.match(/<nav class="menu"[\s\S]*?<\/nav>/)[0];
  assert.ok(!nav.includes('data-open="load"'));
  assert.ok(t.includes('data-open="load">Carregar</button>')); // em Configurações
});

test('criação: desafios e aparência atrás de disclosure', () => {
  const t = read('src/index.template.html');
  assert.ok(t.includes('<summary>Desafios avançados</summary>'));
  assert.ok(t.includes('<summary>Personalizar aparência</summary>'));
});

test('coop: uma ação principal, entrar/recuperar sob demanda, Convidar nativo', () => {
  const s = read('src/game/coop/25-multiplayer-flag.js');
  assert.ok(s.includes('>Criar campanha</button>'));
  assert.ok(s.includes('<summary>Entrar com convite</summary>'));
  assert.ok(s.includes('<summary>Recuperar identidade</summary>'));
  assert.ok(s.includes('data-coop="share-invite">Convidar</button>'));
  assert.ok(s.includes('navigator.share'));
});

test('sem jargão na interface do jogador', () => {
  const s = read('src/game/coop/25-multiplayer-flag.js');
  for (const j of ['Escolha uma ação (PLAN)', '(LOCK)', 'dano bruto',
    'Sair (guardar identidade)', 'Confirmar travessia'])
    assert.ok(!s.includes(j), j);
  assert.ok(s.includes('>Viajar juntos</button>'));
});

test('ferramentas de dev fora da vista comum', () => {
  assert.ok(read('src/game/ui/21-menu.js').includes('dev=1'));
  assert.ok(read('src/game/coop/25-multiplayer-flag.js').includes('dev=1'));
});

test('design system Missão 08 presente', () => {
  const css = readCss();
  assert.ok(css.includes('Missão 08 — Design system'));
  assert.ok(css.includes('border-image: var(--frame)'));
  assert.ok(css.includes('prefers-reduced-motion'));
});
