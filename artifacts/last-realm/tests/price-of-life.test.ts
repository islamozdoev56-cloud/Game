import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DIALOGUE_CHOICES, FAMILY, NIGHT_INTRUDERS, STORY, ZERAF_AGE_STAGES } from "../src/game/priceOfLife/content";
import { PixelPerson } from "../src/game/priceOfLife/CharacterSprites";
import { INTRUDER_SILHOUETTES } from "../src/game/priceOfLife/characterAssets";
import AudioControls from "../src/game/priceOfLife/AudioControls";
import RoomNavigationScene from "../src/game/priceOfLife/RoomNavigationScene";
import SceneEffects from "../src/game/priceOfLife/SceneEffects";
import { createNewGame, deserializeGame, loadGame, reduceGame, serializeGame } from "../src/game/priceOfLife/engine";
import { readAudioSettings, updateAudioSettings } from "../src/game/priceOfLife/audio";
import { findRoomPath, isRoomPositionWalkable, ROOM_LAYOUTS } from "../src/game/priceOfLife/roomNavigation";
import type { GameState } from "../src/game/priceOfLife/types";

const event = (state: ReturnType<typeof createNewGame>, next: Parameters<typeof reduceGame>[1]) => reduceGame(state, next);

function advanceStory(state: GameState): GameState {
  return state.dialogueChoices.length > 0
    ? event(state, { type: "select-choice", id: state.dialogueChoices[0].id })
    : event(state, { type: "advance" });
}

function getToCombat() {
  return {
    ...createNewGame(),
    screen: "playing" as const,
    scene: "school" as const,
    stage: "school-fight" as const,
    dialogue: null,
    dialogueQueue: [],
  };
}

function getToRoomNavigation() {
  return {
    ...createNewGame(),
    screen: "playing" as const,
    stage: "family" as const,
    scene: "home" as const,
    navigationEnabled: true,
    dialogue: null,
    dialogueQueue: [],
    dialogueChoices: [],
  };
}

function playIntroToEnd() {
  let state = createNewGame();
  const visited: GameState["stage"][] = [];
  let guard = 0;
  while (state.screen === "cinematic" && guard < 100) {
    if (visited.at(-1) !== state.stage) visited.push(state.stage);
    state = advanceStory(state);
    guard++;
  }
  assert.ok(guard < 100, "intro should finish without hanging");
  return { state, visited };
}

test("The family profiles preserve only the author's supplied ages and measurements", () => {
  assert.deepEqual([FAMILY.zeraf.age, FAMILY.zeraf.heightCm, FAMILY.zeraf.weightKg], [9, 140, 30]);
  assert.deepEqual([FAMILY.kim.heightCm, FAMILY.kim.weightKg], [185, 85]);
  assert.equal(FAMILY.kim.age, undefined);
  assert.deepEqual([FAMILY.michelle.age, FAMILY.michelle.heightCm], [38, 165]);
  assert.deepEqual([FAMILY.ronda.age, FAMILY.ronda.heightCm], [14, 150]);
  assert.match(FAMILY.zeraf.description, /слабый худощавый мальчик/i);
  assert.match(FAMILY.kim.description, /смокинг.*шрамы.*без рубашки, в шортах/i);
  assert.match(FAMILY.michelle.description, /блондинка с каре/i);
  assert.match(FAMILY.ronda.description, /отличница-ботаник.*очки и две косички/i);
  assert.deepEqual(
    [ZERAF_AGE_STAGES["age-9"].ageYears, ZERAF_AGE_STAGES["age-9"].heightCm, ZERAF_AGE_STAGES["age-9"].weightKg, ZERAF_AGE_STAGES["age-9"].spriteId],
    [9, 140, 30, "zeraf-child-9"],
  );
  assert.equal(createNewGame().zerafAgeStageId, "age-9");
  const childSprite = renderToStaticMarkup(createElement(PixelPerson, { kind: "zeraf", ageStageId: "age-9", x: 0, y: 0 }));
  assert.match(childSprite, /data-age-stage="age-9"/);
  assert.match(childSprite, /data-sprite-id="zeraf-child-9"/);
});

test("All five former fighters keep the approved measurements and distinct silhouettes", () => {
  assert.deepEqual(NIGHT_INTRUDERS.map(({ number, heightCm, weightKg }) => [number, heightCm, weightKg]), [
    [1, 180, 80],
    [2, 175, 75],
    [3, 190, 100],
    [4, 185, 90],
    [5, 188, 85],
  ]);
  assert.ok(NIGHT_INTRUDERS.every((person) => person.background === "бывший боец"));
  assert.equal(INTRUDER_SILHOUETTES.length, 5);
  assert.equal(new Set(INTRUDER_SILHOUETTES.map((shape) => JSON.stringify(shape))).size, 5);
  for (const [index, person] of NIGHT_INTRUDERS.entries()) {
    const markup = renderToStaticMarkup(createElement(PixelPerson, { kind: "robber", variant: index, x: 0, y: 0 }));
    assert.match(markup, new RegExp(`data-height-cm="${person.heightCm}"`));
    assert.match(markup, new RegExp(`data-weight-kg="${person.weightKg}"`));
    assert.match(markup, new RegExp(`data-build="${INTRUDER_SILHOUETTES[index].build}"`));
  }
  const workKim = renderToStaticMarkup(createElement(PixelPerson, { kind: "kim", x: 0, y: 0 }));
  const fightKim = renderToStaticMarkup(createElement(PixelPerson, { kind: "kim", outfit: "home-fight", x: 0, y: 0 }));
  assert.match(workKim, /data-outfit="work-formal"/);
  assert.match(fightKim, /data-testid="art-character-kim-home-fight"/);
});

test("The opening family scene is automatic and ignores movement, choices, and routine actions", () => {
  let state = createNewGame();
  assert.equal(state.screen, "cinematic");
  assert.equal(state.scene, "home");
  assert.equal(state.dialogue?.text, STORY.family[0].text);
  assert.equal(state.dialogueQueue.length, STORY.family.length - 1);
  const unchanged = event(state, { type: "move", direction: 1 });
  assert.equal(unchanged, state);
  assert.equal(event(state, { type: "interact", target: "kim" }), state);
  assert.equal(event(state, { type: "select-choice", id: "school-speak" }), state);
  assert.equal(event(state, { type: "combat", move: "jab" }), state);
  assert.equal(event(state, { type: "pushup" }), state);
  assert.equal(event(state, { type: "routine", action: "train" }), state);
  assert.equal(event(state, { type: "buy", item: "apple" }), state);
  state = event(state, { type: "advance" });
  assert.equal(state.dialogue?.text, STORY.family[1].text);
  while (state.stage === "family") state = advanceStory(state);
  assert.equal(state.scene, "school");
  assert.equal(state.stage, "school-arrival");
});

test("The cutscene school loss is fixed and cannot be changed by gameplay events", () => {
  let state = createNewGame();
  const { state: end, visited } = playIntroToEnd();
  state = end;
  assert.ok(visited.includes("school-fight"));
  assert.equal(state.screen, "chapter-end");
  assert.equal(state.level, 1);
  assert.equal(state.experience, 0);
  assert.equal(state.combatRound, 0);
  assert.equal(state.zerafAgeStageId, "age-9");
  const schoolLines = [...STORY["school-arrival"], ...STORY["school-fight"]].map((line) => line.text).join(" ");
  assert.match(schoolLines, /насмешк/);
  assert.match(schoolLines, /поражени/);
  assert.doesNotMatch(schoolLines, /выбери|победил/i);
  state = event(createNewGame(), { type: "select-choice", id: "school-speak" });
  assert.equal(state.stage, "family");
  assert.equal(state.choice, null);
});

test("The dormant tactical encounter still resolves its fixed defeat for the sim foundation", () => {
  let state = getToCombat();
  const originalStats = { ...state.stats };
  for (const move of ["jab", "guard", "step-back"] as const) state = event(state, { type: "combat", move });
  assert.equal(state.combatRound, 3);
  assert.ok(state.health < 100);
  assert.ok(state.opponentHealth < 100);
  assert.ok(state.health > 0);
  assert.ok(state.opponentHealth > 0);
  assert.equal(state.dialogue?.text, STORY["school-fight"][1].text);
  assert.deepEqual(state.stats, originalStats);
  state = event(state, { type: "continue" });
  assert.equal(state.stage, "dinner");
  assert.equal(state.scene, "home");
});

test("Dinner presents the boxing offer and mother's objection before a dialogue-only choice", () => {
  const dinnerCopy = STORY.dinner.map((line) => line.text).join(" ");
  assert.match(dinnerCopy, /перевод/);
  assert.match(dinnerCopy, /бокс/);
  assert.match(dinnerCopy, /не хочу торопить/);
  let state = createNewGame();
  const { visited } = playIntroToEnd();
  assert.ok(visited.includes("dinner"));
  while (state.stage !== "dinner") state = advanceStory(state);
  while (state.dialogue || state.dialogueQueue.length > 0) state = event(state, { type: "advance" });
  assert.deepEqual(state.dialogueChoices.map((choice) => choice.id), ["dinner-ask-boxing", "dinner-listen"]);
  const asked = event(state, { type: "select-choice", id: "dinner-ask-boxing" });
  assert.equal(asked.storyFlags.askedAboutBoxing, true);
  assert.equal(asked.dialogue?.speaker, "Зераф");
  assert.equal(event(asked, { type: "select-choice", id: "dinner-listen" }), asked);
});

test("School dialogue branches locally, survives save/load, and rejoins the fixed defeat", () => {
  let state = createNewGame();
  while (state.stage !== "school-arrival") state = advanceStory(state);
  while (state.dialogue || state.dialogueQueue.length > 0) state = event(state, { type: "advance" });
  assert.deepEqual(state.dialogueChoices, DIALOGUE_CHOICES["school-arrival"]);
  const restoredPrompt = deserializeGame(serializeGame(state));
  assert.deepEqual(restoredPrompt?.dialogueChoices, state.dialogueChoices);
  assert.equal(restoredPrompt?.selectedChoiceIndex, 0);

  const paused = event(state, { type: "toggle-pause" });
  assert.equal(event(paused, { type: "select-choice", id: "school-speak" }), paused);
  state = event(paused, { type: "toggle-pause" });
  state = event(state, { type: "move-choice", direction: 1 });
  assert.equal(state.selectedChoiceIndex, 1);
  state = event(state, { type: "move-choice", direction: -1 });
  assert.equal(state.selectedChoiceIndex, 0);
  state = event(state, { type: "select-choice", id: "school-speak" });
  assert.equal(state.choice, "school-speak");
  assert.equal(state.storyFlags.schoolSpokeUp, true);
  assert.equal(state.dialogue?.text, "Я всё равно хочу стать сильнее.");
  assert.equal(event(state, { type: "select-choice", id: "school-silent" }), state);

  const restored = deserializeGame(serializeGame(state));
  assert.equal(restored?.choice, "school-speak");
  assert.equal(restored?.storyFlags.schoolSpokeUp, true);
  assert.equal(restored?.dialogue?.text, state.dialogue?.text);
  while (state.stage === "school-arrival") state = advanceStory(state);
  assert.equal(state.stage, "school-fight");
  assert.match(state.dialogueQueue[0]?.text ?? state.dialogue?.text ?? "", /столкновени|стычк/i);
});

test("Dialogue options are explicit, and the hospital doctor has a separate pixel sprite", () => {
  const options = DIALOGUE_CHOICES["school-arrival"] ?? [];
  assert.equal(options.length, 2);
  assert.ok(options.every((option) => option.label.length > 20));
  const doctorMarkup = renderToStaticMarkup(createElement(PixelPerson, { kind: "doctor", x: 24, y: 64, scale: .78 }));
  assert.match(doctorMarkup, /data-testid="art-character-doctor"/);
  assert.match(doctorMarkup, /врач/i);
  const talkingZeraf = renderToStaticMarkup(createElement(PixelPerson, { kind: "zeraf", x: 24, y: 64, talking: true }));
  assert.match(talkingZeraf, /pol-sprite-mouth is-talking/);
});

test("The cutscene shows one failed push-up without an exercise button", () => {
  const { state, visited } = playIntroToEnd();
  assert.ok(visited.includes("pushup"));
  assert.equal(state.pushups, 1);
  assert.equal(state.pushupCollapsed, true);
  assert.equal(state.level, 1);
  assert.equal(state.experience, 0);
  assert.match(STORY.pushup.map((line) => line.text).join(" "), /один повтор/);
  assert.match(STORY.pushup.map((line) => line.text).join(" "), /падает на ковёр/);
});

test("The dormant exercise system still records a single difficult rep", () => {
  let state = createNewGame();
  state = { ...state, screen: "playing", scene: "home", stage: "pushup", dialogue: null, dialogueQueue: [], energy: 70, pushups: 0, pushupCollapsed: false };
  state = event(state, { type: "pushup" });
  assert.equal(state.pushups, 1);
  assert.equal(state.pushupCollapsed, true);
  assert.equal(state.dialogue?.text, STORY.pushup[1].text);
  assert.equal(state.energy, 58);
  const again = event(state, { type: "pushup" });
  assert.equal(again.pushups, 1);
});

test("The approved night sequence leaves both parents, Ronda, and the caller unresolved", () => {
  const line = STORY["night-entry"][0].text;
  assert.match(line, /пятеро людей в масках.*тёмной спортивной одежде/);
  assert.doesNotMatch(line, /вооруж|оружие|оружием/i);
  assert.equal(STORY["night-entry"].length, 1);
  assert.doesNotMatch(STORY["ronda-crisis"].map((entry) => entry.text).join(" "), /Ронда погибла|Ронда умерла/i);
  assert.doesNotMatch(STORY["kim-wounded"].map((entry) => entry.text).join(" "), /Ким выжил|Ким погиб|Ким умер/i);
  const crisisCopy = STORY["family-crisis"].map((entry) => entry.text).join(" ");
  assert.match(crisisCopy, /не понимает.*в каком она состоянии/);
  assert.doesNotMatch(crisisCopy, /Мишель погибла|Мишель погибает|Мишель умерла/i);
  assert.doesNotMatch(STORY["kim-wounded"].map((entry) => entry.text).join(" "), /Ким выжил|Ким погиб|Ким умер/i);
  assert.match(STORY.sirens.map((entry) => entry.text).join(" "), /Кто вызвал помощь, Зераф не знает/);
  assert.match(STORY["hospital-wake"].map((entry) => entry.text).join(" "), /где его семья/);
  assert.match(STORY["hospital-doctor"].map((entry) => entry.text).join(" "), /нашли после происшествия.*сильный шок.*отдыхать/i);
  assert.match(STORY["hospital-denial"].map((entry) => entry.text).join(" "), /только кошмар/i);
  assert.match(STORY["hospital-recollapse"].map((entry) => entry.text).join(" "), /снова теряет сознание/i);
  assert.match(STORY["hospital-next-day"].map((entry) => entry.text).join(" "), /на следующий день.*просыпается/i);
  assert.match(STORY["prologue-end"][0].text, /не раскрываются/);
});

test("The complete cinematic first chapter ends in the hospital and waits without starting another chapter", () => {
  const { state, visited } = playIntroToEnd();
  assert.deepEqual(visited, [
    "family", "school-arrival", "school-fight", "dinner", "pushup",
    "parent-conversation", "ronda-tv", "night-entry", "ronda-crisis",
    "kim-fight", "kim-wounded", "family-crisis", "sirens",
    "zeraf-collapse", "hospital-wake", "hospital-doctor", "hospital-denial",
    "hospital-recollapse", "hospital-next-day", "chapter-one-end",
  ]);
  assert.equal(state.screen, "chapter-end");
  assert.equal(state.stage, "chapter-one-end");
  assert.equal(state.scene, "hospital");
  assert.equal(state.intrusionSeen, true);
  assert.equal(state.zerafAgeStageId, "age-9");
  assert.equal(state.level, 1);
  assert.equal(state.experience, 0);
  assert.equal(state.combatRound, 0);
  const hospitalSnapshot = deserializeGame(serializeGame(state));
  assert.equal(hospitalSnapshot?.stage, "chapter-one-end");
  assert.equal(hospitalSnapshot?.scene, "hospital");
  assert.equal(hospitalSnapshot?.screen, "chapter-end");
  assert.equal(hospitalSnapshot?.intrusionSeen, true);
  assert.match(STORY["hospital-next-day"].map((line) => line.text).join(" "), /на следующий день.*просыпается/i);
  assert.equal(state.dialogue, null);
  assert.equal(event(state, { type: "continue" }), state);
});

test("Cinematic scenes lock movement, combat, and choices and preserve scene progress", () => {
  for (const stage of ["night-entry", "family-crisis", "kim-fight", "sirens", "hospital-wake", "hospital-doctor", "hospital-denial", "hospital-recollapse", "hospital-next-day", "chapter-one-end"] as const) {
    const scene = ["hospital-wake", "hospital-doctor", "hospital-denial", "hospital-recollapse", "hospital-next-day", "chapter-one-end"].includes(stage) ? "hospital" : "night";
    const state = {
      ...createNewGame(),
      screen: "cinematic" as const,
      stage,
      scene,
      dialogue: null,
      dialogueQueue: [],
      intrusionSeen: true,
    };
    assert.equal(event(state, { type: "move", direction: 1, elapsedMs: 1000 }).x, state.x);
    assert.equal(event(state, { type: "combat", move: "jab" }), state);
    assert.equal(event(state, { type: "select-choice", id: "school-speak" }), state);
    assert.equal(deserializeGame(serializeGame(state))?.stage, stage);
  }
});

test("Pause freezes cutscene progression; viewed scenes can be skipped on replay only", () => {
  let state = createNewGame();
  assert.equal(event(state, { type: "skip-scene" }), state);
  state = event(state, { type: "toggle-pause" });
  assert.equal(state.paused, true);
  assert.equal(event(state, { type: "advance" }), state);
  state = event(state, { type: "toggle-pause" });
  state = event(state, { type: "advance" });
  while (state.stage === "family") state = advanceStory(state);
  assert.ok(state.seenStages.includes("family"));
  state = createNewGame(state.seenStages);
  const skipped = event(state, { type: "skip-scene" });
  assert.equal(skipped.stage, "school-arrival");
  const restored = deserializeGame(serializeGame({ ...skipped, paused: true }));
  assert.deepEqual(restored?.seenStages, skipped.seenStages);
  assert.equal(restored?.paused, true);
});

test("Routine actions update energy, fatigue, mood, and time", () => {
  let state = createNewGame();
  state = { ...state, screen: "playing", dialogue: null, dialogueQueue: [] };
  const before = { ...state };
  state = event(state, { type: "routine", action: "play" });
  assert.equal(state.mood, Math.min(100, before.mood + 12));
  assert.equal(state.energy, before.energy - 4);
  assert.equal(state.timeOfDay, before.timeOfDay + 25);
  state = { ...state, dialogue: null };
  state = event(state, { type: "routine", action: "eat" });
  assert.ok(state.energy > before.energy);
});

test("Household help funds a real, single-use purchase and food restores condition", () => {
  let state = createNewGame();
  state = { ...state, screen: "playing", dialogue: null, hunger: 70, energy: 40 };
  const unchanged = event(state, { type: "buy", item: "sandwich" });
  assert.equal(unchanged.money, 0);

  state = event(state, { type: "routine", action: "chores" });
  assert.equal(state.money, 20);
  assert.equal(state.choresDone, true);
  assert.ok(state.energy < 40);
  assert.equal(event(state, { type: "routine", action: "chores" }).money, 20);

  state = event(state, { type: "buy", item: "sandwich" });
  assert.equal(state.money, 2);
  assert.equal(state.inventory.sandwich, 1);
  const beforeEat = { hunger: state.hunger, energy: state.energy };
  state = event(state, { type: "use-item", item: "sandwich" });
  assert.equal(state.inventory.sandwich, 0);
  assert.ok(state.hunger < beforeEat.hunger);
  assert.ok(state.energy > beforeEat.energy);
});

test("A previous browser save migrates to the new daily-simulation schema without losing progress", () => {
  const oldState = JSON.parse(serializeGame(createNewGame())) as Record<string, unknown>;
  oldState.version = 1;
  delete oldState.zerafAgeStageId;
  delete oldState.hunger;
  delete oldState.health;
  delete oldState.inventory;
  delete oldState.experience;
  const values = new Map<string, string>([["price-of-life-save-v1", JSON.stringify(oldState)]]);
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
  const oldWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: storage } });
  try {
    const restored = loadGame();
    assert.equal(restored?.version, 7);
    assert.equal(restored?.zerafAgeStageId, "age-9");
    assert.equal(restored?.stage, "family");
    assert.equal(restored?.hunger, 18);
    assert.ok(values.has("price-of-life-save-v7"));
  } finally {
    Object.defineProperty(globalThis, "window", { configurable: true, value: oldWindow });
  }
});

test("A version-five save keeps its prior dinner choice when upgraded to the branching dialogue schema", () => {
  const oldState = JSON.parse(serializeGame(createNewGame())) as Record<string, unknown>;
  oldState.version = 5;
  oldState.scene = "home";
  oldState.stage = "dinner";
  oldState.choice = "ask-boxing";
  oldState.dialogue = null;
  oldState.dialogueQueue = [];
  delete oldState.dialogueChoices;
  delete oldState.selectedChoiceIndex;
  delete oldState.storyFlags;
  const restored = deserializeGame(JSON.stringify(oldState));
  assert.equal(restored?.version, 7);
  assert.equal(restored?.choice, "dinner-ask-boxing");
  assert.equal(restored?.storyFlags.askedAboutBoxing, true);
  assert.deepEqual(restored?.dialogueChoices, []);
});

test("A save from the former intrusion stop resumes in the newly approved first-chapter sequence", () => {
  const oldState = {
    ...createNewGame(),
    version: 3,
    scene: "night",
    screen: "night-end",
    stage: "prologue-end",
    intrusionSeen: true,
    dialogue: null,
    dialogueQueue: [],
  };
  const restored = deserializeGame(JSON.stringify(oldState));
  assert.equal(restored?.version, 7);
  assert.equal(restored?.screen, "cinematic");
  assert.equal(restored?.scene, "night");
  assert.equal(restored?.stage, "ronda-crisis");
  assert.equal(restored?.dialogue?.text, STORY["ronda-crisis"][0].text);
});

test("Legacy explicit parent-outcome save migrates to an ambiguous family-crisis scene", () => {
  const legacy = {
    ...createNewGame(),
    version: 4,
    screen: "playing",
    scene: "night",
    stage: "michelle-death",
    dialogue: { speaker: "Рассказчик", text: "Мишель погибает.", portrait: "narrator" },
    dialogueQueue: [],
  };
  const restored = deserializeGame(JSON.stringify(legacy));
  assert.equal(restored?.version, 7);
  assert.equal(restored?.screen, "cinematic");
  assert.equal(restored?.stage, "family-crisis");
  assert.doesNotMatch(restored?.dialogue?.text ?? "", /погиб|умер/i);
  assert.equal(restored?.choice, null);
});

test("Audio preferences persist locally and never require an external resource", () => {
  const oldWindow = globalThis.window;
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: storage } });
  try {
    const saved = updateAudioSettings({ musicVolume: 0.7, effectsVolume: 0.35, muted: true });
    assert.deepEqual(saved, { musicVolume: 0.7, effectsVolume: 0.35, muted: true });
    assert.deepEqual(readAudioSettings(), saved);
    assert.equal(values.size, 1);
  } finally {
    Object.defineProperty(globalThis, "window", { configurable: true, value: oldWindow });
  }
});

test("Sound controls render distinct music, effect, and mute options", () => {
  const markup = renderToStaticMarkup(createElement(AudioControls));
  assert.match(markup, /Громкость музыки/);
  assert.match(markup, /Громкость эффектов/);
  assert.match(markup, /Без звука/);
  assert.match(markup, /первого действия/);
});

test("Movement stays within the room and saved state rejects old-game records", () => {
  let state = createNewGame();
  state = { ...state, screen: "playing", dialogue: null, dialogueQueue: [] };
  for (let index = 0; index < 100; index++) state = event(state, { type: "move", direction: -1, elapsedMs: 60_000 });
  assert.equal(state.x, 26);
  for (let index = 0; index < 100; index++) state = event(state, { type: "move", direction: 1, elapsedMs: 60_000 });
  assert.equal(state.x, 342);
  const hydrated = deserializeGame(serializeGame(state));
  assert.equal(hydrated?.x, 342);
  const versionOne = JSON.parse(serializeGame(createNewGame())) as Record<string, unknown>;
  versionOne.version = 1;
  delete versionOne.zerafAgeStageId;
  delete versionOne.hunger;
  delete versionOne.health;
  delete versionOne.inventory;
  delete versionOne.experience;
  const migrated = deserializeGame(JSON.stringify(versionOne));
  assert.equal(migrated?.version, 7);
  assert.equal(migrated?.zerafAgeStageId, "age-9");
  assert.equal(migrated?.hunger, 18);
  const versionTwo = JSON.parse(serializeGame(createNewGame())) as Record<string, unknown>;
  versionTwo.version = 2;
  delete versionTwo.zerafAgeStageId;
  assert.equal(deserializeGame(JSON.stringify(versionTwo))?.zerafAgeStageId, "age-9");
  assert.equal(deserializeGame(JSON.stringify({ version: 2, bestRoom: "forest", deadEnemies: [] })), null);
});

test("Room pathfinding stays within the floor and routes around solid furniture", () => {
  const path = findRoomPath("living-room", { x: 160, y: 330 }, { x: 175, y: 238 });
  assert.ok(path);
  assert.ok(path.length > 0);
  assert.ok(path.every((point) => isRoomPositionWalkable("living-room", point)));
  assert.ok(path.some((point) => point.y > 280), "route should go around the sofa rather than through it");
  assert.equal(ROOM_LAYOUTS["living-room"].portals.some((portal) => portal.to === "kitchen"), true);
});

test("Room map renders accessible touch targets and no virtual joystick", () => {
  const markup = renderToStaticMarkup(createElement(RoomNavigationScene, {
    state: getToRoomNavigation(),
    onEvent: () => undefined,
  }));
  assert.match(markup, /data-testid="room-navigation-map"/);
  assert.match(markup, /data-testid="button-room-talk-kim"/);
  assert.match(markup, /data-testid="button-room-portal-kitchen"/);
  assert.match(markup, /Нажми на пол, предмет или дверь/);
  assert.doesNotMatch(markup, /button-move-left|button-move-right/);
  assert.match(markup, /data-testid="gpu-atmosphere"/);
});

test("The GPU atmosphere layer is decorative and does not intercept scene input", () => {
  const markup = renderToStaticMarkup(createElement(SceneEffects, { mood: "night", density: "cinematic" }));
  assert.match(markup, /<canvas class="pol-gpu-particles" aria-hidden="true"/);
  assert.match(markup, /data-testid="gpu-atmosphere"/);
});

test("Touch navigation walks to an object before interacting and ignores duplicate taps", () => {
  let state = getToRoomNavigation();
  state = event(state, { type: "room-tap", x: 320, y: 326, target: "kim" });
  assert.equal(state.pendingInteraction, "kim");
  assert.ok(state.roomPath.length > 0);
  const duplicate = event(state, { type: "room-tap", x: 320, y: 326, target: "kim" });
  assert.equal(duplicate, state);
  let guard = 0;
  while (state.roomPath.length > 0 && guard < 100) {
    state = event(state, { type: "room-step", elapsedMs: 100 });
    assert.ok(isRoomPositionWalkable(state.roomId, state.roomPosition));
    guard++;
  }
  assert.ok(guard < 100, "movement should finish without hanging");
  assert.ok(state.familyTalked.includes("kim"));
  assert.equal(state.dialogue?.portrait, "kim");
});

test("A room transition occurs only after walking to its connected doorway", () => {
  let state = getToRoomNavigation();
  state = event(state, { type: "room-tap", x: 680, y: 260, destinationRoom: "kitchen" });
  assert.equal(state.roomId, "living-room");
  assert.equal(state.pendingRoom, "kitchen");
  let guard = 0;
  while (state.roomPath.length > 0 && guard < 160) {
    state = event(state, { type: "room-step", elapsedMs: 100 });
    assert.ok(isRoomPositionWalkable(state.roomId, state.roomPosition));
    guard++;
  }
  assert.ok(guard < 160, "the door path should complete");
  assert.equal(state.roomId, "kitchen");
  assert.deepEqual(state.roomPosition, ROOM_LAYOUTS["living-room"].portals.find((portal) => portal.to === "kitchen")?.arrival);
  assert.equal(state.navigationEnabled, true);
});

test("Navigation is gated outside playable mode and v6 saves do not unlock it", () => {
  const opening = createNewGame();
  assert.equal(opening.navigationEnabled, false);
  assert.equal(event(opening, { type: "room-tap", x: 500, y: 350 }), opening);
  const oldSave = JSON.parse(serializeGame(getToRoomNavigation())) as Record<string, unknown>;
  oldSave.version = 6;
  delete oldSave.navigationEnabled;
  const restored = deserializeGame(JSON.stringify(oldSave));
  assert.equal(restored?.navigationEnabled, false);
  assert.equal(restored?.screen, "cinematic");
  const savedNavigation = deserializeGame(serializeGame(getToRoomNavigation()));
  assert.equal(savedNavigation?.navigationEnabled, true);
  assert.equal(savedNavigation?.screen, "playing");
});

test("Room navigation pause stops movement and survives a save round trip", () => {
  let state = getToRoomNavigation();
  state = event(state, { type: "room-tap", x: 680, y: 260, destinationRoom: "kitchen" });
  state = event(state, { type: "toggle-pause" });
  const pausedPosition = state.roomPosition;
  const pausedState = event(state, { type: "room-step", elapsedMs: 100 });
  assert.deepEqual(pausedState.roomPosition, pausedPosition);
  assert.equal(event(state, { type: "room-tap", x: 400, y: 360 }), state);
  const restored = deserializeGame(serializeGame(state));
  assert.equal(restored?.paused, true);
  assert.equal(restored?.pendingRoom, "kitchen");
  state = event(state, { type: "toggle-pause" });
  assert.equal(state.paused, false);
  assert.ok(state.roomPath.length > 0);
});
