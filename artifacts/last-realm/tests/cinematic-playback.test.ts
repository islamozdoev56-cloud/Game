import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  canAutoAdvanceCinematic,
  CINEMATIC_SETTINGS_STORAGE_KEY,
  CINEMATIC_STAGE_ORDER,
  CINEMATIC_TIMELINE,
  cinematicLineDelay,
  cinematicTimelineForStage,
  DEFAULT_CINEMATIC_SETTINGS,
  formatCameraFrame,
  interpolateCameraFrame,
  readCinematicSettings,
  updateCinematicSettings,
} from "../src/game/priceOfLife/cinematicPlayback";
import { createNewGame } from "../src/game/priceOfLife/engine";

function withStorage<T>(initial: Record<string, string>, callback: (values: Map<string, string>) => T): T {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: storage },
  });
  try {
    return callback(values);
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
}

test("automatic playback waits for text, pauses on choices, and respects pause", () => {
  const opening = createNewGame();
  assert.equal(canAutoAdvanceCinematic(opening), true);
  assert.equal(canAutoAdvanceCinematic({ ...opening, paused: true }), false);
  assert.equal(canAutoAdvanceCinematic({ ...opening, dialogue: null, dialogueChoices: [{ id: "school-speak", label: "Сказать" }] }), false);
  assert.equal(canAutoAdvanceCinematic({ ...opening, screen: "chapter-end" }), false);
});

test("automatic reading time grows with text and gives emotional beats extra space", () => {
  const shortLine = cinematicLineDelay("Да.", 1, "family");
  const longerLine = cinematicLineDelay("Зераф медленно оглядывает пустую комнату и пытается понять, что делать дальше.", 1, "family");
  const emotionalLine = cinematicLineDelay("Он снова теряет сознание.", 1, "hospital-recollapse");
  const fastLine = cinematicLineDelay("Он снова теряет сознание.", 1.25, "hospital-recollapse");

  assert.ok(shortLine >= 2600);
  assert.ok(longerLine > shortLine);
  assert.ok(emotionalLine > cinematicLineDelay("Он снова теряет сознание.", 1, "family"));
  assert.ok(fastLine < emotionalLine);
  assert.equal(cinematicLineDelay("длинный текст ".repeat(100), 1, "family"), 16000);
});

test("the camera timeline covers every approved first-chapter stage and blends shots smoothly", () => {
  assert.deepEqual(CINEMATIC_STAGE_ORDER, [
    "family", "school-arrival", "school-fight", "dinner", "pushup",
    "parent-conversation", "ronda-tv", "night-entry", "ronda-crisis",
    "kim-fight", "kim-wounded", "family-crisis", "sirens", "zeraf-collapse",
    "hospital-wake", "hospital-doctor", "hospital-denial", "hospital-recollapse",
    "hospital-next-day", "chapter-one-end",
  ]);
  assert.deepEqual(Object.keys(CINEMATIC_TIMELINE), [...CINEMATIC_STAGE_ORDER]);

  for (const stage of CINEMATIC_STAGE_ORDER) {
    const timeline = cinematicTimelineForStage(stage);
    assert.ok(timeline.cameraDurationMs >= 300 && timeline.cameraDurationMs <= 1000);
    assert.ok([timeline.camera.x, timeline.camera.y, timeline.camera.width, timeline.camera.height].every(Number.isFinite));
    assert.ok(timeline.camera.width > 0 && timeline.camera.height > 0);
  }

  const from = cinematicTimelineForStage("school-arrival").camera;
  const to = cinematicTimelineForStage("school-fight").camera;
  assert.deepEqual(interpolateCameraFrame(from, to, 0), from);
  assert.deepEqual(interpolateCameraFrame(from, to, 1), to);
  const midpoint = interpolateCameraFrame(from, to, .5);
  assert.ok(midpoint.x > from.x && midpoint.x < to.x);
  assert.match(formatCameraFrame(midpoint), /^\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?$/);

  const motionCss = readFileSync(new URL("../src/game/priceOfLife/cinematic-motion.css", import.meta.url), "utf8");
  for (const stage of CINEMATIC_STAGE_ORDER) {
    assert.ok(motionCss.includes(`data-beat="${cinematicTimelineForStage(stage).beat}"`), `missing motion cue for ${stage}`);
  }
  assert.match(motionCss, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(motionCss, /animation:[^;\n]*\binfinite\b/);
});

test("cinematic auto and speed settings persist and old or corrupt values fall back safely", () => {
  withStorage({}, (values) => {
    assert.deepEqual(readCinematicSettings(), DEFAULT_CINEMATIC_SETTINGS);
    assert.deepEqual(updateCinematicSettings({ autoPlay: false, textSpeed: 1.25 }), {
      autoPlay: false,
      textSpeed: 1.25,
    });
    assert.deepEqual(readCinematicSettings(), { autoPlay: false, textSpeed: 1.25 });
    assert.deepEqual(JSON.parse(values.get(CINEMATIC_SETTINGS_STORAGE_KEY) ?? "null"), {
      version: 1,
      autoPlay: false,
      textSpeed: 1.25,
    });
  });

  withStorage({ [CINEMATIC_SETTINGS_STORAGE_KEY]: JSON.stringify({ auto: false, speed: "0.75" }) }, () => {
    assert.deepEqual(readCinematicSettings(), { autoPlay: false, textSpeed: 0.75 });
  });

  withStorage({ [CINEMATIC_SETTINGS_STORAGE_KEY]: "not-json" }, () => {
    assert.deepEqual(readCinematicSettings(), DEFAULT_CINEMATIC_SETTINGS);
  });

  withStorage({ [CINEMATIC_SETTINGS_STORAGE_KEY]: JSON.stringify({ autoPlay: "false", textSpeed: 3 }) }, () => {
    assert.deepEqual(readCinematicSettings(), DEFAULT_CINEMATIC_SETTINGS);
  });
});

test("legacy cinematic stage names reuse an existing first-chapter camera beat", () => {
  assert.equal(cinematicTimelineForStage("michelle-death").beat, "family-crisis");
  assert.equal(cinematicTimelineForStage("prologue-end").beat, "chapter-one-end");
});
