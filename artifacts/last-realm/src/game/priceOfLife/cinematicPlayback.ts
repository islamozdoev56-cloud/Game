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


export interface CinematicPreferences {
  autoPlay: boolean;
  textSpeed: (typeof CINEMATIC_TEXT_SPEEDS)[number];
}

export const DEFAULT_CINEMATIC_PREFERENCES: CinematicPreferences = {
  autoPlay: true,
  textSpeed: 1,
};

export const CINEMATIC_PREFERENCES_KEY = "price-of-life-cinematic-preferences-v1";

export function loadCinematicPreferences(
  storage?: Pick<Storage, "getItem">,
): CinematicPreferences {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const raw = target?.getItem(CINEMATIC_PREFERENCES_KEY);
    if (!raw) return { ...DEFAULT_CINEMATIC_PREFERENCES };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...DEFAULT_CINEMATIC_PREFERENCES };
    const value = parsed as Record<string, unknown>;
    return {
      autoPlay: typeof value.autoPlay === "boolean" ? value.autoPlay : DEFAULT_CINEMATIC_PREFERENCES.autoPlay,
      textSpeed: CINEMATIC_TEXT_SPEEDS.includes(value.textSpeed as (typeof CINEMATIC_TEXT_SPEEDS)[number])
        ? value.textSpeed as CinematicPreferences["textSpeed"]
        : DEFAULT_CINEMATIC_PREFERENCES.textSpeed,
    };
  } catch {
    return { ...DEFAULT_CINEMATIC_PREFERENCES };
  }
}

export function saveCinematicPreferences(
  preferences: CinematicPreferences,
  storage?: Pick<Storage, "setItem">,
): boolean {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!target) return false;
    const safePreferences: CinematicPreferences = {
      autoPlay: preferences.autoPlay,
      textSpeed: CINEMATIC_TEXT_SPEEDS.includes(preferences.textSpeed)
        ? preferences.textSpeed
        : DEFAULT_CINEMATIC_PREFERENCES.textSpeed,
    };
    target.setItem(CINEMATIC_PREFERENCES_KEY, JSON.stringify(safePreferences));
    return true;
  } catch {
    return false;
  }
}
