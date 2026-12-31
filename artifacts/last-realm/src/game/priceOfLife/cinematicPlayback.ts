import type { GameState } from "./types";

export const CINEMATIC_TEXT_SPEEDS = [0.75, 1, 1.25] as const;

export function canAutoAdvanceCinematic(
  state: Pick<GameState, "screen" | "paused" | "dialogue" | "dialogueChoices">,
): boolean {
  return state.screen === "cinematic"
    && !state.paused
    && state.dialogue !== null
    && state.dialogueChoices.length === 0;
}

export function cinematicLineDelay(
  text: string,
  speed: number,
  stage: GameState["stage"],
): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const punctuation = (text.match(/[,;:—]/g)?.length ?? 0) * 120
    + (text.match(/[.!?…](?:\s|$)/g)?.length ?? 0) * 300;
  const emotionalStages: GameState["stage"][] = [
    "ronda-crisis",
    "kim-wounded",
    "family-crisis",
    "sirens",
    "zeraf-collapse",
    "hospital-denial",
    "hospital-recollapse",
    "chapter-one-end",
  ];
  const emotionalPause = emotionalStages.includes(stage) ? 1050 : 0;
  const safeSpeed = Math.min(1.25, Math.max(0.75, speed));
  const readingTime = words * 360 + punctuation + emotionalPause;

  return Math.min(16000, Math.max(2600, Math.round(readingTime / safeSpeed)));
}
