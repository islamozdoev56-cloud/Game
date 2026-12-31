export type StoryStage =
  | "family"
  | "school-arrival"
  | "school-fight"
  | "dinner"
  | "pushup"
  | "parent-conversation"
  | "ronda-tv"
  | "night-entry"
  | "ronda-crisis"
  | "kim-fight"
  | "kim-wounded"
  | "family-crisis"
  /** Legacy v4 save value; migrated to family-crisis. */
  | "michelle-death"
  | "sirens"
  | "zeraf-collapse"
  | "hospital-wake"
  | "hospital-doctor"
  | "hospital-denial"
  | "hospital-recollapse"
  | "hospital-next-day"
  | "chapter-one-end"
  | "prologue-end";

export type SceneId = "home" | "school" | "night" | "hospital";
export type RoomId = "living-room" | "kitchen" | "hallway" | "zeraf-room";
export interface RoomPoint {
  x: number;
  y: number;
}
export type ScreenMode = "title" | "cinematic" | "chapter-end" | "playing" | "fight" | "night-end";
export type FamilyMemberId = "zeraf" | "kim" | "michelle" | "ronda";
export type CombatMove = "guard" | "jab" | "step-back";
export type RoutineAction = "eat" | "rest" | "play" | "school" | "train" | "chores";
export type FoodId = "apple" | "sandwich";
export type SkillId = "steady-breath";
export type ZerafAgeStageId = "age-9";
export type InteractionTarget = FamilyMemberId | "console" | "school-exit" | "bed" | "table";
export type DialogueChoiceId = "school-speak" | "school-silent" | "dinner-ask-boxing" | "dinner-listen";
export interface DialogueChoice {
  id: DialogueChoiceId;
  label: string;
}

export interface FighterStats {
  strength: number;
  endurance: number;
  speed: number;
  technique: number;
}

export interface FoodInventory {
  apple: number;
  sandwich: number;
}

export interface ZerafAgeProfile {
  ageYears: number;
  heightCm: number;
  weightKg: number;
  silhouette: "thin-child";
  spriteId: "zeraf-child-9";
  baselineStats: FighterStats;
}

export interface FamilyMember {
  id: FamilyMemberId;
  name: string;
  age?: number;
  heightCm: number;
  weightKg?: number;
  description: string;
}

export interface NarrativeLine {
  speaker: string;
  text: string;
  portrait: FamilyMemberId | "narrator" | "bully" | "doctor";
}

export interface GameState {
  version: 7;
  zerafAgeStageId: ZerafAgeStageId;
  screen: ScreenMode;
  stage: StoryStage;
  scene: SceneId;
  roomId: RoomId;
  roomPosition: RoomPoint;
  roomTarget: RoomPoint | null;
  roomPath: RoomPoint[];
  pendingInteraction: InteractionTarget | null;
  pendingRoom: RoomId | null;
  roomArrival: RoomPoint | null;
  navigationEnabled: boolean;
  x: number;
  facing: -1 | 1;
  animationTime: number;
  day: number;
  timeOfDay: number;
  energy: number;
  fatigue: number;
  hunger: number;
  health: number;
  mood: number;
  money: number;
  inventory: FoodInventory;
  choresDone: boolean;
  experience: number;
  level: number;
  unlockedSkills: SkillId[];
  stats: FighterStats;
  relationships: Record<"kim" | "michelle" | "ronda", number>;
  familyTalked: FamilyMemberId[];
  seenStages: StoryStage[];
  paused: boolean;
  dialogue: NarrativeLine | null;
  dialogueQueue: NarrativeLine[];
  choice: DialogueChoiceId | null;
  dialogueChoices: DialogueChoice[];
  selectedChoiceIndex: number;
  storyFlags: {
    schoolSpokeUp: boolean;
    askedAboutBoxing: boolean;
  };
  combatRound: number;
  opponentHealth: number;
  lastMove: CombatMove | null;
  pushups: number;
  pushupCollapsed: boolean;
  intrusionSeen: boolean;
  interactions: number;
  actionMessage: string | null;
}

export type GameEvent =
  | { type: "move"; direction: -1 | 1; elapsedMs?: number }
  | { type: "room-tap"; x: number; y: number; target?: InteractionTarget; destinationRoom?: RoomId }
  | { type: "room-step"; elapsedMs: number }
  | { type: "interact"; target?: InteractionTarget }
  | { type: "advance" }
  | { type: "skip-scene" }
  | { type: "toggle-pause" }
  | { type: "select-choice"; id: DialogueChoiceId }
  | { type: "move-choice"; direction: -1 | 1 }
  | { type: "combat"; move: CombatMove }
  | { type: "pushup" }
  | { type: "routine"; action: RoutineAction }
  | { type: "buy"; item: FoodId }
  | { type: "use-item"; item: FoodId }
  | { type: "continue" }
  | { type: "reset" };

export interface GameViewProps {
  state: GameState | null;
  hasSave: boolean;
  onEvent: (event: GameEvent) => void;
}
