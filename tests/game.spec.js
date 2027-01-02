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

  await page.evaluate(() => window.__ECHO_TEST__.scene().save());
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


test('enemy loot drops gold and rolls emeralds and diamonds at the configured chances', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const enemy = s.enemies.getChildren().find(e => e.active && !e.isBoss);
    enemy.hp = 1;
    const originalRandom = Phaser.Math.Between;
    const rolls = [25, 5];
    Phaser.Math.Between = () => rolls.shift();
    try { s.defeatEnemy(enemy); } finally { Phaser.Math.Between = originalRandom; }
    const kinds = s.currencyDrops.map(drop => drop.kind).sort();
    const amounts = Object.fromEntries(s.currencyDrops.map(drop => [drop.kind, drop.amount]));
    s.currencyDrops.slice().forEach(drop => s.collectCurrencyDrop(drop));
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return { kinds, amounts, gold: s.coins, emeralds: s.emeralds, diamonds: s.diamonds,
      savedGold: saved.coins, savedEmeralds: saved.emeralds, savedDiamonds: saved.diamonds,
      remaining: s.currencyDrops.length };
  });
  expect(result.kinds).toEqual(['diamond', 'emerald', 'gold']);
  expect(result.amounts.gold).toBe(5);
  expect(result.amounts.emerald).toBe(1);
  expect(result.amounts.diamond).toBe(1);
  expect(result.gold).toBe(5);
  expect(result.emeralds).toBe(1);
  expect(result.diamonds).toBe(1);
  expect(result.savedGold).toBe(5);
  expect(result.savedEmeralds).toBe(1);
  expect(result.savedDiamonds).toBe(1);
  expect(result.remaining).toBe(0);
});


test('emerald elixirs and the one-time diamond rune are usable and persist', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.emeralds = 1; s.diamonds = 1; s.hp = 60; s.save();
    s.toggleInventory();
    const inventoryText = s.inventoryUi.list.filter(o => o.type === 'Text').map(o => o.text).join(' ');
    s.toggleInventory();
    const elixirBought = s.buyHealingElixir();
    const runeBought = s.buyDiamondRune();
    const duplicateRuneRejected = !s.buyDiamondRune();
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return { inventoryShowsGems: inventoryText.includes('◆ 1') && inventoryText.includes('◈ 1'),
      elixirBought, runeBought, duplicateRuneRejected, hp: s.hp, emeralds: s.emeralds,
      diamonds: s.diamonds, attackPower: s.attackPower, runeOwned: s.diamondRuneOwned,
      savedHp: saved.hp, savedAttackPower: saved.attackPower, savedRune: saved.diamondRuneOwned };
  });
  expect(result.inventoryShowsGems).toBe(true);
  expect(result.elixirBought).toBe(true);
  expect(result.runeBought).toBe(true);
  expect(result.duplicateRuneRejected).toBe(true);
  expect(result.hp).toBe(95);
  expect(result.emeralds).toBe(0);
  expect(result.diamonds).toBe(0);
  expect(result.attackPower).toBe(32);
  expect(result.runeOwned).toBe(true);
  expect(result.savedHp).toBe(95);
  expect(result.savedAttackPower).toBe(32);
  expect(result.savedRune).toBe(true);

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { hp: s.hp, emeralds: s.emeralds, diamonds: s.diamonds,
      attackPower: s.attackPower, runeOwned: s.diamondRuneOwned };
  });
  expect(restored).toEqual({ hp: 95, emeralds: 0, diamonds: 0, attackPower: 32, runeOwned: true });
});


test('heavy attack consumes stamina, deals increased damage, and respects cooldown', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const enemy = s.enemies.getChildren().find(e => e.active && !e.isBoss);
    enemy.setPosition(s.player.x + 55, s.player.y);
    enemy.body.reset(enemy.x, enemy.y);
    enemy.hp = 200;
    const before = enemy.hp;
    const used = s.heavyAttack();
    const after = enemy.hp;
    const staminaAfter = s.stamina;
    const blockedByCooldown = !s.heavyAttack();
    s.heavyAttackCD = 0;
    s.stamina = 20;
    const rejectedWithoutStamina = !s.heavyAttack();
    return { used, before, after, staminaAfter, blockedByCooldown,
      rejectedWithoutStamina, staminaUnchanged: s.stamina === 20 };
  });
  expect(result.used).toBe(true);
  expect(result.after).toBeLessThan(result.before);
  expect(result.before-result.after).toBe(52);
  expect(result.staminaAfter).toBe(65);
  expect(result.blockedByCooldown).toBe(true);
  expect(result.rejectedWithoutStamina).toBe(true);
  expect(result.staminaUnchanged).toBe(true);
});


test('blocking reduces incoming damage and a timed parry staggers melee enemies', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const enemy = s.enemies.getChildren().find(e => e.active && !e.isBoss && e.enemyType === 'stalker');
    s.hp = 100; s.stamina = 50; s.invuln = 0;
    s.beginBlock('test');
    const parried = s.hitPlayer(enemy);
    const parry = { hp: s.hp, stamina: s.stamina, count: s.parryCount, cooldown: enemy.meleeCooldown };
    s.endBlock('test');
    s.hp = 100; s.stamina = 100; s.invuln = 0;
    s.beginBlock('test'); s.blockStartedAt = s.time.now - 500;
    const blocked = s.hitPlayer(enemy);
    const guarded = { damage: 100-s.hp, stamina: s.stamina, blocked };
    s.endBlock('test');
    return { parried, parry, guarded, released: !s.blockHeld };
  });
  expect(result.parried).toBe(true);
  expect(result.parry.hp).toBe(100);
  expect(result.parry.stamina).toBe(62);
  expect(result.parry.count).toBe(1);
  expect(result.parry.cooldown).toBeGreaterThanOrEqual(1800);
  expect(result.guarded.blocked).toBe(false);
  expect(result.guarded.damage).toBe(2);
  expect(result.guarded.stamina).toBe(82);
  expect(result.released).toBe(true);
});


test('guarding also reduces mage projectile and ash guardian shockwave damage', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.hp = 100; s.armorIndex = 1; s.stamina = 100; s.invuln = 0;
    s.beginBlock('test'); s.blockStartedAt = s.time.now - 500;
    s.hitPlayer(s.boss, 24);
    const bossDamage = 100-s.hp;
    s.endBlock('test');
    s.hp = 100; s.armorIndex = 0; s.stamina = 100; s.invuln = 0;
    s.beginBlock('test'); s.blockStartedAt = s.time.now - 500;
    s.hitPlayer({ active: true, isBoss: false, enemyType: 'hexer' }, 11);
    const mageDamage = 100-s.hp;
    s.endBlock('test');
    return { bossDamage, mageDamage };
  });
  expect(result.bossDamage).toBe(5);
  expect(result.mageDamage).toBe(3);
});


test('melee attacks chain into a stronger three-hit combo with critical strikes', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const enemy = s.enemies.getChildren().find(e => e.active && !e.isBoss);
    enemy.setPosition(s.player.x + 45, s.player.y); enemy.body.reset(enemy.x, enemy.y); enemy.hp = 1000;
    s.rollCritical = () => false;
    const damages = [];
    for (let i=0;i<3;i++) { const before=enemy.hp; s.attackCD=0; s.attack(); damages.push(before-enemy.hp); }
    const comboStage = s.comboStage;
    s.comboTimer=0; s.attackCD=0; s.rollCritical=()=>true;
    const beforeCritical=enemy.hp; s.attack(); const criticalDamage=beforeCritical-enemy.hp;
    return { damages, comboStage, criticalDamage };
  });
  expect(result.damages).toEqual([28, 33, 41]);
  expect(result.comboStage).toBe(3);
  expect(result.criticalDamage).toBe(50);
});


test('level-ups award skill points and all three skill branches affect gameplay and persist', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    s.xp = 99; s.gainXp(201);
    const pointsAfterTwoLevels = s.skillPoints;
    const lightBought = s.buySkill('light');
    const heavyBought = s.buySkill('heavy');
    s.xp = 299; s.gainXp(1);
    const weaponBought = s.buySkill('weapon');
    s.toggleSkills();
    const skillUiVisible = !!s.skillsUi && s.skillsUi.list.some(o => o.type === 'Text' && String(o.text).includes('ДРЕВО НАВЫКОВ'));
    s.toggleSkills();

    const enemy = s.enemies.getChildren().find(e => e.active && !e.isBoss);
    enemy.setPosition(s.player.x + 100, s.player.y); enemy.body.reset(enemy.x, enemy.y); enemy.hp = 500;
    s.skillCD = 0; s.useSkill(); const lightDamage = 500-enemy.hp;
    enemy.setPosition(s.player.x + 50, s.player.y); enemy.body.reset(enemy.x, enemy.y); enemy.hp = 1000;
    s.stamina = 100; s.heavyAttackCD = 0; s.heavyAttack(); const heavyDamage = 1000-enemy.hp;
    const saved = JSON.parse(localStorage.getItem('echo-last-light-save'));
    return { pointsAfterTwoLevels, lightBought, heavyBought, weaponBought, skillUiVisible,
      level: s.level, skillPoints: s.skillPoints, weaponMastery: s.weaponMastery,
      lightMastery: s.lightMastery, heavyMastery: s.heavyMastery, attackPower: s.attackPower,
      lightDamage, heavyDamage, stamina: s.stamina,
      savedPoints: saved.skillPoints, savedWeapon: saved.weaponMastery,
      savedLight: saved.lightMastery, savedHeavy: saved.heavyMastery };
  });
  expect(result.pointsAfterTwoLevels).toBe(2);
  expect(result.lightBought).toBe(true);
  expect(result.heavyBought).toBe(true);
  expect(result.weaponBought).toBe(true);
  expect(result.skillUiVisible).toBe(true);
  expect(result.level).toBe(4);
  expect(result.skillPoints).toBe(0);
  expect(result.weaponMastery).toBe(1);
  expect(result.lightMastery).toBe(1);
  expect(result.heavyMastery).toBe(1);
  expect(result.attackPower).toBe(43);
  expect(result.lightDamage).toBe(55);
  expect(result.heavyDamage).toBe(86);
  expect(result.stamina).toBe(68);
  expect(result.savedPoints).toBe(0);
  expect(result.savedWeapon).toBe(1);
  expect(result.savedLight).toBe(1);
  expect(result.savedHeavy).toBe(1);

  await page.reload();
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);
  const restored = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    return { level:s.level, skillPoints:s.skillPoints, weapon:s.weaponMastery,
      light:s.lightMastery, heavy:s.heavyMastery, attackPower:s.attackPower };
  });
  expect(restored).toEqual({ level:4, skillPoints:0, weapon:1, light:1, heavy:1, attackPower:43 });
});

 
test('shadow hunter telegraphs a locked dash, can be dodged, hits once, and cleans up', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game canvas')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.__ECHO_TEST__.startGame());
  await expect.poll(() => page.evaluate(() => window.__ECHO_TEST__.state().active)).toBe(true);

  const result = await page.evaluate(() => {
    const s = window.__ECHO_TEST__.scene();
    const dodge = s.spawn(s.player.x + 180, s.player.y, 80, false, 'shadow');
    dodge.shadowCooldown = 0;
    s.updateShadowHunter(dodge, 16, 180);
    const warning = { state: dodge.shadowDash.state, visible: dodge.shadowDash.mark.active,
      targetX: dodge.shadowDash.targetX, targetY: dodge.shadowDash.targetY };
    s.player.setPosition(s.player.x - 150, s.player.y + 110);
    s.player.body.reset(s.player.x, s.player.y);
    s.updateShadowHunter(dodge, 620, 180);
    const locked = { state: dodge.shadowDash.state, targetX: dodge.shadowDash.targetX,
      targetY: dodge.shadowDash.targetY, markRemoved: !dodge.shadowDash.mark };
    const hpAfterDodge = s.hp;

    const hitter = s.spawn(s.player.x + 180, s.player.y, 80, false, 'shadow');
    hitter.shadowCooldown = 0;
    s.updateShadowHunter(hitter, 16, 180);
    hitter.shadowDash.remaining = 0;
    s.updateShadowHunter(hitter, 620, 180);
    hitter.setPosition(s.player.x + 10, s.player.y);
    hitter.body.reset(hitter.x, hitter.y);
    s.invuln = 0;
    const hpBeforeHit = s.hp;
    s.updateShadowHunter(hitter, 16, 10);
    const hpAfterHit = s.hp;
    s.invuln = 0;
    s.updateShadowHunter(hitter, 16, 10);
    const hpAfterSecondFrame = s.hp;

    const doomed = s.spawn(s.player.x + 170, s.player.y + 20, 80, false, 'shadow');
    doomed.shadowCooldown = 0;
    s.updateShadowHunter(doomed, 16, 170);
    const warningMark = doomed.shadowDash.mark;
    s.defeatEnemy(doomed);
    return { warning, locked, hpAfterDodge, hpBeforeHit, hpAfterHit, hpAfterSecondFrame,
      cleanup: !warningMark.active && doomed.shadowDash === null };
  });

  expect(result.warning).toMatchObject({ state: 'windup', visible: true });
  expect(result.locked.state).toBe('dash');
  expect(result.locked.targetX).toBe(result.warning.targetX);
  expect(result.locked.targetY).toBe(result.warning.targetY);
  expect(result.locked.markRemoved).toBe(true);
  expect(result.hpAfterDodge).toBe(100);
  expect(result.hpAfterHit).toBeLessThan(result.hpBeforeHit);
  expect(result.hpAfterSecondFrame).toBe(result.hpAfterHit);
  expect(result.cleanup).toBe(true);
});
