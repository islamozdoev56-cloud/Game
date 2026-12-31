import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DIALOGUE_CHOICES, FAMILY, NIGHT_INTRUDERS, ROUTINE_COPY, SCHOOL_MOVES, SHOP_ITEMS, SKILLS, ZERAF_AGE_STAGES } from "./content";
import {
  canAutoAdvanceCinematic,
  CINEMATIC_TEXT_SPEEDS,
  cinematicLineDelay,
  cinematicTimelineForStage,
  formatCameraFrame,
  interpolateCameraFrame,
  readCinematicSettings,
  updateCinematicSettings,
  type CinematicTextSpeed,
} from "./cinematicPlayback";
import { PixelPerson } from "./CharacterSprites";
import AudioControls from "./AudioControls";
import RoomNavigationScene from "./RoomNavigationScene";
import SceneEffects from "./SceneEffects";
import type { FamilyMemberId, FoodId, GameState, GameViewProps, ZerafAgeStageId } from "./types";
import "./game-view.css";
import "./cinematic-motion.css";

const household: FamilyMemberId[] = ["kim", "michelle", "ronda"];
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function SceneArt({ state, kimFightOutfit = false }: { state: GameState; kimFightOutfit?: boolean }) {
  const timeline = cinematicTimelineForStage(state.stage);
  const svgRef = useRef<SVGSVGElement>(null);
  const initialViewBox = useRef(formatCameraFrame(timeline.camera)).current;
  const currentCamera = useRef(timeline.camera);
  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const target = timeline.camera;
    const from = currentCamera.current;
    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const sameFrame = from.x === target.x && from.y === target.y
      && from.width === target.width && from.height === target.height;
    if (state.paused || reducedMotion || sameFrame || typeof window === "undefined" || !window.requestAnimationFrame) {
      if (!state.paused) {
        currentCamera.current = target;
        svg.setAttribute("viewBox", formatCameraFrame(target));
      }
      return;
    }

    const startedAt = performance.now();
    let frameId = 0;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / timeline.cameraDurationMs);
      const frame = interpolateCameraFrame(from, target, progress);
      svg.setAttribute("viewBox", formatCameraFrame(frame));
      currentCamera.current = frame;
      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate);
      } else {
        currentCamera.current = target;
      }
    };
    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [state.paused, state.stage, timeline]);

  const night = state.scene === "night";
  const hospital = state.scene === "hospital";
  const school = state.scene === "school";
  const hospitalDay = state.stage === "hospital-next-day" || state.stage === "chapter-one-end";
  const hospitalDenial = state.stage === "hospital-denial";
  const hospitalRecollapse = state.stage === "hospital-recollapse";
  const nightStages = new Set<GameState["stage"]>(["night-entry", "ronda-crisis", "kim-fight", "kim-wounded", "family-crisis", "michelle-death", "sirens", "zeraf-collapse"]);
  const showIntruders = nightStages.has(state.stage) && state.stage !== "zeraf-collapse";
  type Character = {
    kind: FamilyMemberId | "doctor" | "bully" | "robber";
    x: number;
    y: number;
    scale?: number;
    variant?: number;
    talking?: boolean;
    outfit?: "work-formal" | "home-fight";
    ageStageId?: ZerafAgeStageId;
    pose?: "standing" | "walking" | "fight" | "wounded" | "fallen" | "sitting" | "fleeing" | "pushup";
  };
  const characters: Character[] = [];
  const intruderBlocking = [
    { dx: -12, dy: 8 },
    { dx: 19, dy: -17 },
    { dx: 57, dy: 2 },
    { dx: 102, dy: -12 },
    { dx: 151, dy: 11 },
  ] as const;
  const addRobbers = (fleeing = false, startX = 360) => NIGHT_INTRUDERS.forEach((person, idx) => characters.push({
    kind: "robber",
    variant: idx,
    x: startX + intruderBlocking[idx].dx,
    y: 204 + intruderBlocking[idx].dy,
    scale: 1.01,
    pose: fleeing ? "fleeing" : "standing",
  }));

  if (hospital) {
    const collapsed = state.stage === "hospital-recollapse";
    characters.push({ kind: "zeraf", x: collapsed ? 350 : 360, y: collapsed ? 216 : 207, scale: collapsed ? 1.2 : 1.18, ageStageId: state.zerafAgeStageId, pose: collapsed ? "fallen" : "sitting" });
    if (state.stage === "hospital-doctor") characters.push({ kind: "doctor", x: 438, y: 220, scale: 1.04, talking: state.dialogue?.portrait === "doctor" });
  } else if (school) {
    const lostTheScuffle = state.stage === "school-fight" && state.dialogue?.text === "Стычка заканчивается поражением. Зераф не побеждает задиру; он только понимает, как мало пока умеет.";
    characters.push(
      { kind: "zeraf", x: 275, y: lostTheScuffle ? 224 : 210, scale: 1.14, ageStageId: state.zerafAgeStageId, pose: lostTheScuffle ? "wounded" : "standing", talking: state.dialogue?.portrait === "zeraf" },
      { kind: "bully", x: 429, y: 197, scale: 1.12, pose: lostTheScuffle ? "standing" : state.stage === "school-arrival" ? "walking" : "fight", talking: state.dialogue?.portrait === "bully" },
    );
  } else if (state.stage === "parent-conversation") {
    characters.push({ kind: "kim", x: 340, y: 210, scale: 1.12, talking: state.dialogue?.portrait === "kim" }, { kind: "michelle", x: 425, y: 211, scale: 1.05, talking: state.dialogue?.portrait === "michelle" });
  } else if (state.stage === "pushup") {
    const hasFallen = state.dialogue?.text === "На следующем движении руки подкашиваются. Зераф неуклюже падает на ковёр и переводит дыхание.";
    characters.push({ kind: "zeraf", x: 330, y: 246, scale: 1.12, ageStageId: state.zerafAgeStageId, pose: hasFallen ? "fallen" : "pushup" });
  } else if (state.stage === "ronda-tv") {
    characters.push({ kind: "ronda", x: 438, y: 211, scale: 1.18, talking: state.dialogue?.portrait === "ronda", pose: "sitting" });
  } else if (night) {
    if (state.stage === "zeraf-collapse") {
      characters.push({ kind: "zeraf", x: 310, y: 226, scale: 1.12, ageStageId: state.zerafAgeStageId, pose: "fallen" });
    } else {
      characters.push({ kind: "zeraf", x: 205, y: 211, scale: 1.02, ageStageId: state.zerafAgeStageId });
      if (state.stage === "night-entry") characters.push({ kind: "ronda", x: 300, y: 211, scale: 1.08 });
      if (state.stage === "ronda-crisis") characters.push({ kind: "ronda", x: 300, y: 245, scale: 1.05, pose: "fallen" });
      if (state.stage === "kim-fight") characters.push({ kind: "kim", x: 300, y: 210, scale: 1.08, outfit: "home-fight", pose: "fight" });
      if (state.stage === "kim-wounded") characters.push({ kind: "kim", x: 300, y: 210, scale: 1.08, outfit: "home-fight", pose: "wounded" });
      if (state.stage === "family-crisis" || state.stage === "michelle-death") {
         characters.push({ kind: "kim", x: 270, y: 210, scale: 1.08, outfit: "home-fight", pose: "wounded" });
         characters.push({ kind: "michelle", x: 340, y: 236, scale: .92, pose: "wounded" });
      }
      if (showIntruders) addRobbers(
        state.stage === "sirens",
        state.stage === "sirens" ? 370
          : state.stage === "night-entry" ? 438
          : state.stage === "kim-wounded" ? 360
            : state.stage === "kim-fight" ? 390
              : state.stage === "family-crisis" || state.stage === "michelle-death" ? 390
                : 360,
      );
    }
  } else {
    characters.push({ kind: "zeraf", x: state.x + 210, y: 213, scale: .96, ageStageId: state.zerafAgeStageId, talking: state.dialogue?.portrait === "zeraf" });
    characters.push({ kind: "kim", x: 330, y: 208, scale: 1.13, talking: state.dialogue?.portrait === "kim", outfit: kimFightOutfit ? "home-fight" : "work-formal" });
    characters.push({ kind: "michelle", x: 400, y: 211, scale: 1.02, talking: state.dialogue?.portrait === "michelle" });
    characters.push({ kind: "ronda", x: 470, y: 210, scale: .93, talking: state.dialogue?.portrait === "ronda" });
  }

  const sceneLabel = hospital ? "Больничная палата после ночного вторжения" : school ? "Школьный двор перед стычкой" : night ? "Ночная сцена в доме Зерафа" : "Тёплая домашняя гостиная с семьёй";
  const wall = hospital
    ? hospitalDay ? "#e0e7dc" : hospitalRecollapse ? "#b9c7c8" : hospitalDenial ? "#c8d2d4" : "#d4dedb"
    : night ? "#293949" : school ? "#cbd5ca" : "#d9d9c5";
  const floor = hospital
    ? hospitalDay ? "#b4c5b8" : hospitalRecollapse ? "#899b9e" : hospitalDenial ? "#98aaad" : "#a7b6b0"
    : night ? "#655e57" : school ? "#a6b19f" : "#a7a993";
  const grade = night
    ? state.stage === "kim-fight" ? "#9a765c" : state.stage === "sirens" ? "#8291a8" : state.stage === "zeraf-collapse" ? "#182634" : "#223d62"
    : hospital
      ? hospitalDay ? "#cce1cb" : hospitalRecollapse ? "#687f91" : hospitalDenial ? "#90aab9" : "#c3d4d2"
      : school ? "#ddc890" : "#ddb879";
  const beam = night
    ? state.stage === "kim-fight" ? "#d9b985" : state.stage === "sirens" ? "#b9c5da" : "#c6d8f0"
    : hospital
      ? hospitalDay ? "#f3ecc8" : hospitalRecollapse ? "#9fb4cc" : hospitalDenial ? "#b7cfdf" : "#e6f4df"
      : "#f5d99a";
  return (
    <svg
      ref={svgRef}
      className="pol-scene-art"
      data-stage={state.stage}
      data-scene={state.scene}
      data-beat={timeline.beat}
      data-lines-remaining={state.dialogueQueue.length}
      data-choice={state.choice ?? undefined}
      viewBox={initialViewBox}
      role="img"
      aria-label={sceneLabel}
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id="pol-scene-wall-material" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hospital ? hospitalDay ? "#f0f2e4" : hospitalRecollapse ? "#c0ccce" : hospitalDenial ? "#d2dddf" : "#e5ece6" : night ? "#394b5b" : school ? "#d7ddd0" : "#e6dfc9"} />
          <stop offset=".68" stopColor={wall} />
          <stop offset="1" stopColor={night ? "#202d38" : "#9e9c87"} />
        </linearGradient>
        <linearGradient id="pol-scene-floor-material" x1="0" y1="0" x2=".18" y2="1">
          <stop offset="0" stopColor={hospital ? hospitalDay ? "#ced8c7" : hospitalRecollapse ? "#97a5a8" : hospitalDenial ? "#aebdc0" : "#bdcbc6" : night ? "#837668" : school ? "#b6bea9" : "#c0b79e"} />
          <stop offset=".18" stopColor={floor} />
          <stop offset="1" stopColor={night ? "#403c3b" : "#878b7b"} />
        </linearGradient>
        <linearGradient id="pol-scene-light-beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={beam} stopOpacity=".48" />
          <stop offset=".44" stopColor={beam} stopOpacity=".16" />
          <stop offset="1" stopColor={beam} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pol-scene-grade-wash" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={grade} stopOpacity={night ? ".11" : ".07"} />
          <stop offset=".52" stopColor={grade} stopOpacity=".025" />
          <stop offset="1" stopColor={night ? "#07111e" : "#294037"} stopOpacity={night ? ".17" : ".045"} />
        </linearGradient>
        <pattern id="pol-scene-wood-grain" width="26" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 4h26M0 13h26" stroke="#493d32" strokeWidth="1" opacity=".16" />
          <path d="M4 7h8m6 8h5M20 2h4" stroke="#eed19a" strokeWidth="1" opacity=".18" />
        </pattern>
        <pattern id="pol-scene-stone-grain" width="22" height="17" patternUnits="userSpaceOnUse">
          <path d="M0 8h7l2-2h13M4 0v5m12 5v7" stroke={hospital ? "#6f8981" : "#4b564b"} strokeWidth="1" opacity=".18" />
          <path d="M2 13h4m10-10h5" stroke="#eff2df" strokeWidth="1" opacity=".16" />
        </pattern>
        <filter id="pol-scene-bloom" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.3" result="softGlow" />
          <feMerge><feMergeNode in="softGlow" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="pol-scene-volumetric-soften" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <linearGradient id="pol-scene-atmosphere" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#9fb6d2" : hospital ? hospitalRecollapse ? "#b3c6d6" : hospitalDenial ? "#d6e5e8" : hospitalDay ? "#fff2c8" : "#eff8eb" : school ? "#fff0ca" : "#f6dfa7"} stopOpacity={hospitalRecollapse ? ".07" : night ? ".09" : ".16"} />
          <stop offset=".64" stopColor={night ? "#28364a" : "#eee4ce"} stopOpacity=".02" />
          <stop offset="1" stopColor={night ? "#070e18" : "#35443a"} stopOpacity={night ? ".28" : ".14"} />
        </linearGradient>
        <radialGradient id="pol-scene-warm-spill" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f4c77c" stopOpacity=".34" />
          <stop offset=".55" stopColor="#e5b773" stopOpacity=".12" />
          <stop offset="1" stopColor="#e5b773" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pol-scene-cool-spill" cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#c6d6df" stopOpacity=".20" />
          <stop offset=".62" stopColor="#a8c0d1" stopOpacity=".08" />
          <stop offset="1" stopColor="#a8c0d1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pol-scene-vignette">
          <stop offset=".42" stopColor="#202923" stopOpacity="0" />
          <stop offset="1" stopColor={night ? "#070d16" : "#29372e"} stopOpacity={night ? ".48" : ".20"} />
        </radialGradient>
        <pattern id="pol-scene-grain" width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M2 3h2v1H2zM11 8h1v2h-1zM6 15h2v1H6z" fill="#f8f0dc" opacity=".55" />
          <path d="M15 2h1v1h-1zM3 11h1v2H3z" fill="#15211d" opacity=".34" />
        </pattern>
      </defs>
      <rect x="0" y="-100" width="720" height="500" fill={hospital ? hospitalDay ? "#dbe5d9" : hospitalRecollapse ? "#aababc" : hospitalDenial ? "#bcc9cc" : "#cbd7d4" : night ? "#263443" : school ? "#c7d0c5" : "#d6d8c4"} />
      <rect x="0" y="-100" width="720" height="266" fill="url(#pol-scene-wall-material)" />
      {hospital ? <g><rect x="70" y="30" width="150" height="92" fill={hospitalDay ? "#7f9d97" : "#738b8c"} stroke="#576d70" strokeWidth="5" /><rect x="80" y="40" width="130" height="72" fill={hospitalDay ? "#d6e5d8" : "#bed0cc"} /><path d="M145 40v72M80 76h130" stroke="#839c9c" strokeWidth="5" /><path d="M91 52h36v18H91zM164 84h34v16h-34z" fill="#edd9a9" opacity={hospitalDay ? ".72" : ".38"} /><rect x="510" y="28" width="145" height="96" fill="#d2d8d0" stroke="#a5b2ac" strokeWidth="4" /><path d="M531 45h105M531 58h84M531 71h95" stroke="#748b82" strokeWidth="4" /><rect x="330" y="55" width="80" height="52" fill="#d9e2dc" stroke="#8a9c92" strokeWidth="4" /><path d="M342 82h16l7-14 11 27 9-18h17" fill="none" stroke="#8a5f59" strokeWidth="3" /></g>
        : night ? <g opacity=".9"><rect x="186" y="34" width="110" height="70" fill="#677588" /><rect x="194" y="42" width="94" height="55" fill="#d1b982" /><rect x="198" y="46" width="86" height="47" fill="#29394a" /><path d="M241 46v47M198 69h86" stroke="#697987" strokeWidth="5" />{state.stage === "ronda-tv" && <><rect x="404" y="91" width="124" height="67" fill="#20272a" stroke="#8c775d" strokeWidth="7" /><rect x="414" y="101" width="104" height="48" fill="#d9bd81" /><rect x="446" y="158" width="40" height="8" fill="#76604a" /><path d="M420 106h92v38h-92z" fill="#9b9f7c" /></>}</g>
        : school ? <g><rect x="30" y="48" width="274" height="112" fill="#9eac9f" /><rect x="46" y="66" width="55" height="48" fill="#d6ded0" /><rect x="119" y="66" width="55" height="48" fill="#d6ded0" /><rect x="192" y="66" width="55" height="48" fill="#d6ded0" /><rect x="317" y="39" width="2" height="130" fill="#687b70" /><path d="M319 42h115v62H319" fill="#b77a5f" /><rect x="341" y="58" width="70" height="19" fill="#eadcc2" /></g>
              : <g><rect x="26" y="22" width="150" height="96" fill="#bdc9c0" stroke="#8b9b8b" strokeWidth="4" /><rect x="36" y="32" width="130" height="76" fill="#aabeb5" /><path d="M101 32v76M36 70h130" stroke="#83958a" strokeWidth="5" /><rect x="180" y="0" width="10" height="164" fill="#a99577" /><rect x="190" y="0" width="530" height="13" fill="#f0e7d2" opacity=".75" /><rect x="20" y="135" width="244" height="9" fill="#9e795c" /><rect x="28" y="144" width="15" height="25" fill="#82634d" /><rect x="240" y="144" width="15" height="25" fill="#82634d" /><rect x="197" y="224" width="78" height="8" fill="#8b725d" /><rect x="205" y="232" width="61" height="25" fill="#b2a38e" /><rect x="216" y="230" width="30" height="8" fill="#e2d6bf" /><rect x="287" y="224" width="280" height="10" fill="#957557" /><rect x="305" y="234" width="10" height="36" fill="#806449" /><rect x="540" y="234" width="10" height="36" fill="#806449" /><rect x="350" y="185" width="74" height="39" fill="#ba966d" /><rect x="356" y="177" width="62" height="8" fill="#d4b17e" /><rect x="493" y="192" width="45" height="40" fill="#8a715b" /><rect x="497" y="185" width="36" height="12" fill="#c39b69" /></g>}
       {!night && !school && !hospital && <g className="pol-surface-shimmer pol-surface-shimmer-home" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
         <path d="M42 37h37v2H42zM45 41h2v19h-2zM104 94h45v2h-45z" fill="#fff0c7" opacity=".4" />
         <path d="M82 39h3v2h-3zM151 83h2v13h-2z" fill="#d4e3d8" opacity=".35" />
       </g>}
       {school && <g className="pol-surface-shimmer pol-surface-shimmer-school" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
         <path d="M49 69h24v2H49zM121 69h21v2H121zM194 69h25v2H194z" fill="#fff2d2" opacity=".42" />
         <path d="M50 72h2v16h-2zM123 72h2v12h-2zM196 72h2v17h-2z" fill="#edf2dd" opacity=".34" />
       </g>}
       {night && <g className="pol-surface-shimmer pol-surface-shimmer-night" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
         <path d="M201 48h24v2h-24zM202 52h2v13h-2z" fill="#d6e3e7" opacity=".34" />
         {state.stage === "ronda-tv" && <path d="M418 104h29v2h-29zM419 108h2v9h-2zM472 143h37v2h-37z" fill="#fff0c9" opacity=".42" />}
       </g>}
       {hospital && <g className="pol-surface-shimmer pol-surface-shimmer-hospital" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
         <path d="M84 43h42v2H84zM87 47h2v19h-2zM176 103h29v2h-29z" fill="#f2f5e4" opacity=".46" />
         <path d="M128 43h3v2h-3zM206 83h2v16h-2z" fill="#e0ede1" opacity=".32" />
       </g>}
       {!night && !school && !hospital && <g aria-hidden="true">
        <path d="M0 20h720M0 158h720" stroke="#9b9a83" strokeWidth="2" opacity=".4" />
        <rect x="602" y="24" width="72" height="92" fill="#a58f6e" stroke="#645e4e" strokeWidth="3" />
        <rect x="608" y="30" width="60" height="80" fill="#d6c6a2" />
        <path d="M612 100h52L638 67z" fill="#788477" />
        <path d="M612 100l15-21 13 13 12-19 12 27z" fill="#65796c" />
        <circle cx="650" cy="48" r="7" fill="#dfb971" />
        <path d="M616 104h44" stroke="#9b7753" strokeWidth="3" />
        <path d="M579 166v-25h5v-7h4v7h4v25h8v-15h5v15h7v-18h5v18" fill="#647663" />
        <path d="M574 166h52l-5 7h-42z" fill="#9b7657" />
        <rect x="0" y="160" width="720" height="7" fill="#9b927b" opacity=".35" />
      </g>}
      {night && <g aria-hidden="true" opacity=".85">
        <rect x="548" y="18" width="132" height="146" fill="#202c35" />
        <rect x="558" y="27" width="112" height="128" fill="#374553" />
        <path d="M558 42h112M558 53h112M558 64h112M558 75h112" stroke="#536071" strokeWidth="2" opacity=".6" />
        <path d="M558 155h112M572 155V42M654 155V42" stroke="#1c2730" strokeWidth="5" />
        <path d="M567 149h96" stroke="#778491" strokeWidth="2" opacity=".65" />
        <circle cx="647" cy="93" r="3" fill="#b39a6a" />
        <path d="M579 39v70M588 39v70" stroke="#6c7c87" strokeWidth="2" opacity=".48" />
        <path d="M558 164h112" stroke="#111b23" strokeWidth="5" />
        <path d="M0 166h720" stroke="#8e8b7e" strokeWidth="2" opacity=".25" />
      </g>}
      {school && <g aria-hidden="true">
        <path d="M0 165h720" stroke="#687b70" strokeWidth="4" />
        <path d="M0 170h720" stroke="#d0b78d" strokeWidth="2" opacity=".7" />
        <path d="M42 145h104v20H42zM52 136h83v9H52z" fill="#718475" />
        <path d="M47 151h94M67 145v20M117 145v20" stroke="#a0ac91" strokeWidth="3" />
      </g>}
      <rect y="166" width="720" height="200" fill="url(#pol-scene-floor-material)" />
      <rect y="166" width="720" height="200" fill={hospital || school ? "url(#pol-scene-stone-grain)" : "url(#pol-scene-wood-grain)"} opacity={hospital || school ? ".68" : ".34"} />
      <path d="M0 182h720" stroke={night ? "#514e4c" : "#8c917f"} strokeWidth="5" />
      {hospital
        ? <g aria-hidden="true" opacity=".5">
            <path d="M456 28h18v132h-18zM479 28h15v132h-15z" fill={hospitalDay ? "#d5dfd5" : "#afbfba"} />
            <path d="M456 28v132M494 28v132" stroke="#879b93" strokeWidth="2" />
            <path d="M0 183h720M0 276h720" stroke="#71847c" strokeWidth="2" opacity=".35" />
          </g>
        : school
          ? <g aria-hidden="true" opacity=".42">
              <path d="M0 204h720M0 237h720M0 270h720" stroke="#687666" strokeWidth="2" />
              <path d="M60 184l-28 116M190 184l-15 116M360 184v116M530 184l15 116M660 184l31 116" stroke="#788471" strokeWidth="2" />
            </g>
          : <g aria-hidden="true" opacity={night ? ".18" : ".32"}>
              <path d="M0 210h720M0 254h720" stroke={night ? "#c0ad8e" : "#7c725e"} strokeWidth="2" />
              <path d="M110 184v116M286 184v116M472 184v116M626 184v116" stroke={night ? "#c0ad8e" : "#817660"} strokeWidth="2" />
              <path d="M18 287h90M322 230h110M570 273h130" stroke={night ? "#ddc7a6" : "#d4c09d"} strokeWidth="2" opacity=".55" />
            </g>}
      {!school && !hospital && <path d="M190 101h95l92 64H132z" fill={night ? "#9db7d1" : "#f0d49a"} opacity={night ? ".08" : ".10"} />}
       {night && state.stage === "ronda-tv" && <>
         <path d="M420 106 592 164 414 228 366 170Z" fill="url(#pol-scene-light-beam)" opacity=".42" filter="url(#pol-scene-volumetric-soften)" pointerEvents="none" />
         <ellipse className="pol-scene-tv-spill" cx="460" cy="156" rx="165" ry="102" fill="url(#pol-scene-warm-spill)" filter="url(#pol-scene-bloom)" pointerEvents="none" />
       </>}
       {night && state.stage !== "ronda-tv" && <path d="M193 88 298 102 396 244 148 232Z" fill="url(#pol-scene-light-beam)" opacity=".18" filter="url(#pol-scene-volumetric-soften)" pointerEvents="none" />}
       {night && state.stage === "night-entry" && <g className="pol-entry-threshold-light" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
         <path d="M560 164h54l-52 70h-87z" fill="#b9cedc" opacity=".13" />
         <path d="M567 169h20l-34 44h-35z" fill="#d4dfdc" opacity=".08" />
       </g>}
       {school && <path d="M45 62 172 62 312 256 48 256Z" fill="url(#pol-scene-light-beam)" opacity=".28" filter="url(#pol-scene-volumetric-soften)" pointerEvents="none" />}
       {hospital && <path d="M84 42 204 42 300 248 116 248Z" fill="url(#pol-scene-light-beam)" opacity={hospitalRecollapse ? ".055" : hospitalDenial ? ".085" : hospitalDay ? ".26" : state.stage === "hospital-doctor" ? ".2" : ".13"} filter="url(#pol-scene-volumetric-soften)" pointerEvents="none" />}
      {night && state.stage !== "ronda-tv" && <path d="M185 100h112l126 132H122z" fill="url(#pol-scene-cool-spill)" pointerEvents="none" />}
       {!night && !school && !hospital && <>
         <path d="M184 118 381 166 300 276 74 188Z" fill="url(#pol-scene-light-beam)" opacity=".3" filter="url(#pol-scene-volumetric-soften)" pointerEvents="none" />
         <path d="M92 170h210l76 56H60z" fill="url(#pol-scene-warm-spill)" filter="url(#pol-scene-bloom)" pointerEvents="none" />
       </>}
       {hospital && <path d="M80 40h132v72H80z" fill="url(#pol-scene-cool-spill)" opacity={hospitalRecollapse ? ".14" : hospitalDenial ? ".26" : hospitalDay ? ".7" : ".38"} filter="url(#pol-scene-bloom)" pointerEvents="none" />}
      {night && state.stage === "kim-fight" && <g className="pol-scene-shot-detail" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
        <path d="M250 164h91l-34 49h-83z" fill="#d6ad77" opacity=".13" />
        <path d="M271 168h42l-22 31h-37z" fill="#f0d39a" opacity=".1" />
      </g>}
      {night && state.stage === "kim-wounded" && <g className="pol-scene-shot-detail" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
        <path d="M193 165h170l-63 38H212z" fill="#9eafc2" opacity=".09" />
        <path d="M224 168h66l-28 18h-45z" fill="#d2d6cd" opacity=".055" />
      </g>}
      {night && (state.stage === "family-crisis" || state.stage === "michelle-death") && <path className="pol-scene-shot-detail" d="M185 164h201l-52 34H204z" fill="#9fb3c6" opacity=".08" pointerEvents="none" />}
      {night && state.stage === "sirens" && <g className="pol-siren-lights" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
        <path d="M201 48h37v5h-37zM201 56h20v3h-20z" fill="#b65d4e" opacity=".34" />
        <path d="M244 48h38v5h-38zM260 57h22v3h-22z" fill="#6b89a4" opacity=".38" />
        <path d="M99 224h87v4H99zM113 231h61v3h-61z" fill="#b65d4e" opacity=".16" />
        <path d="M194 231h93v4h-93zM213 238h57v3h-57z" fill="#6b89a4" opacity=".17" />
      </g>}
      {night && state.stage === "zeraf-collapse" && <g className="pol-scene-shot-detail" aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
        <path d="M211 163h174l-38 30H228z" fill="#7e96ac" opacity=".085" />
        <path d="M256 166h77l-19 14h-49z" fill="#d0d4d1" opacity=".045" />
      </g>}
      {night && state.stage !== "sirens" && <g className="pol-night-motes"><rect x="303" y="84" width="2" height="2" fill="#d7d4bb" /><rect x="328" y="116" width="2" height="2" fill="#d7d4bb" /><rect x="352" y="65" width="2" height="2" fill="#d7d4bb" /></g>}
      {!school && !night && !hospital && <g className="pol-home-dust"><rect x="303" y="108" width="3" height="3" fill="#fbefce" /><rect x="582" y="76" width="2" height="2" fill="#fbefce" /><rect x="268" y="124" width="2" height="2" fill="#fbefce" /></g>}
      {hospital ? <g><rect x="218" y="204" width="300" height="22" fill="#dce5df" stroke="#82938c" strokeWidth="4" /><rect x="230" y="226" width="275" height="26" fill="#a6b9b3" /><rect x="246" y="251" width="10" height="25" fill="#72867f" /><rect x="485" y="251" width="10" height="25" fill="#72867f" /><rect x="340" y="192" width="90" height="16" fill="#d6dfda" /></g>
        : night ? <g><rect x="0" y="243" width="720" height="57" fill="#55514f" /><rect x="222" y="234" width="240" height="26" fill="#847a6e" /><rect x="241" y="216" width="204" height="25" fill="#a3937e" /><rect x="258" y="239" width="9" height="37" fill="#685c51" /><rect x="423" y="239" width="9" height="37" fill="#685c51" /></g>
          : school ? <g><rect x="0" y="240" width="720" height="60" fill="#879482" /><path d="M0 261h720M0 283h720" stroke="#758271" strokeWidth="3" /><rect x="510" y="105" width="150" height="7" fill="#778679" /><rect x="525" y="112" width="5" height="56" fill="#778679" /><rect x="640" y="112" width="5" height="56" fill="#778679" /></g>
             : state.stage === "pushup"
               ? <g><rect x="70" y="228" width="430" height="10" fill="#9a795c" /><rect x="80" y="238" width="410" height="32" fill="#b3a288" /><path d="M90 247h390M90 260h390" stroke="#9d8a70" strokeWidth="3" /><rect x="535" y="190" width="106" height="46" fill="#8a715b" /><rect x="541" y="183" width="94" height="12" fill="#c39b69" /><rect x="620" y="110" width="75" height="58" fill="#a3aa93" stroke="#8b9b8b" strokeWidth="4" /></g>
               : <g><rect x="287" y="224" width="280" height="10" fill="#957557" /><rect x="305" y="234" width="10" height="36" fill="#806449" /><rect x="540" y="234" width="10" height="36" fill="#806449" /><rect x="350" y="185" width="74" height="39" fill="#ba966d" /><rect x="356" y="177" width="62" height="8" fill="#d4b17e" /><rect x="47" y="174" width="103" height="11" fill="#9a795c" /><rect x="56" y="185" width="10" height="36" fill="#806449" /><rect x="132" y="185" width="10" height="36" fill="#806449" /><rect x="640" y="192" width="45" height="40" fill="#8a715b" /><rect x="644" y="185" width="36" height="12" fill="#c39b69" /></g>}
        <g className="pol-environment-detail" aria-hidden="true" shapeRendering="crispEdges" pointerEvents="none">
          {!hospital && !school && !night && state.stage !== "pushup" && <>
            {/* Fine upholstery and wood wear echo hand-painted household materials. */}
            <path d="M288 226h278M304 237v25M552 237v25M359 189h55M362 194v24M363 201h47" fill="none" stroke="#dfbc8c" strokeWidth="1.3" opacity=".54" />
            <path d="M294 231h5v2h-5zM555 231h6v2h-6zM367 187h3v2h-3zM402 222h5v2h-5z" fill="#e4c895" opacity=".72" />
            <path d="M357 197h2v5h-2zM419 201h2v7h-2zM49 177h95" stroke="#574a3c" strokeWidth="1" opacity=".5" />
            <path d="M645 189h30M648 200h3v2h-3zM671 207h4v2h-4z" fill="#634e3c" opacity=".52" />
          </>}
          {night && <>
            {/* Familiar furnishings remain intact; seams and soft scuffs read only at close scale. */}
            <path d="M243 220h199M250 224h183M267 242v15M425 242v15" fill="none" stroke="#d0b59a" strokeWidth="1.4" opacity=".54" />
            <path d="M251 220h6v2h-6zM427 220h7v2h-7zM269 246h3v4h-3zM420 247h3v4h-3z" fill="#d7b99a" opacity=".55" />
            <path d="M199 39h89M199 45h2v4h-2zM286 80h2v8h-2zM229 95h23" stroke="#9aabaf" strokeWidth="1.5" opacity=".42" />
            <path d="M192 164h95M438 164h90" stroke="#d1bea0" strokeWidth="1" opacity=".28" />
          </>}
          {school && <>
            {/* Quiet masonry joints and court scuffs add scale without competing with the figures. */}
            <path d="M34 53h62M105 53h73M185 53h89M32 119h43M95 119h64M178 119h82" stroke="#748479" strokeWidth="1.5" opacity=".48" />
            <path d="M45 57h3v2h-3zM171 116h4v2h-4zM262 61h3v2h-3z" fill="#e1dfcc" opacity=".62" />
            <path d="M0 251h84M92 251h47M563 272h71M647 272h53" stroke="#c7c3a4" strokeWidth="1.5" opacity=".34" />
            <path d="M78 276h5v2h-5zM354 285h4v2h-4zM599 246h4v2h-4zM168 291h2v4h-2z" fill="#596a5d" opacity=".44" />
          </>}
          {hospital && <>
            {/* Folded linen, restrained stitching, and bed hardware; no extra medical readouts. */}
            <path d="M231 210h267M235 214h255M246 229h245M261 235h216" fill="none" stroke="#f0f1e6" strokeWidth="1.5" opacity=".58" />
            <path d="M239 216h3v7h-3zM490 215h3v8h-3zM250 235h2v9h-2zM480 235h2v9h-2z" fill="#819890" opacity=".48" />
            <path d="M248 252h4v2h-4zM484 252h4v2h-4zM256 267h4v3h-4zM480 267h4v3h-4z" fill="#61766f" opacity=".66" />
            <path d="M532 181h62M539 191h43M550 198h34" stroke="#72877e" strokeWidth="1.2" opacity=".54" />
            <path d="M544 183h3v2h-3zM587 188h3v2h-3zM546 200h2v2h-2z" fill="#e9ebdf" opacity=".8" />
          </>}
        </g>
        {state.stage === "dinner" && <g className="pol-stage-detail pol-dinner-tableware" aria-hidden="true" shapeRendering="crispEdges">
          <path d="M341 227h3v-1h3v-1h12v1h3v1h3v2h-3v1h-21zM440 227h3v-1h3v-1h12v1h3v1h3v2h-3v1h-21z" fill="#ded6c1" stroke="#837960" strokeWidth="1" />
          <path d="M346 227h13v2h-13zM445 227h13v2h-13z" fill="#b6a27f" opacity=".66" />
          <path d="M383 226h8v3h-8zM386 223h2v3h-2zM487 226h8v3h-8zM490 223h2v3h-2z" fill="#9c8f72" />
          <path d="M384 225h6v1h-6zM488 225h6v1h-6z" fill="#e6ddc6" />
        </g>}
        {state.stage === "pushup" && <g className="pol-stage-detail pol-exercise-rug-detail" aria-hidden="true" shapeRendering="crispEdges">
          <path d="M90 241h390M91 267h388" stroke="#e1cfad" strokeWidth="2" opacity=".58" />
          <path d="M101 245v3M120 245v3M139 245v3M158 245v3M177 245v3M196 245v3M215 245v3M234 245v3M253 245v3M272 245v3M291 245v3M310 245v3M329 245v3M348 245v3M367 245v3M386 245v3M405 245v3M424 245v3M443 245v3M462 245v3" stroke="#806c57" strokeWidth="1" opacity=".42" />
          <path d="M98 256h25M438 256h31M91 271h7v2h-7zM474 271h6v2h-6z" fill="#d8c3a0" opacity=".48" />
        </g>}
       {!night && !school && !hospital && state.stage !== "pushup" && <g aria-hidden="true" opacity=".45">
         <path d="M287 224h280v10H287zM47 174h103v11H47zM350 185h74v39h-74zM640 192h45v40h-45z" fill="url(#pol-scene-wood-grain)" />
         <path d="M296 226h258M54 176h88M357 187h60" stroke="#f2d19a" strokeWidth="1.5" opacity=".38" />
       </g>}
      {hospital && <g aria-hidden="true">
        <rect x="530" y="177" width="68" height="27" fill="#d6dfd9" stroke="#879a91" strokeWidth="3" />
        <path d="M536 182h56M536 188h42" stroke="#9aaba2" strokeWidth="2" />
        <path d="M538 204v9M590 204v9" stroke="#697e77" strokeWidth="3" />
        <rect x="548" y="166" width="14" height="10" fill="#eef0df" stroke="#a5b3a7" strokeWidth="2" />
        <path d="M553 168h4v4h-4z" fill="#a6b6a9" />
      </g>}
       {/* Hand-built scene details: lived-in household objects, depth planes, and motivated light. */}
       {!hospital && !school && !night && <g aria-hidden="true" shapeRendering="crispEdges">
         <path d="M34 119h126v5H34z" fill="#d5c39d" opacity=".76" />
         <path d="M44 124h5v18h-5zM146 124h5v18h-5z" fill="#786650" />
         <rect x="57" y="91" width="28" height="24" fill="#60786c" stroke="#574c3b" strokeWidth="3" />
         <path d="M61 96h20v14H61z" fill="#aeb797" />
         <path d="M63 107l6-6 5 4 4-3 3 5" fill="none" stroke="#53665b" strokeWidth="2" />
         <rect x="93" y="102" width="23" height="13" fill="#c18b5c" />
         <path d="M97 100h14v3H97zM100 96h8v4h-8z" fill="#e3c585" />
         <path d="M28 168h112M585 167h105" stroke="#d9c59c" strokeWidth="3" opacity=".4" />
         <path d="M40 169v42M128 169v42M594 168v38M679 168v38" stroke="#51483b" strokeWidth="3" opacity=".42" />
         <path d="M16 294h82M612 292h85" stroke="#d6c7a3" strokeWidth="2" opacity=".2" />
         <path d="M278 225h298v3H278zM286 235h7v28h-7zM559 235h7v28h-7z" fill="#d8b27d" opacity=".56" />
         <rect x="344" y="181" width="6" height="36" fill="#e0c18e" opacity=".45" />
       </g>}
       {night && <g aria-hidden="true" shapeRendering="crispEdges">
         {/* The small home's familiar geometry remains visible under the colder night light. */}
         <path d="M0 164h720v5H0z" fill="#a99c82" opacity=".32" />
         <rect x="196" y="40" width="90" height="56" fill="#29394a" stroke="#8795a1" strokeWidth="3" />
         <path d="M240 42v52M198 68h86" stroke="#72808a" strokeWidth="3" />
         <path d="M201 46h35v19h-35z" fill="#718393" opacity=".22" />
         <path d="M0 298h720v8H0z" fill="#252b2b" opacity=".6" />
         <path d="M221 258h243M243 266h198" stroke="#c1ab88" strokeWidth="2" opacity=".3" />
         {state.stage !== "ronda-tv" && <g opacity=".82">
           <path d="M160 178h16v64h-16zM174 176h7v70h-7z" fill="#473e39" />
           <path d="M180 177h47v7h-47zM181 238h61v8h-61z" fill="#705949" />
           <rect x="181" y="186" width="52" height="49" fill="#5b4a3e" />
           <path d="M187 191h39v38h-39z" fill="#786754" />
           <path d="M191 196h30M191 202h30M191 208h21" stroke="#c2a77f" strokeWidth="2" opacity=".45" />
         </g>}
         <path d="M0 309h720v36H0z" fill="#222728" opacity=".24" />
       </g>}
      {night && state.stage === "night-entry" && <g className="pol-entry-threshold" aria-hidden="true" shapeRendering="crispEdges">
        {/* The open threshold is a frame and light source only: no new entrant or equipment. */}
        <path d="M548 20h128v146H548z" fill="#17232a" stroke="#978365" strokeWidth="5" />
        <path d="M557 28h58v132h-58z" fill="#627782" />
        <path d="M562 33h48v122h-48z" fill="#334650" />
        <path d="M609 30l54 14v100l-54 14z" fill="#76634f" stroke="#3f403a" strokeWidth="4" />
        <path d="M616 42l39 10v29l-39-7zM616 91l39 1v38l-39 10z" fill="#625442" stroke="#9c8562" strokeWidth="2" />
        <path d="M620 47l31 8v19l-31-6zM620 99l31 1v27l-31 11z" fill="#847056" />
        <path d="M612 35l3 1v116l-3 1zM650 48h4v2h-4zM648 137h4v2h-4z" fill="#c0a77c" />
        <path d="M548 160h128v7H548z" fill="#b2a080" />
        <path d="M551 158h122v2H551zM556 166h108v2H556z" fill="#d0bd98" opacity=".72" />
        <path d="M560 164 615 164 543 232 459 232Z" fill="#b9ccda" opacity=".11" />
      </g>}
       {school && <g aria-hidden="true" shapeRendering="crispEdges">
         <path d="M0 40h720v8H0z" fill="#e1d4b9" opacity=".42" />
         <rect x="45" y="68" width="54" height="45" fill="#c7d2c5" stroke="#718275" strokeWidth="3" />
         <path d="M72 70v41M47 91h50" stroke="#829385" strokeWidth="2" />
         <path d="M333 82h80v4h-80zM333 88h55v3h-55z" fill="#d6c9ad" opacity=".7" />
         <path d="M28 218h664" stroke="#d9c79e" strokeWidth="2" opacity=".23" />
         <path d="M30 294h660" stroke="#44564b" strokeWidth="8" opacity=".25" />
         <path d="M44 235h90M510 220h120" stroke="#e2d3ad" strokeWidth="2" opacity=".24" />
       </g>}
       {hospital && <g aria-hidden="true" shapeRendering="crispEdges">
         <path d="M22 164h676v5H22z" fill="#f0f0dc" opacity=".55" />
         <path d="M40 174h132v5H40zM548 171h115v4H548z" fill="#eef1e6" opacity=".54" />
         <rect x="314" y="34" width="111" height="5" fill="#92a59d" opacity=".52" />
         <path d="M320 39v10M419 39v10" stroke="#92a59d" strokeWidth="3" />
         <path d="M18 290h684v8H18z" fill="#71847c" opacity=".23" />
         <path d="M252 230h224" stroke="#f5f3e5" strokeWidth="3" opacity=".8" />
       </g>}
       {/* Foreground framing gives the camera a quiet, physical point of view. */}
       {night
         ? <g aria-hidden="true" opacity=".58"><path d="M0 0h30v300H0zM0 0h720v12H0z" fill="#10191e" /><path d="M0 300h720v66H0z" fill="#171e20" /><path d="M18 14v278M702 14v278" stroke="#b4a27f" strokeWidth="2" opacity=".18" /></g>
         : <g aria-hidden="true" opacity=".24"><path d="M0 0h720v6H0zM0 294h720v6H0z" fill={hospital ? "#62776f" : school ? "#657767" : "#74664e"} /><path d="M12 9v280M708 9v280" stroke={hospital ? "#dbe7dd" : "#f0ddba"} strokeWidth="2" opacity=".5" /></g>}
      {characters.map((person, i) => <PixelPerson key={`${person.kind}-${person.variant ?? i}`} {...person} delay={i * 75} />)}
      {hospital && <path d="M118 182h60m-30-30v30" stroke="#687d73" strokeWidth="4" />}
       <rect className={`pol-scene-grade pol-scene-grade-${state.scene}`} x="0" y="-100" width="720" height="500" fill="url(#pol-scene-grade-wash)" pointerEvents="none" />
       <rect x="0" y="-100" width="720" height="500" fill="url(#pol-scene-atmosphere)" pointerEvents="none" />
      <rect x="0" y="-100" width="720" height="500" fill="url(#pol-scene-grain)" opacity={night ? ".08" : ".10"} pointerEvents="none" />
      <rect x="0" y="-100" width="720" height="500" fill="url(#pol-scene-vignette)" pointerEvents="none" />
    </svg>
  );
}

function Stat({ label, value, testId }: { label: string; value: string | number; testId: string }) {
  return <div className="pol-stat" data-testid={testId}><span>{label}</span><strong>{value}</strong></div>;
}

function Meter({ label, value, testId, tone }: { label: string; value: number; testId: string; tone: "health" | "opponent" }) {
  return <div className={`pol-meter pol-meter-${tone}`} data-testid={testId}>
    <div><span>{label}</span><b>{value}/100</b></div>
    <progress max={100} value={value} aria-label={`${label}: ${value} из 100`} />
  </div>;
}

function actionLabel(state: GameState): string {
  if (state.dialogue) return "Продолжить";
  if (state.stage === "school-arrival") return "Подойти к однокласснику";
  if (state.stage === "school-fight") return state.combatRound >= 3 ? "Принять случившееся" : "Выбрать движение";
  if (state.stage === "dinner") return state.choice ? "Продолжить вечер" : "Обдумать ответ";
  if (state.stage === "pushup") return state.pushupCollapsed ? "Слушать родителей" : ROUTINE_COPY.train;
  if (state.stage === "ronda-tv") return "Наблюдать";
  if (state.stage === "hospital-wake") return "Открыть глаза";
  if (state.stage === "chapter-one-end") return state.screen === "night-end" ? "Вернуться в меню" : "Продолжить";
  if (state.stage === "prologue-end") return "Закрыть старый пролог";
  return "Продолжить";
}

const CINEMATIC_STAGE_LABELS: Partial<Record<GameState["stage"], string>> = {
  family: "Семейный вечер",
  "school-arrival": "Школьный двор",
  "school-fight": "Поражение",
  dinner: "Разговор за ужином",
  pushup: "Первая попытка",
  "parent-conversation": "Тихий разговор",
  "ronda-tv": "Поздний телевизор",
  "night-entry": "Незваные гости",
  "ronda-crisis": "Трагедия в доме",
  "kim-fight": "Сопротивление Кима",
  "kim-wounded": "После схватки",
  "family-crisis": "Семья в опасности",
  "michelle-death": "Семья в опасности",
  sirens: "Сирены",
  "zeraf-collapse": "Тишина",
  "hospital-wake": "Больничная палата",
  "hospital-doctor": "Разговор с врачом",
  "hospital-denial": "Это был кошмар?",
  "hospital-recollapse": "Снова темнота",
  "hospital-next-day": "Следующее утро",
  "chapter-one-end": "Клиффхэнгер",
};

function DialoguePortrait({ state }: { state: GameState }) {
  const portrait = state.dialogue?.portrait ?? "narrator";
  if (portrait === "narrator") {
    return <div className="pol-dialog-portrait pol-narrator-portrait" aria-hidden="true"><span>✦</span><i /></div>;
  }
  return (
    <svg className="pol-dialog-portrait" viewBox="0 0 48 68" aria-hidden="true">
      <PixelPerson kind={portrait} x={24} y={64} scale={.78} talking={false} />
    </svg>
  );
}

function CinematicScreen({ state, onEvent }: { state: GameState; onEvent: GameViewProps["onEvent"] }) {
  const [playbackSettings, setPlaybackSettings] = useState(readCinematicSettings);
  const autoPlay = playbackSettings.autoPlay;
  const textSpeed = playbackSettings.textSpeed;
  const updatePlaybackSettings = (patch: { autoPlay?: boolean; textSpeed?: CinematicTextSpeed }) => {
    setPlaybackSettings(updateCinematicSettings(patch));
  };
  const advancedLineRef = useRef<string | null>(null);
  const lineKey = `${state.stage}:${state.dialogueQueue.length}:${state.dialogue?.speaker ?? ""}:${state.dialogue?.text ?? "choice"}`;
  const advanceCurrentBlock = useCallback(() => {
    if (state.paused || state.dialogueChoices.length > 0 || advancedLineRef.current === lineKey) return;
    advancedLineRef.current = lineKey;
    onEvent({ type: "advance" });
  }, [lineKey, onEvent, state.dialogueChoices.length, state.paused]);
  const autoEligible = autoPlay && canAutoAdvanceCinematic(state);

  useEffect(() => {
    if (!autoEligible || !state.dialogue) return;
    const delay = cinematicLineDelay(state.dialogue.text, textSpeed, state.stage);
    const timer = window.setTimeout(advanceCurrentBlock, delay);
    return () => window.clearTimeout(timer);
  }, [advanceCurrentBlock, autoEligible, state.dialogue?.text, state.stage, textSpeed]);

  const maySkip = state.seenStages.includes(state.stage);
  const speaker = state.dialogue?.speaker ?? (state.dialogueChoices.length > 0 ? "Выберите реплику" : "Рассказчик");
  const text = state.dialogue?.text ?? (state.dialogueChoices.length > 0 ? "Выберите, как Зераф ответит. События главы останутся прежними." : "Кадр этой сцены уже просмотрен.");
  const selectedChoice = state.choice
    ? Object.values(DIALOGUE_CHOICES).flat().find((option) => option.id === state.choice)
    : undefined;
  return (
    <main className={`pol pol-cinematic${state.paused ? " is-paused" : ""}`} data-testid="screen-cinematic">
      <div className="pol-shell">
        <header className="pol-header">
          <div className="pol-brand"><span className="pol-brand-mark">Ж</span><span>ЦЕНА ЖИЗНИ</span></div>
          <span className="pol-date">СЮЖЕТНОЕ ВСТУПЛЕНИЕ · ГЛАВА 1</span>
        </header>
        <section className="pol-frame pol-cinema-frame">
          <div className={`pol-cinema-art pol-grade-${state.scene}`}>
            <SceneArt state={state} />
            <SceneEffects mood={state.scene} paused={state.paused} />
            <span className="pol-location">{state.scene === "hospital" ? "БОЛЬНИЦА" : state.scene === "school" ? "ШКОЛА" : state.scene === "night" ? "ДОМ · НОЧЬ" : "ДОМ ЗЕРАФА"}</span>
            <span className="pol-cinema-shot">{CINEMATIC_STAGE_LABELS[state.stage] ?? "СЦЕНА"}</span>
          </div>
          <div className="pol-cinema-copy">
            <div className="pol-cinema-heading">
              <span>ПЕРВАЯ ГЛАВА</span>
              <strong>{CINEMATIC_STAGE_LABELS[state.stage] ?? "Сюжетная сцена"}</strong>
            </div>
            {state.paused
              ? <div className="pol-cinema-paused" role="status">Пауза</div>
              : <div className="pol-dialog pol-cinema-dialog" aria-live="polite" data-testid="status-dialog">
                <DialoguePortrait state={state} />
                <div className="pol-cinema-dialog-copy">
                  <span className="pol-speaker">{speaker}</span>
                  <p>{text}</p>
                </div>
              </div>}
            {selectedChoice && state.dialogue && <div className="pol-choice-feedback" role="status" data-testid="status-selected-choice">
              <span>ВЫБРАНО</span><strong>{selectedChoice.label}</strong>
            </div>}
            {!state.paused && state.dialogueChoices.length > 0 && <section className="pol-dialogue-choices" aria-label="Варианты ответа" data-testid="panel-dialogue-choices">
              <span className="pol-dialogue-choices-title">КАК ОТВЕТИТЬ</span>
              {state.dialogueChoices.map((option, index) => <button
                key={option.id}
                type="button"
                className={`pol-dialogue-choice${index === state.selectedChoiceIndex ? " is-selected" : ""}`}
                data-testid={`button-dialogue-choice-${option.id}`}
                aria-pressed={index === state.selectedChoiceIndex}
                onFocus={() => { if (index !== state.selectedChoiceIndex) onEvent({ type: "move-choice", direction: index > state.selectedChoiceIndex ? 1 : -1 }); }}
                onClick={() => onEvent({ type: "select-choice", id: option.id })}
              >
                <span className="pol-choice-number">{index + 1}</span><span>{option.label}</span><span className="pol-choice-arrow" aria-hidden="true">›</span>
              </button>)}
            </section>}
            <div className="pol-playback-controls" aria-label="Настройки показа истории" data-testid="panel-playback-controls">
              <label className="pol-auto-toggle">
                <input
                  type="checkbox"
                  data-testid="toggle-auto-play"
                  checked={autoPlay}
                  onChange={(event) => updatePlaybackSettings({ autoPlay: event.target.checked })}
                />
                <span>Авто</span>
              </label>
              <label className="pol-playback-speed">
                <span>Скорость текста</span>
                <select
                  data-testid="select-text-speed"
                  value={textSpeed}
                  onChange={(event) => updatePlaybackSettings({ textSpeed: Number(event.target.value) as CinematicTextSpeed })}
                >
                  {CINEMATIC_TEXT_SPEEDS.map((speed) => (
                    <option key={speed} value={speed}>{speed === 1 ? "Обычная" : `${speed}×`}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="pol-cinema-actions">
              <button className="pol-button" data-testid="button-pause" onClick={() => onEvent({ type: "toggle-pause" })}>{state.paused ? "Продолжить" : "Пауза"}</button>
              {maySkip && <button className="pol-button" data-testid="button-skip-scene" disabled={state.paused} onClick={() => onEvent({ type: "skip-scene" })}>Пропустить просмотренную сцену</button>}
              {state.dialogueChoices.length === 0 && <button
                className="pol-button primary"
                data-testid="button-cutscene-next"
                aria-label={state.dialogue ? autoPlay ? "Ускорить текущую реплику" : "Следующая реплика" : "Продолжить сцену"}
                disabled={state.paused}
                onClick={advanceCurrentBlock}
              >{state.dialogue ? autoPlay ? "Ускорить" : "Далее" : "Продолжить"} <span aria-hidden="true">›</span></button>}
            </div>
            <AudioControls />
            {state.actionMessage && <p className="pol-cinema-warning" role="alert">{state.actionMessage}</p>}
            <p className="pol-cinema-hint">{state.paused ? "Нажми «Продолжить», чтобы возобновить сцену." : state.dialogueChoices.length > 0 ? "↑ / ↓ — выбрать · Enter — подтвердить · 1–2 — быстрый выбор." : "Авто ждёт паузу для чтения · Enter / пробел / E — перейти дальше. Управление Зерафом отключено."}</p>
          </div>
        </section>
      </div>
    </main>
  );
}

function ChapterEndScreen({ state }: { state: GameState }) {
  return (
    <main className="pol pol-cinematic" data-testid="screen-chapter-end">
      <div className="pol-shell">
        <header className="pol-header">
          <div className="pol-brand"><span className="pol-brand-mark">Ж</span><span>ЦЕНА ЖИЗНИ</span></div>
          <span className="pol-date">ГЛАВА ПЕРВАЯ · ЗАВЕРШЕНА</span>
        </header>
        <section className="pol-frame pol-chapter-end">
          <div className="pol-cinema-art pol-grade-hospital">
            <SceneArt state={state} />
            <SceneEffects mood="hospital" />
            <span className="pol-location">БОЛЬНИЦА</span>
            <span className="pol-end-marker">КОНЕЦ ПЕРВОЙ ГЛАВЫ</span>
          </div>
          <div className="pol-chapter-end-copy">
            <span>ПРОБУЖДЕНИЕ</span>
            <h1>Зераф открывает глаза.</h1>
            <p>На следующий день Зераф снова просыпается в больничной палате. Ответов о семье пока нет.</p>
            <AudioControls />
            {state.actionMessage && <p className="pol-cinema-warning" role="alert">{state.actionMessage}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}

function initialManagementTab(): "schedule" | "shop" | "bag" {
  if (import.meta.env.DEV) {
    const preview = new URLSearchParams(window.location.search).get("preview");
    if (preview === "shop") return "shop";
    if (preview === "bag") return "bag";
  }
  return "schedule";
}

export default function GameView({ state, hasSave, onEvent }: GameViewProps) {
  const moveTimer = useRef<number | null>(null);
  const [managementTab, setManagementTab] = useState<"schedule" | "shop" | "bag" | null>(() => initialManagementTab());
  useEffect(() => () => { if (moveTimer.current !== null) window.clearInterval(moveTimer.current); }, []);

  const interact = (target?: FamilyMemberId | "console" | "school-exit" | "bed" | "table") => onEvent({ type: "interact", target });
  const startMove = (direction: -1 | 1) => {
    if (moveTimer.current !== null) window.clearInterval(moveTimer.current);
    onEvent({ type: "move", direction, elapsedMs: 80 });
    moveTimer.current = window.setInterval(() => onEvent({ type: "move", direction, elapsedMs: 55 }), 55);
  };
  const stopMove = () => {
    if (moveTimer.current !== null) window.clearInterval(moveTimer.current);
    moveTimer.current = null;
  };

  if (!state || state.screen === "title") {
    return (
      <main className="pol">
        <div className="pol-shell">
           <header className="pol-header"><div className="pol-brand"><span className="pol-brand-mark">Ж</span><span>история одной семьи</span></div><span className="pol-date">ГЛАВА ПЕРВАЯ · ДЕНЬ 1</span></header>
          <section className="pol-frame pol-title" data-testid="screen-title">
            <svg className="pol-title-art" viewBox="0 0 900 650" role="img" aria-label="Тихий семейный вечер в квартире" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
              <rect width="900" height="650" fill="#c5d0c0" /><rect y="350" width="900" height="300" fill="#a4a891" />
              <rect x="520" y="72" width="300" height="220" fill="#899e91" stroke="#687c71" strokeWidth="10" /><rect x="540" y="92" width="260" height="180" fill="#bed0c2" />
              <path d="M544 226h24v-38h25v-22h30v50h24v-62h32v43h28v-31h30v61h42v38H544z" fill="#80968c" opacity=".38" />
              <path d="M548 245h34v-12h18v12h50v-21h20v21h32v-13h20v13h77v22H548z" fill="#d7c89f" opacity=".28" />
              <path d="M670 92v180M540 182h260" stroke="#83998c" strokeWidth="12" /><rect x="544" y="96" width="252" height="82" fill="#d8b679" opacity=".8" />
              <path d="M498 67h344v10H498zM502 78v197M836 78v197" fill="#5e6659" opacity=".4" />
              <path d="M505 83h15v17h-15zM505 107h15v27h-15zM819 88h13v24h-13zM819 119h13v20h-13z" fill="#b47358" />
              <path d="M509 86h4v10h-4zM822 92h3v15h-3zM509 113h3v17h-3z" fill="#d39a72" opacity=".7" />
              <rect x="0" y="310" width="900" height="28" fill="#b9aa8b" /><rect x="0" y="338" width="900" height="12" fill="#8c7964" />
              <path d="M0 309h900M0 344h900" stroke="#7c705c" strokeWidth="3" opacity=".34" />
              <rect x="63" y="265" width="230" height="26" fill="#8c7055" /><rect x="75" y="291" width="18" height="87" fill="#715b48" /><rect x="264" y="291" width="18" height="87" fill="#715b48" />
              <path d="M78 274h199M83 285h185M87 296v71M270 296v70" stroke="#d7b68a" strokeWidth="2" opacity=".52" />
              <path d="M92 267h53v2H92zM204 269h54v2h-54zM105 278h38v2h-38z" fill="#493e35" opacity=".4" />
              <rect x="405" y="403" width="358" height="25" fill="#987758" /><rect x="427" y="428" width="16" height="95" fill="#725a43" /><rect x="717" y="428" width="16" height="95" fill="#725a43" />
              <path d="M413 408h342M420 415h320M433 430v84M729 430v84" stroke="#d9b888" strokeWidth="2" opacity=".55" />
              <path d="M432 407h5v2h-5zM621 411h8v2h-8zM744 419h7v2h-7z" fill="#614a39" opacity=".56" />
              <path d="M238 529h605v55H238z" fill="#7c5c49" opacity=".22" />
              <path d="M246 522h588v47H246z" fill="#8d7058" opacity=".62" />
              <path d="M255 529h570v31H255z" fill="#a78363" opacity=".7" />
              <path d="M262 533h554M262 540h554M262 547h554" stroke="#d0ae83" strokeWidth="2" opacity=".38" />
              <path d="M252 525h579M252 566h579" stroke="#e3c49a" strokeWidth="3" opacity=".48" />
              <rect x="0" y="350" width="900" height="300" fill="url(#titleFloor)" opacity=".28" />
              <rect x="0" y="0" width="900" height="650" fill="url(#titleWarmth)" pointerEvents="none" />
              <g className="pol-title-family">
                <PixelPerson kind="zeraf" ageStageId="age-9" x={345} y={527} scale={1.5} />
                <PixelPerson kind="kim" x={565} y={505} scale={1.65} />
                <PixelPerson kind="michelle" x={677} y={508} scale={1.5} />
                <PixelPerson kind="ronda" x={779} y={509} scale={1.4} />
              </g>
              <rect x="60" y="112" width="190" height="116" fill="#a3aa93" /><rect x="73" y="125" width="164" height="90" fill="#c9c5aa" /><rect x="93" y="142" width="40" height="55" fill="#81918a" /><rect x="155" y="142" width="62" height="5" fill="#8b7459" /><rect x="155" y="161" width="62" height="5" fill="#8b7459" /><rect x="155" y="180" width="52" height="5" fill="#8b7459" />
               <rect x="0" y="0" width="900" height="650" fill="url(#titleFade)" /><defs>
                 <linearGradient id="titleFade"><stop offset="0" stopColor="#e5e2d5" stopOpacity=".42" /><stop offset=".32" stopColor="#e5e2d5" stopOpacity=".2" /><stop offset=".72" stopColor="#e5e2d5" stopOpacity=".035" /><stop offset="1" stopColor="#e5e2d5" stopOpacity="0" /></linearGradient>
                 <linearGradient id="titleFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4c39d" /><stop offset=".6" stopColor="#706954" /><stop offset="1" stopColor="#46534a" /></linearGradient>
                 <radialGradient id="titleWarmth" cx="69%" cy="29%" r="56%"><stop offset="0" stopColor="#f6d493" stopOpacity=".22" /><stop offset=".55" stopColor="#e5bf7e" stopOpacity=".08" /><stop offset="1" stopColor="#d4c69f" stopOpacity="0" /></radialGradient>
               </defs>
            </svg>
            <div className="pol-title-copy">
              <p className="pol-kicker">ПЕРВАЯ ГЛАВА · ДЕНЬ 1</p>
              <h1>ЦЕНА<br />ЖИЗНИ</h1>
              <p className="pol-title-sub">Обычная семья. Тёплый дом. И детство, в котором Зераф только учится быть сильнее.</p>
              <div className="pol-actions">
                {hasSave && <button className="pol-button primary" data-testid="button-continue" onClick={() => onEvent({ type: "continue" })}>Продолжить</button>}
                <button className={`pol-button ${hasSave ? "" : "primary"}`} data-testid="button-new-game" onClick={() => onEvent({ type: hasSave ? "reset" : "continue" })}>{hasSave ? "Начать заново" : "Начать историю"}</button>
              </div>
                <AudioControls />
                <div className="pol-title-foot">ЗЕРАФ · {ZERAF_AGE_STAGES["age-9"].ageYears} ЛЕТ · {ZERAF_AGE_STAGES["age-9"].heightCm} СМ · {ZERAF_AGE_STAGES["age-9"].weightKg} КГ<br />ВСТУПИТЕЛЬНЫЕ СЦЕНЫ ПРОХОДЯТ ПО ПОРЯДКУ · УПРАВЛЕНИЕ ПЕРСОНАЖЕМ ОТКЛЮЧЕНО</div>
            </div>
          </section>
        </div>
      </main>
    );
  }
  if (state.screen === "cinematic") return <CinematicScreen state={state} onEvent={onEvent} />;
  if (state.screen === "chapter-end") return <ChapterEndScreen state={state} />;

  const isFamily = state.scene === "home" && state.stage === "family";
  const isNight = state.scene === "night";
  const isHospital = state.scene === "hospital";
  const isSchoolFight = state.stage === "school-fight";
  const isChapterEnd = state.stage === "chapter-one-end" && state.screen === "night-end";
  const showRoomNavigation = state.navigationEnabled && state.screen === "playing" && state.scene === "home";
  const showFamilyRoster = state.scene === "home" && state.stage === "family" && !showRoomNavigation;
  const canSchool = household.every((person) => state.familyTalked.includes(person));
  const cinematicStages = new Set<GameState["stage"]>(["parent-conversation", "ronda-tv", "night-entry", "ronda-crisis", "kim-fight", "kim-wounded", "michelle-death", "sirens", "zeraf-collapse", "hospital-wake", "hospital-doctor", "hospital-denial", "hospital-recollapse", "hospital-next-day", "chapter-one-end"]);
  const stageTitle = isHospital ? "Больница" : isNight ? "Поздняя ночь" : state.scene === "school" ? "Школьный двор" : state.stage === "dinner" ? "Ужин" : state.stage === "parent-conversation" ? "Разговор родителей" : "Дом";
  const debugKimFightOutfit = import.meta.env.DEV && new URLSearchParams(window.location.search).get("preview") === "kim-fight";
  const isDialogueOnly = Boolean(state.dialogue);
  const showMovement = !showRoomNavigation && !isNight && !isHospital && !isSchoolFight && !cinematicStages.has(state.stage);
  const canPlan = isFamily && !state.dialogue && state.timeOfDay < 12 * 60 + 30;

  return (
    <main className="pol">
      <div className="pol-shell">
        <header className="pol-header">
          <div className="pol-brand"><span className="pol-brand-mark">Ж</span><span>ЦЕНА ЖИЗНИ</span></div>
          <span className="pol-date">{isHospital ? "ПОСЛЕ НОЧИ" : <>ДЕНЬ {state.day} <span aria-hidden="true">·</span> {String(Math.floor(state.timeOfDay / 60)).padStart(2, "0")}:{String(state.timeOfDay % 60).padStart(2, "0")}</>}</span>
        </header>
        <section className="pol-frame pol-game pol-enter" data-testid="screen-game">
          <div className="pol-main">
            <div className="pol-hud" data-testid="status-player">
              <div className="pol-hud-name"><strong>ЗЕРАФ</strong><small>{ZERAF_AGE_STAGES[state.zerafAgeStageId].ageYears} лет · {stageTitle}</small></div>
              <div className="pol-vitals">
                <div className="pol-vital" data-testid="status-energy"><span>Энергия</span><b>{state.energy}</b></div>
                <div className="pol-vital" data-testid="status-fatigue"><span>Усталость</span><b>{state.fatigue}</b></div>
                <div className="pol-vital" data-testid="status-hunger"><span>Голод</span><b>{state.hunger}</b></div>
                <div className="pol-vital" data-testid="status-mood"><span>Настроение</span><b>{state.mood}</b></div>
                <div className="pol-vital" data-testid="status-money"><span>Деньги</span><b>{state.money} ₽</b></div>
              </div>
            </div>
            <div className="pol-scene-wrap">
              <div className={`pol-scene pol-grade-${state.scene}${showRoomNavigation ? " pol-scene-room" : isNight ? " pol-night" : isHospital ? " pol-hospital" : ""}`} data-testid="scene-illustration">
                {showRoomNavigation
                  ? <RoomNavigationScene state={state} onEvent={onEvent} />
                  : <><SceneArt state={state} kimFightOutfit={debugKimFightOutfit} /><SceneEffects mood={state.scene} paused={state.paused} /><span className="pol-location">{isHospital ? "БОЛЬНИЦА" : isNight ? state.stage === "ronda-tv" ? "ГОСТИНАЯ · ПОЗДНО" : "ДОМ · НОЧЬ" : state.scene === "school" ? "ШКОЛА" : "ДОМ ЗЕРАФА"}</span></>}
              </div>
            </div>
            {showFamilyRoster && <div className="pol-people" aria-label="Семья">
              {(["zeraf", "kim", "michelle", "ronda"] as FamilyMemberId[]).map((id) => {
                const member = FAMILY[id];
                const isTalked = state.familyTalked.includes(id);
                const contents = <>
                  <strong>{member.name}{member.age ? ` · ${member.age}` : ""}</strong>
                  <span>{member.heightCm} см{member.weightKg ? ` · ${member.weightKg} кг` : ""}</span>
                  <span>{member.description}</span>
                </>;
                return id === "zeraf"
                  ? <article key={id} className="pol-person" data-testid={`card-family-${id}`}>{contents}</article>
                  : <button key={id} className={`pol-person${isTalked ? " is-spoken" : ""}`} data-testid={`button-family-${id}`} onClick={() => interact(id)}>{contents}</button>;
              })}
            </div>}
            {showMovement && <div className="pol-controls" aria-label="Управление персонажем">
              <div className="pol-control-group">
                <button className="pol-control" aria-label="Идти влево" data-testid="button-move-left" onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); startMove(-1); }} onPointerUp={stopMove} onPointerCancel={stopMove} onLostPointerCapture={stopMove} onBlur={stopMove}>←<small>влево</small></button>
                <button className="pol-control" aria-label="Идти вправо" data-testid="button-move-right" onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); startMove(1); }} onPointerUp={stopMove} onPointerCancel={stopMove} onLostPointerCapture={stopMove} onBlur={stopMove}>→<small>вправо</small></button>
              </div>
              {isFamily && <div className="pol-control-group">
                <button className="pol-control" data-testid="button-school-exit-top" disabled={!canSchool || Boolean(state.dialogue)} onClick={() => interact("school-exit")}>ШКОЛА<small>{ROUTINE_COPY.school}</small></button>
              </div>}
            </div>}
            {isFamily && <section className="pol-management" aria-label="Планирование дня" data-testid="panel-management">
              <div className="pol-management-tabs" role="tablist" aria-label="Действия дома">
                <button role="tab" aria-selected={managementTab === "schedule"} className={managementTab === "schedule" ? "is-active" : ""} onClick={() => setManagementTab(managementTab === "schedule" ? null : "schedule")}>План дня</button>
                <button role="tab" aria-selected={managementTab === "shop"} className={managementTab === "shop" ? "is-active" : ""} onClick={() => setManagementTab(managementTab === "shop" ? null : "shop")}>Покупки · {state.money} ₽</button>
                <button role="tab" aria-selected={managementTab === "bag"} className={managementTab === "bag" ? "is-active" : ""} onClick={() => setManagementTab(managementTab === "bag" ? null : "bag")}>Сумка · {state.inventory.apple + state.inventory.sandwich}</button>
              </div>
              {managementTab === "schedule" && <div className="pol-management-body" role="tabpanel" data-testid="panel-schedule">
                <div className="pol-plan-head"><div><strong>День {state.day}</strong><span>Сейчас {String(Math.floor(state.timeOfDay / 60)).padStart(2, "0")}:{String(state.timeOfDay % 60).padStart(2, "0")}</span></div><p>Выбери порядок дел до выхода в школу. Каждое занятие расходует время и влияет на состояние.</p></div>
                <div className="pol-timeline" aria-label="Сегодняшнее расписание">
                  <span className="is-now"><b>08:00</b> Дом</span><span><b>12:30</b> Школа</span><span><b>17:30</b> Ужин</span><span><b>19:00</b> Тренировка</span><span><b>23:40</b> Ночь</span>
                </div>
                <div className="pol-routine-actions">
                  <button className="pol-button" disabled={!canPlan} onClick={() => onEvent({ type: "routine", action: "eat" })}>Перекусить <small>15 мин · −голод</small></button>
                  <button className="pol-button" disabled={!canPlan} onClick={() => onEvent({ type: "routine", action: "rest" })}>Отдохнуть <small>25 мин · +энергия</small></button>
                  <button className="pol-button" disabled={!canPlan} onClick={() => onEvent({ type: "routine", action: "play" })}>Поиграть <small>25 мин · +настроение</small></button>
                  <button className="pol-button" disabled={!canPlan || state.choresDone} onClick={() => onEvent({ type: "routine", action: "chores" })}>{state.choresDone ? "Поручение выполнено" : "Помочь по дому"} <small>{state.choresDone ? "сегодня больше нельзя" : "35 мин · +20 ₽"}</small></button>
                </div>
              </div>}
              {managementTab === "shop" && <div className="pol-management-body pol-shop-grid" role="tabpanel" data-testid="panel-shop">
                {(Object.keys(SHOP_ITEMS) as FoodId[]).map((item) => <article className="pol-item-card" key={item}>
                  <div><strong>{SHOP_ITEMS[item].name}</strong><span>{SHOP_ITEMS[item].description}</span></div>
                  <button className="pol-button" disabled={state.dialogue !== null || state.money < SHOP_ITEMS[item].price || state.timeOfDay >= 12 * 60 + 30} onClick={() => onEvent({ type: "buy", item })}>Купить · {SHOP_ITEMS[item].price} ₽</button>
                </article>)}
              </div>}
              {managementTab === "bag" && <div className="pol-management-body pol-bag-grid" role="tabpanel" data-testid="panel-bag">
                {(Object.keys(SHOP_ITEMS) as FoodId[]).map((item) => <article className="pol-item-card" key={item}>
                  <div><strong>{SHOP_ITEMS[item].name} × {state.inventory[item]}</strong><span>{SHOP_ITEMS[item].description}</span></div>
                  <button className="pol-button" disabled={state.dialogue !== null || state.inventory[item] < 1} onClick={() => onEvent({ type: "use-item", item })}>Съесть</button>
                </article>)}
              </div>}
            </section>}
          </div>
          <aside className="pol-aside">
            <div className="pol-side-heading">СОСТОЯНИЕ</div>
            <div className="pol-stats" data-testid="status-attributes">
              <Stat label="Сила" value={state.stats.strength} testId="stat-strength" />
              <Stat label="Выносливость" value={state.stats.endurance} testId="stat-endurance" />
              <Stat label="Скорость" value={state.stats.speed} testId="stat-speed" />
              <Stat label="Техника" value={state.stats.technique} testId="stat-technique" />
            </div>
            <div className="pol-growth" data-testid="status-growth">
              <div className="pol-growth-head"><strong>Уровень {state.level}</strong><span>Опыт {state.experience}/{SKILLS["steady-breath"].experienceRequired}</span></div>
              <progress max={SKILLS["steady-breath"].experienceRequired} value={state.experience} aria-label={`Опыт: ${state.experience} из ${SKILLS["steady-breath"].experienceRequired}`} />
              {state.unlockedSkills.map((skill) => <div className="pol-skill" key={skill}><b>{SKILLS[skill].name}</b><span>{SKILLS[skill].description}</span></div>)}
            </div>
            <AudioControls />
            {state.actionMessage && <p className="pol-action-message" role="status" aria-live="polite" data-testid="status-action-message">{state.actionMessage}</p>}
            <div className="pol-story-title">СЕЙЧАС</div>
            <div className="pol-dialog" data-testid="status-dialog">
              <span className="pol-speaker">{state.dialogue?.speaker ?? (isSchoolFight ? "Стычка" : "Рассказчик")}</span>
              <p>{state.dialogue?.text ?? (isSchoolFight ? "Зерафу не хватает опыта. Исход стычки уже определён." : isFamily ? "Тихий вечер дома. Зераф проводит время с близкими." : state.stage === "dinner" ? "Родители говорят о переводе в другую школу и боксе." : state.stage === "pushup" ? "Зераф пробует отжаться. Одно трудное повторение — уже усилие." : isHospital ? "Зераф приходит в себя в больничной палате." : isNight ? "Ночь в доме меняется на глазах у Зерафа." : "Продолжи историю.")}</p>
            </div>
            {isSchoolFight && <div className="pol-fight-status" aria-label="Показатели стычки">
              <Meter label="Зераф" value={state.health} testId="meter-player-health" tone="health" />
              <Meter label="Одноклассник" value={state.opponentHealth} testId="meter-opponent-health" tone="opponent" />
            </div>}
            {isSchoolFight && state.dialogue ? <button className="pol-next" data-testid="button-school-dialog-continue" onClick={() => onEvent({ type: "advance" })}><span>Продолжить</span><span aria-hidden="true">›</span></button> : isSchoolFight && state.combatRound < 3 ? <div className="pol-choices" aria-label="Движения в стычке">
              {SCHOOL_MOVES.map((move, index) => <button key={move.id} className="pol-button" data-testid={`button-combat-${move.id}`} disabled={state.combatRound >= 3} onClick={() => onEvent({ type: "combat", move: move.id })}>
                <span><b>{index + 1}. {move.title}</b><br /><small>{move.description}</small></span>
              </button>)}
            </div> : isSchoolFight ? <button className="pol-next" data-testid="button-school-loss-continue" onClick={() => onEvent(state.dialogue ? { type: "advance" } : { type: "continue" })}><span>{state.dialogue ? "Прочитать итог" : actionLabel(state)}</span><span aria-hidden="true">›</span></button> : state.stage === "pushup" && !state.pushupCollapsed && !state.dialogue ? <div className="pol-choices"><button className="pol-button warm" data-testid="button-pushup" onClick={() => onEvent({ type: "pushup" })}>{ROUTINE_COPY.train}</button></div> : isChapterEnd ? <button className="pol-next" data-testid="button-chapter-end" onClick={() => onEvent({ type: "continue" })}><span>Закончить первую главу</span><span aria-hidden="true">›</span></button> : state.stage === "prologue-end" ? <button className="pol-next" data-testid="button-prologue-stop" onClick={() => onEvent({ type: "continue" })}><span>Закрыть старое сохранение</span><span aria-hidden="true">›</span></button> : <button className="pol-next" data-testid="button-advance" onClick={() => onEvent(isDialogueOnly ? { type: "advance" } : { type: "continue" })}><span>{actionLabel(state)}</span><span aria-hidden="true">›</span></button>}
            <p className="pol-hint">{isSchoolFight ? "Клавиши 1–3 · только три хода. Исход фиксирован." : state.stage === "pushup" ? "Нажми P или кнопку действия." : isNight ? "Зераф не может вмешаться; продолжай сцену." : isHospital ? "Глава закончится на пробуждении Зерафа." : "Пробел / Enter / E — продолжить сцену."}</p>
          </aside>
        </section>
      </div>
    </main>
  );
}
