export interface AudioSettings {
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
}

export type AudioCue = "ui" | "step" | "effort" | "impact" | "block" | "food" | "grief" | "night" | "hospital";

const SETTINGS_KEY = "price-of-life-audio-v1";
const DEFAULT_SETTINGS: AudioSettings = { musicVolume: 0.28, effectsVolume: 0.62, muted: false };
const clamp = (value: number) => Math.max(0, Math.min(1, value));
let settings = { ...DEFAULT_SETTINGS };
let context: AudioContext | null = null;
let musicGain: GainNode | null = null;
let musicOscillators: OscillatorNode[] = [];
let musicTimer: number | null = null;
let chordIndex = 0;
let melodyStep = 0;
let lastStepAt = 0;
const MUSIC_ROOTS = [110, 130.81, 98, 146.83];

function tickMusic(): void {
  if (!context || !musicGain) return;
  if (melodyStep % 6 === 0) chordIndex = (chordIndex + 1) % MUSIC_ROOTS.length;
  const root = MUSIC_ROOTS[chordIndex] ?? MUSIC_ROOTS[0]!;
  const when = context.currentTime;
  musicOscillators[0]?.frequency.setTargetAtTime(root, when, 0.8);
  musicOscillators[1]?.frequency.setTargetAtTime(root * 1.5, when, 0.8);
  musicOscillators[2]?.frequency.setTargetAtTime(root * 2, when, 0.8);
  if (!settings.muted && settings.musicVolume > 0) {
    const intervals = [0, 3, 7, 10, 7, 5, 3, 2];
    const interval = intervals[melodyStep % intervals.length] ?? 0;
    const note = context.createOscillator();
    const envelope = context.createGain();
    const duration = melodyStep % 4 === 2 ? 0.62 : 0.38;
    note.type = "triangle";
    note.frequency.value = root * 2 * Math.pow(2, interval / 12);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(0.095, when + 0.035);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    note.connect(envelope);
    envelope.connect(musicGain);
    note.start(when);
    note.stop(when + duration + 0.02);
  }
  melodyStep++;
}

function startMusicSequencer(): void {
  if (musicTimer !== null || typeof window === "undefined") return;
  musicTimer = window.setInterval(tickMusic, 760);
}

export function readAudioSettings(): AudioSettings {
  if (typeof window === "undefined") return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AudioSettings>;
      settings = {
        musicVolume: typeof saved.musicVolume === "number" ? clamp(saved.musicVolume) : DEFAULT_SETTINGS.musicVolume,
        effectsVolume: typeof saved.effectsVolume === "number" ? clamp(saved.effectsVolume) : DEFAULT_SETTINGS.effectsVolume,
        muted: Boolean(saved.muted),
      };
    }
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }
  return { ...settings };
}

export function updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
  settings = {
    musicVolume: clamp(patch.musicVolume ?? settings.musicVolume),
    effectsVolume: clamp(patch.effectsVolume ?? settings.effectsVolume),
    muted: patch.muted ?? settings.muted,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Audio preferences still apply for the current session if storage is unavailable.
    }
  }
  applyMusicVolume();
  return { ...settings };
}

function applyMusicVolume() {
  if (!context || !musicGain) return;
  musicGain.gain.setTargetAtTime(settings.muted ? 0 : settings.musicVolume * 0.22, context.currentTime, 0.18);
}

function startMusic() {
  if (!context || musicGain) return;
  const ctx = context;
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 820;
  master.gain.value = 0;
  filter.connect(master);
  master.connect(ctx.destination);
  musicGain = master;

  const pad = ctx.createOscillator();
  pad.type = "triangle";
  pad.frequency.value = MUSIC_ROOTS[0]!;
  pad.connect(filter);
  pad.start();
  const fifth = ctx.createOscillator();
  fifth.type = "sine";
  fifth.frequency.value = MUSIC_ROOTS[0]! * 1.5;
  const fifthGain = ctx.createGain();
  fifthGain.gain.value = 0.32;
  fifth.connect(fifthGain);
  fifthGain.connect(filter);
  fifth.start();
  const upper = ctx.createOscillator();
  upper.type = "sine";
  upper.frequency.value = MUSIC_ROOTS[0]! * 2;
  const upperGain = ctx.createGain();
  upperGain.gain.value = 0.09;
  upper.connect(upperGain);
  upperGain.connect(filter);
  upper.start();
  musicOscillators = [pad, fifth, upper];
  applyMusicVolume();

  startMusicSequencer();
}

export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  try {
    if (!context) {
      const browserWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
      const AudioContextConstructor = window.AudioContext ?? browserWindow.webkitAudioContext;
      if (!AudioContextConstructor) return;
      context = new AudioContextConstructor();
      startMusic();
    }
    if (context.state === "suspended") void context.resume().catch(() => undefined);
  } catch {
    // Unsupported audio devices do not block gameplay.
  }
}

export function setAudioPaused(paused: boolean): void {
  if (!context) return;
  if (paused) {
    if (musicTimer !== null && typeof window !== "undefined") window.clearInterval(musicTimer);
    musicTimer = null;
    if (context.state === "running") void context.suspend().catch(() => undefined);
  } else {
    if (context.state === "suspended") void context.resume().catch(() => undefined);
    startMusicSequencer();
  }
}

export function playAudioCue(cue: AudioCue): void {
  if (!context || settings.muted || settings.effectsVolume <= 0) return;
  const now = context.currentTime;
  if (cue === "step" && now - lastStepAt < 0.2) return;
  if (cue === "step") lastStepAt = now;
  const presets: Record<AudioCue, { from: number; to: number; duration: number; wave: OscillatorType; volume: number }> = {
    ui: { from: 540, to: 410, duration: 0.09, wave: "triangle", volume: 0.1 },
    step: { from: 110, to: 74, duration: 0.055, wave: "sine", volume: 0.12 },
    effort: { from: 160, to: 92, duration: 0.24, wave: "triangle", volume: 0.2 },
    impact: { from: 220, to: 75, duration: 0.17, wave: "square", volume: 0.15 },
    block: { from: 145, to: 68, duration: 0.13, wave: "triangle", volume: 0.11 },
    food: { from: 310, to: 470, duration: 0.12, wave: "sine", volume: 0.08 },
    grief: { from: 185, to: 82, duration: 0.88, wave: "sine", volume: 0.1 },
    night: { from: 310, to: 130, duration: 0.55, wave: "sine", volume: 0.15 },
    hospital: { from: 460, to: 260, duration: 0.72, wave: "sine", volume: 0.12 },
  };
  const preset = presets[cue];
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = preset.wave;
  oscillator.frequency.setValueAtTime(preset.from, now);
  oscillator.frequency.exponentialRampToValueAtTime(preset.to, now + preset.duration);
  const volume = settings.effectsVolume * preset.volume;
  gain.gain.setValueAtTime(Math.max(volume, 0.0001), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + preset.duration + 0.015);
}

export function stopAudioForTests(): void {
  if (musicTimer !== null && typeof window !== "undefined") window.clearInterval(musicTimer);
  musicTimer = null;
  musicOscillators.forEach((oscillator) => {
    try { oscillator.stop(); } catch { /* already stopped */ }
  });
  musicOscillators = [];
  melodyStep = 0;
  chordIndex = 0;
  musicGain = null;
  const oldContext = context;
  context = null;
  if (oldContext) void oldContext.close();
}
