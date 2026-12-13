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
  const tabs = page.getByRole('navigation', { name: 'Seções do menu' });
  await expect(mode(page)).toHaveAttribute('data-mode', 'menu');
  await expect(tabs).toBeVisible();
  await page.getByRole('button', { name: '✕ VOLTAR', exact: true }).click();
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
