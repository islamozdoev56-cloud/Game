import { DIALOGUE_CHOICES, DIALOGUE_CHOICE_RESPONSES, SHOP_ITEMS, SKILLS, STORY, ZERAF_AGE_STAGES } from "./content";
import { clampRoomPoint, findRoomPath, isRoomPositionWalkable, roomFeature, roomPointDistance, roomPortal, ROOM_LAYOUTS } from "./roomNavigation";
import type { CombatMove, DialogueChoiceId, FoodId, GameEvent, GameState, InteractionTarget, NarrativeLine, RoomId, RoomPoint, RoutineAction, SkillId, ZerafAgeStageId } from "./types";

const SAVE_KEY = "price-of-life-save-v7";
const PREVIOUS_SAVE_KEYS = ["price-of-life-save-v6", "price-of-life-save-v5", "price-of-life-save-v4", "price-of-life-save-v3", "price-of-life-save-v2", "price-of-life-save-v1"];
const MIN_X = 26;
const MAX_X = 342;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const finiteNumber = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
const SKILL_XP = SKILLS["steady-breath"].experienceRequired;
const VALID_ROOMS: RoomId[] = ["living-room", "kitchen", "hallway", "zeraf-room"];
const VALID_INTERACTIONS: InteractionTarget[] = ["zeraf", "kim", "michelle", "ronda", "console", "school-exit", "bed", "table"];

function isRoomId(value: unknown): value is RoomId {
  return typeof value === "string" && VALID_ROOMS.includes(value as RoomId);
}

function parseRoomPoint(value: unknown, fallback: RoomPoint): RoomPoint {
  if (!value || typeof value !== "object") return fallback;
  const point = value as Partial<RoomPoint>;
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return fallback;
  return clampRoomPoint({ x: Number(point.x), y: Number(point.y) });
}

function isInteractionTarget(value: unknown): value is InteractionTarget {
  return typeof value === "string" && VALID_INTERACTIONS.includes(value as InteractionTarget);
}

export function createNewGame(seenStages: GameState["seenStages"] = []): GameState {
  const opening = STORY.family[0];
  const ageProfile = ZERAF_AGE_STAGES["age-9"];
  return {
    version: 7,
    zerafAgeStageId: "age-9",
    screen: "cinematic",
    stage: "family",
    scene: "home",
    roomId: "living-room",
    roomPosition: { x: 160, y: 330 },
    roomTarget: null,
    roomPath: [],
    pendingInteraction: null,
    pendingRoom: null,
    roomArrival: null,
    navigationEnabled: false,
    x: 54,
    facing: 1,
    animationTime: 0,
    day: 1,
    timeOfDay: 8 * 60,
    energy: 78,
    fatigue: 8,
    hunger: 18,
    health: 100,
    mood: 62,
    money: 0,
    inventory: { apple: 0, sandwich: 0 },
    choresDone: false,
    experience: 0,
    level: 1,
    unlockedSkills: [],
    stats: { ...ageProfile.baselineStats },
    relationships: { kim: 65, michelle: 72, ronda: 78 },
    familyTalked: [],
    seenStages: [...new Set(seenStages)],
    paused: false,
    dialogue: opening,
    dialogueQueue: STORY.family.slice(1),
    choice: null,
    dialogueChoices: [],
    selectedChoiceIndex: 0,
    storyFlags: { schoolSpokeUp: false, askedAboutBoxing: false },
    combatRound: 0,
    opponentHealth: 100,
    lastMove: null,
    pushups: 0,
    pushupCollapsed: false,
    intrusionSeen: false,
    interactions: 0,
    actionMessage: null,
  };
}

export function loadGame(): GameState | null {
  try {
    for (const key of [SAVE_KEY, ...PREVIOUS_SAVE_KEYS]) {
      const raw = window.localStorage.getItem(key);
      if (raw === null) continue;
      const restored = deserializeGame(raw);
      if (restored) {
        if (restored.version !== 7 || key !== SAVE_KEY) saveGame(restored);
        return restored;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function isNarrativeLine(value: unknown): value is NarrativeLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<NarrativeLine>;
  return typeof line.speaker === "string"
    && typeof line.text === "string"
    && ["zeraf", "kim", "michelle", "ronda", "narrator", "bully", "doctor"].includes(String(line.portrait));
}

export function deserializeGame(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const candidate = JSON.parse(raw) as Partial<GameState>;
    const base = createNewGame();
    const validScreens = ["title", "cinematic", "chapter-end", "playing", "fight", "night-end"];
    const validStages = ["family", "school-arrival", "school-fight", "dinner", "pushup", "parent-conversation", "ronda-tv", "night-entry", "ronda-crisis", "kim-fight", "kim-wounded", "family-crisis", "michelle-death", "sirens", "zeraf-collapse", "hospital-wake", "hospital-doctor", "hospital-denial", "hospital-recollapse", "hospital-next-day", "chapter-one-end", "prologue-end"];
    const validScenes = ["home", "school", "night", "hospital"];
    if (
      ![1, 2, 3, 4, 5, 6, 7].includes(Number(candidate.version)) ||
      !validScreens.includes(String(candidate.screen)) ||
      !validStages.includes(String(candidate.stage)) ||
      !validScenes.includes(String(candidate.scene)) ||
      !candidate.stats ||
      !candidate.relationships ||
      !Number.isFinite(candidate.x)
    ) return null;
    const legacyNightEnd = candidate.stage === "prologue-end" && Number(candidate.version) < 5;
    const legacyMichelleDeath = candidate.stage === "michelle-death";
    const legacyChoicePrompt = candidate.stage === "dinner" && isNarrativeLine(candidate.dialogue) && candidate.dialogue.text === "Как Зераф ответит отцу?";
    const stage = legacyNightEnd ? "ronda-crisis" : legacyMichelleDeath ? "family-crisis" : candidate.stage as GameState["stage"];
    const scene: GameState["scene"] = legacyNightEnd ? "night" : candidate.scene as GameState["scene"];
    const roomId = isRoomId(candidate.roomId) ? candidate.roomId : base.roomId;
    const roomPosition = parseRoomPoint(candidate.roomPosition, base.roomPosition);
    const requestedInteraction = isInteractionTarget(candidate.pendingInteraction) ? candidate.pendingInteraction : null;
    const requestedRoom = isRoomId(candidate.pendingRoom) ? candidate.pendingRoom : null;
    const portal = requestedRoom ? roomPortal(roomId, requestedRoom) : undefined;
    const feature = requestedInteraction ? roomFeature(roomId, requestedInteraction) : undefined;
    const rawRoomTarget = candidate.roomTarget ? parseRoomPoint(candidate.roomTarget, roomPosition) : null;
    const roomTarget = portal?.approach ?? feature?.approach ?? rawRoomTarget;
    const navigationEnabled = candidate.navigationEnabled === true
      && candidate.screen === "playing"
      && scene === "home"
      && (!requestedRoom || Boolean(portal))
      && (!requestedInteraction || Boolean(feature));
    const rawChoice: unknown = (candidate as Record<string, unknown>).choice;
    const legacyChoice = rawChoice === "ask-boxing" ? "dinner-ask-boxing" : rawChoice === "stay-quiet" ? "dinner-listen" : null;
    const validChoiceIds = Object.keys(DIALOGUE_CHOICE_RESPONSES) as DialogueChoiceId[];
    const savedChoice = typeof rawChoice === "string" && validChoiceIds.includes(rawChoice as DialogueChoiceId)
      ? rawChoice as DialogueChoiceId
      : legacyChoice;
    const screen: GameState["screen"] = legacyNightEnd
      ? "cinematic"
      : stage === "chapter-one-end" && (candidate.screen === "night-end" || candidate.screen === "chapter-end")
        ? "chapter-end"
        : candidate.screen === "title" ? "title" : navigationEnabled ? "playing" : "cinematic";
    const dialogueQueue = Array.isArray(candidate.dialogueQueue)
      ? candidate.dialogueQueue.filter(isNarrativeLine).slice(0, 20)
      : [];
    const dialogue = legacyNightEnd
      ? STORY["ronda-crisis"][0]
      : legacyMichelleDeath ? STORY["family-crisis"][0]
        : legacyChoicePrompt ? STORY.dinner.at(-1) ?? null
          : isNarrativeLine(candidate.dialogue) ? candidate.dialogue : null;
    const stageChoices = DIALOGUE_CHOICES[stage] ?? [];
    const savedChoiceIds = Array.isArray(candidate.dialogueChoices)
      ? candidate.dialogueChoices.flatMap((item) => item && typeof item === "object" && "id" in item && typeof item.id === "string" ? [item.id] : [])
      : [];
    const dialogueChoices = savedChoice
      ? []
      : stageChoices.filter((item) => savedChoiceIds.includes(item.id)
        || (!Array.isArray(candidate.dialogueChoices) && !dialogue && dialogueQueue.length === 0));
    const storyFlags = {
      schoolSpokeUp: typeof candidate.storyFlags?.schoolSpokeUp === "boolean"
        ? candidate.storyFlags.schoolSpokeUp
        : savedChoice === "school-speak",
      askedAboutBoxing: typeof candidate.storyFlags?.askedAboutBoxing === "boolean"
        ? candidate.storyFlags.askedAboutBoxing
        : savedChoice === "dinner-ask-boxing",
    };
    return {
      ...base,
      ...candidate,
      version: 7,
      screen,
      stage,
      scene,
      roomId,
      roomPosition,
      roomTarget: navigationEnabled ? roomTarget : null,
      roomPath: navigationEnabled && roomTarget ? findRoomPath(roomId, roomPosition, roomTarget) ?? [] : [],
      pendingInteraction: navigationEnabled && feature ? requestedInteraction : null,
      pendingRoom: navigationEnabled && portal ? requestedRoom : null,
      roomArrival: navigationEnabled && portal ? portal.arrival : null,
      navigationEnabled,
      zerafAgeStageId: typeof candidate.zerafAgeStageId === "string" && Object.hasOwn(ZERAF_AGE_STAGES, candidate.zerafAgeStageId)
        ? candidate.zerafAgeStageId as ZerafAgeStageId
        : base.zerafAgeStageId,
      x: clamp(Number(candidate.x), MIN_X, MAX_X),
      facing: candidate.facing === -1 ? -1 : 1,
      animationTime: Math.max(0, finiteNumber(candidate.animationTime, 0)),
      day: Math.max(1, Math.floor(finiteNumber(candidate.day, base.day))),
      timeOfDay: clamp(finiteNumber(candidate.timeOfDay, base.timeOfDay), 0, 23 * 60 + 59),
      energy: clamp(finiteNumber(candidate.energy, base.energy), 0, 100),
      fatigue: clamp(finiteNumber(candidate.fatigue, base.fatigue), 0, 100),
      hunger: clamp(finiteNumber(candidate.hunger, base.hunger), 0, 100),
      health: clamp(finiteNumber(candidate.health, base.health), 0, 100),
      mood: clamp(finiteNumber(candidate.mood, base.mood), 0, 100),
      money: Math.max(0, finiteNumber(candidate.money, base.money)),
      inventory: {
        apple: clamp(Math.floor(finiteNumber(candidate.inventory?.apple, 0)), 0, 99),
        sandwich: clamp(Math.floor(finiteNumber(candidate.inventory?.sandwich, 0)), 0, 99),
      },
      choresDone: Boolean(candidate.choresDone),
      pushups: clamp(Math.floor(finiteNumber(candidate.pushups, 0)), 0, 1),
      pushupCollapsed: Boolean(candidate.pushupCollapsed),
      intrusionSeen: Boolean(candidate.intrusionSeen) || !["family", "school-arrival", "school-fight", "dinner", "pushup", "parent-conversation", "ronda-tv"].includes(stage),
      interactions: Math.max(0, Math.floor(finiteNumber(candidate.interactions, 0))),
      experience: clamp(finiteNumber(candidate.experience, 0), 0, SKILL_XP - 1),
      level: Math.max(1, Math.floor(finiteNumber(candidate.level, 1))),
      unlockedSkills: Array.isArray(candidate.unlockedSkills)
        ? [...new Set(candidate.unlockedSkills.filter((skill): skill is SkillId => typeof skill === "string" && Object.hasOwn(SKILLS, skill)))]
        : [],
      stats: {
        strength: Math.max(0, finiteNumber(candidate.stats.strength, base.stats.strength)),
        endurance: Math.max(0, finiteNumber(candidate.stats.endurance, base.stats.endurance)),
        speed: Math.max(0, finiteNumber(candidate.stats.speed, base.stats.speed)),
        technique: Math.max(0, finiteNumber(candidate.stats.technique, base.stats.technique)),
      },
      relationships: {
        kim: clamp(finiteNumber(candidate.relationships.kim, base.relationships.kim), 0, 100),
        michelle: clamp(finiteNumber(candidate.relationships.michelle, base.relationships.michelle), 0, 100),
        ronda: clamp(finiteNumber(candidate.relationships.ronda, base.relationships.ronda), 0, 100),
      },
      opponentHealth: clamp(finiteNumber(candidate.opponentHealth, base.opponentHealth), 1, 100),
      familyTalked: Array.isArray(candidate.familyTalked) ? candidate.familyTalked.filter((id): id is GameState["familyTalked"][number] => ["kim", "michelle", "ronda"].includes(id)) : [],
      seenStages: Array.isArray(candidate.seenStages)
        ? [...new Set(candidate.seenStages.filter((value): value is GameState["stage"] => validStages.includes(String(value)) && value !== "michelle-death"))]
        : [],
      paused: Boolean(candidate.paused),
      dialogue: legacyNightEnd ? STORY["ronda-crisis"][0] : legacyMichelleDeath ? STORY["family-crisis"][0] : dialogue,
      dialogueQueue: legacyNightEnd ? STORY["ronda-crisis"].slice(1) : legacyMichelleDeath ? STORY["family-crisis"].slice(1) : dialogueQueue,
      choice: savedChoice,
      dialogueChoices,
      selectedChoiceIndex: dialogueChoices.length > 0
        ? clamp(Math.floor(finiteNumber(candidate.selectedChoiceIndex, 0)), 0, dialogueChoices.length - 1)
        : 0,
      storyFlags,
      lastMove: candidate.lastMove === "guard" || candidate.lastMove === "jab" || candidate.lastMove === "step-back" ? candidate.lastMove : null,
      actionMessage: typeof candidate.actionMessage === "string" ? candidate.actionMessage.slice(0, 160) : null,
    };
  } catch {
    return null;
  }
}

export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

export function saveGame(state: GameState): boolean {
  try {
    window.localStorage.setItem(SAVE_KEY, serializeGame(state));
    return true;
  } catch {
    return false;
  }
}

function showLine(state: GameState, line: NarrativeLine, queue: NarrativeLine[] = []): GameState {
  return { ...state, dialogue: line, dialogueQueue: queue };
}

function startScene(
  state: GameState,
  scene: GameState["scene"],
  stage: GameState["stage"],
  lines: NarrativeLine[],
  x: number,
): GameState {
  const [first, ...rest] = lines;
  return {
    ...state,
    scene,
    stage,
    screen: "cinematic",
    navigationEnabled: false,
    roomTarget: null,
    roomPath: [],
    pendingInteraction: null,
    pendingRoom: null,
    roomArrival: null,
    x: clamp(x, MIN_X, MAX_X),
    seenStages: stage === state.stage ? state.seenStages : [...new Set([...state.seenStages, state.stage === "michelle-death" ? "family-crisis" : state.stage])],
    paused: false,
    dialogue: first ?? null,
    dialogueQueue: rest,
    choice: null,
    dialogueChoices: [],
    selectedChoiceIndex: 0,
    combatRound: 0,
    actionMessage: state.actionMessage?.startsWith("Уровень ") ? state.actionMessage : null,
    ...(stage === "school-fight" ? { opponentHealth: 100 } : {}),
  };
}

function talkToFamily(state: GameState, target: "kim" | "michelle" | "ronda"): GameState {
  if (state.stage !== "family") return state;
  const line = STORY.family.find((entry) => entry.portrait === target);
  if (!line) return state;
  const relationships = { ...state.relationships, [target]: Math.min(100, state.relationships[target] + 1) };
  return showLine({
    ...state,
    familyTalked: state.familyTalked.includes(target) ? state.familyTalked : [...state.familyTalked, target],
    relationships,
    interactions: state.interactions + 1,
  }, line);
}

function spendTime(state: GameState, minutes: number): GameState {
  return {
    ...state,
    timeOfDay: Math.min(23 * 60 + 59, state.timeOfDay + minutes),
    hunger: clamp(state.hunger + Math.max(1, Math.floor(minutes / 45)), 0, 100),
  };
}

function awardExperience(state: GameState, points: number): GameState {
  let experience = state.experience + points;
  let level = state.level;
  const unlockedSkills = [...state.unlockedSkills];
  let unlockedNewSkill = false;
  while (experience >= SKILL_XP) {
    experience -= SKILL_XP;
    level++;
    if (!unlockedSkills.includes("steady-breath")) {
      unlockedSkills.push("steady-breath");
      unlockedNewSkill = true;
    }
  }
  return {
    ...state,
    experience,
    level,
    unlockedSkills,
    actionMessage: unlockedNewSkill ? `Уровень ${level}: открыта техника «${SKILLS["steady-breath"].name}».` : state.actionMessage,
  };
}

function doRoutine(state: GameState, action: RoutineAction): GameState {
  if (state.scene !== "home" || state.dialogue) return state;
  if (state.timeOfDay >= 12 * 60 + 30 && ["eat", "rest", "play", "chores"].includes(action)) return state;
  switch (action) {
    case "eat": {
      const timed = spendTime(state, 15);
      return { ...timed, energy: Math.min(100, state.energy + 18), fatigue: Math.max(0, state.fatigue - 3), hunger: Math.max(0, timed.hunger - 34), interactions: state.interactions + 1, actionMessage: "Домашний перекус: голод уменьшился." };
    }
    case "rest": {
      const timed = spendTime(state, 25);
      return { ...timed, energy: Math.min(100, state.energy + 16), fatigue: Math.max(0, state.fatigue - 13), health: Math.min(100, state.health + 8), interactions: state.interactions + 1, actionMessage: "Отдых восстановил силы." };
    }
    case "play": {
      const timed = spendTime(state, 25);
      return { ...timed, energy: Math.max(0, state.energy - 4), fatigue: Math.min(100, state.fatigue + 2), mood: Math.min(100, state.mood + 12), interactions: state.interactions + 1, dialogue: { speaker: "Зераф", text: "Зераф ненадолго отвлекается на любимую игру.", portrait: "zeraf" } };
    }
    case "chores": {
      if (state.stage !== "family" || state.choresDone) return state;
      const timed = spendTime(state, 35);
      return {
        ...timed,
        energy: Math.max(0, state.energy - 8),
        fatigue: Math.min(100, state.fatigue + 9),
        money: state.money + 20,
        choresDone: true,
        interactions: state.interactions + 1,
        actionMessage: "Домашнее поручение: +20 ₽. Сегодня повторить его нельзя.",
      };
    }
    case "school": {
      if (state.stage !== "family" || !["kim", "michelle", "ronda"].every((person) => state.familyTalked.includes(person as "kim" | "michelle" | "ronda"))) return state;
      const schoolTime = Math.max(state.timeOfDay, 12 * 60 + 30);
      return startScene({ ...state, energy: Math.max(0, state.energy - 8), fatigue: Math.min(100, state.fatigue + 4), timeOfDay: schoolTime, hunger: clamp(state.hunger + Math.floor((schoolTime - state.timeOfDay) / 45), 0, 100) }, "school", "school-arrival", STORY["school-arrival"], 40);
    }
    case "train":
      if (state.stage !== "pushup" || state.pushupCollapsed || state.energy < 1) return state;
      return awardExperience({
        ...state,
        pushups: 1,
        pushupCollapsed: true,
        energy: Math.max(0, state.energy - 12),
        fatigue: Math.min(100, state.fatigue + 14),
        hunger: Math.min(100, state.hunger + 2),
        timeOfDay: Math.min(23 * 60 + 59, state.timeOfDay + 3),
        dialogue: STORY.pushup[1],
        dialogueQueue: [],
      }, 3);
  }
}

function buyFood(state: GameState, item: FoodId): GameState {
  const product = SHOP_ITEMS[item];
  if (state.scene !== "home" || state.stage !== "family" || state.dialogue || state.timeOfDay >= 12 * 60 + 30 || state.money < product.price) return state;
  return {
    ...spendTime(state, 10),
    money: state.money - product.price,
    inventory: { ...state.inventory, [item]: state.inventory[item] + 1 },
    interactions: state.interactions + 1,
    actionMessage: `Куплено: ${product.name}.`,
  };
}

function useFood(state: GameState, item: FoodId): GameState {
  const product = SHOP_ITEMS[item];
  if (state.scene !== "home" || state.dialogue || state.inventory[item] < 1) return state;
  return {
    ...state,
    inventory: { ...state.inventory, [item]: state.inventory[item] - 1 },
    hunger: Math.max(0, state.hunger - product.hunger),
    energy: Math.min(100, state.energy + product.energy),
    fatigue: Math.max(0, state.fatigue - product.fatigue),
    interactions: state.interactions + 1,
    actionMessage: `${product.name}: голод уменьшился, силы восстановлены.`,
  };
}

function resolveCombatMove(state: GameState, move: CombatMove): GameState {
  if (state.stage !== "school-fight" || state.combatRound >= 3) return state;
  const energyCost = move === "jab" ? 9 : move === "guard" ? 5 : 4;
  const fatigueCost = move === "jab" ? 10 : move === "guard" ? 5 : 3;
  const tiredPenalty = state.fatigue >= 70 ? 3 : state.fatigue >= 40 ? 1 : 0;
  const hungerPenalty = state.hunger >= 70 ? 2 : 0;
  const energyPenalty = state.energy < 25 ? 2 : 0;
  const damage = move === "jab" ? Math.max(1, 2 + state.stats.strength + state.stats.technique - tiredPenalty - hungerPenalty - energyPenalty) : move === "step-back" ? 1 : 0;
  const mitigation = move === "guard" ? 6 : move === "step-back" ? 3 : 0;
  const breathMitigation = state.unlockedSkills.includes("steady-breath") ? 1 : 0;
  const incomingDamage = Math.max(1, 11 + tiredPenalty + hungerPenalty - Math.floor(state.stats.endurance / 2) - mitigation - breathMitigation);
  const next = awardExperience({
    ...state,
    energy: Math.max(0, state.energy - energyCost),
    fatigue: Math.min(100, state.fatigue + fatigueCost),
    hunger: Math.min(100, state.hunger + 2),
    health: Math.max(1, state.health - incomingDamage),
    opponentHealth: Math.max(1, state.opponentHealth - damage),
    mood: Math.max(0, state.mood - (move === "jab" ? 3 : 1)),
    combatRound: state.combatRound + 1,
    lastMove: move,
    animationTime: state.animationTime + 1,
  }, 1);
  if (next.combatRound === 3) {
    return { ...next, dialogue: STORY["school-fight"][1], dialogueQueue: [] };
  }
  return next;
}

function advanceDialogue(state: GameState, allowChoicePrompt = true): GameState {
  if (state.paused) return state;
  if (state.dialogueChoices.length > 0) return state;
  if (state.dialogueQueue.length > 0) {
    const [next, ...rest] = state.dialogueQueue;
    return { ...state, dialogue: next, dialogueQueue: rest };
  }
  const choices = DIALOGUE_CHOICES[state.stage];
  if (allowChoicePrompt && choices && state.choice === null) {
    return { ...state, dialogue: null, dialogueQueue: [], dialogueChoices: choices, selectedChoiceIndex: 0 };
  }
  if (state.stage === "family") return startScene(state, "school", "school-arrival", STORY["school-arrival"], 40);
  if (state.stage === "school-arrival") return startScene(state, "school", "school-fight", STORY["school-fight"], 235);
  if (state.stage === "school-fight") return startScene(state, "home", "dinner", STORY.dinner, 180);
  if (state.stage === "dinner") return startScene(state, "home", "pushup", STORY.pushup, 185);
  if (state.stage === "pushup") return startScene({ ...state, pushups: 1, pushupCollapsed: true }, "home", "parent-conversation", STORY["parent-conversation"], 185);
  if (state.stage === "family-crisis" || state.stage === "michelle-death") return startScene(state, "night", "sirens", STORY.sirens, 40);
  if (state.stage === "parent-conversation") return startScene({ ...state, timeOfDay: 23 * 60 + 10 }, "night", "ronda-tv", STORY["ronda-tv"], 40);
  if (state.stage === "ronda-tv") return startScene({ ...state, timeOfDay: 23 * 60 + 40, intrusionSeen: true }, "night", "night-entry", STORY["night-entry"], 40);
  if (state.stage === "night-entry") return startScene(state, "night", "ronda-crisis", STORY["ronda-crisis"], 40);
  if (state.stage === "ronda-crisis") return startScene(state, "night", "kim-fight", STORY["kim-fight"], 40);
  if (state.stage === "kim-fight") return startScene(state, "night", "kim-wounded", STORY["kim-wounded"], 40);
  if (state.stage === "kim-wounded") return startScene(state, "night", "family-crisis", STORY["family-crisis"], 40);
  if (state.stage === "sirens") return startScene(state, "night", "zeraf-collapse", STORY["zeraf-collapse"], 40);
  if (state.stage === "zeraf-collapse") return startScene(state, "hospital", "hospital-wake", STORY["hospital-wake"], 80);
  if (state.stage === "hospital-wake") return startScene(state, "hospital", "hospital-doctor", STORY["hospital-doctor"], 80);
  if (state.stage === "hospital-doctor") return startScene(state, "hospital", "hospital-denial", STORY["hospital-denial"], 80);
  if (state.stage === "hospital-denial") return startScene(state, "hospital", "hospital-recollapse", STORY["hospital-recollapse"], 80);
  if (state.stage === "hospital-recollapse") return startScene(state, "hospital", "hospital-next-day", STORY["hospital-next-day"], 80);
  if (state.stage === "hospital-next-day") return startScene(state, "hospital", "chapter-one-end", STORY["chapter-one-end"], 80);
  if (state.stage === "chapter-one-end") return { ...state, screen: "chapter-end", dialogue: null, dialogueQueue: [], paused: false };
  if (state.stage === "prologue-end") return { ...state, screen: "title" };
  return { ...state, dialogue: null };
}

function interactNow(state: GameState, target?: InteractionTarget): GameState {
  if (state.dialogue) return advanceDialogue(state);
  if (target === "kim" || target === "michelle" || target === "ronda") {
    if (state.scene === "home") return talkToFamily(state, target);
  }
  if (target === "console") return doRoutine(state, "play");
  if (target === "table") return doRoutine(state, "eat");
  if (target === "bed") return doRoutine(state, "rest");
  if (target === "school-exit") return doRoutine(state, "school");
  return state;
}

function clearRoomIntent(state: GameState): GameState {
  return {
    ...state,
    roomTarget: null,
    roomPath: [],
    pendingInteraction: null,
    pendingRoom: null,
    roomArrival: null,
  };
}

function completeRoomIntent(state: GameState): GameState {
  if (state.pendingRoom && state.roomArrival) {
    const roomId = state.pendingRoom;
    return {
      ...clearRoomIntent(state),
      roomId,
      roomPosition: state.roomArrival,
      actionMessage: `Зераф дошёл до помещения «${ROOM_LAYOUTS[roomId].title}».`,
    };
  }
  if (state.pendingInteraction) return interactNow(clearRoomIntent(state), state.pendingInteraction);
  return clearRoomIntent(state);
}

function queueRoomTap(state: GameState, event: Extract<GameEvent, { type: "room-tap" }>): GameState {
  if (!state.navigationEnabled || state.screen !== "playing" || state.scene !== "home" || state.dialogue || state.paused) return state;
  if (!Number.isFinite(event.x) || !Number.isFinite(event.y) || (event.target && event.destinationRoom)) return state;

  let target = clampRoomPoint({ x: event.x, y: event.y });
  let pendingInteraction: InteractionTarget | null = null;
  let pendingRoom: RoomId | null = null;
  let roomArrival: RoomPoint | null = null;
  if (event.target) {
    const feature = roomFeature(state.roomId, event.target);
    if (!feature) return state;
    target = feature.approach;
    pendingInteraction = event.target;
  } else if (event.destinationRoom) {
    const portal = roomPortal(state.roomId, event.destinationRoom);
    if (!portal) return state;
    target = portal.approach;
    pendingRoom = event.destinationRoom;
    roomArrival = portal.arrival;
  }

  const path = findRoomPath(state.roomId, state.roomPosition, target);
  if (path === null) {
    return { ...clearRoomIntent(state), actionMessage: "Путь перекрыт. Коснись свободного места рядом." };
  }
  const destination = path.at(-1) ?? state.roomPosition;
  if (state.roomPath.length > 0
    && state.pendingInteraction === pendingInteraction
    && state.pendingRoom === pendingRoom
    && roomPointDistance(state.roomTarget ?? state.roomPosition, destination) < 5) return state;

  const next: GameState = {
    ...state,
    roomTarget: path.length > 0 ? destination : null,
    roomPath: path,
    pendingInteraction,
    pendingRoom,
    roomArrival,
    facing: target.x < state.roomPosition.x ? -1 : target.x > state.roomPosition.x ? 1 : state.facing,
    actionMessage: pendingInteraction
      ? `Зераф идёт: ${roomFeature(state.roomId, pendingInteraction)?.label ?? "к предмету"}.`
      : pendingRoom
        ? `Зераф направляется в помещение «${ROOM_LAYOUTS[pendingRoom].title}».`
        : null,
  };
  return path.length === 0 ? completeRoomIntent(next) : next;
}

function stepRoomNavigation(state: GameState, elapsedMs: number): GameState {
  if (!state.navigationEnabled || state.screen !== "playing" || state.scene !== "home" || state.dialogue || state.paused || state.roomPath.length === 0) return state;
  let budget = clamp(finiteNumber(elapsedMs, 0), 0, 100) * 0.16;
  let position = state.roomPosition;
  const path = [...state.roomPath];
  while (budget > 0 && path.length > 0) {
    const waypoint = path[0];
    const distance = roomPointDistance(position, waypoint);
    if (distance < 0.1) {
      position = waypoint;
      path.shift();
      continue;
    }
    const step = Math.min(budget, distance);
    const nextPosition = {
      x: position.x + (waypoint.x - position.x) * step / distance,
      y: position.y + (waypoint.y - position.y) * step / distance,
    };
    if (!isRoomPositionWalkable(state.roomId, nextPosition)) {
      return { ...clearRoomIntent(state), actionMessage: "Зераф остановился перед преградой." };
    }
    position = nextPosition;
    budget -= step;
    if (step >= distance - 0.1) {
      position = waypoint;
      path.shift();
    }
  }
  const moved = {
    ...state,
    roomPosition: position,
    roomPath: path,
    facing: position.x < state.roomPosition.x ? -1 : position.x > state.roomPosition.x ? 1 : state.facing,
    animationTime: state.animationTime + elapsedMs,
  };
  return path.length === 0 ? completeRoomIntent(moved) : moved;
}

function selectDialogueChoice(state: GameState, id: DialogueChoiceId): GameState {
  if (state.choice !== null || state.dialogueChoices.length === 0) return state;
  const index = state.dialogueChoices.findIndex((option) => option.id === id);
  if (index < 0) return state;
  const response = DIALOGUE_CHOICE_RESPONSES[id];
  if (!response?.length) return state;
  return {
    ...state,
    choice: id,
    dialogueChoices: [],
    selectedChoiceIndex: index,
    storyFlags: {
      ...state.storyFlags,
      ...(id === "school-speak" ? { schoolSpokeUp: true } : id === "school-silent" ? { schoolSpokeUp: false } : {}),
      ...(id === "dinner-ask-boxing" ? { askedAboutBoxing: true } : id === "dinner-listen" ? { askedAboutBoxing: false } : {}),
    },
    dialogue: response[0],
    dialogueQueue: response.slice(1),
  };
}

export function reduceGame(state: GameState, event: GameEvent): GameState {
  if (state.screen === "cinematic") {
    if (event.type === "reset") return createNewGame(state.seenStages);
    if (event.type === "toggle-pause") return { ...state, paused: !state.paused };
    if (event.type === "skip-scene") {
      if (state.paused || !state.seenStages.includes(state.stage)) return state;
      return advanceDialogue({ ...state, dialogue: null, dialogueQueue: [], dialogueChoices: [], choice: null }, false);
    }
    if (state.paused) return state;
    if (event.type === "select-choice") return selectDialogueChoice(state, event.id);
    if (event.type === "move-choice" && state.dialogueChoices.length > 0) {
      const nextIndex = (state.selectedChoiceIndex + event.direction + state.dialogueChoices.length) % state.dialogueChoices.length;
      return { ...state, selectedChoiceIndex: nextIndex };
    }
    if (event.type === "advance" || event.type === "continue") return advanceDialogue(state);
    return state;
  }
  if (state.screen === "chapter-end") {
    if (event.type === "reset") return createNewGame(state.seenStages);
    return state;
  }
  if (state.navigationEnabled && state.paused && event.type !== "toggle-pause" && event.type !== "reset") return state;
  switch (event.type) {
    case "reset":
      return createNewGame(state.seenStages);
    case "move":
      if (state.navigationEnabled) return state;
      if (state.screen === "title" || state.screen === "night-end" || state.dialogue || state.screen === "fight" || ["parent-conversation", "ronda-tv", "night-entry", "ronda-crisis", "kim-fight", "kim-wounded", "michelle-death", "sirens", "zeraf-collapse", "hospital-wake", "hospital-doctor", "hospital-denial", "hospital-recollapse", "hospital-next-day", "chapter-one-end"].includes(state.stage)) return state;
      return {
        ...state,
        x: clamp(state.x + event.direction * clamp((event.elapsedMs ?? 55) * 0.12, 3, 10), MIN_X, MAX_X),
        facing: event.direction,
        animationTime: state.animationTime + (event.elapsedMs ?? 16),
      };
    case "room-tap":
      return queueRoomTap(state, event);
    case "room-step":
      return stepRoomNavigation(state, event.elapsedMs);
    case "interact":
      return interactNow(state, event.target);
    case "advance":
      return advanceDialogue(state);
    case "skip-scene":
      return state;
    case "toggle-pause":
      return state.navigationEnabled ? { ...state, paused: !state.paused } : state;
    case "select-choice":
    case "move-choice":
      return state;
    case "combat":
      return resolveCombatMove(state, event.move);
    case "pushup":
      return doRoutine(state, "train");
    case "routine":
      return doRoutine(state, event.action);
    case "buy":
      return buyFood(state, event.item);
    case "use-item":
      return useFood(state, event.item);
    case "continue":
      if (state.screen === "title") return createNewGame(state.seenStages);
      if (state.screen === "night-end" || state.stage === "prologue-end") return { ...state, screen: "title" };
      if (state.stage === "family" && !state.dialogue && ["kim", "michelle", "ronda"].every((person) => state.familyTalked.includes(person as "kim" | "michelle" | "ronda"))) {
        return doRoutine(state, "school");
      }
      if (state.stage === "school-arrival" && !state.dialogue) {
        return startScene(state, "school", "school-fight", [STORY["school-fight"][0]], 235);
      }
      if (state.stage === "school-fight" && state.combatRound >= 3) return advanceDialogue(state);
      if (state.stage === "pushup" && !state.dialogue && !state.pushupCollapsed) return doRoutine(state, "train");
      return advanceDialogue(state);
  }
}

export function clockLabel(minutes: number): string {
  const safe = clamp(Math.floor(minutes), 0, 23 * 60 + 59);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}
