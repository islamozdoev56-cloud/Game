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
