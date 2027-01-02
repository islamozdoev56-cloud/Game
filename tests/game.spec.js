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

test('mobile layout, map, inventory, quests, shard pickup, and armor work', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const canvas = await page.locator('#game canvas').boundingBox();
  expect(canvas.width).toBeLessThanOrEqual(390);
  expect(canvas.height).toBeLessThanOrEqual(844);
  expect(canvas.width).toBeGreaterThan(300);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.toggleMap();
  });
  expect(await page.evaluate(() => !!window.__ECHO_TEST__.scene().mapUi)).toBe(true);
  await page.evaluate(() => window.__ECHO_TEST__.scene().toggleMap());

  await page.evaluate(() => window.__ECHO_TEST__.scene().toggleInventory());
  expect(await page.evaluate(() => !!window.__ECHO_TEST__.scene().inventoryUi)).toBe(true);
  await page.evaluate(() => window.__ECHO_TEST__.scene().toggleInventory());

  await page.evaluate(() => window.__ECHO_TEST__.scene().toggleQuests());
  expect(await page.evaluate(() => !!window.__ECHO_TEST__.scene().questUi)).toBe(true);
  await page.evaluate(() => window.__ECHO_TEST__.scene().toggleQuests());

  await page.evaluate(() => window.__ECHO_TEST__.movePlayer(340, 500));
  await page.waitForTimeout(250);
  expect((await page.evaluate(() => window.__ECHO_TEST__.state())).active).toBe(true);
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().collectedShards.length)).toBe(1);

  const hpLoss = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const enemy = s.enemies.getChildren().find(e => e.active && e.enemyType === 'brute');
    s.armorIndex = 1;
    s.hp = 100;
    s.invuln = 0;
    s.hitPlayer(enemy);
    return 100 - s.hp;
  });
  expect(hpLoss).toBe(10);
  expect(errors).toEqual([]);
});

test('game loop remains responsive during an extended session', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const frames = await page.evaluate(() => window.__ECHO_TEST__.game.loop.frame);
  await page.waitForTimeout(12000);
  const after = await page.evaluate(() => ({
    frames: window.__ECHO_TEST__.game.loop.frame,
    state: window.__ECHO_TEST__.state()
  }));
  expect(after.frames).toBeGreaterThan(frames + 120);
  expect(after.state.active).toBe(true);
  expect(after.state.paused).toBe(false);
  expect(errors).toEqual([]);
});

test('attacks, dash, and player-position save survive a reload', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(300, 300);
    const enemy = s.enemies.getChildren().find(e => e.active);
    enemy.setPosition(340, 300);
    enemy.body.reset(340, 300);
    enemy.hp = 60;
    enemy.testMarker = true;
    s.attack();
  });
  await page.waitForTimeout(120);
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().enemies.getChildren().find(e => e.testMarker)?.hp)).toBeLessThan(60);

  const dashVelocity = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.move = { x: 1, y: 0, lengthSq: () => 1 };
    s.dash();
    return { velocity: s.player.body.velocity.x, afterimages: s.dashAfterimageCount, invuln: s.invuln };
  });
  expect(dashVelocity.velocity).toBeGreaterThan(300);
  expect(dashVelocity.afterimages).toBe(1);
  expect(dashVelocity.invuln).toBeGreaterThan(0);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    // Persist a stable checkpoint, not the transient position during the dash.
    s.player.body.setVelocity(0, 0);
    s.dashingUntil = 0;
    s.move = { x: 0, y: 0, lengthSq: () => 0 };
    s.save();
  });
  const savedPosition = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return { x: saved.playerX, y: saved.playerY };
  });
  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const position = await page.evaluate(() => window.__ECHO_TEST__.state().player);
  expect(Math.abs(position.x - savedPosition.x)).toBeLessThan(2);
  expect(Math.abs(position.y - savedPosition.y)).toBeLessThan(2);
});



test('first-region memories reveal the kingdom secret through shards and the wanderer', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => window.__ECHO_TEST__.movePlayer(340, 500));
  await page.waitForTimeout(250);
  const firstMemory = await page.evaluate(() => ({
    shards: window.__ECHO_TEST__.scene().collectedShards,
    notice: window.__ECHO_TEST__.scene().notice.text
  }));
  expect(firstMemory.shards).toContain(0);
  expect(firstMemory.notice).toContain('Королевский архив');

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.collectedShards = [0, 1, 2, 3];
    window.__ECHO_TEST__.movePlayer(620, 300);
  });
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().npcTruthKnown)).toBe(true);
  const reveal = await page.evaluate(() => window.__ECHO_TEST__.scene().notice.text);
  expect(reveal).toContain('Король сам запустил ритуал');
});


test('optional side-path treasure cache grants a one-time saved reward', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(235, 690);
  });
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().cacheOpened)).toBe(true);
  const reward = await page.evaluate(() => ({
    coins: window.__ECHO_TEST__.scene().coins,
    xp: window.__ECHO_TEST__.scene().xp,
    saved: JSON.parse(localStorage.getItem('echo-last-light-save')).cacheOpened
  }));
  expect(reward.coins).toBe(20);
  expect(reward.xp).toBe(40);
  expect(reward.saved).toBe(true);

  await page.keyboard.press('e');
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().coins)).toBe(20);
});


test('eastern watch-crypt branch requires its guardian and saves the relic reward', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(805, 790);
  });
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().notice.text)).toContain('Сначала одолей');

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.guardian.hp = 1;
    s.defeatEnemy(s.guardian);
    window.__ECHO_TEST__.movePlayer(805, 790);
  });
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().reliquaryOpened)).toBe(true);
  const saved = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const data = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return { coins: s.coins, xp: s.xp, guardian: data.guardianDefeated, relic: data.reliquaryOpened };
  });
  expect(saved.coins).toBe(60); // 25 for guardian + 35 for relic
  expect(saved.guardian).toBe(true);
  expect(saved.relic).toBe(true);
});


test('three-seal puzzle opens the hidden passage and saves its vault reward', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => window.__ECHO_TEST__.movePlayer(395, 900));
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().notice.text)).toContain('Порядок нарушен');
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().puzzleStep)).toBe(0);

  for (const [x, y] of [[145, 900], [270, 900], [395, 900]]) {
    await page.evaluate(([px, py]) => window.__ECHO_TEST__.movePlayer(px, py), [x, y]);
    await page.keyboard.press('e');
    await page.waitForTimeout(100);
  }
  const opened = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { step: s.puzzleStep, doorActive: s.secretDoor.active };
  });
  expect(opened.step).toBe(3);
  expect(opened.doorActive).toBe(false);

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const passageRestored = await page.evaluate(() => ({ step: window.__ECHO_TEST__.scene().puzzleStep, door: window.__ECHO_TEST__.scene().secretDoor.active }));
  expect(passageRestored).toEqual({ step: 3, door: false });

  await page.evaluate(() => window.__ECHO_TEST__.movePlayer(270, 1120));
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().vaultOpened)).toBe(true);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('echo-last-light-save')));
  expect(saved.vaultOpened).toBe(true);
  expect(saved.puzzleStep).toBe(3);
  expect(saved.coins).toBe(45);

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { step: s.puzzleStep, vault: s.vaultOpened, door: s.secretDoor.active };
  });
  expect(restored).toEqual({ step: 3, vault: true, door: false });
});


test('vault chamber has solid side and rear walls and a full-width sealed entrance', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const layout = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return {
      doorWidth: s.secretDoor.width,
      walls: s.obstacles.getChildren().filter(o =>
        Math.abs(o.x-65)<2 || Math.abs(o.x-475)<2 || (Math.abs(o.y-1215)<2 && o.width>400)
      ).length,
      worldWidth: s.physics.world.bounds.width
    };
  });
  expect(layout.doorWidth).toBe(410);
  expect(layout.walls).toBeGreaterThanOrEqual(3);
  expect(layout.worldWidth).toBe(1440);
});


test('game loads its bundled Phaser engine without relying on a CDN', async ({ page }) => {
  let localEngineLoaded = false;
  let externalEngineRequested = false;
  page.on('request', request => {
    if (request.url().includes('/vendor/phaser.min.js')) localEngineLoaded = true;
    if (/cdnjs|jsdelivr|unpkg/.test(request.url()) && request.url().includes('phaser')) externalEngineRequested = true;
  });
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 25000 });
  expect(localEngineLoaded).toBe(true);
  expect(externalEngineRequested).toBe(false);
  await expect.poll(() => page.evaluate(() => !!window.__ECHO_TEST__)).toBe(true);
});


test('treasure containers open by tapping them directly', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => window.__ECHO_TEST__.scene().cache.emit('pointerdown'));
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().cacheOpened)).toBe(true);
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().coins)).toBe(20);

  await page.evaluate(() => window.__ECHO_TEST__.scene().reliquary.emit('pointerdown'));
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().notice.text)).toContain('Сначала одолей');

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.guardian.hp = 1;
    s.defeatEnemy(s.guardian);
    s.reliquary.emit('pointerdown');
  });
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().reliquaryOpened)).toBe(true);

  await page.evaluate(() => window.__ECHO_TEST__.scene().vaultChest.emit('pointerdown'));
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().notice.text)).toContain('Сначала открой скрытый проход');
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().vaultOpened)).toBe(false);
});


test('expanded world map keeps the player and distant boss inside the map frame', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const marker = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(1300, 1890);
    s.toggleMap();
    const arcs = s.mapUi.list.filter(o => o.type === 'Arc');
    const player = arcs[arcs.length - 1];
    return { x: player.x, y: player.y, count: arcs.length };
  });
  expect(marker.count).toBeGreaterThanOrEqual(10);
  expect(marker.x).toBeGreaterThanOrEqual(125);
  expect(marker.x).toBeLessThanOrEqual(355);
  expect(marker.y).toBeGreaterThanOrEqual(220);
  expect(marker.y).toBeLessThanOrEqual(527);
});


test('mobile interaction button opens nearby treasure without a keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(235, 690);
    s.interactButton.list[0].emit('pointerdown');
  });
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().cacheOpened)).toBe(true);
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().coins)).toBe(20);
});


test('mobile action button activates the three rune seals in sequence', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  for (const [index, x] of [[0,145],[1,270],[2,395]]) {
    await page.evaluate(({x}) => {
      const s = window.__ECHO_TEST__.scene();
      window.__ECHO_TEST__.movePlayer(x,900);
      s.interactButton.list[0].emit('pointerdown');
    }, {x});
    await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.scene().puzzleStep)).toBe(index+1);
  }
  expect(await page.evaluate(() => window.__ECHO_TEST__.scene().secretDoor.active)).toBe(false);
});


test('mobile action control highlights only when an interaction is in range', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  await page.waitForTimeout(100);
  const idleAlpha = await page.evaluate(() => window.__ECHO_TEST__.scene().interactButton.alpha);
  await page.evaluate(() => window.__ECHO_TEST__.movePlayer(235,690));
  await page.waitForTimeout(100);
  const nearAlpha = await page.evaluate(() => window.__ECHO_TEST__.scene().interactButton.alpha);
  expect(idleAlpha).toBeLessThan(0.5);
  expect(nearAlpha).toBe(1);
});


test('ash guardian telegraphs its shockwave and armor reduces the hit', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(720,1810);
    s.armorIndex = 1;
    s.hp = 100;
    s.invuln = 0;
    s.bossAttackCD = 901;
    s.update(100,2);
    const telegraphShown = !!s.bossTelegraph && s.bossTelegraph.active;
    s.update(200,901);
    return { telegraphShown, hp: s.hp, invuln: s.invuln, bossActive: s.boss.active };
  });
  expect(result.telegraphShown).toBe(true);
  expect(result.hp).toBe(82);
  expect(result.invuln).toBe(850);
  expect(result.bossActive).toBe(true);
});

test('player attack and light burst both damage the ash guardian', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    window.__ECHO_TEST__.movePlayer(720,1710);
    s.boss.setPosition(720,1750);
    s.boss.body.reset(720,1750);
    const before = s.boss.hp;
    s.attack();
    const afterAttack = s.boss.hp;
    s.skillCD = 0;
    s.useSkill();
    return { before, afterAttack, afterSkill: s.boss.hp, impacts: s.combatImpactCount };
  });
  expect(result.afterAttack).toBeLessThan(result.before);
  expect(result.afterSkill).toBeLessThan(result.afterAttack);
  expect(result.impacts).toBe(2);
});

test('ash guardian enters an enraged second phase below half health', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const boss = s.boss;
    boss.hp = boss.maxHp / 2 + 1;
    s.player.setPosition(boss.x - 50, boss.y);
    s.player.body.reset(s.player.x, s.player.y);
    s.attack();
    return { enraged: boss.enraged, aura: !!boss.enrageAura?.active, cooldown: s.bossAttackCD, hp: boss.hp };
  });
  expect(result.enraged).toBe(true);
  expect(result.aura).toBe(true);
  expect(result.cooldown).toBeLessThanOrEqual(1600);
  expect(result.hp).toBeLessThan(120);
});

test('melee enemies show a warning and miss if the player dodges away', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const e = s.enemies.getChildren().find(x => x.active && !x.isBoss && x.enemyType !== 'hexer');
    e.setPosition(s.player.x + 20, s.player.y);
    e.body.reset(e.x, e.y);
    const hp = s.hp;
    s.beginEnemyStrike(e);
    const warned = !!e.meleeMark?.active && e.meleeWindup > 0;
    s.player.setPosition(s.player.x - 180, s.player.y);
    s.player.body.reset(s.player.x, s.player.y);
    e.meleeWindup = 1;
    s.update(1000, 16);
    return { warned, hpBefore: hp, hpAfter: s.hp, cooldown: e.meleeCooldown, markerGone: !e.meleeMark?.active, count: s.meleeTelegraphCount };
  });
  expect(result.warned).toBe(true);
  expect(result.hpAfter).toBe(result.hpBefore);
  expect(result.cooldown).toBeGreaterThan(0);
  expect(result.markerGone).toBe(true);
  expect(result.count).toBe(1);
});

test('hexer warns along its target line before launching a dodgeable projectile', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const mage = s.enemies.getChildren().find(e => e.active && e.enemyType === 'hexer');
    mage.setPosition(s.player.x + 120, s.player.y - 100);
    mage.body.reset(mage.x, mage.y);
    const started = s.startHexerCast(mage);
    const warning = !!s.mageCast?.line?.active && !!s.mageCast?.mark?.active;
    const countBefore = s.enemyProjectiles.countActive(true);
    const lockedTarget = { x: s.mageCast.targetX, y: s.mageCast.targetY };
    const probe = s.fireHexer(mage, mage.x - 120, mage.y + 100);
    const directionCorrect = probe.body.velocity.x < 0 && probe.body.velocity.y > 0;
    probe.destroy();
    s.update(1000, 600);
    const projectile = s.enemyProjectiles.getChildren().find(p => p.active);
    s.player.setPosition(s.player.x, s.player.y + 90);
    s.player.body.reset(s.player.x, s.player.y);
    return { started, warning, countBefore, countAfter: s.enemyProjectiles.countActive(true), directionCorrect, castCleared: s.mageCast === null, lockedTarget };
  });
  expect(result.started).toBe(true);
  expect(result.warning).toBe(true);
  expect(result.countBefore).toBe(0);
  expect(result.countAfter).toBe(1);
  expect(result.directionCorrect).toBe(true);
  expect(result.castCleared).toBe(true);
});

test('brute enemy telegraphs a ground slam that can be dodged', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const brute = s.enemies.getChildren().find(e => e.active && e.enemyType === 'brute');
    brute.setPosition(s.player.x + 45, s.player.y);
    brute.body.reset(brute.x, brute.y);
    const hp = s.hp;
    s.beginBruteSlam(brute);
    const warning = !!brute.bruteMark?.active && brute.bruteWindup > 0;
    s.player.setPosition(s.player.x - 180, s.player.y);
    s.player.body.reset(s.player.x, s.player.y);
    s.update(1000, 700);
    return { warning, hpBefore: hp, hpAfter: s.hp, cooldown: brute.bruteCooldown, markCleared: !brute.bruteMark?.active };
  });
  expect(result.warning).toBe(true);
  expect(result.hpAfter).toBe(result.hpBefore);
  expect(result.cooldown).toBeGreaterThan(0);
  expect(result.markCleared).toBe(true);
});

test('isometric preview renders a diamond world and supports keyboard movement', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startIsoPreview());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.game.scene.isActive('iso'))).toBe(true);
  const before = await page.evaluate(() => ({x:window.__ECHO_TEST__.isoScene().wx,y:window.__ECHO_TEST__.isoScene().wy}));
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
  const after = await page.evaluate(() => ({x:window.__ECHO_TEST__.isoScene().wx,y:window.__ECHO_TEST__.isoScene().wy}));
  expect(after.x).toBeGreaterThan(before.x);
  expect(Math.abs(after.y-before.y)).toBeLessThan(0.1);
  expect(await page.evaluate(() => window.__ECHO_TEST__.isoScene().blocks.length)).toBeGreaterThan(10);
});

test('isometric combat damages a nearby slime and records the kill', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startIsoPreview());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.game.scene.isActive('iso'))).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.isoScene();
    const e = s.enemies.find(x => x.alive);
    e.x = s.wx + 1.1; e.y = s.wy;
    const before = e.hp;
    s.attack(); const afterFirst = e.hp;
    s.attackCooldown = 0; s.attack();
    return { before, afterFirst, alive: e.alive, kills: s.kills };
  });
  expect(result.afterFirst).toBeLessThan(result.before);
  expect(result.alive).toBe(false);
  expect(result.kills).toBe(1);
});

test('pagehide flushes the latest mobile progress immediately', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => {
    window.__ECHO_TEST__.movePlayer(735, 845);
    window.dispatchEvent(new Event('pagehide'));
  });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('echo-last-light-save')));
  expect(saved.playerX).toBeCloseTo(735, 0);
  expect(saved.playerY).toBeCloseTo(845, 0);
});


test('boss victory is saved and restored after a reload', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.boss.hp = 1;
    s.defeatEnemy(s.boss);
  });
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().ended)).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('echo-last-light-save')).bossDefeated)).toBe(true);

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => ({...window.__ECHO_TEST__.state(), gate: !!window.__ECHO_TEST__.scene().northernGate}));
  expect(restored.bossHp).toBe(0);
  expect(restored.ended).toBe(false);
  expect(restored.gate).toBe(true);
});


test('collecting all four memory shards grants a one-time saved completion reward', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const reward = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    for (const shard of [...s.shards]) s.collectShard(shard);
    return { count: s.collectedShards.length, coins: s.coins, claimed: s.shardRewardClaimed };
  });
  expect(reward).toEqual({ count: 4, coins: 34, claimed: true });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('echo-last-light-save')));
  expect(saved.shardRewardClaimed).toBe(true);

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { count: s.collectedShards.length, coins: s.coins, claimed: s.shardRewardClaimed };
  });
  expect(restored).toEqual({ count: 4, coins: 34, claimed: true });
});



test('shadow hunter warns at a fixed target, performs a dash, and cleans up', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const e = s.shadowHunter;
    const move = (x, y) => { s.player.setPosition(x, y); s.player.body.reset(x, y); };
    move(600, 500);
    e.setPosition(720, 500);
    e.body.reset(e.x, e.y);

    const started = s.beginShadowDash(e);
    const target = { x: e.shadowTarget.x, y: e.shadowTarget.y };
    const warningVisible = e.shadowTarget.line.active && e.shadowTarget.mark.active;

    // Change the player's position after the warning: the hunter must retain the old target.
    move(600, 650);
    s.updateShadowHunter(e, 620, 120);
    const dash = { ...e.shadowDash };

    // Trigger a collision and verify that one dash cannot damage twice.
    move(e.x + 12, e.y);
    s.invuln = 0;
    const hpBefore = s.hp;
    s.updateShadowHunter(e, 16, 12);
    const hpAfterFirstContact = s.hp;
    s.invuln = 0;
    s.updateShadowHunter(e, 16, 12);
    const hpAfterSecondContact = s.hp;

    e.shadowDash = null;
    e.shadowWindup = 0;
    s.beginShadowDash(e);
    const line = e.shadowTarget.line;
    const mark = e.shadowTarget.mark;
    s.defeatEnemy(e);

    return {
      started, target, warningVisible, dash, hpBefore,
      hpAfterFirstContact, hpAfterSecondContact,
      lineRemoved: !line.active, markRemoved: !mark.active
    };
  });

  expect(result.started).toBe(true);
  expect(result.warningVisible).toBe(true);
  expect(result.target).toEqual({ x: 600, y: 500 });
  expect(result.dash.vx).toBeLessThan(0);
  expect(Math.abs(result.dash.vy)).toBeLessThan(0.01);
  expect(result.hpAfterFirstContact).toBeLessThan(result.hpBefore);
  expect(result.hpAfterSecondContact).toBe(result.hpAfterFirstContact);
  expect(result.lineRemoved).toBe(true);
  expect(result.markRemoved).toBe(true);
});


test('defeating the Shadow Hunter grants a saved side-quest reward', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const reward = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const before = s.coins;
    s.defeatEnemy(s.shadowHunter);
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return {
      defeated: s.shadowHunterDefeated,
      coinsEarned: s.coins - before,
      savedFlag: saved.shadowHunterDefeated
    };
  });
  expect(reward).toEqual({ defeated: true, coinsEarned: 40, savedFlag: true });

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { defeated: s.shadowHunterDefeated, hunterExists: !!s.shadowHunter };
  });
  expect(restored).toEqual({ defeated: true, hunterExists: false });
});


test('eastern trail memory echo unlocks after the Shadow Hunter and persists', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const first = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.shadowHunterDefeated = true;
    const before = s.coins;
    s.openHunterEcho();
    return {
      found: s.hunterEchoFound,
      coinsEarned: s.coins - before,
      hidden: !s.hunterEcho.visible,
      saved: JSON.parse(localStorage.getItem('echo-last-light-save')).hunterEchoFound
    };
  });
  expect(first).toEqual({ found: true, coinsEarned: 30, hidden: true, saved: true });

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { found: s.hunterEchoFound, visible: s.hunterEcho.visible };
  });
  expect(restored).toEqual({ found: true, visible: false });
});


test('Ash Warden transitions through three combat phases with stronger ash attacks', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const phases = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const boss = s.boss;
    const initial = { phase: boss.bossPhase, cooldown: s.bossAshCD };
    boss.hp = boss.maxHp * 0.6;
    s.updateAshBossPhase(boss);
    const second = { phase: boss.bossPhase, tint: boss.baseTint, cooldown: s.bossAshCD };
    boss.hp = boss.maxHp * 0.25;
    s.updateAshBossPhase(boss);
    const third = { phase: boss.bossPhase, tint: boss.baseTint, cooldown: s.bossAshCD };
    return { initial, second, third };
  });
  expect(phases.initial.phase).toBe(1);
  expect(phases.second.phase).toBe(2);
  expect(phases.second.cooldown).toBeLessThan(phases.initial.cooldown);
  expect(phases.third.phase).toBe(3);
  expect(phases.third.tint).not.toBe(phases.second.tint);
  expect(phases.third.cooldown).toBeLessThanOrEqual(phases.second.cooldown);
});


test('Ash Warden victory reveals the recovered memory epilogue', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const epilogue = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.npcTruthKnown = true;
    s.hunterEchoFound = true;
    s.end(true);
    return s.children.list.filter(o => o.type === 'Text').map(o => String(o.text)).find(t => t.includes('последний голос Стража')) || '';
  });
  expect(epilogue).toContain('Я пытался остановить короля');
});


test('defeating the Ash Warden grants a one-time saved boss reward', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const reward = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const before = s.coins;
    s.defeatEnemy(s.boss);
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return { coins: s.coins - before, savedCoins: saved.coins - before, bossDefeated: saved.bossDefeated, ended: s.ended };
  });
  expect(reward).toEqual({ coins: 100, savedCoins: 100, bossDefeated: true, ended: true });
});


test('Ash Warden entrance dialogue is shown once and persists', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const intro = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.triggerBossIntro();
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    const line = s.children.list.find(o => o.type === 'Text' && String(o.text).includes('Ты принесёшь мне только пепел'));
    s.triggerBossIntro();
    return { seen: s.bossIntroSeen, saved: saved.bossIntroSeen, lineVisible: !!line?.active, textCount: s.children.list.filter(o => o.type === 'Text' && String(o.text).includes('Ты принесёшь мне только пепел')).length };
  });
  expect(intro.seen).toBe(true);
  expect(intro.saved).toBe(true);
  expect(intro.lineVisible).toBe(true);
  expect(intro.textCount).toBe(1);
});


test('Ashen Reach is a separate large region with populated landmarks and enemies', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const state = await page.evaluate(() => window.__ECHO_TEST__.ashenState());
  expect(state.worldW * state.worldH).toBeGreaterThanOrEqual(1440 * 1920 * 12.9);
  expect(state.enemies).toBeGreaterThanOrEqual(14);
  expect(state.shards).toBe(4);
  expect(state.camps).toBe(3);
});

test('Ashen Reach saves region location, shards and camp progress', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.player.setPosition(820, 620);
    s.player.body.reset(820, 620);
    s.progress.shards.push(0);
    s.progress.camps.push(0);
    s.save();
    return JSON.parse(localStorage.getItem('echo-last-light-save'));
  });
  expect(result.currentRegion).toBe('ashen_reach');
  expect(result.ashenX).toBe(820);
  expect(result.ashenY).toBe(620);
  expect(result.ashenShards).toContain(0);
  expect(result.ashenCamps).toContain(0);
});


test('the northern portal opens Ashen Reach and survives reloads', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.bossDefeated = true;
    s.currentRegion = 'first';
    s.save();
    s.enterAshenReach();
  });
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('echo-last-light-save')).currentRegion)).toBe('ashen_reach');
});



test('Ashen Reach map marks all unfinished shards camps and northern guardian', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result=await page.evaluate(()=>{
    const s=window.__ECHO_TEST__.ashenScene();
    s.toggleRegionMap();
    return {markers:s.mapObjectiveMarkers.map(m=>m.kind),unfinished:s.mapObjectiveMarkers.filter(m=>!m.done).length,shards:s.mapObjectiveMarkers.filter(m=>m.kind==='shard').length,camps:s.mapObjectiveMarkers.filter(m=>m.kind==='camp').length,boss:s.mapObjectiveMarkers.some(m=>m.kind==='boss')};
  });
  expect(result.shards).toBe(4);
  expect(result.camps).toBe(3);
  expect(result.boss).toBe(true);
  expect(result.unfinished).toBe(8);
});

test('Ashen Reach map and quest journal open and close cleanly', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.toggleRegionMap();
    const mapOpened = !!s.mapUi;
    s.toggleRegionMap();
    const mapClosed = !s.mapUi;
    s.toggleRegionQuests();
    const journalOpened = !!s.questUi;
    s.toggleRegionQuests();
    return { mapOpened, mapClosed, journalOpened, journalClosed: !s.questUi, bossBar: s.bossBarFill.visible };
  });
  expect(result).toEqual({ mapOpened: true, mapClosed: true, journalOpened: true, journalClosed: true, bossBar: true });
});


test('the northern guardian remains sealed until all regional objectives are complete', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.player.setPosition(4300, 6250);
    s.player.body.reset(4300, 6250);
    const before = s.boss.hp;
    s.attack();
    const sealedHp = s.boss.hp;
    s.progress.shards = [0, 1, 2, 3];
    s.progress.camps = [0, 1, 2];
    s.checkBossSeal();
    s.attackCD = 0;
    s.attack();
    return { sealedHp, before, open: s.bossSealOpen, sealRemoved: !s.bossSeal?.active, afterUnlock: s.boss.hp };
  });
  expect(result.sealedHp).toBe(result.before);
  expect(result.open).toBe(true);
  expect(result.sealRemoved).toBe(true);
  expect(result.afterUnlock).toBeLessThan(result.before);
});


test('the northern guardian escalates through three combat phases', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const phases = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.progress.shards = [0, 1, 2, 3];
    s.progress.camps = [0, 1, 2];
    s.checkBossSeal();
    const boss = s.boss;
    const initial = boss.bossPhase;
    boss.hp = 330; s.updateNorthernBossPhase(boss);
    const second = boss.bossPhase;
    boss.hp = 120; s.updateNorthernBossPhase(boss);
    return { initial, second, third: boss.bossPhase };
  });
  expect(phases).toEqual({ initial: 1, second: 2, third: 3 });
});


test('northern hexers fire aimed ranged projectiles with a cooldown', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    const hexer = s.enemies.getChildren().find(e => e.active && e.typeName === 'hexer');
    hexer.attackCD = 0;
    s.fireHexerOrb(hexer);
    return { count: s.projectiles.length, cooldown: hexer.attackCD, speed: Math.hypot(s.projectiles[0].vx, s.projectiles[0].vy) };
  });
  expect(result.count).toBe(1);
  expect(result.cooldown).toBe(2300);
  expect(result.speed).toBeGreaterThan(240);
});


test('the northern guardian telegraphs area attacks that can be dodged', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.progress.shards = [0, 1, 2, 3];
    s.progress.camps = [0, 1, 2];
    s.checkBossSeal();
    const boss = s.boss;
    s.player.setPosition(4300, 6100);
    s.player.body.reset(4300, 6100);
    s.invuln = 0;
    s.startNorthernBossAttack(boss);
    const warning = {
      active: !!s.bossAttack,
      label: s.bossAttack?.text.text,
      radius: s.bossAttack?.radius,
      target: { x: s.bossAttack?.x, y: s.bossAttack?.y }
    };
    s.player.setPosition(4300, 5800);
    s.player.body.reset(4300, 5800);
    const hpBeforeDodge = s.stats.hp;
    const dodgeHit = s.resolveNorthernBossAttack();
    const hpAfterDodge = s.stats.hp;
    s.player.setPosition(4300, 6100);
    s.player.body.reset(4300, 6100);
    s.startNorthernBossAttack(boss);
    const hpBeforeHit = s.stats.hp;
    const landed = s.resolveNorthernBossAttack();
    const hpAfterHit = s.stats.hp;
    boss.bossPhase = 3;
    s.startNorthernBossAttack(boss);
    const finalPhase = { radius: s.bossAttack.radius, damage: s.bossAttack.damage, windup: s.bossAttack.remaining };
    s.bossAttack.graphic.destroy();
    s.bossAttack.text.destroy();
    s.bossAttack = null;
    return {
      warning, dodgeHit, hpBeforeDodge, hpAfterDodge, landed,
      hpBeforeHit, hpAfterHit, finalPhase
    };
  });
  expect(result.warning.active).toBe(true);
  expect(result.warning.label).toContain('УДАР');
  expect(result.warning.radius).toBeGreaterThan(100);
  expect(result.warning.target).toEqual({ x: 4300, y: 6100 });
  expect(result.dodgeHit).toBe(false);
  expect(result.hpAfterDodge).toBe(result.hpBeforeDodge);
  expect(result.landed).toBe(true);
  expect(result.hpAfterHit).toBeLessThan(result.hpBeforeHit);
  expect(result.finalPhase.radius).toBeGreaterThan(result.warning.radius);
  expect(result.finalPhase.damage).toBeGreaterThan(25);
});


test('northern dodge roll grants brief invulnerability and has a cooldown', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.joy.active = false;
    s.lastMove = { x: 0, y: 1 };
    s.dodge.cooldown = 0;
    const started = s.startDodge();
    const first = { active: s.dodge.active, vx: s.dodge.vx, vy: s.dodge.vy, invuln: s.invuln, cooldown: s.dodge.cooldown };
    const blocked = s.startDodge();
    s.dodge.remaining = 1;
    s.update(100, 20);
    return { started, first, blocked, ended: !s.dodge.active, alpha: s.player.alpha };
  });
  expect(result.started).toBe(true);
  expect(result.first.active).toBe(true);
  expect(result.first.vy).toBeGreaterThan(600);
  expect(result.first.invuln).toBeGreaterThanOrEqual(300);
  expect(result.first.cooldown).toBe(1250);
  expect(result.blocked).toBe(false);
  expect(result.ended).toBe(true);
  expect(result.alpha).toBe(1);
});


test('Ashen Reach includes expanded enemy classes and distinct ranged attacks', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    const counts = {};
    s.enemies.getChildren().forEach(e => counts[e.typeName] = (counts[e.typeName] || 0) + 1);
    const archer = s.enemies.getChildren().find(e => e.typeName === 'archer');
    const frostling = s.enemies.getChildren().find(e => e.typeName === 'frostling');
    archer.attackCD = 0;
    s.fireNorthernShot(archer, 'arrow');
    const arrow = s.projectiles[s.projectiles.length - 1];
    const afterArrow = s.projectiles.length;
    frostling.attackCD = 0;
    s.fireNorthernShot(frostling, 'frost');
    const frost = s.projectiles.slice(afterArrow);
    const bomber = s.enemies.getChildren().find(e => e.typeName === 'bomber');
    s.player.setPosition(bomber.x, bomber.y);
    s.player.body.reset(bomber.x, bomber.y);
    s.invuln = 0;
    const hp = s.stats.hp;
    s.explodeBomber(bomber);
    return {
      counts, arrow: { kind: arrow.kind, speed: Math.hypot(arrow.vx, arrow.vy), damage: arrow.damage },
      frost: { count: frost.length, kind: frost[0].kind, slow: frost[0].slow },
      bomberDamage: hp - s.stats.hp, bomberRemoved: !bomber.active
    };
  });
  expect(result.counts.archer).toBeGreaterThanOrEqual(4);
  expect(result.counts.frostling).toBeGreaterThanOrEqual(4);
  expect(result.counts.bomber).toBeGreaterThanOrEqual(4);
  expect(result.arrow.kind).toBe('arrow');
  expect(result.arrow.speed).toBeGreaterThan(340);
  expect(result.frost).toEqual({ count: 3, kind: 'frost', slow: 1800 });
  expect(result.bomberDamage).toBe(26);
  expect(result.bomberRemoved).toBe(true);
});


test('Ashen Reach supports simultaneous touch pointers for movement and combat', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    return {
      pointerCount: s.input.manager.pointers.length,
      joystickReady: !!s.joy && !!s.joyKnob,
      attackReady: typeof s.attack === 'function',
      dodgeReady: typeof s.startDodge === 'function',
      touchAction: getComputedStyle(s.game.canvas).touchAction
    };
  });
  expect(result.pointerCount).toBeGreaterThanOrEqual(4);
  expect(result.joystickReady).toBe(true);
  expect(result.attackReady).toBe(true);
  expect(result.dodgeReady).toBe(true);
  expect(result.touchAction).toBe('none');
});


test('mobile game canvas uses the full viewport without a boot panel', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  const result = await page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    const rect = canvas.getBoundingClientRect();
    return {
      bootPanel: !!document.querySelector('#boot'),
      canvasWidth: rect.width,
      canvasHeight: rect.height,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight
    };
  });
  expect(result.bootPanel).toBe(false);
  expect(result.canvasWidth).toBeGreaterThan(result.viewportWidth * 0.95);
  expect(result.canvasHeight).toBeGreaterThan(result.viewportHeight * 0.95);
});


test('native multitouch keeps joystick active while attack is pressed with another finger', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    const canvas = s.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const fire = (type,id,x,y) => {
      const px=rect.left+x/480*rect.width, py=rect.top+y/800*rect.height;
      canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:px,clientY:py,button:0}));
    };
    s.attackCD=0;
    fire('pointerdown',41,78,708);
    const joystickHeld = s.joy.active && s.joy.id===41;
    fire('pointerdown',42,408,712);
    const bothHeld = s.joy.active && s.joy.id===41 && s.attackCooldown===420;
    fire('pointerup',42,408,712);
    const joystickAfterAttackRelease = s.joy.active && s.joy.id===41;
    fire('pointerup',41,78,708);
    return {joystickHeld,bothHeld,joystickAfterAttackRelease,joystickReleased:!s.joy.active,remainingPointers:s.touchPointers.size};
  });
  expect(result.joystickHeld).toBe(true);
  expect(result.bothHeld).toBe(true);
  expect(result.joystickAfterAttackRelease).toBe(true);
  expect(result.joystickReleased).toBe(true);
  expect(result.remainingPointers).toBe(0);
});


test('Ashen Reach elite enemies drop relics and rune traps allow a dodge window', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    const enemy = s.enemies.getChildren().find(e => e.active && e.typeName !== 'boss');
    const promoted = s.promoteElite(enemy);
    const eliteHp = enemy.maxHp;
    const drop = s.dropLoot(enemy);
    const lootType = drop.type;
    const coinsBefore = s.stats.coins;
    const xpBefore = s.stats.xp;
    const powerBefore = s.stats.attackPower;
    s.collectLoot(drop);
    const relicReward = {
      coins: s.stats.coins - coinsBefore,
      xp: s.stats.xp - xpBefore,
      power: s.stats.attackPower - powerBefore,
      removed: !s.lootDrops.includes(drop)
    };
    const trap = s.runeTraps[0];
    s.player.setPosition(trap.x, trap.y);
    s.player.body.reset(trap.x, trap.y);
    s.invuln = 0;
    const hpBefore = s.stats.hp;
    const hit = s.resolveRuneTrap(trap);
    const hpAfter = s.stats.hp;
    const trapDisabled = !trap.armed && trap.cooldown > 0;
    const escapeTrap = s.runeTraps[1];
    s.player.setPosition(escapeTrap.x + 180, escapeTrap.y);
    s.player.body.reset(escapeTrap.x + 180, escapeTrap.y);
    escapeTrap.armed = true;
    const escaped = s.resolveRuneTrap(escapeTrap);
    return {
      promoted, eliteHp, lootType, relicReward,
      trapCount: s.runeTraps.length, hit, trapDamage: hpBefore - hpAfter,
      trapDisabled, escaped
    };
  });
  expect(result.promoted).toBe(true);
  expect(result.eliteHp).toBeGreaterThan(100);
  expect(result.lootType).toBe('relic');
  expect(result.relicReward).toEqual({ coins: 45, xp: 90, power: 2, removed: true });
  expect(result.trapCount).toBe(5);
  expect(result.hit).toBe(true);
  expect(result.trapDamage).toBe(18);
  expect(result.trapDisabled).toBe(true);
  expect(result.escaped).toBe(false);
});


test('Source Nova freezes nearby enemies and assault waves culminate in the Ashen Knight', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    const enemy = s.enemies.getChildren().find(e => e.active && e.typeName !== 'boss');
    s.player.setPosition(1000,1000);s.player.body.reset(1000,1000);
    enemy.setPosition(1040,1000);enemy.body.reset(1040,1000);enemy.hp=1000;
    const cast = s.castSourceNova();
    const frozen = enemy.frozenUntil > s.time.now;
    const cooldown = s.skillCooldown;
    s.defeatedCount=6;s.assaultWave=0;const wave1=s.checkAssaultWave();
    s.defeatedCount=14;const wave2=s.checkAssaultWave();
    s.defeatedCount=22;const wave3=s.checkAssaultWave();
    const miniboss=s.enemies.getChildren().find(e=>e.active&&e.typeName==='miniBoss');
    const saveBefore=JSON.parse(localStorage.getItem('echo-last-light-save')||'{}');
    s.save();
    const saved=JSON.parse(localStorage.getItem('echo-last-light-save')||'{}');
    return {cast,frozen,cooldown,wave1,wave2,wave3,wave:s.assaultWave,miniboss:!!miniboss,minibossHp:miniboss?.maxHp,savedWave:saved.ashenWave,savedKills:saved.ashenKills};
  });
  expect(result.cast).toBe(true);
  expect(result.frozen).toBe(true);
  expect(result.cooldown).toBe(8500);
  expect(result.wave1).toBe(true);
  expect(result.wave2).toBe(true);
  expect(result.wave3).toBe(true);
  expect(result.wave).toBe(3);
  expect(result.miniboss).toBe(true);
  expect(result.minibossHp).toBe(280);
  expect(result.savedWave).toBe(3);
  expect(result.savedKills).toBe(22);
});


test('Ashen Knight telegraphs three special attacks and hero chains a three-hit combo', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startAshen());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.ashenState().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.ashenScene();
    s.player.setPosition(1000,1000);s.player.body.reset(1000,1000);s.lastMove={x:1,y:0};
    const target=s.spawnEnemy(1050,1000,'stalker');target.hp=1000;
    const damages=[];
    for(let i=0;i<3;i++){s.attackCD=0;s.attack();damages.push(1000-target.hp);target.hp=1000}
    const knight=s.spawnEnemy(1200,1000,'miniBoss');
    knight.specialCooldown=0;knight.specialPattern=0;s.invuln=0;
    const hp=s.stats.hp;
    const began=s.updateMiniBossAttack(knight,16);
    const telegraph=knight.specialState==='slam'&&!!knight.specialMark;
    const escapedDamageBefore=s.stats.hp;
    s.player.setPosition(knight.specialX,knight.specialY);s.player.body.reset(knight.specialX,knight.specialY);
    s.updateMiniBossAttack(knight,800);
    const slamDamage=escapedDamageBefore-s.stats.hp;
    knight.specialCooldown=0;knight.specialPattern=1;knight.specialState='';
    s.updateMiniBossAttack(knight,16);
    const dash=knight.specialState==='dash';
    knight.specialCooldown=0;knight.specialPattern=2;knight.specialState='';
    s.updateMiniBossAttack(knight,16);
    const fan=knight.specialState==='fan';
    return {damages,combo:s.comboStep,began,telegraph,slamDamage,dash,fan};
  });
  expect(result.damages[0]).toBeGreaterThan(0);
  expect(result.damages[1]).toBeGreaterThan(result.damages[0]);
  expect(result.damages[2]).toBeGreaterThan(result.damages[1]);
  expect(result.combo).toBe(3);
  expect(result.began).toBe(true);
  expect(result.telegraph).toBe(true);
  expect(result.slamDamage).toBe(28);
  expect(result.dash).toBe(true);
  expect(result.fan).toBe(true);
});



test('chapter one combo chain resets after its timing window expires', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s=window.__ECHO_TEST__.scene();
    s.attackCD=0;s.comboTimer=0;s.attack();const first=s.comboStep;
    s.attackCD=0;s.comboTimer=1;s.attack();const second=s.comboStep;
    s.attackCD=0;s.comboTimer=0;s.attack();const reset=s.comboStep;
    return {first,second,reset};
  });
  expect(result).toEqual({first:1,second:2,reset:1});
});

test('chapter one supports independent simultaneous joystick and combat touch controls', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s=window.__ECHO_TEST__.scene(),canvas=s.game.canvas,rect=canvas.getBoundingClientRect();
    let attacks=0,dashes=0,skills=0;
    s.attack=()=>{attacks++};s.dash=()=>{dashes++};s.useSkill=()=>{skills++};
    const fire=(type,id,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:rect.left+x/480*rect.width,clientY:rect.top+y/800*rect.height}));
    fire('pointerdown',51,78,708);
    const held=!!s.joy.active&&s.joy.id===51;
    fire('pointerdown',52,410,690);
    fire('pointerdown',53,325,745);
    fire('pointerdown',54,235,745);
    const simultaneous=!!s.joy.active&&s.joy.id===51&&attacks===1&&dashes===1&&skills===1;
    fire('pointerup',52,410,690);fire('pointerup',53,325,745);fire('pointerup',54,235,745);
    const stillMoving=!!s.joy.active&&s.joy.id===51;
    fire('pointerup',51,78,708);
    return {held,simultaneous,stillMoving,released:!s.joy.active,pointers:s.chapterPointers.size};
  });
  expect(result).toEqual({held:true,simultaneous:true,stillMoving:true,released:true,pointers:0});
});


test('chapter one has directional three-hit melee combo with stronger finisher', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => { localStorage.removeItem('echo-last-light-save'); window.__ECHO_TEST__.startGame(); });
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const result = await page.evaluate(() => {
    const s=window.__ECHO_TEST__.scene();
    const enemy=s.enemies.getChildren().find(e=>e.active&&!e.isBoss);
    s.player.setPosition(500,500);s.player.body.reset(500,500);
    enemy.setPosition(550,500);enemy.body.reset(550,500);enemy.hp=1000;
    s.lastMove={x:1,y:0};
    const hp=[];
    for(let i=0;i<3;i++){s.attackCD=0;s.attack();hp.push(enemy.hp); }
    return {combo:s.comboStep,damages:[1000-hp[0],hp[0]-hp[1],hp[1]-hp[2]],timer:s.comboTimer};
  });
  expect(result.combo).toBe(3);
  expect(result.damages[0]).toBeGreaterThan(0);
  expect(result.damages[1]).toBeGreaterThan(result.damages[0]);
  expect(result.damages[2]).toBeGreaterThan(result.damages[1]);
  expect(result.timer).toBeGreaterThan(0);
});
