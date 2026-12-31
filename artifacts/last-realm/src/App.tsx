import { useCallback, useEffect, useRef, useState } from "react";
import GameView from "@/game/priceOfLife/GameView";
import { DIALOGUE_CHOICES, STORY } from "@/game/priceOfLife/content";
import { playAudioCue, setAudioPaused, unlockAudio, type AudioCue } from "@/game/priceOfLife/audio";
import { ROOM_LAYOUTS } from "@/game/priceOfLife/roomNavigation";
import { createNewGame, loadGame, reduceGame, saveGame } from "@/game/priceOfLife/engine";
import type { GameEvent, GameState, InteractionTarget } from "@/game/priceOfLife/types";

function nearbyTarget(state: GameState): InteractionTarget | undefined {
  if (state.scene !== "home") return undefined;
  const points: Array<{ id: InteractionTarget; x: number }> = [
    { id: "kim", x: 120 },
    { id: "michelle", x: 190 },
    { id: "ronda", x: 260 },
    { id: "console", x: 310 },
    { id: "table", x: 214 },
    { id: "bed", x: 45 },
    { id: "school-exit", x: 340 },
  ];
  const nearest = points.reduce((best, point) =>
    Math.abs(point.x - state.x) < Math.abs(best.x - state.x) ? point : best,
  );
  return Math.abs(nearest.x - state.x) < 40 ? nearest.id : undefined;
}

export default function App() {
  const [state, setState] = useState<GameState | null>(() => createDevelopmentPreview());
  const [hasSave, setHasSave] = useState(() => loadGame() !== null);
  const stateRef = useRef<GameState | null>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const dispatch = useCallback((event: GameEvent) => {
    const current = stateRef.current;
    if (event.type !== "room-step") unlockAudio();
    if (event.type === "reset") {
      if (hasSave && !window.confirm("Начать новую историю и заменить сохранённый прогресс?")) return;
      const next = createNewGame(current?.seenStages ?? loadGame()?.seenStages ?? []);
      playAudioCue("ui");
      const saved = saveGame(next);
      const visible = saved ? next : { ...next, actionMessage: "Прогресс пока не сохранён. Проверьте, разрешено ли этому браузеру хранить данные сайта." };
      stateRef.current = visible;
      setState(visible);
      setHasSave(saved);
      return;
    }
    if (event.type === "continue" && (!current || current.screen === "title")) {
      const saved = loadGame();
      const next = saved && saved.screen !== "title" ? saved : createNewGame(saved?.seenStages ?? []);
      playAudioCue("ui");
      const stored = saveGame(next);
      const visible = stored ? next : { ...next, actionMessage: "Прогресс пока не сохранён. Проверьте, разрешено ли этому браузеру хранить данные сайта." };
      stateRef.current = visible;
      setState(visible);
      setHasSave(stored);
      return;
    }
    if (!current) return;
    const next = reduceGame(current, event);
    if (next !== current) {
      const cue: AudioCue | null = event.type === "room-step" ? null
        : event.type === "toggle-pause" ? "ui"
          : event.type === "move" ? "step"
            : event.type === "combat" ? event.move === "guard" ? "block" : "impact"
              : event.type === "pushup" ? "effort"
                : (event.type === "routine" && event.action === "eat") || event.type === "buy" || event.type === "use-item" ? "food"
                  : "ui";
      if (cue) playAudioCue(cue);
      if (next.scene !== current.scene && next.scene === "night") playAudioCue("night");
      if (next.scene !== current.scene && next.scene === "hospital") playAudioCue("hospital");
      if (next.stage !== current.stage && ["family-crisis", "zeraf-collapse"].includes(next.stage)) playAudioCue("grief");
      if (event.type === "toggle-pause") setAudioPaused(next.paused);
    }
    const persistMovement = event.type !== "room-step" || next.roomPath.length === 0;
    const stored = persistMovement ? saveGame(next) : hasSave;
    const visible = !persistMovement || stored ? next : { ...next, actionMessage: "Прогресс пока не сохранён. Проверьте, разрешено ли этому браузеру хранить данные сайта." };
    stateRef.current = visible;
    setState(visible);
    setHasSave(stored);
  }, [hasSave]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const active = stateRef.current;
      if (!active) return;
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select")) return;
      if (target?.matches("button") && active.dialogueChoices.length === 0) return;
      const key = event.key.toLowerCase();
      if (active.screen === "cinematic") {
        if (event.repeat) return;
        if (key === "escape" || key === "p") {
          event.preventDefault();
          dispatch({ type: "toggle-pause" });
        } else if (active.paused && ["enter", " ", "e"].includes(key)) {
          event.preventDefault();
          dispatch({ type: "toggle-pause" });
        } else if (!active.paused && active.dialogueChoices.length > 0 && ["arrowup", "arrowdown"].includes(key)) {
          event.preventDefault();
          dispatch({ type: "move-choice", direction: key === "arrowup" ? -1 : 1 });
        } else if (!active.paused && active.dialogueChoices.length > 0 && /^[1-3]$/.test(key)) {
          event.preventDefault();
          const option = active.dialogueChoices[Number(key) - 1];
          if (option) dispatch({ type: "select-choice", id: option.id });
        } else if (!active.paused && active.dialogueChoices.length > 0 && ["enter", " "].includes(key)) {
          event.preventDefault();
          const option = active.dialogueChoices[active.selectedChoiceIndex];
          if (option) dispatch({ type: "select-choice", id: option.id });
        } else if (["enter", " ", "e"].includes(key)) {
          event.preventDefault();
          dispatch(active.paused ? { type: "toggle-pause" } : { type: "advance" });
        } else if (["arrowleft", "arrowright", "a", "d", "1", "2", "3"].includes(key)) {
          event.preventDefault();
        }
        return;
      }
      if (active.screen === "chapter-end") return;
      if (active.navigationEnabled) {
        if (key === "escape" || key === "p") {
          event.preventDefault();
          dispatch({ type: "toggle-pause" });
          return;
        }
        if (active.dialogue && ["enter", " ", "e"].includes(key)) {
          event.preventDefault();
          dispatch({ type: "advance" });
          return;
        }
        const step = 54;
        const delta = key === "arrowleft" || key === "a" ? { x: -step, y: 0 }
          : key === "arrowright" || key === "d" ? { x: step, y: 0 }
            : key === "arrowup" || key === "w" ? { x: 0, y: -step }
              : key === "arrowdown" || key === "s" ? { x: 0, y: step } : null;
        if (delta) {
          event.preventDefault();
          dispatch({ type: "room-tap", x: active.roomPosition.x + delta.x, y: active.roomPosition.y + delta.y });
          return;
        }
        if (key === "e") {
          event.preventDefault();
          const layout = ROOM_LAYOUTS[active.roomId];
          const candidates = [
            ...layout.interactables.map((item) => ({ x: item.at.x, y: item.at.y, target: item.target as InteractionTarget })),
            ...layout.portals.map((item) => ({ x: item.at.x, y: item.at.y, destinationRoom: item.to })),
          ];
          const nearest = candidates
            .map((candidate) => ({ candidate, distance: Math.hypot(candidate.x - active.roomPosition.x, candidate.y - active.roomPosition.y) }))
            .filter((item) => item.distance <= 90)
            .sort((a, b) => a.distance - b.distance)[0]?.candidate;
          if (nearest) dispatch({ type: "room-tap", ...nearest });
          return;
        }
        return;
      }
      if (["arrowleft", "a"].includes(key)) {
        event.preventDefault();
        dispatch({ type: "move", direction: -1, elapsedMs: event.repeat ? 18 : 70 });
      } else if (["arrowright", "d"].includes(key)) {
        event.preventDefault();
        dispatch({ type: "move", direction: 1, elapsedMs: event.repeat ? 18 : 70 });
      } else if (key === "e") {
        event.preventDefault();
        if (active.dialogue) dispatch({ type: "advance" });
        else dispatch({ type: "interact", target: nearbyTarget(active) });
      } else if (key === "enter" || key === " ") {
        if (active.screen === "night-end") {
          event.preventDefault();
          dispatch({ type: "continue" });
        } else if (active.dialogue || active.screen === "title") {
          event.preventDefault();
          dispatch({ type: active.screen === "title" ? "continue" : "advance" });
        } else if (active.stage === "pushup") {
          event.preventDefault();
          dispatch({ type: "pushup" });
        }
      } else if (active.stage === "school-fight" && ["1", "2", "3"].includes(key)) {
        dispatch({ type: "combat", move: key === "1" ? "guard" : key === "2" ? "jab" : "step-back" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch]);

  return <GameView state={state} hasSave={hasSave} onEvent={dispatch} />;
}

function createDevelopmentPreview(): GameState | null {
  if (!import.meta.env.DEV) return null;
  const scene = new URLSearchParams(window.location.search).get("preview");
  if (scene === "cinematic") return createNewGame();
  if (scene === "school-choice") return previewChoiceStage("school-arrival", "school");
  if (scene === "dinner-choice") return previewChoiceStage("dinner", "home");
  if (scene === "pushup") return previewStoryStage("pushup", "home");
  if (scene === "room-navigation") return {
    ...createNewGame(),
    screen: "playing",
    stage: "family",
    scene: "home",
    roomId: "living-room",
    roomPosition: { x: 160, y: 330 },
    roomTarget: null,
    roomPath: [],
    pendingInteraction: null,
    pendingRoom: null,
    roomArrival: null,
    navigationEnabled: true,
    dialogue: null,
    dialogueQueue: [],
    dialogueChoices: [],
    choice: null,
  };
  if (scene === "home") return { ...createNewGame(), dialogue: null };
  if (scene === "shop") return { ...createNewGame(), dialogue: null, money: 22, choresDone: true, inventory: { apple: 1, sandwich: 1 } };
  if (scene === "bag") return { ...createNewGame(), dialogue: null, inventory: { apple: 1, sandwich: 1 } };
  if (scene === "school") return previewStoryStage("school-fight", "school");
  if (scene === "night") return previewStoryStage("night-entry", "night");
  if (scene === "ronda-tv") return previewStoryStage("ronda-tv", "night");
  if (scene === "kim-fight") return previewStoryStage("kim-fight", "night");
  if (scene === "family-crisis") return previewStoryStage("family-crisis", "night");
  if (scene === "sirens") return previewStoryStage("sirens", "night");
  if (scene === "hospital") return previewStoryStage("hospital-wake", "hospital");
  if (scene === "hospital-doctor") return previewStoryStage("hospital-doctor", "hospital");
  if (scene === "hospital-denial") return previewStoryStage("hospital-denial", "hospital");
  if (scene === "hospital-recollapse") return previewStoryStage("hospital-recollapse", "hospital");
  if (scene === "hospital-next-day") return previewStoryStage("hospital-next-day", "hospital");
  if (scene === "chapter-end") return { ...createNewGame(), screen: "chapter-end", scene: "hospital", stage: "chapter-one-end", dialogue: null, dialogueQueue: [] };
  return null;
}

function previewStoryStage(stage: "ronda-tv" | "night-entry" | "school-arrival" | "school-fight" | "dinner" | "pushup" | "kim-fight" | "family-crisis" | "sirens" | "hospital-wake" | "hospital-doctor" | "hospital-denial" | "hospital-recollapse" | "hospital-next-day", scene: "home" | "school" | "night" | "hospital"): GameState {
  const [dialogue, ...dialogueQueue] = STORY[stage];
  return {
    ...createNewGame(),
    scene,
    stage,
    screen: "cinematic",
    dialogue,
    dialogueQueue,
    x: 40,
    timeOfDay: scene === "school" ? 12 * 60 + 30 : scene === "home" ? 20 * 60 : 23 * 60 + 40,
    intrusionSeen: scene === "night" && stage !== "ronda-tv",
  };
}

function previewChoiceStage(stage: "school-arrival" | "dinner", scene: "school" | "home"): GameState {
  return {
    ...previewStoryStage(stage, scene),
    dialogue: null,
    dialogueQueue: [],
    dialogueChoices: DIALOGUE_CHOICES[stage] ?? [],
    selectedChoiceIndex: 0,
    seenStages: [...new Set([...createNewGame().seenStages, stage])],
  };
}
