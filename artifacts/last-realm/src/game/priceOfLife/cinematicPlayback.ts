import type { GameState } from "./types";

export const CINEMATIC_TEXT_SPEEDS = [0.75, 1, 1.25] as const;
export type CinematicTextSpeed = typeof CINEMATIC_TEXT_SPEEDS[number];

export type CinematicCameraFrame = Readonly<{
  x: number;
  y: number;
  width: number;
  height: number;
}>;

type CinematicBeat =
  | "family-settle"
  | "school-approach"
  | "school-defeat"
  | "dinner-talk"
  | "pushup-effort"
  | "parents-talk"
  | "ronda-tv"
  | "night-entry"
  | "ronda-crisis"
  | "kim-resists"
  | "kim-wounded"
  | "family-crisis"
  | "sirens-retreat"
  | "zeraf-collapse"
  | "hospital-wake"
  | "doctor-explains"
  | "hospital-denial"
  | "hospital-recollapse"
  | "hospital-next-day"
  | "chapter-one-end";

type CinematicTimelineEntry = Readonly<{
  camera: CinematicCameraFrame;
  cameraDurationMs: number;
  beat: CinematicBeat;
}>;

export const CINEMATIC_STAGE_ORDER = [
  "family",
  "school-arrival",
  "school-fight",
  "dinner",
  "pushup",
  "parent-conversation",
  "ronda-tv",
  "night-entry",
  "ronda-crisis",
  "kim-fight",
  "kim-wounded",
  "family-crisis",
  "sirens",
  "zeraf-collapse",
  "hospital-wake",
  "hospital-doctor",
  "hospital-denial",
  "hospital-recollapse",
  "hospital-next-day",
  "chapter-one-end",
] as const;

export type CinematicStage = typeof CINEMATIC_STAGE_ORDER[number];

export const CINEMATIC_TIMELINE: Record<CinematicStage, CinematicTimelineEntry> = {
  family: { camera: { x: 55, y: 0, width: 610, height: 300 }, cameraDurationMs: 620, beat: "family-settle" },
  "school-arrival": { camera: { x: 160, y: 0, width: 400, height: 280 }, cameraDurationMs: 560, beat: "school-approach" },
  "school-fight": { camera: { x: 174, y: 8, width: 376, height: 264 }, cameraDurationMs: 520, beat: "school-defeat" },
  dinner: { camera: { x: 95, y: 10, width: 540, height: 280 }, cameraDurationMs: 650, beat: "dinner-talk" },
  pushup: { camera: { x: 145, y: 20, width: 430, height: 255 }, cameraDurationMs: 580, beat: "pushup-effort" },
  "parent-conversation": { camera: { x: 190, y: 0, width: 400, height: 270 }, cameraDurationMs: 640, beat: "parents-talk" },
  "ronda-tv": { camera: { x: 145, y: 5, width: 480, height: 270 }, cameraDurationMs: 650, beat: "ronda-tv" },
  "night-entry": { camera: { x: 95, y: -2, width: 580, height: 330 }, cameraDurationMs: 700, beat: "night-entry" },
  "ronda-crisis": { camera: { x: 95, y: -10, width: 520, height: 300 }, cameraDurationMs: 600, beat: "ronda-crisis" },
  "kim-fight": { camera: { x: 150, y: -8, width: 470, height: 315 }, cameraDurationMs: 560, beat: "kim-resists" },
  "kim-wounded": { camera: { x: 175, y: 3, width: 390, height: 275 }, cameraDurationMs: 620, beat: "kim-wounded" },
  "family-crisis": { camera: { x: 145, y: -20, width: 455, height: 300 }, cameraDurationMs: 680, beat: "family-crisis" },
  sirens: { camera: { x: 105, y: -4, width: 570, height: 330 }, cameraDurationMs: 620, beat: "sirens-retreat" },
  "zeraf-collapse": { camera: { x: 180, y: 0, width: 360, height: 270 }, cameraDurationMs: 720, beat: "zeraf-collapse" },
  "hospital-wake": { camera: { x: 185, y: 0, width: 360, height: 270 }, cameraDurationMs: 660, beat: "hospital-wake" },
  "hospital-doctor": { camera: { x: 145, y: 0, width: 500, height: 300 }, cameraDurationMs: 640, beat: "doctor-explains" },
  "hospital-denial": { camera: { x: 195, y: 0, width: 340, height: 270 }, cameraDurationMs: 600, beat: "hospital-denial" },
  "hospital-recollapse": { camera: { x: 205, y: 4, width: 320, height: 258 }, cameraDurationMs: 640, beat: "hospital-recollapse" },
  "hospital-next-day": { camera: { x: 160, y: 0, width: 420, height: 280 }, cameraDurationMs: 700, beat: "hospital-next-day" },
  "chapter-one-end": { camera: { x: 120, y: 0, width: 480, height: 300 }, cameraDurationMs: 720, beat: "chapter-one-end" },
};

const LEGACY_STAGE_TIMELINE: Partial<Record<GameState["stage"], CinematicStage>> = {
  "michelle-death": "family-crisis",
  "prologue-end": "chapter-one-end",
};

export function cinematicTimelineForStage(stage: GameState["stage"]): CinematicTimelineEntry {
  return CINEMATIC_TIMELINE[stage as CinematicStage]
    ?? CINEMATIC_TIMELINE[LEGACY_STAGE_TIMELINE[stage] ?? "chapter-one-end"];
}

export function interpolateCameraFrame(
  from: CinematicCameraFrame,
  to: CinematicCameraFrame,
  progress: number,
): CinematicCameraFrame {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const eased = clamped * clamped * (3 - 2 * clamped);
  const mix = (start: number, end: number) => start + (end - start) * eased;
  return {
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    width: mix(from.width, to.width),
    height: mix(from.height, to.height),
  };
}

export function formatCameraFrame(frame: CinematicCameraFrame): string {
  const value = (number: number) => Number.isFinite(number) ? Number(number.toFixed(3)) : 0;
  return `${value(frame.x)} ${value(frame.y)} ${value(frame.width)} ${value(frame.height)}`;
}

export const CINEMATIC_SETTINGS_STORAGE_KEY = "price-of-life-cinematic-settings-v1";
export const DEFAULT_CINEMATIC_SETTINGS = Object.freeze({
  autoPlay: true,
  textSpeed: 1,
} as const);

export type CinematicPlaybackSettings = {
  autoPlay: boolean;
  textSpeed: CinematicTextSpeed;
};

function normalizeCinematicSettings(value: unknown): CinematicPlaybackSettings {
  if (!value || typeof value !== "object") return { ...DEFAULT_CINEMATIC_SETTINGS };
  const candidate = value as Record<string, unknown>;
  const autoValue = candidate.autoPlay ?? candidate.auto;
  const speedValue = candidate.textSpeed ?? candidate.speed;
  const speed = typeof speedValue === "string" || typeof speedValue === "number"
    ? Number(speedValue)
    : Number.NaN;

  return {
    autoPlay: typeof autoValue === "boolean" ? autoValue : DEFAULT_CINEMATIC_SETTINGS.autoPlay,
    textSpeed: (CINEMATIC_TEXT_SPEEDS as readonly number[]).includes(speed)
      ? speed as CinematicTextSpeed
      : DEFAULT_CINEMATIC_SETTINGS.textSpeed,
  };
}

export function readCinematicSettings(): CinematicPlaybackSettings {
  if (typeof window === "undefined") return { ...DEFAULT_CINEMATIC_SETTINGS };
  try {
    const serialized = window.localStorage.getItem(CINEMATIC_SETTINGS_STORAGE_KEY);
    if (!serialized) return { ...DEFAULT_CINEMATIC_SETTINGS };
    return normalizeCinematicSettings(JSON.parse(serialized) as unknown);
  } catch {
    return { ...DEFAULT_CINEMATIC_SETTINGS };
  }
}

export function updateCinematicSettings(
  patch: Partial<CinematicPlaybackSettings>,
): CinematicPlaybackSettings {
  const settings = normalizeCinematicSettings({ ...readCinematicSettings(), ...patch });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        CINEMATIC_SETTINGS_STORAGE_KEY,
        JSON.stringify({ version: 1, ...settings }),
      );
    } catch {
      // Playback remains usable if browser storage is unavailable or full.
    }
  }
  return settings;
}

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
