const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test: base, expect } = require('@playwright/test');

const { saveCodec } = require('../support/save-codec');

const gameURL = pathToFileURL(resolve(__dirname, '../../dist/index.html')).href;
const autosaveKey = 'aldenor.autosave.v3';

const test = base.extend({
  consoleErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));
    // A folha externa é cosmética. Fontes locais deixam o smoke independente da rede.
    await page.route('https://fonts.googleapis.com/**', route => route.fulfill({
      contentType: 'text/css',
      body: '',
    }));
    await use();
    expect(errors, 'Erros de console e exceções da página').toEqual([]);
  }, { auto: true }],
});

function mainMenu(page) {
  return page.getByRole('navigation', { name: 'Menu principal' });
}

function mode(page) {
  return page.locator('body');
}

// O Guia contextual (expansão) pode sobrepor a tela; dispensa se presente.
async function dismissGuide(page) {
  const skip = page.getByRole('button', { name: 'Pular tudo' });
  if (await skip.count()) await skip.first().click();
}

async function advanceDialog(page, nextMode) {
  await expect(mode(page)).toHaveAttribute('data-mode', 'dialog');
  // Duas falas. Cada uma leva no máximo dois comandos, completar e avançar.
  for (let i = 0; i < 4 && await mode(page).getAttribute('data-mode') === 'dialog'; i++) {
    await page.keyboard.press('KeyE');
  }
  await expect(mode(page)).toHaveAttribute('data-mode', nextMode);
}

async function startAdventure(page) {
  await page.goto(gameURL);
  await mainMenu(page).getByRole('button', { name: 'Nova aventura' }).click();
  await page.getByRole('button', { name: 'Iniciar a jornada' }).click();
  await advanceDialog(page, 'explore');
}

function playerPosition(page) {
  return page.evaluate(() => {
    const { x, y, map } = window.__ALDENOR_MINIMAP__.player();
    return { x, y, map };
  });
}

test('tela inicial mostra logotipo e menu principal em retrato', async ({ page }) => {
  await page.goto(gameURL);
  await expect(page.getByRole('heading', { name: 'Aldenor' })).toBeVisible();
  await expect(mainMenu(page).getByRole('button', { name: 'Nova aventura' })).toBeVisible();
  expect(await page.evaluate(() => window.__ALDENOR_PORTRAIT__.isPortrait())).toBe(true);
});

test('nova aventura chega à exploração em Pedraverde e grava o autosave', async ({ page }) => {
  await startAdventure(page);
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#minimapRegion')).toHaveText('PEDRAVERDE');
  await expect.poll(() => playerPosition(page)).toEqual({ map: 'vila', x: 5, y: 17 });

  const readAutosave = () => page.evaluate(key => localStorage.getItem(key), autosaveKey);
  await expect.poll(readAutosave).toBeTruthy();
  const decoded = saveCodec().decodeSave(await readAutosave());
  expect(decoded.ok, decoded.error).toBe(true);
  expect(decoded.fromVersion).toBe(4);
  expect(decoded.payload).toMatchObject({ mapId: 'vila', px: 5, py: 17 });
});

test('um passo à direita muda a posição do herói', async ({ page }) => {
  await startAdventure(page);
  const before = await playerPosition(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => playerPosition(page)).toEqual({ ...before, x: before.x + 1 });
});

test('o menu abre, fecha e devolve o controle à exploração', async ({ page }) => {
  await startAdventure(page);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const tabs = page.getByRole('tablist', { name: 'Seções do menu' });
  await expect(mode(page)).toHaveAttribute('data-mode', 'menu');
  await expect(tabs).toBeVisible();
  await page.locator('.back-btn').click(); // VOLTAR do cabeçalho (há outro no rodapé)
  await expect(tabs).toBeHidden();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeEnabled();
});

test('o autosave na Cripta permite iniciar e atacar o Rei Esqueleto', async ({ page }) => {
  const codec = saveCodec();
  Object.assign(codec.S, {
    mapId: 'cripta', px: 15, py: 4, dir: 'up',
    dialogSeen: { 'cripta.rei.1': true, 'cripta.rei.2': true },
  });
  await page.addInitScript(({ key, code }) => {
    localStorage.setItem(key, code);
  }, { key: autosaveKey, code: codec.encodeSaveV4() });
  await page.goto(gameURL);
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');
  await expect.poll(() => playerPosition(page)).toEqual({ map: 'cripta', x: 15, y: 4 });

  await page.keyboard.press('KeyE');
  await advanceDialog(page, 'battle');
  await expect(page.locator('.enemy-name')).toHaveText(/Rei Esqueleto/i);
  const enemyHP = page.locator('.enemy-hp-num');
  const currentHP = async () => Number((await enemyHP.textContent()).match(/HP (\d+)\//)[1]);
  const before = await currentHP();
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(before);
});

test('joystick por arraste move o herói e soltar para o movimento', async ({ page }) => {
  await startAdventure(page);
  const before = await playerPosition(page);
  const joy = page.locator('#joystick');
  const box = await joy.boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 40, cy, { steps: 5 });
  await expect.poll(async () => (await playerPosition(page)).x).toBeGreaterThan(before.x);
  await page.mouse.up();
  const stopped = await playerPosition(page);
  await page.waitForTimeout(600);
  expect(await playerPosition(page)).toEqual(stopped);
});

test('batalha Cap I comum: encontro na floresta e ataque pela UI reduz HP do inimigo', async ({ page }) => {
  const codec = saveCodec();
  Object.assign(codec.S, { mapId: 'vila', px: 6, py: 7, dir: 'left', grace: 0 });
  await page.addInitScript(({ key, code }) => {
    localStorage.setItem(key, code);
  }, { key: autosaveKey, code: codec.encodeSaveV4() });
  await page.goto(gameURL);
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');

  // Encontro aleatório em tile de floresta (16% diurno): caminha até batalhar.
  for (let i = 0; i < 80 && await mode(page).getAttribute('data-mode') !== 'battle'; i++) {
    await page.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowLeft');
    await page.waitForTimeout(120);
  }
  await expect(mode(page)).toHaveAttribute('data-mode', 'battle');
  await dismissGuide(page);
  const enemyHP = page.locator('.enemy-hp-num');
  const currentHP = async () => Number((await enemyHP.textContent()).match(/HP (\d+)\//)[1]);
  const before = await currentHP();
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(before);
});

test('chefe Cap I pela UI: dois turnos contra o Rei Esqueleto reduzem o HP', async ({ page }) => {
  const codec = saveCodec();
  Object.assign(codec.S, {
    mapId: 'cripta', px: 15, py: 4, dir: 'up',
    dialogSeen: { 'cripta.rei.1': true, 'cripta.rei.2': true },
  });
  await page.addInitScript(({ key, code }) => {
    localStorage.setItem(key, code);
  }, { key: autosaveKey, code: codec.encodeSaveV4() });
  await page.goto(gameURL);
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');
  await expect.poll(() => playerPosition(page)).toEqual({ map: 'cripta', x: 15, y: 4 });
  await page.keyboard.press('KeyE');
  await advanceDialog(page, 'battle');
  await expect(page.locator('.enemy-name')).toHaveText(/Rei Esqueleto/i);
  const enemyHP = page.locator('.enemy-hp-num');
  const currentHP = async () => Number((await enemyHP.textContent()).match(/HP (\d+)\//)[1]);
  const start = await currentHP();
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(start);
  const afterFirst = await currentHP();
  // Liberação do turno (620 ms) + nova intenção do chefe.
  await page.waitForTimeout(900);
  await expect(mode(page)).toHaveAttribute('data-mode', 'battle');
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(afterFirst);
});

// Missão 04.1 — perfil descartável via autosave v4, sem init script
// (para o reload provar persistência real, não a fixture de novo).
async function loadDisposableSave(page, codec) {
  await page.goto(gameURL);
  await page.evaluate(({ key, code }) => localStorage.setItem(key, code),
    { key: autosaveKey, code: codec.encodeSaveV4() });
  await page.reload();
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');
}

async function decodedAutosave(page) {
  const code = await page.evaluate(key => localStorage.getItem(key), autosaveKey);
  const decoded = saveCodec().decodeSave(code);
  expect(decoded.ok, decoded.error).toBe(true);
  return decoded.payload;
}

test('Malachar pela UI: fase 2, interrupção do pesado, vitória e persistência', async ({ page }) => {
  test.setTimeout(90000);
  const codec = saveCodec();
  Object.assign(codec.S, {
    mapId: 'vila', px: 15, py: 3, dir: 'up', quest: true, grace: 5,
    lvl: 8, hp: 200, maxHp: 200, mp: 50, maxMp: 50, atk: 26, def: 10, gold: 100,
  });
  codec.S.talents.poder = 2; // Corte Brutal disponível
  await loadDisposableSave(page, codec);
  await expect.poll(() => playerPosition(page)).toEqual({ map: 'vila', x: 15, y: 3 });

  // Sobe ao portão da Fortaleza (tile G em 15,2) pela exploração real.
  await page.keyboard.press('ArrowUp');
  await advanceDialog(page, 'battle');
  await expect(page.locator('.enemy-name')).toHaveText(/Malachar/i);

  const enemyHP = async () =>
    Number((await page.locator('.enemy-hp-num').textContent()).match(/HP (\d+)\//)[1]);
  const heroHP = async () =>
    Number((await page.locator('#hudHpTxt').textContent()).match(/(\d+)\//)[1]);
  const intent = () => page.locator('.intent-txt').textContent();
  const atkBtn = page.locator('button[data-act="atk"]');

  // Fase 2 e anunciada (aria-live), nao vai na intencao abreviada:
  // observa o anunciador, que e sobrescrito a cada fala do registro.
  await page.evaluate(() => {
    window.__anuncios = [];
    const el = document.getElementById('anunciador');
    if (el) new MutationObserver(() => window.__anuncios.push(el.textContent))
      .observe(el, { childList: true, characterData: true, subtree: true });
  });
  let sawPhase2 = false;
  let interrupted = false;
  for (let turn = 0; turn < 16; turn++) {
    // A vitória troca o modo com atraso de apresentação: espera estabilizar.
    await expect.poll(async () =>
      (await mode(page).getAttribute('data-mode')) !== 'battle' ||
      await page.locator('#endTitle').isVisible() ||
      await atkBtn.isEnabled(),
      { timeout: 10000 }).toBe(true);
    if (await mode(page).getAttribute('data-mode') !== 'battle') break;
    if (await enemyHP() <= 0) break;
    const text = await intent();
    if (/enfurecido/i.test(text) ||
        await page.evaluate(() => (window.__anuncios || []).some(t => /enfurecido/i.test(t))))
      sawPhase2 = true;
    if (!interrupted && /pesado/i.test(text)) {
      const heroBefore = await heroHP();
      await page.locator('button[data-act="cmd-skills"]').click(); // painel contextual de habilidades
      await page.locator('button[data-act="brutal"]').click();
      // Espera a resolução do turno: botão reabilita ou batalha acaba.
      await expect.poll(async () =>
        (await mode(page).getAttribute('data-mode')) !== 'battle' ||
        await page.locator('#endTitle').isVisible() ||
        await atkBtn.isEnabled(), { timeout: 10000 }).toBe(true);
      expect(await heroHP(), 'golpe pesado interrompido não causa dano').toBe(heroBefore);
      interrupted = true;
    } else {
      await page.evaluate(() => { const p = document.getElementById('panel'); p.scrollTop = p.scrollHeight; });
      try {
        await atkBtn.click({ timeout: 3000 });
      } catch (e) {
        if (await mode(page).getAttribute('data-mode') !== 'battle' ||
            await page.locator('#endTitle').isVisible()) break;
        throw e;
      }
      await expect.poll(async () =>
        (await mode(page).getAttribute('data-mode')) !== 'battle' ||
        await page.locator('#endTitle').isVisible() ||
        await atkBtn.isEnabled(), { timeout: 10000 }).toBe(true);
    }
  }

  if (!sawPhase2) sawPhase2 = await page.evaluate(() =>
    (window.__anuncios || []).some(t => /enfurecido/i.test(t)));
  expect(sawPhase2, 'fase 2 anunciada ao jogador').toBe(true);
  expect(interrupted, 'intenção pesada interrompida com Corte Brutal').toBe(true);
  // A tela de vitória é a evidência; data-mode pode ficar em 'battle'.
  await expect(page.locator('#endTitle')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('#endTitle')).toHaveText(/A LÂMINA VOLTOU/);
  // Ouro do chefe: 250, sem bônus de nível, creditado uma vez.
  await expect(page.locator('#hudGold')).toHaveText('350');
  let payload = await decodedAutosave(page);
  expect(payload.bossDead).toBe(true);
  expect(payload.gold).toBe(350);

  // Reload: continua derrotado, sem segundo pagamento.
  await page.reload();
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(page.locator('#hudGold')).toHaveText('350');
  payload = await decodedAutosave(page);
  expect(payload.bossDead).toBe(true);
  expect(payload.gold).toBe(350);
});

function ngPlusReadyCodec() {
  const codec = saveCodec();
  Object.assign(codec.S, {
    mapId: 'vila', px: 5, py: 17, dir: 'up', quest: true, bossDead: true,
    capitulo2: true, capitulo2Concluido: true,
    lvl: 10, hp: 90, maxHp: 90, mp: 30, maxMp: 30, atk: 20, def: 8,
    gold: 777, fragments: 3, grace: 5,
  });
  codec.S.quests.cerimonia_eldrin = 'done';
  codec.S.quests.dois_de_tres = true;
  codec.S.quests.fragmento_da_mare = 'done';
  codec.S.quests.fragmento_da_brasa = 'done';
  return codec;
}

test('NG+ pela UI: confirma tier 1, preserva personagem e persiste após reload', async ({ page }) => {
  await loadDisposableSave(page, ngPlusReadyCodec());
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'menu');
  await expect(page.locator('button[data-act="ngplus-open"]')).toBeVisible();
  await page.locator('button[data-act="ngplus-open"]').click();
  const confirm = page.locator('button[data-act="ngplus-confirm"]');
  await expect(confirm).toHaveText(/TIER 1/);
  await expect(confirm).toBeEnabled();
  await confirm.click();

  // Ciclo reiniciado em Pedraverde; personagem preservado.
  await expect.poll(async () => (await decodedAutosave(page)).ngPlus.tier).toBe(1);
  let payload = await decodedAutosave(page);
  expect(payload).toMatchObject({
    lvl: 10, gold: 777, fragments: 3, mapId: 'vila',
    bossDead: false, capitulo2Concluido: false,
  });
  expect(payload.quests.fragmento_da_mare).toBe('done');
  expect(payload.quests.fragmento_da_brasa).toBe('done');
  expect(payload.quests.dois_de_tres).not.toBe(true);

  await page.reload();
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');
  await expect(page.locator('#hudGold')).toHaveText('777');
  payload = await decodedAutosave(page);
  expect(payload.ngPlus.tier).toBe(1);
  expect(payload.lvl).toBe(10);
});

test('NG+ bloqueado por pendência: confirmação desabilitada e estado intacto', async ({ page }) => {
  const codec = ngPlusReadyCodec();
  codec.S.quests.dois_de_tres_balsamo_pendente = true;
  await loadDisposableSave(page, codec);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.locator('button[data-act="ngplus-open"]').click();
  await expect(page.locator('button[data-act="ngplus-confirm"]')).toBeDisabled();
  await expect(page.locator('#panel')).toContainText(/Bálsamo da Mina/);
  const payload = await decodedAutosave(page);
  expect(payload.ngPlus.tier).toBe(0);
  expect(payload.gold).toBe(777);
  expect(payload.capitulo2Concluido).toBe(true);
});

test('NG+ com falha de gravação: save e personagem intactos, nova tentativa funciona', async ({ page }) => {
  await loadDisposableSave(page, ngPlusReadyCodec());
  const rawBefore = await page.evaluate(key => localStorage.getItem(key), autosaveKey);
  expect(rawBefore).toBeTruthy();

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.locator('button[data-act="ngplus-open"]').click();
  const confirm = page.locator('button[data-act="ngplus-confirm"]');
  await expect(confirm).toBeEnabled();

  // Falha simulada só na gravação do autosave, durante a confirmação.
  await page.evaluate(key => {
    window.__origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException('QuotaExceededError simulado', 'QuotaExceededError');
      return window.__origSetItem.call(this, k, v);
    };
  }, autosaveKey);
  await confirm.click();

  // Aviso de falha visível e nada mudou: autosave byte a byte, tier, ouro, flags.
  await expect(page.locator('#panel')).toContainText(/Não foi possível gravar o Novo Jogo\+/);
  expect(await page.evaluate(key => localStorage.getItem(key), autosaveKey)).toBe(rawBefore);
  let payload = await decodedAutosave(page);
  expect(payload.ngPlus.tier).toBe(0);
  expect(payload).toMatchObject({ lvl: 10, gold: 777, fragments: 3, capitulo2Concluido: true, bossDead: true });
  await expect(page.locator('#hudGold')).toHaveText('777');

  // Gravação restaurada: a nova tentativa pela mesma tela conclui o NG+.
  await page.evaluate(() => { Storage.prototype.setItem = window.__origSetItem; });
  await page.locator('button[data-act="ngplus-confirm"]').click();
  await expect.poll(async () => (await decodedAutosave(page)).ngPlus.tier).toBe(1);
  payload = await decodedAutosave(page);
  expect(payload).toMatchObject({ lvl: 10, gold: 777, fragments: 3, bossDead: false, capitulo2Concluido: false });

  await page.reload();
  await mainMenu(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await expect(mode(page)).toHaveAttribute('data-mode', 'explore');
  payload = await decodedAutosave(page);
  expect(payload.ngPlus.tier).toBe(1);
  expect(payload.lvl).toBe(10);
});

test('Capítulo II pela UI: batalha comum Tier 2 na Costa, ataque reduz HP', async ({ page }) => {
  const codec = saveCodec();
  Object.assign(codec.S, {
    mapId: 'costa_do_naufragio', px: 9, py: 10, dir: 'right',
    capitulo2: true, bossDead: true, lvl: 10,
    hp: 200, maxHp: 200, mp: 40, maxMp: 40, atk: 30, def: 10, grace: 0,
  });
  codec.S.quests.cerimonia_eldrin = 'done';
  codec.S.inventory = [{ id: 900, slot: 'espada', rarity: 0, level: 10, name: 'Espada do Amanhecer', atk: 5, def: 0, hp: 0, mp: 0 }];
  codec.S.equipped = { espada: 900 };
  codec.S.nextItemId = 901;
  await loadDisposableSave(page, codec);
  // Brigão da entrada em (10,10): botão de ação inicia o encontro.
  await page.getByRole('button', { name: /Enfrentar Brigão/ }).click();
  for (let i = 0; i < 10 && await mode(page).getAttribute('data-mode') === 'dialog'; i++) {
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(150);
  }
  await expect(mode(page)).toHaveAttribute('data-mode', 'battle');
  const enemyHP = page.locator('.enemy-hp-num').first();
  const currentHP = async () => Number((await enemyHP.textContent()).match(/HP (\d+)\//)[1]);
  const before = await currentHP();
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(before);
});

async function tier2BossSave(page, mapId, px, py) {
  const codec = saveCodec();
  Object.assign(codec.S, {
    mapId, px, py, dir: 'right', capitulo2: true, bossDead: true, lvl: 12,
    hp: 400, maxHp: 400, mp: 60, maxMp: 60, atk: 40, def: 15, grace: 0,
  });
  codec.S.quests.cerimonia_eldrin = 'done';
  codec.S.quests.costa_entrada_brigao = 'done';
  codec.S.quests.a_rainha_do_farol = 'active';
  codec.S.quests.fragmento_da_mare = 'done';
  codec.S.quests.o_coracao_da_mina = 'active';
  codec.S.quests.minas_salamandra_do_canal = 'done';
  codec.S.quests.minas_golem_dos_moldes = 'done';
  codec.S.inventory = [{ id: 900, slot: 'espada', rarity: 0, level: 12, name: 'Espada do Amanhecer', atk: 5, def: 0, hp: 0, mp: 0 }];
  codec.S.equipped = { espada: 900 };
  codec.S.nextItemId = 901;
  await loadDisposableSave(page, codec);
}
async function enterBattle(page) {
  const enfrentar = page.getByRole('button', { name: /Enfrentar/ });
  if (await enfrentar.count()) await enfrentar.first().click();
  for (let i = 0; i < 12 && await mode(page).getAttribute('data-mode') === 'dialog'; i++) {
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(150);
  }
  await expect(mode(page)).toHaveAttribute('data-mode', 'battle');
}

test('Harpia Rainha pela UI: batalha Tier 2 delegada reduz HP', async ({ page }) => {
  await tier2BossSave(page, 'costa_do_naufragio', 24, 3);
  await enterBattle(page);
  await expect(page.locator('.enemy-name').first()).toHaveText(/Harpia Rainha/i);
  const enemyHP = page.locator('.enemy-hp-num').first();
  const currentHP = async () => Number((await enemyHP.textContent()).match(/HP (\d+)\//)[1]);
  const before = await currentHP();
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(before);
  // Vitória completa pela UI (Missão 06).
  for (let i = 0; i < 30 && await mode(page).getAttribute('data-mode') === 'battle'; i++) {
    const inc = page.locator('button[data-act="incapacitado"]:not([disabled])');
    const atk = page.locator('button[data-act="atk"]:not([disabled])');
    if (await inc.count()) await inc.first().click();
    else if (await atk.count()) await atk.first().click();
    await page.waitForTimeout(900);
  }
  await expect(mode(page)).not.toHaveAttribute('data-mode', 'battle');
});

test('Forjador Cego pela UI: roteiro invoca golem e ataque reduz HP', async ({ page }) => {
  test.setTimeout(90000);
  await tier2BossSave(page, 'coracao_da_mina', 4, 3);
  await enterBattle(page);
  await expect(page.locator('.enemy-name').first()).toHaveText(/Forjador/i);
  const enemyHP = page.locator('.enemy-hp-num').first();
  const currentHP = async () => Number((await enemyHP.textContent()).match(/HP (\d+)\//)[1]);
  const before = await currentHP();
  // preparar -> invocar: dois turnos de defesa até o golem entrar.
  for (let i = 0; i < 3; i++) {
    await page.locator('button[data-act="defend"]').click();
    await page.waitForTimeout(900);
    if (await page.getByRole('button', { name: /alvo: golem/i }).count()) break;
  }
  await expect(page.getByRole('button', { name: /alvo: golem/i })).toHaveCount(1);
  await page.locator('button[data-act="atk"]').click();
  await expect.poll(currentHP).toBeLessThan(before);
  for (let i = 0; i < 40 && await mode(page).getAttribute('data-mode') === 'battle'; i++) {
    const inc = page.locator('button[data-act="incapacitado"]:not([disabled])');
    const atk = page.locator('button[data-act="atk"]:not([disabled])');
    if (await inc.count()) await inc.first().click();
    else if (await atk.count()) await atk.first().click();
    await page.waitForTimeout(900);
  }
  await expect(mode(page)).not.toHaveAttribute('data-mode', 'battle');
  await page.waitForTimeout(1500);
  const saved = await page.evaluate(key => localStorage.getItem(key), autosaveKey);
  const decoded = saveCodec().decodeSave(saved);
  expect(decoded.ok).toBe(true);
  expect(decoded.payload.quests.fragmento_da_brasa).toBe('done');
});
