import assert from "node:assert/strict";
import test from "node:test";
import { canAutoAdvanceCinematic, cinematicLineDelay } from "../src/game/priceOfLife/cinematicPlayback";
import { createNewGame } from "../src/game/priceOfLife/engine";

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


test("cinematic preferences persist and recover safely from invalid storage", async () => {
  const { loadCinematicPreferences, saveCinematicPreferences, CINEMATIC_PREFERENCES_KEY } =
    await import("../src/game/priceOfLife/cinematicPlayback");
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };

  assert.deepEqual(loadCinematicPreferences(storage), { autoPlay: true, textSpeed: 1 });
  assert.equal(saveCinematicPreferences({ autoPlay: false, textSpeed: 1.25 }, storage), true);
  assert.deepEqual(loadCinematicPreferences(storage), { autoPlay: false, textSpeed: 1.25 });

  values.set(CINEMATIC_PREFERENCES_KEY, "{broken");
  assert.deepEqual(loadCinematicPreferences(storage), { autoPlay: true, textSpeed: 1 });
  values.set(CINEMATIC_PREFERENCES_KEY, JSON.stringify({ autoPlay: "yes", textSpeed: 9 }));
  assert.deepEqual(loadCinematicPreferences(storage), { autoPlay: true, textSpeed: 1 });
  assert.equal(saveCinematicPreferences({ autoPlay: true, textSpeed: 9 as 1 }, storage), true);
  assert.deepEqual(loadCinematicPreferences(storage), { autoPlay: true, textSpeed: 1 });
});

test("cinematic preferences tolerate storage failures", async () => {
  const { loadCinematicPreferences, saveCinematicPreferences } =
    await import("../src/game/priceOfLife/cinematicPlayback");
  const brokenStorage = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("blocked"); },
  };
  assert.deepEqual(loadCinematicPreferences(brokenStorage), { autoPlay: true, textSpeed: 1 });
  assert.equal(saveCinematicPreferences({ autoPlay: false, textSpeed: 0.75 }, brokenStorage), false);
});
