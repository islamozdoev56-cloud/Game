import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS, ENEMIES, QUESTS, WORLD } from "../src/data/content.js";
import { freshState, SaveSystem } from "../src/systems/save.js";

test("world definition has playable bounds and spawn", () => {
  assert.ok(WORLD.bounds.width > 1000);
  assert.ok(WORLD.bounds.height > 1000);
  assert.ok(WORLD.spawn.x > 0 && WORLD.spawn.y > 0);
});

test("content definitions have valid combat and reward values", () => {
  for (const enemy of Object.values(ENEMIES)) {
    assert.ok(enemy.hp > 0);
    assert.ok(enemy.damage > 0);
    assert.ok(enemy.speed > 0);
  }
  for (const item of Object.values(ITEMS)) assert.ok(item.name && item.type);
  assert.equal(QUESTS.length >= 3, true);
});

test("fresh save has player, inventory, quests and currencies", () => {
  const state = freshState();
  assert.equal(state.version, 1);
  assert.ok(state.player.maxHp > 0);
  assert.ok(Array.isArray(state.inventory));
  assert.equal(typeof state.player.gold, "number");
  assert.equal(typeof state.player.emeralds, "number");
  assert.equal(typeof state.player.diamonds, "number");
  assert.equal(typeof state.player.skillPoints, "number");
  assert.deepEqual(state.player.skills, { power:0, vitality:0, focus:0 });
  assert.deepEqual(state.dungeon, { bossDefeated:false, chestOpened:false, trapCount:0 });
});

test("save system persists and reloads valid state", () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  };
  const state = freshState();
  state.player.level = 4;
  assert.equal(SaveSystem.save(state), true);
  assert.equal(SaveSystem.load().player.level, 4);
  state.player.level = 5;
  SaveSystem.save(state);
  assert.ok(store.has("echo-last-light-save-v1-backup"));
  delete globalThis.localStorage;
});
