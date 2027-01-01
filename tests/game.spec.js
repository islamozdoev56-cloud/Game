import { test, expect } from '@playwright/test';

test('boots, runs frames, and starts a playable session', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => !!window.__ECHO_TEST__)).toBe(true);
  const before = await page.evaluate(() => window.__ECHO_TEST__.game.loop.frame);
  await page.waitForTimeout(700);
  const after = await page.evaluate(() => window.__ECHO_TEST__.game.loop.frame);
  expect(after).toBeGreaterThan(before + 5);
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const state = await page.evaluate(() => window.__ECHO_TEST__.state());
  expect(state.hp).toBe(100);
  expect(state.enemies).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('movement, combat, pause, and save work without freezing', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const start = await page.evaluate(() => window.__ECHO_TEST__.state().player);
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowDown');
  const moved = await page.evaluate(() => window.__ECHO_TEST__.state().player);
  expect(moved.y).toBeGreaterThan(start.y + 15);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const enemy = s.enemies.getChildren().find(e => e.active);
    enemy.hp = 1;
    s.defeatEnemy(enemy);
    s.save();
    s.pauseGame();
  });
  const paused = await page.evaluate(() => window.__ECHO_TEST__.state());
  expect(paused.paused).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('echo-last-light-save')).kills)).toBe(1);

  await page.evaluate(() => window.__ECHO_TEST__.scene().resumeGame());
  expect((await page.evaluate(() => window.__ECHO_TEST__.state())).paused).toBe(false);
  const frame = await page.evaluate(() => window.__ECHO_TEST__.game.loop.frame);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__ECHO_TEST__.game.loop.frame)).toBeGreaterThan(frame + 5);
});

test('quest reward and boss victory path execute', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    for (let i = 0; i < 3; i++) {
      const enemy = s.enemies.getChildren().find(e => e.active);
      if (enemy) s.defeatEnemy(enemy);
    }
  });
  const quest = await page.evaluate(() => window.__ECHO_TEST__.state());
  expect(quest.kills).toBe(3);
  expect(quest.coins).toBe(15);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.boss.hp = 1;
    s.defeatEnemy(s.boss);
  });
  const victory = await page.evaluate(() => window.__ECHO_TEST__.state());
  expect(victory.ended).toBe(true);
});
