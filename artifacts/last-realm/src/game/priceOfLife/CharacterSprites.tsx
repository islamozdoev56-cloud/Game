import React from "react";
import { FAMILY, NIGHT_INTRUDERS, ZERAF_AGE_STAGES } from "./content";
import { INTRUDER_SILHOUETTES } from "./characterAssets";
import type { FamilyMemberId, ZerafAgeStageId } from "./types";

type SpriteKind = FamilyMemberId | "doctor" | "bully" | "robber";
type SpritePose = "standing" | "walking" | "fight" | "wounded" | "fallen" | "sitting" | "fleeing" | "pushup";

type CharacterSpriteProps = {
  kind: SpriteKind;
  x: number;
  y: number;
  scale?: number;
  delay?: number;
  variant?: number;
  talking?: boolean;
  outfit?: "work-formal" | "home-fight";
  ageStageId?: ZerafAgeStageId;
  pose?: SpritePose;
};

function RobberSprite({ x, y, scale = 1, delay = 0, variant = 0, pose = "standing" }: CharacterSpriteProps) {
  const person = NIGHT_INTRUDERS[variant] ?? NIGHT_INTRUDERS[0];
  const shape = INTRUDER_SILHOUETTES[variant] ?? INTRUDER_SILHOUETTES[0];
  const heightScale = person.heightCm / 180;
  const accent = ["#46504d", "#3e4748", "#4b4c49", "#424a46", "#50504b"][variant] ?? "#46504d";
  const isBroad = variant === 2 || variant === 3;
  const top = -58 * heightScale;
  const hoodPath = [
    `M-10 ${top + 1}h20v7h4v10h-3v7h-4v5h-14v-5h-4v-7h-3v-10h4z`,
    `M-9 ${top + 2}h18v6h4v10h-4v9h-4v4h-12v-4h-4v-9h-4v-10h4z`,
    `M-12 ${top + 1}h24v8h4v11h-4v7h-6v5h-12v-5h-6v-7h-4v-11h4z`,
    `M-10 ${top + 1}h20v5h5v10h-4v10h-5v5h-12v-5h-5v-10h-4v-10h5z`,
    `M-9 ${top + 1}h18v7h5v11h-4v8h-5v5h-10v-5h-5v-8h-4v-11h5z`,
  ][variant] ?? `M-10 ${top + 1}h20v7h4v10h-3v7h-4v5h-14v-5h-4v-7h-3v-10h4z`;
  const maskPath = [
    `M-10 ${top + 14}h20v10h-5v4h-10v-4h-5z`,
    `M-9 ${top + 15}h18v9h-4v4h-10v-4h-4z`,
    `M-12 ${top + 15}h24v10h-6v4h-12v-4h-6z`,
    `M-10 ${top + 14}h20v8h-3v6h-14v-6h-3z`,
    `M-9 ${top + 15}h18v10h-5v4h-8v-4h-5z`,
  ][variant] ?? `M-10 ${top + 14}h20v10h-5v4h-10v-4h-5z`;
  const eyeOpeningPath = [
    `M-7 ${top + 16}h4v2h-4zM3 ${top + 16}h4v2H3z`,
    `M-7 ${top + 16}h5v2h-5zM2 ${top + 16}h5v2H2z`,
    `M-8 ${top + 16}h5v2h-5zM3 ${top + 16}h5v2H3z`,
    `M-7 ${top + 16}h4v2h-4zM2 ${top + 16}h5v2H2z`,
    `M-6 ${top + 17}h4v1h-4zM2 ${top + 17}h4v1H2z`,
  ][variant] ?? `M-7 ${top + 16}h4v2h-4zM3 ${top + 16}h4v2H3z`;
  const eyeLightPath = [
    `M-6 ${top + 16}h2v1h-2zM4 ${top + 16}h2v1H4z`,
    `M-6 ${top + 16}h3v1h-3zM3 ${top + 16}h3v1H3z`,
    `M-7 ${top + 16}h3v1h-3zM4 ${top + 16}h3v1H4z`,
    `M-6 ${top + 16}h2v1h-2zM3 ${top + 16}h3v1H3z`,
    `M-5 ${top + 17}h2v1h-2zM3 ${top + 17}h2v1H3z`,
  ][variant] ?? `M-6 ${top + 16}h2v1h-2zM4 ${top + 16}h2v1H4z`;

  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale * heightScale})`}
      shapeRendering="crispEdges"
      data-testid={`art-character-robber-${person.number}`}
      data-height-cm={person.heightCm}
      data-weight-kg={person.weightKg}
      data-build={shape.build}
      aria-label={`Грабитель ${person.number}, ${person.heightCm} сантиметров, ${person.weightKg} килограммов`}
    >
      <g className={`pol-sprite-entry pol-robber-entry-${variant + 1}${pose === "fleeing" ? " pol-sprite-flee" : ""}`} style={{ animationDelay: `${delay}ms` }}>
      <g className={`pol-sprite-motion pol-sprite-robber pol-robber-${variant + 1}`}>
        <ellipse cx="0" cy="1" rx={shape.hips * .72} ry="4" fill="#17201f" opacity=".55" />
        <path d={`M${-shape.shoulder - 5} ${top + 15}h5v-6h7v-4h${shape.shoulder * 1.15}v4h7v7h5v9h-5v9h-4v${isBroad ? 13 : 10}h${-shape.torso + 4}v${isBroad ? -13 : -10}h-4v-9h-5z`} fill="#252c2e" stroke="#151b1c" strokeWidth="2" />
        <path d={`M${-shape.shoulder} ${top + 16}h${shape.shoulder * 2}v${isBroad ? 24 : 21}h${-shape.shoulder * 2}z`} fill="#303738" />
        <path d={`M-4 ${top + 18}h8v${isBroad ? 18 : 16}h-8z`} fill={accent} />
        <path d={`M-1 ${top + 19}h2v${isBroad ? 16 : 14}h-2z`} fill="#74766d" opacity=".55" />
        <path d={`M${-shape.shoulder - 5} ${top + 17}h${shape.arm}v${isBroad ? 19 : 22}h-4v7h-6v-5h4z`} fill="#262d2e" stroke="#151b1c" strokeWidth="2" />
        <path d={`M${shape.shoulder} ${top + 17}h${shape.arm}v${isBroad ? 19 : 22}h4v7h6v-5h-4z`} fill="#262d2e" stroke="#151b1c" strokeWidth="2" />
        <path d={`M${-shape.shoulder - 7} ${top + 42}h${shape.arm + 2}v5h-5v5h-5v-6h5zM${shape.shoulder + 5} ${top + 42}h${shape.arm + 2}v4h5v6h-5v-5h-5z`} fill="#161c1d" />
        <path d={`M${-shape.hips / 2} ${top + 38}h${shape.hips}v${isBroad ? 8 : 7}h-4v${isBroad ? 10 : 12}h-5v-9h-3v9h-5v-12h-4z`} fill="#252c2c" stroke="#171d1d" strokeWidth="2" />
        <path d={`M${-shape.hips / 2 + shape.stance} ${top + 45}h${shape.leg}v${isBroad ? 15 : 17}h-4v5h-9v-4h5v-4h${-shape.leg + 3}z`} fill="#303635" />
        <path d={`M${shape.hips / 2 + shape.stance - shape.leg} ${top + 45}h${shape.leg}v${isBroad ? 15 : 17}h4v5h9v-4h-5v-4h${shape.leg - 3}z`} fill="#303635" />
        <path d={`M${-shape.hips / 2 + shape.stance} ${top + 60}h${shape.leg + 1}v4h-13v-3h5zM${shape.hips / 2 + shape.stance - shape.leg} ${top + 60}h${shape.leg + 1}l8 1v3h-13v-4z`} fill="#151b1b" />
        <path d={hoodPath} fill={variant === 1 ? "#202629" : "#222829"} stroke="#121819" strokeWidth="2" />
        <path d={maskPath} fill={variant === 4 ? "#111819" : "#181d1e"} />
        <path d={`M-7 ${top + 16}h5v2h-5zM2 ${top + 16}h5v2h-5z`} fill={variant === 2 ? "#c1a77e" : variant === 1 ? "#7caaa4" : "#b2b09d"} />
        <path d={`M-8 ${top + 16}h16v2h-16z`} fill="#080c0d" opacity=".72" />
        <path d={`M-6 ${top + 17}h4v1h-4zM2 ${top + 17}h4v1h-4z`} fill={variant === 1 ? "#b9c9b5" : "#d3c6a9"} />
        <path d={`M${variant === 2 ? -11 : -9} ${top + 20}h${variant === 2 ? 22 : 18}v2h${variant === 2 ? -22 : -18}z`} fill="#363c3c" opacity=".7" />
        <path d={`M-8 ${top + 21}h16v2h-16zM-5 ${top + 25}h10v2h-10z`} fill={variant === 3 ? "#303b3a" : "#242a2b"} />
        {variant === 0 && <path d={`M-12 ${top + 5}h3v5h-3zM9 ${top + 5}h3v5h-3z`} fill="#59615a" />}
        {variant === 1 && <path d={`M-13 ${top + 18}h4v2h-4zM9 ${top + 18}h4v2h-4z`} fill="#77776d" />}
        {variant === 2 && <path d={`M-4 ${top + 9}h8v3h-8z`} fill="#374142" />}
        {variant === 3 && <path d={`M-2 ${top + 8}h4v5h-4z`} fill="#59605a" />}
        {variant === 4 && <path d={`M-14 ${top + 34}h4v5h-4zM10 ${top + 34}h4v5h-4z`} fill="#525951" />}
        <path d={`M${-shape.hips / 2 + 3} ${top + 40}h${shape.hips - 6}v2h${-shape.hips + 6}z`} fill="#687067" opacity=".55" />
        <path d={`M${-shape.shoulder - 4} ${top + 30}h3v5h-3zM${shape.shoulder + 1} ${top + 30}h3v5h-3z`} fill="#59615b" />
        {variant === 0 && <path d={`M${-shape.shoulder + 2} ${top + 17}l4 2 12 20-4 2z`} fill="#66716b" opacity=".7" />}
        {variant === 1 && <path d={`M${-shape.shoulder - 3} ${top + 31}h${shape.shoulder * 2 + 6}v2h${-shape.shoulder * 2 - 6}zM${-shape.shoulder - 3} ${top + 35}h${shape.shoulder * 2 + 6}v2h${-shape.shoulder * 2 - 6}z`} fill="#68706a" />}
        {variant === 2 && <path d={`M-12 ${top + 29}h24v2h-24zM-12 ${top + 34}h24v2h-24z`} fill="#4b5351" />}
        {variant === 3 && <path d={`M${-shape.shoulder - 2} ${top + 18}h4v18h-4zM${shape.shoulder - 2} ${top + 18}h4v18h-4z`} fill="#5b6460" />}
        {variant === 4 && <path d={`M-8 ${top + 29}h16v2h-16zM-6 ${top + 33}h12v2h-12z`} fill="#59615b" />}
        <path d={`M${-shape.shoulder} ${top + 26}h3v2h-3zM${shape.shoulder - 3} ${top + 26}h3v2h-3z`} fill="#9c998c" opacity=".75" />
        <path d={`M-2 ${top + 29}h4v2h-4zM${-shape.shoulder + 3} ${top + 38}h4v2h-4z`} fill="#74776d" />
        <rect x={-shape.arm - 4} y={top + 47} width="5" height="3" fill="#9c998c" />
        <rect x={shape.arm - 1} y={top + 47} width="5" height="3" fill="#9c998c" />

        {/* Variant-specific fabric construction stays inside each established silhouette. */}
        {variant === 0 && <>
          <path d={`M-12 ${top + 20}h5l11 15-4 2-12-13z`} fill="#53615d" opacity=".78" />
          <path d={`M-9 ${top + 20}l5 2 7 13-2 2-8-12z`} fill="#68736e" opacity=".72" />
          <path d={`M${-shape.shoulder + 3} ${top + 19}v8M${shape.shoulder - 4} ${top + 19}v7M-7 ${top + 35}h14`} fill="none" stroke="#85877a" strokeWidth="1.2" opacity=".66" />
          <path d={`M${-shape.shoulder - 2} ${top + 30}h3v2h-3zM${shape.shoulder - 1} ${top + 30}h3v2h-3z`} fill="#949486" opacity=".68" />
        </>}
        {variant === 1 && <>
          <path d={`M-8 ${top + 20}h5v15h-5zM3 ${top + 20}h5v15H3z`} fill="#374348" opacity=".92" />
          <path d={`M-7 ${top + 19}h3v17h-3zM4 ${top + 19}h3v17H4z`} fill="#3c4547" opacity=".86" />
          <path d={`M${-shape.shoulder + 1} ${top + 31}h${shape.shoulder * 2 - 2}M${-shape.shoulder + 2} ${top + 35}h${shape.shoulder * 2 - 4}`} fill="none" stroke="#81847b" strokeWidth="1.2" opacity=".67" />
          <path d={`M${-shape.shoulder - 2} ${top + 20}h4v2h-4zM${shape.shoulder - 2} ${top + 20}h4v2h-4z`} fill="#777d77" />
        </>}
        {variant === 2 && <>
          <path d={`M-14 ${top + 22}h28v8h-28z`} fill="#454743" opacity=".8" />
          <path d={`M-13 ${top + 20}h7v15h-7zM6 ${top + 20}h7v15H6z`} fill="#3b4342" opacity=".68" />
          <path d={`M-12 ${top + 23}h24M-12 ${top + 28}h24M-10 ${top + 34}h20`} fill="none" stroke="#69716d" strokeWidth="1.2" opacity=".73" />
          <path d={`M${-shape.shoulder + 3} ${top + 18}h5v3h-5zM${shape.shoulder - 8} ${top + 18}h5v3h-5z`} fill="#77796f" opacity=".68" />
        </>}
        {variant === 3 && <>
          <path d={`M-12 ${top + 22}h24v5h-24zM-12 ${top + 31}h24v3h-24z`} fill="#3a4743" opacity=".82" />
          <path d={`M${-shape.shoulder + 2} ${top + 19}h4v18h-4zM${shape.shoulder - 6} ${top + 19}h4v18h-4z`} fill="#58615e" opacity=".8" />
          <path d={`M-5 ${top + 21}h10v2H-5zM-5 ${top + 26}h10v2H-5zM-5 ${top + 32}h10v2H-5z`} fill="#414a49" />
          <path d={`M${-shape.shoulder - 1} ${top + 34}h4v2h-4zM${shape.shoulder - 3} ${top + 34}h4v2h-4z`} fill="#88877a" opacity=".7" />
        </>}
        {variant === 4 && <>
          <path d={`M-7 ${top + 20}h14v16H-7z`} fill="#3b4444" opacity=".72" />
          <path d={`M${-shape.shoulder + 1} ${top + 20}l4 1 10 16-3 1-10-14z`} fill="#68716b" opacity=".68" />
          <path d={`M-5 ${top + 20}h10v2H-5zM-3 ${top + 24}h6v2h-6zM-7 ${top + 35}h14v2H-7z`} fill="#414949" />
          <path d={`M${-shape.shoulder - 2} ${top + 25}h3v4h-3zM${shape.shoulder - 1} ${top + 25}h3v4h-3z`} fill="#89897d" opacity=".68" />
        </>}

        {/* Mask creases and short inset eye slits sharpen each face without adding gear. */}
        <path d={`M-8 ${top + 23}h3v1h-3zM5 ${top + 23}h3v1H5zM-5 ${top + 27}h10v1H-5z`} fill="#535958" opacity=".76" />
        <path d={eyeOpeningPath} fill="#080c0d" />
        <path d={eyeLightPath} fill={variant === 1 ? "#c3d2c0" : variant === 2 ? "#cfb78e" : "#d8ceb4"} />
        <path d={`M-9 ${top + 21}h2v2h-2zM7 ${top + 21}h2v2H7z`} fill={variant === 3 ? "#414948" : "#454a49"} opacity=".88" />
      </g>
      </g>
    </g>
  );
}

function HumanPixelSprite({ kind, x, y, scale = 1, delay = 0, talking = false, outfit = "work-formal", ageStageId = "age-9", pose = "standing" }: CharacterSpriteProps) {
  const isZeraf = kind === "zeraf";
  const isKim = kind === "kim";
  const isMichelle = kind === "michelle";
  const isRonda = kind === "ronda";
  const isDoctor = kind === "doctor";
  const isBully = kind === "bully";
  const homeFight = isKim && outfit === "home-fight";
  const profile = isZeraf ? ZERAF_AGE_STAGES[ageStageId] : null;
  const member = isZeraf || isKim || isMichelle || isRonda ? FAMILY[kind as FamilyMemberId] : null;
  const height = profile?.heightCm ?? member?.heightCm ?? (isDoctor ? 176 : isBully ? 178 : 165);
  const heightScale = height / 180;
  const widthScale = isZeraf ? .70 : isKim ? 1.06 : isMichelle ? .91 : isRonda ? .76 : isDoctor ? .94 : 1.04;
  const skin = isKim ? "#dfc2a7" : isMichelle ? "#edc8a9" : isRonda ? "#e1bea2" : isDoctor ? "#d8b89b" : isBully ? "#ca9476" : "#d7ae91";
  const darkSkin = isKim ? "#a47c68" : isMichelle ? "#ba8975" : isRonda ? "#ae806e" : "#a97663";
  const hair = isMichelle ? "#d4ae62" : isRonda ? "#43382f" : isKim ? "#48423c" : isDoctor ? "#4d4b43" : isBully ? "#302d2a" : "#59483c";
  const shirt = isKim ? "#282c31" : isMichelle ? "#987568" : isRonda ? "#647d76" : isDoctor ? "#e1e6df" : isBully ? "#765148" : "#55716e";
  const trouser = isKim && !homeFight ? "#30343a" : isKim ? "#424b4c" : isMichelle ? "#756157" : isRonda ? "#525d59" : isDoctor ? "#405d62" : "#52616a";
  const headPath = isKim
    ? "M-8-58h16v3h3v9h-2v5h-4v3h-10v-3h-4v-5h-2v-9h3z"
    : isMichelle
      ? "M-8-57h16v3h3v9h-2v5h-4v3h-10v-3h-4v-5h-2v-9h3z"
      : isRonda
        ? "M-7-58h14v3h3v9h-2v5h-3v3h-10v-3h-3v-5h-2v-9h3z"
        : isZeraf
        ? "M-8-57h16v3h2v9h-2v6h-3v3h-10v-3h-3v-6h-2v-9h2z"
          : "M-8-58h16v3h3v9h-2v5h-4v3h-10v-3h-4v-5h-2v-9h3z";
  const motionClass = `pol-sprite-motion pol-sprite-${kind} pol-pose-${pose}${homeFight ? " pol-sprite-kim-fight" : ""}${talking ? " is-talking" : ""}`;

  return (
    <g
      transform={`translate(${x} ${y}) ${pose === "fallen" ? "rotate(90)" : pose === "pushup" ? "rotate(70)" : pose === "wounded" ? "rotate(7)" : ""} scale(${scale * heightScale * widthScale} ${scale * heightScale})${pose === "sitting" ? " translate(0 8) scale(1 .78)" : ""}`}
      shapeRendering="crispEdges"
      data-testid={`art-character-${kind}${homeFight ? "-home-fight" : ""}`}
      data-age-stage={isZeraf ? ageStageId : undefined}
      data-sprite-id={profile?.spriteId}
      data-height-cm={height}
      data-outfit={isKim ? outfit : undefined}
      data-limp={isKim ? "asymmetric-stance" : undefined}
      data-pose={pose}
      aria-label={isKim ? "Ким, светлая кожа, очки, шрам на шее, спортивное телосложение и хромота" : isMichelle ? "Мишель, светловолосое каре и мягкий домашний образ" : isRonda ? "Ронда, худощавая отличница в очках и с двумя косичками" : isZeraf ? "Зераф, худой девятилетний мальчик" : isDoctor ? "Врач в светлом халате с фонендоскопом" : "Школьник"}
    >
      <g className={motionClass} style={{ animationDelay: `${delay}ms` }}>
        {/* Grounding and weight: Kim's injured side stays slightly lower even at rest. */}
        <ellipse cx={isKim ? 2 : 0} cy="18" rx={isKim ? 15 : isZeraf ? 8 : 12} ry="2.5" fill="#202a28" opacity=".42" />

        {/* Legs are articulated in two planes instead of drawn as parallel bars. */}
        <path d={isKim
          ? "M-10-17l9 1-1 11-2 5-1 14-8 1-1-3 4-15-2-7z"
          : isMichelle
            ? "M-8-16l8 1-1 11-2 4-1 14-7 1-1-3 4-15-2-7z"
            : isRonda
              ? "M-7-16l7 1v11l-2 4-1 14-6 1-1-3 3-14-2-7z"
              : isDoctor
                ? "M-9-16l8 1-1 11-2 4-1 14-7 1-1-3 4-15-2-7z"
                : "M-7-16l7 1v11l-2 4-1 14-6 1-1-3 3-14-2-7z"} fill={trouser} stroke="#27312e" strokeWidth="1.4" />
        <path d={isKim
          ? "M1-16l10-1-1 9-3 5 4 13-2 5-8-1 1-14-3-7z"
          : isMichelle
            ? "M0-15l8-1 1 10-2 5 2 13-2 3-7-1 1-14-3-6z"
            : isDoctor
              ? "M0-15l9-1 1 9-3 5 3 13-2 3-8-1 1-14-3-6z"
              : "M0-15l7-1 1 10-2 5 2 13-2 3-6-1 1-14-3-6z"} fill={trouser} stroke="#27312e" strokeWidth="1.4" />
        <path d={isKim
          ? "M-11 14l8 1 2 3-13 1v-2zM3 14l7-1 5 4v2H2z"
          : "M-9 14l7 1 2 3-12 1v-2zM2 14l6-1 4 4v2H1z"} fill="#252a29" />
        <path d="M-9 15h5l1 1h-7zM4 14h4l2 2H4z" fill="#73756a" opacity=".64" />

        {/* Pelvis and waist taper into a shoulder-led torso; side planes and seams create volume. */}
        {isKim && homeFight ? (
          <>
            <path d="M-11-43h22l4 5 7 8-4 5-7-5-2 13-9 3-10-3-2-13-7 5-4-5 7-8z" fill={skin} stroke="#8d6958" strokeWidth="1.6" />
            <path d="M-8-39h4l-2 9h-3zM7-40h3l4 9-3 2zM-1-31h5v2h-5zM-8-23h4v3h-4zM5-26h4v2H5z" fill="#a97966" opacity=".9" />
            <path d="M-8-39h3v7h-3zM7-39h2v6H7zM-2-26h5v1h-5z" fill="#f0d2b5" opacity=".75" />
            <path d="M-10-19h20l2 4-3 4H-9l-3-4z" fill="#424b4c" stroke="#272e30" strokeWidth="1.5" />
            <path d="M-2-18h4v5h-4z" fill="#a9a18c" /><path d="M-8-14h5v2h-5zM5-15h4v2H5z" fill="#697271" />
          </>
        ) : (
          <>
            <path d={isKim
              ? "M-9-43h18v5l5 3 7 12-4 5-7-6-1 8-4 4h-18l-4-4-1-8-7 6-4-5 8-12 5-3z"
              : isMichelle
                ? "M-8-42h16l4 4 6 10-4 6-6-5v11l-3 4h-11l-3-4v-11l-6 5-4-6 6-10z"
                : isRonda
                  ? "M-7-42h14l4 4 5 9-4 5-5-4v12l-3 3h-9l-3-3v-12l-5 4-4-5 6-9z"
                  : isZeraf
                    ? "M-6-42h12l3 3 4 7 2 4-3 4-4-3v10l-2 3h-11l-2-3v-10l-4 3-3-4 2-4 4-7z"
                  : isDoctor
                    ? "M-9-43h18l4 5 6 11-4 5-6-5v12l-4 4h-14l-4-4v-12l-6 5-4-5 7-11z"
                    : "M-8-42h16l4 4 6 10-4 5-6-5v12l-3 4h-13l-3-4v-12l-6 5-4-5 6-10z"} fill={shirt} stroke={isKim ? "#171d22" : "#344b47"} strokeWidth="1.5" />
            <path d={isKim
              ? "M-7-40h3v15h-3zM6-39h3v12H6zM-6-22h4v7h-4zM4-22h4v5H4z"
              : isZeraf
                ? "M-4-38h2v8h-2zM3-38h2v7H3zM-4-21h2v6h-2zM3-21h2v5H3z"
                : "M-6-39h3v10h-3zM5-39h2v9H5zM-5-23h3v7h-3zM3-22h3v6H3z"} fill={isDoctor ? "#b9c9bf" : isMichelle ? "#b88776" : isZeraf ? "#394d4e" : "#354d49"} opacity=".78" />
            {isKim && !homeFight && <>
              <path d="M-8-42h6l5 8-4 5-8-9zM8-42H2l-5 8 4 5 8-9z" fill="#3c4144" />
              <path d="M-2-40h4l-1 6 2 12-3 4-3-4 2-12z" fill="#843b37" />
              <path d="M-4-33l4 5-4 3-4-6M4-33l-4 5 4 3 4-6" fill="none" stroke="#7b7568" strokeWidth="1.4" />
              <path d="M-11-21h4v2h-4zM8-25h4v2H8z" fill="#d2b69d" />
            </>}
            {isMichelle && <>
              <path d="M-5-41h10l-2 7H-3z" fill="#e7ddca" />
              <path d="M-10-25h5v2h-5zM6-25h5v2H6zM-7-17h4v3h-4zM4-19h4v3H4z" fill="#d1a08b" />
              <path d="M-6-37h2v2h-2zM5-36h2v2H5zM-4-19h2v3h-2zM3-20h2v3H3z" fill="#e3b39a" opacity=".76" />
            </>}
            {isRonda && <>
              <path d="M-5-41h10v8H-5z" fill="#d9d5c6" />
              <path d="M-2-39h4v5l-2 3-2-3z" fill="#a7835d" />
              <path d="M-8-24h3v6h-3zM5-24h3v6H5z" fill="#91a69a" />
              <path d="M-6-37h2v2h-2zM4-37h2v2H4zM-7-20h2v4h-2zM6-20h2v4H6z" fill="#dbe1cf" opacity=".78" />
            </>}
            {isZeraf && <>
              <path d="M-5-40h3v2h-3zM3-39h3v2H3zM-4-35h2v2h-2z" fill="#768982" />
              <path d="M-5-16h10v1H-5zM-3-13h6v1h-6z" fill="#78908a" />
            </>}
            {isDoctor && <>
              <path d="M-5-42h10l-2 7H-3z" fill="#f1eee2" />
              <path d="M-2-39h4v7l-2 3-2-3z" fill="#718d88" />
              <path d="M-7-19h5v3h-5zM5-19h5v3H5z" fill="#b8c8be" />
              <path d="M6-31q8 5 2 14" fill="none" stroke="#648580" strokeWidth="1.5" />
            </>}
            <path d="M-9-15h18v3l-4 3H-5l-4-3z" fill={trouser} stroke="#27312e" strokeWidth="1.4" />
            <path d="M-2-14h4v3h-4z" fill={isKim ? "#82775e" : "#7e8779"} />
          </>
        )}

        {/* Neck and ears bridge face and shoulders, with identity-specific jawlines. */}
        <path d={isMichelle ? "M-4-47h8v8l4 3-4 3h-8l-4-3 4-3z" : "M-4-47h8v8l3 3-3 3h-8l-3-3 3-3z"} fill={skin} stroke={darkSkin} strokeWidth="1" />
        <path d="M-3-43h6v4h-6z" fill={darkSkin} opacity=".62" />
        <path d={headPath} fill={skin} stroke={darkSkin} strokeWidth="1.3" />
        <path d="M-6-55h8v3h-8zM-5-49h2v2h-2z" fill="#f2d6ba" opacity=".64" />
        <path d="M-10-49h2v4h-2zM9-48h2v4h-2z" fill={darkSkin} opacity=".65" />

        {/* Hairstyles frame distinct facial silhouettes; braids are separate tapered clusters. */}
        {isKim && <path d="M-10-56v-5h4v-3h13v3h4v6h-3v-3H4v2H0v-2h-4v2z" fill={hair} stroke="#342f2b" strokeWidth="1" />}
        {isKim && <path d="M-7-62h4v2h-4zM1-63h5v2H1zM8-59h2v3H8z" fill="#66594e" />}
        {isZeraf && <>
          <path d="M-9-56v-4h3v-3h5v2h4v-2h4v3h3v5H7v-3H3v2H-1v-2h-4v2z" fill={hair} stroke="#43372f" strokeWidth="1" />
          <path d="M-5-60h3v2h-3zM3-61h3v2H3zM8-57h2v2H8z" fill="#79624d" />
        </>}
        {isMichelle && <>
          <path d="M-11-48v-11h3v-4H7v3h4v10h-3v-7H6v-2H-6v3h-2v8h-3v10h-3v-15zM11-49h3v13h-3v9h-3v-13h3z" fill={hair} stroke="#927443" strokeWidth="1.3" />
          <path d="M-7-61h11v2H-7zM-12-42h2v7h-2zM11-42h2v6h-2z" fill="#efd183" />
          <path d="M-7-54h2v5h-2zM7-54h2v4H7z" fill="#b78f4d" opacity=".72" />
          <path d="M-10-58h2v8h-2zM10-57h2v7h-2zM-12-38h2v6h-2zM12-39h2v6h-2z" fill="#edc777" opacity=".76" />
        </>}
        {isRonda && <>
          <path d="M-9-54v-7h4v-3H5v3h4v7H6v-3H-5v3z" fill={hair} stroke="#30291f" strokeWidth="1.2" />
          <path d="M-10-53h3v13h-3v10h-3v-10h2zM8-53h3v12h2v10h-3v-9H8z" fill={hair} stroke="#30291f" strokeWidth="1" />
          <path d="M-13-34h3v4h-3zM-13-28h3v4h-3zM9-35h3v4H9zM10-28h3v4h-3z" fill="#6b5846" />
          <path d="M-12-30h2v2h-2zM10-31h2v2h-2z" fill="#d6bb87" />
          <path d="M-12-43h2v6h-2zM10-44h2v7h-2zM-13-29h3v1h-3zM10-30h3v1h-3z" fill="#695548" opacity=".9" />
        </>}
        {isDoctor && <path d="M-10-57h20v4H-10zM-8-60h16v4H-8z" fill="#d8e4df" stroke="#879a91" strokeWidth="1.2" />}
        {isBully && <path d="M-10-57h20v4h-3v-2H-7v2h-3z" fill={hair} />}

        {/* Nose, eyes and expression use small pixel clusters instead of uniform face marks. */}
        <path d={pose === "wounded" || pose === "fallen" ? "M-6-50h4v2h-4zM3-49h4v2H3z" : "M-6-51h4v2h-4zM3-51h4v2H3z"} fill="#51453d" />
        <path d="M-5-51h2v1h-2zM4-51h2v1H4z" fill="#f4dfc6" />
        <path d="M0-49h2v4H0zM-1-45h3v1h-3z" fill="#c18f78" />
        {pose !== "fallen" && <path
          className="pol-eye-blink"
          d="M-7-52h6v3h-6zM2-52h6v3H2z"
          fill={skin}
          aria-hidden="true"
        />}
        {isKim && <>
          <path d="M-8-52h7v5h-7zM2-52h7v5H2z" fill="none" stroke="#41474a" strokeWidth="1.6" />
          <path d="M-1-50h3v1h-3zM-7-53h5v1h-5zM3-53h5v1H3z" fill="#b9c5bd" />
          <path d="M8-43h3v2h-3zM9-41h2v3H9z" fill="#9b6255" />
        </>}
        {isRonda && <>
          <path d="M-8-52h7v5h-7zM2-52h7v5H2z" fill="none" stroke="#4a4d48" strokeWidth="1.6" />
          <path d="M-1-50h3v1h-3zM-7-53h4v1h-4zM3-53h4v1H3z" fill="#d1d5c9" />
        </>}
        <path d={talking ? "M-2-43h5v2H-2z" : pose === "wounded" || pose === "fallen" ? "M-3-43h6v1h-6z" : "M-3-43h6v1H-3z"} fill="#8e5e52" className={talking ? "pol-sprite-mouth is-talking" : "pol-sprite-mouth"} />
        {(isZeraf || isMichelle || isRonda) && <path d="M-7-46h2v2h-2zM6-46h2v2H6z" fill="#c88778" opacity=".6" />}

        {/* Fold highlights and shadow seams are deliberately discrete pixel clusters. */}
        {isKim && <>
          <path d="M-13-33h3v5h-3zM10-31h3v4h-3zM-7-17h4v2h-4zM5-19h4v2H5z" fill="#e8c8a8" opacity=".72" />
          {!homeFight && <path d="M-13-21h3v3h-3zM9-25h3v3H9zM-8-10h3v6h-3zM5-9h3v5H5z" fill="#62666a" opacity=".85" />}
          {pose === "wounded" && <path d="M11-29h3v2h-3zM10-27h4v2h-4z" fill="#87574e" />}
        </>}
        {isZeraf && <path d="M-7-39h3v3h-3zM4-38h3v4H4zM-5-24h3v4h-3zM3-22h3v3H3zM-7-5h2v5h-2zM4-3h2v4H4z" fill="#7f9990" opacity=".76" />}
        {isMichelle && <path d="M-6-38h3v4h-3zM4-37h3v3H4zM-8-22h3v5h-3zM5-20h3v4H5zM-6-4h3v5h-3zM4-4h3v5H4z" fill="#d8a28c" opacity=".76" />}
        {isRonda && <path d="M-5-37h2v4h-2zM4-36h2v3H4zM-7-23h2v4h-2zM5-21h2v4H5zM-5-4h2v4h-2zM4-3h2v4H4z" fill="#8da49a" opacity=".78" />}
        {isDoctor && <path d="M-7-38h3v5h-3zM5-37h3v4H5zM-7-18h3v4h-3zM5-18h3v4H5z" fill="#c8d4ca" />}
        {isZeraf && pose === "wounded" && <path d="M10-45h2v3h-2zM9-42h4v2h-4z" fill="#8bb6c4" />}

        {/* Tiny face planes and hair grain retain their shape at the compact scene scale. */}
        <g className="pol-character-detail pol-character-face-detail" aria-hidden="true">
          <path d="M-7-54h3v1h-3zM4-54h3v1H4z" fill="#55473f" opacity=".78" />
          <path d="M-7-48h2v2h-2zM5-48h2v2H5z" fill={isKim ? "#c2967e" : "#ce9b83"} opacity=".72" />
          <path d="M-2-47h2v2h-2zM2-46h1v2H2z" fill="#f1d5b8" opacity=".72" />
          {isKim && <path d="M-2-46h4v1h-4zM-8-49h1v2h-1zM7-49h1v2H7z" fill="#6f5548" opacity=".7" />}
          {isRonda && <path d="M-1-46h2v1h-2zM-8-46h1v1h-1zM7-46h1v1H7z" fill="#695447" opacity=".62" />}
          {isMichelle && <path d="M-7-58h3v1h-3zM-8-55h2v1h-2zM7-57h2v1H7z" fill="#efcf83" opacity=".72" />}
          {isZeraf && <path d="M-6-57h2v1h-2zM1-58h2v1H1zM6-56h2v1H6z" fill="#78624d" opacity=".72" />}
        </g>

        {/* Subtle garment construction: lapel stitching, school shirt placket, soft-home folds. */}
        <g className="pol-character-detail pol-character-clothing-detail" aria-hidden="true">
          {isKim && !homeFight && <>
            <path d="M-10-39l5 7-2 2-6-8zM10-39l-5 7 2 2 6-8z" fill="#596064" />
            <path d="M-14-20h3v2h-3zM11-24h3v2h-3zM-9-15h3v1h-3zM7-16h3v1H7z" fill="#687078" opacity=".82" />
            <path d="M-1-26h2v2h-2zM-1-20h2v2h-2zM-1-14h2v2h-2z" fill="#c7b48e" />
          </>}
          {isKim && homeFight && <>
            <path d="M-5-36h2v2h-2zM4-34h2v2H4zM-1-29h2v2h-2zM-6-24h3v1h-3z" fill="#9a705e" opacity=".88" />
            <path d="M-8-17h16v1H-8zM-7-12h5v1h-5zM3-12h5v1H3z" fill="#80827a" />
            {pose === "fight" && <path d="M-17-31h3v2h-3zM14-31h3v2h-3z" fill="#efcfb0" />}
          </>}
          {isZeraf && <>
            <path d="M-5-37h2v2h-2zM3-36h2v2H3zM-3-31h6v1h-6z" fill="#aab9aa" />
            <path d="M-6-23h12v1H-6zM-7-18h3v1h-3zM4-19h3v1H4z" fill="#87998e" />
            <path d="M-4-16v5M4-16v5" stroke="#c4b995" strokeWidth="1" opacity=".7" />
          </>}
          {isMichelle && <>
            <path d="M-4-37h8v1h-8zM-10-29h3v2h-3zM7-30h3v2H7z" fill="#d4a18d" />
            <path d="M-7-22l3 2M7-22l-3 2M-5-15h3v1h-3zM3-16h3v1H3z" stroke="#e0b29b" strokeWidth="1.2" opacity=".75" />
          </>}
          {isRonda && <>
            <path d="M-3-37h6v1h-6zM-8-28h3v2h-3zM5-28h3v2H5z" fill="#bdc8b7" />
            <path d="M-5-22h2v2h-2zM3-21h2v2H3zM-5-14h3v1h-3zM3-14h3v1H3z" fill="#a6b3a6" />
            <path d="M-2-37v4M2-37v4" stroke="#8f7657" strokeWidth="1" />
          </>}
          {isDoctor && <>
            <path d="M-8-35h2v2h-2zM6-35h2v2H6zM-8-24h2v2h-2zM6-24h2v2H6z" fill="#d0dbd1" />
            <path d="M-5-14h2v1h-2zM4-14h2v1H4z" fill="#a8bbb0" />
          </>}
        </g>

        {/* Hands and shoes finish the pose without changing its footprint or silhouette. */}
        <g className="pol-character-detail pol-character-extremity-detail" aria-hidden="true">
          <path d={isZeraf
            ? "M-12-22h3v3h2v3h-4v-2h-2zM9-22h3v4h-2v2H7v-3h2z"
            : "M-16-23h3v4h2v3h-4v-2h-2zM13-23h3v4h-2v3h-4v-3h2z"} fill={skin} stroke={darkSkin} strokeWidth=".8" />
          <path d="M-14-19h2v1h-2zM12-19h2v1h-2z" fill="#f0d2b5" opacity=".72" />
          <path d="M-12 17h11v2h-13v-1zM3 17h10l3 2H2v-1z" fill="#171d1d" />
          <path d="M-11 15h8v1h-8zM4 15h7v1H4z" fill={isKim && homeFight ? "#717874" : "#87795f"} opacity=".72" />
          <path d="M-5 17v1M7 16v2M-10 19h4M5 19h5" stroke="#9a8b6d" strokeWidth=".8" opacity=".7" />
        </g>
      </g>
    </g>
  );
}

export function PixelPerson({ kind, x, y, scale = 1, delay = 0, variant = 0, talking = false, outfit = "work-formal", ageStageId = "age-9", pose = "standing" }: CharacterSpriteProps) {
  if (kind === "robber") return <RobberSprite kind={kind} x={x} y={y} scale={scale} delay={delay} variant={variant} pose={pose} />;
  return <HumanPixelSprite kind={kind} x={x} y={y} scale={scale} delay={delay} talking={talking} outfit={outfit} ageStageId={ageStageId} pose={pose} />;
}
