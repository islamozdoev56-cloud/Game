import React, { useEffect } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { FAMILY } from "./content";
import { PixelPerson } from "./CharacterSprites";
import SceneEffects from "./SceneEffects";
import { ROOM_LAYOUTS, type RoomFurniture } from "./roomNavigation";
import type { GameEvent, GameState, InteractionTarget, RoomId } from "./types";

type Props = {
  state: GameState;
  onEvent: (event: GameEvent) => void;
};

function Furniture({ item }: { item: RoomFurniture }) {
  const { x, y, width, height } = item;

  return (
    <g className={`pol-room-furniture pol-room-${item.kind}`} data-furniture={item.id} shapeRendering="crispEdges">
      <rect x={x + 5} y={y + 9} width={width} height={height} fill="#1d2925" opacity=".24" />
      {item.kind === "sofa" && <>
        <rect x={x + 4} y={y + 5} width={width - 8} height={height - 5} fill="#403d36" opacity=".3" />
        <rect x={x} y={y + 8} width={width} height={height - 8} rx="3" fill="#68554c" stroke="#403b34" strokeWidth="4" />
        <rect x={x + 8} y={y} width={width - 16} height={height - 12} fill="#a06f5b" stroke="#5a4a40" strokeWidth="4" />
        <path d={`M${x + 12} ${y + 7}h${width - 24}M${x + 8} ${y + 12}v${height - 22}M${x + width - 8} ${y + 12}v${height - 22}`} stroke="#d2a183" strokeWidth="2" opacity=".58" />
        <path d={`M${x + 12} ${y + 22}h${width - 24}M${x + width / 2} ${y + 5}v${height - 22}`} stroke="#c18c6b" strokeWidth="3" opacity=".7" />
        <rect x={x + 12} y={y + height - 12} width="20" height="7" fill="#57463e" />
        <rect x={x + width - 32} y={y + height - 12} width="20" height="7" fill="#57463e" />
        <path d={`M${x + 13} ${y + 4}h${width - 26}M${x + 10} ${y + height - 7}h${width - 20}`} stroke="#e0b18f" strokeWidth="1.4" strokeDasharray="2 3" opacity=".72" />
        <path d={`M${x + 8} ${y + 9}h4v2H${x + 8}zM${x + width - 12} ${y + 9}h4v2h-4zM${x + width / 2 - 2} ${y + 16}h4v2h-4z`} fill="#d9a184" opacity=".58" />
        <path d={`M${x + 15} ${y + 10}h3v2h-3zM${x + width - 19} ${y + 11}h3v2h-3z`} fill="#493f39" opacity=".62" />
      </>}
      {(item.kind === "coffee-table" || item.kind === "dining-table" || item.kind === "desk" || item.kind === "bench") && <>
        <rect x={x + 15} y={y + height - 2} width="9" height="24" fill="#604b3c" />
        <rect x={x + width - 24} y={y + height - 2} width="9" height="24" fill="#604b3c" />
        <path d={`M${x + 19} ${y + height + 3}v18M${x + width - 20} ${y + height + 3}v18`} stroke="#a48661" strokeWidth="2" opacity=".6" />
        <rect x={x} y={y + 5} width={width} height={height - 5} fill="url(#pol-room-wood-material)" stroke="#4b4035" strokeWidth="4" />
        <rect x={x + 5} y={y} width={width - 10} height="10" fill="url(#pol-room-wood-material)" />
        <path d={`M${x + 10} ${y + 16}h${width - 20}`} stroke="#e0c18f" strokeWidth="2" opacity=".48" />
        <path d={`M${x + width * .34} ${y + 16}v${height - 22}M${x + width * .68} ${y + 16}v${height - 22}`} stroke="#5a4738" strokeWidth="2" opacity=".22" />
        <path d={`M${x + 9} ${y + 7}h${Math.max(12, width * .24)}M${x + width - 18} ${y + 10}h7`} stroke="#e8d0a3" strokeWidth="1.2" opacity=".66" />
        <path d={`M${x + 14} ${y + 12}h3v2h-3zM${x + width - 23} ${y + height - 4}h4v2h-4z`} fill="#574636" opacity=".54" />
        <path d={`M${x + 21} ${y + height + 5}v9M${x + width - 20} ${y + height + 5}v9`} stroke="#493d34" strokeWidth="1.2" opacity=".54" />
        {item.kind === "dining-table" && <><rect x={x + 22} y={y + 15} width="23" height="14" fill="#e2d8c0" /><rect x={x + width - 50} y={y + 15} width="26" height="14" fill="#d6ad70" /></>}
      </>}
      {item.kind === "counter" && <>
        <rect x={x} y={y + 9} width={width} height={height - 9} fill="#786e5c" stroke="#514c42" strokeWidth="4" />
        <rect x={x} y={y} width={width} height="13" fill="#c3b293" stroke="#706b5c" strokeWidth="3" />
        <path d={`M${x + 5} ${y + 4}h${width - 10}`} stroke="#e0d2b4" strokeWidth="2" opacity=".75" />
        <path d={`M${x + width * .32} ${y + 14}v${height - 7}M${x + width * .64} ${y + 14}v${height - 7}`} stroke="#b2a68c" strokeWidth="3" />
        <circle cx={x + width * .32 - 8} cy={y + 27} r="2" fill="#e1d7bd" />
        <circle cx={x + width * .64 - 8} cy={y + 27} r="2" fill="#e1d7bd" />
      </>}
      {item.kind === "bed" && <>
        <rect x={x} y={y + 10} width={width} height={height - 10} fill="url(#pol-room-wood-material)" stroke="#4d4034" strokeWidth="4" />
        <rect x={x + 5} y={y + height - 11} width={width - 10} height="7" fill="#594534" />
        <rect x={x + 8} y={y + 8} width={width - 16} height={height - 25} fill="#d5cab0" stroke="#9b8c74" strokeWidth="3" />
        <path d={`M${x + 10} ${y + 13}h${width - 20}`} stroke="#f1e8d4" strokeWidth="2" opacity=".8" />
        <rect x={x + 15} y={y + 15} width={56} height="30" fill="#ede2c9" stroke="#b5a98f" strokeWidth="3" />
        <path d={`M${x + 86} ${y + 12}v${height - 34}M${x + 94} ${y + 12}v${height - 34}`} stroke="#8c7d66" strokeWidth="2" opacity=".6" />
        <rect x={x + 82} y={y + 16} width={width - 96} height={height - 35} fill="#71847d" />
        <rect x={x + 82} y={y + 16} width={width - 96} height="9" fill="#a8b0a0" />
        <path d={`M${x + 17} ${y + 48}h48M${x + 18} ${y + 51}h42M${x + 88} ${y + 30}h${Math.max(8, width - 108)}M${x + 91} ${y + 38}h${Math.max(8, width - 114)}`} stroke="#f2e9d6" strokeWidth="1.5" opacity=".64" />
        <path d={`M${x + 84} ${y + 29}h3v3h-3zM${x + width - 14} ${y + 31}h3v4h-3zM${x + 18} ${y + height - 19}h5v2h-5z`} fill="#9aa79c" opacity=".6" />
        <path d={`M${x + 7} ${y + 12}h3v7H${x + 7}zM${x + width - 11} ${y + 12}h3v6h-3z`} fill="#d0b888" opacity=".7" />
      </>}
      {(item.kind === "cabinet" || item.kind === "shelf") && <>
        <rect x={x} y={y + 6} width={width} height={height - 6} fill="url(#pol-room-wood-material)" stroke="#4d4940" strokeWidth="4" />
        <rect x={x + 5} y={y} width={width - 10} height="8" fill="#b9a17a" />
        <path d={`M${x + 4} ${y + 10}v${height - 14}M${x + width - 5} ${y + 10}v${height - 14}`} stroke="#c4ad84" strokeWidth="2" opacity=".35" />
        <path d={`M${x + 9} ${y + 9}h${Math.max(8, width * .3)}M${x + width - 18} ${y + 11}h8`} stroke="#e2c895" strokeWidth="1.2" opacity=".54" />
        <path d={`M${x + 7} ${y + 19}h3v2H${x + 7}zM${x + width - 10} ${y + height - 10}h3v2h-3z`} fill="#51483a" opacity=".58" />
        {item.kind === "shelf"
          ? <><path d={`M${x + 4} ${y + height * .5}h${width - 8}`} stroke="#50483b" strokeWidth="3" /><rect x={x + 12} y={y + 11} width="13" height={Math.max(5, height * .22)} fill="#b37458" /><rect x={x + 33} y={y + 11} width="18" height={Math.max(5, height * .22)} fill="#697f77" /><rect x={x + 58} y={y + 11} width="12" height={Math.max(5, height * .22)} fill="#d1b77e" /></>
          : <><path d={`M${x + width / 2} ${y + 10}v${height - 15}`} stroke="#b8a37d" strokeWidth="3" /><circle cx={x + width / 2 - 8} cy={y + height / 2} r="2" fill="#d7c397" /><circle cx={x + width / 2 + 8} cy={y + height / 2} r="2" fill="#d7c397" /></>}
      </>}
    </g>
  );
}

function roomPoint(event: PointerEvent<SVGSVGElement>): { x: number; y: number } | null {
  const svg = event.currentTarget;
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const converted = point.matrixTransform(matrix.inverse());
  return { x: converted.x, y: converted.y };
}

function activateWithKeyboard(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
}

function compactActionLabel(label: string): string {
  if (label.startsWith("Поговорить с ")) return label.replace("Поговорить с ", "");
  if (label === "Перекусить") return "Еда";
  if (label === "Отдохнуть") return "Сон";
  if (label === "Выйти в школу") return "Школа";
  if (label === "Поиграть") return "Игры";
  return label;
}

export default function RoomNavigationScene({ state, onEvent }: Props) {
  const layout = ROOM_LAYOUTS[state.roomId];
  const routeActive = state.navigationEnabled && state.screen === "playing" && state.scene === "home"
    && !state.paused && !state.dialogue && state.roomPath.length > 0;

  useEffect(() => {
    if (!routeActive) return;
    const timer = window.setInterval(() => onEvent({ type: "room-step", elapsedMs: 50 }), 50);
    return () => window.clearInterval(timer);
  }, [onEvent, routeActive]);

  const sendTap = (point: { x: number; y: number }, target?: InteractionTarget, destinationRoom?: RoomId) => {
    onEvent({ type: "room-tap", x: point.x, y: point.y, target, destinationRoom });
  };

  const handleGroundTap = (event: PointerEvent<SVGSVGElement>) => {
    if ((event.target as Element).closest("[data-nav-action]")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const point = roomPoint(event);
    if (!point) return;
    event.preventDefault();
    sendTap(point);
  };

  const roomActions = [
    ...layout.interactables.filter((item) => !["kim", "michelle", "ronda"].includes(item.target)).map((item) => ({
      id: `object-${item.target}`,
      label: item.label,
      x: item.at.x,
      y: item.at.y,
      action: () => sendTap(item.at, item.target),
    })),
    ...layout.portals.map((portal) => ({
      id: `portal-${portal.to}`,
      label: `Перейти: ${portal.label}`,
      x: portal.at.x,
      y: portal.at.y,
      action: () => sendTap(portal.at, undefined, portal.to),
    })),
  ];
  const zeraffamily = state.roomPosition;
  const destination = state.roomTarget;
  const path = [zeraffamily, ...state.roomPath];

  return (
    <div className={`pol-room-scene pol-grade-home${state.paused ? " is-paused" : ""}`} data-testid="room-navigation">
      <svg
        className="pol-room-map"
        data-testid="room-navigation-map"
        viewBox="0 0 720 420"
        preserveAspectRatio="xMidYMid meet"
        aria-label={`Комната: ${layout.title}. Нажмите на свободное место, объект или проход.`}
        role="application"
        shapeRendering="crispEdges"
        onPointerDown={handleGroundTap}
      >
        <defs>
          <pattern id="pol-room-floor-pattern" width="48" height="34" patternUnits="userSpaceOnUse">
            <path d="M0 0h48M0 17h48M0 34h48M24 0v17M0 17v17M48 17v17" stroke="#38483f" strokeWidth="1.5" opacity=".35" />
            <path d="M3 3h13M29 20h14M5 13h7M34 30h9" stroke="#e2d2ad" strokeWidth="1.2" opacity=".2" />
            <path d="M1 1h46M1 18h46" stroke="#f0e1c0" strokeWidth=".7" opacity=".13" />
          </pattern>
          <pattern id="pol-room-floor-boards" width="58" height="42" patternUnits="userSpaceOnUse">
            <path d="M0 1h58M0 21h58M0 41h58M18 1v9M43 11v10M28 21v10M8 31v10" stroke="#3d463b" strokeWidth="1.5" opacity=".34" />
            <path d="M4 6h10M25 15h12M34 27h10M10 36h12" stroke="#e4d2ad" strokeWidth="1.2" opacity=".2" />
            <path d="M2 2h13M32 23h17" stroke="#f0e1c0" strokeWidth=".8" opacity=".14" />
          </pattern>
          <pattern id="pol-room-wall-pattern" width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M0 21.5h22M21.5 0v22" stroke="#625b4d" strokeWidth=".8" opacity=".17" />
            <path d="M5 5h2v2H5zM15 14h2v2h-2z" fill="#f2e6cb" opacity=".26" />
          </pattern>
          <pattern id="pol-room-rug-pattern" width="18" height="18" patternUnits="userSpaceOnUse">
            <path d="M0 0h18v18H0z" fill="#7d5847" />
            <path d="M0 0h9v9H0zM9 9h9v9H9z" fill="#a06b51" opacity=".8" />
            <path d="M0 9h18M9 0v18" stroke="#d0aa79" strokeWidth="1" opacity=".52" />
          </pattern>
          <linearGradient id="pol-room-light" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0c1" stopOpacity=".34" />
            <stop offset=".32" stopColor="#f3d99d" stopOpacity=".12" />
            <stop offset=".72" stopColor="#d7b77d" stopOpacity=".025" />
            <stop offset="1" stopColor="#25332f" stopOpacity=".21" />
          </linearGradient>
          <linearGradient id="pol-room-light-beam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe6a7" stopOpacity=".36" />
            <stop offset=".62" stopColor="#f4dda2" stopOpacity=".1" />
            <stop offset="1" stopColor="#f4dda2" stopOpacity="0" />
          </linearGradient>
          <filter id="pol-room-soft-bloom" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.2" result="glow" />
            <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <radialGradient id="pol-room-selection">
            <stop offset="0" stopColor="#f3c875" stopOpacity=".32" />
            <stop offset=".72" stopColor="#f3c875" stopOpacity=".13" />
            <stop offset="1" stopColor="#f3c875" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="720" height="420" fill="#202c2b" />
        <rect x="10" y="10" width="700" height="400" fill={layout.floor} stroke="#514d40" strokeWidth="7" />
        <rect x="16" y="154" width="688" height="248" fill={layout.floor} />
        <rect x="16" y="154" width="688" height="248" fill="url(#pol-room-light)" opacity=".35" />
        <rect x="16" y="154" width="688" height="248" fill={state.roomId === "kitchen" ? "url(#pol-room-floor-pattern)" : "url(#pol-room-floor-boards)"} />
        <rect x="16" y="16" width="688" height="134" fill={layout.wall} />
        <rect x="16" y="16" width="688" height="134" fill="url(#pol-room-wall-pattern)" />
        {state.roomId === "kitchen" && <g className="pol-room-wall-detail" aria-hidden="true" shapeRendering="crispEdges">
          <rect x="181" y="57" width="456" height="78" fill="#c7c1a8" opacity=".46" />
          <path d="M181 77h456M181 97h456M181 117h456M204 57v78M249 57v78M294 57v78M339 57v78M384 57v78M429 57v78M474 57v78M519 57v78M564 57v78M609 57v78" stroke="#788178" strokeWidth="1.3" opacity=".35" />
          <path d="M187 62h12v3h-12zM252 82h11v2h-11zM341 102h14v2h-14zM478 62h12v3h-12zM569 122h15v2h-15z" fill="#e9e1c8" opacity=".7" />
        </g>}
        {state.roomId === "hallway" && <g className="pol-room-wall-detail" aria-hidden="true" shapeRendering="crispEdges">
          <path d="M18 38h684v4H18zM18 128h684v4H18z" fill="#82775f" opacity=".4" />
          <path d="M233 43v78M245 43v78M257 43v78M269 43v78M281 43v78M293 43v78M305 43v78" stroke="#98886a" strokeWidth="1.3" opacity=".3" />
          <path d="M220 49h94v4h-94zM220 116h94v4h-94zM218 50v67M316 50v67" stroke="#efe2c5" strokeWidth="2" opacity=".24" />
        </g>}
        {state.roomId === "zeraf-room" && <g className="pol-room-wall-detail" aria-hidden="true" shapeRendering="crispEdges">
          <path d="M494 39h112v82h-112z" fill="#796d58" stroke="#4a4e42" strokeWidth="4" />
          <path d="M501 46h98v68h-98z" fill="#b9b29a" />
          <path d="M509 54h25v19h-25zM541 54h18v8h-18zM541 66h31v7h-31zM510 81h14v25h-14zM530 82h28v7h-28zM563 79h26v27h-26z" fill="#697d76" />
          <path d="M512 57h18v2h-18zM544 57h12v2h-12zM534 85h19v2h-19zM567 83h18v2h-18z" fill="#e2d0a3" opacity=".76" />
          <path d="M502 119h96" stroke="#d4c296" strokeWidth="3" opacity=".46" />
        </g>}
        {state.roomId === "living-room" && <g className="pol-room-wall-detail" aria-hidden="true" shapeRendering="crispEdges">
          <path d="M310 42h186v3H310zM310 119h186v3H310zM310 45v74M496 45v74" stroke="#8f856c" strokeWidth="2" opacity=".26" />
          <path d="M320 53h36v3h-36zM320 60h24v2h-24zM458 104h23v3h-23z" fill="#f0e3c7" opacity=".42" />
        </g>}
        <path d="M18 20h684v7H18z" fill="#f1e6cb" opacity=".14" />
        <path d="M18 132h684v8H18z" fill="#594e40" opacity=".2" />
        <path d="M18 27h684M18 138h684" stroke="#f1e6cb" strokeWidth="2" opacity=".32" />
        <path d="M18 144h684v10H18z" fill="#645746" opacity=".7" />
        <path d="M16 150h688" stroke="#594e40" strokeWidth="10" />
        <path d="M16 160h688" stroke="#d6c9a9" strokeWidth="3" opacity=".55" />
        <rect x="42" y="36" width="118" height="79" fill="#827b68" stroke="#544f44" strokeWidth="5" />
        <rect x="48" y="42" width="106" height="67" fill="#758c84" stroke="#b3a485" strokeWidth="2" />
        <rect x="53" y="47" width="96" height="57" fill="#b8c6b8" />
        <path d="M101 47v57M53 75h96" stroke="#75867e" strokeWidth="4" />
        <path d="M54 47h45v26H54z" fill="#f0d9a3" opacity=".62" />
        <path d="M58 50h22v2H58zM57 54h2v11h-2zM112 82h28v2h-28z" fill="#f4e9cb" opacity=".38" />
        <path d="M50 37h13v77H50zM139 37h13v77h-13z" fill="#a7634c" opacity=".9" />
        <path d="M39 114h124v7H39z" fill="#c2ad87" stroke="#584e40" strokeWidth="2" />
        <path d="M49 121v6M153 121v6" stroke="#554a3d" strokeWidth="3" />
        <path d="M173 36v85M182 36v85M191 36v85" stroke="#9b8e72" strokeWidth="2" opacity=".26" />
        <g aria-hidden="true" shapeRendering="crispEdges">
          {/* Soft curtain folds and a small, ordinary home keepsake make this room belong to someone. */}
          <path d="M38 31h9v82h-9zM157 31h9v82h-9z" fill="#a8614d" />
          <path d="M42 34h3v74h-3zM159 34h3v74h-3z" fill="#d09670" opacity=".56" />
          <path d="M48 33h107v4H48z" fill="#725343" />
          <rect x="208" y="39" width="64" height="72" fill="#574c3e" stroke="#c2ab82" strokeWidth="4" />
          <rect x="215" y="46" width="50" height="58" fill="#879087" />
          <path d="M220 96l13-17 8 10 9-15 11 22z" fill="#51665b" />
          <path d="M220 57h26v3h-26zM250 57h9v3h-9z" fill="#d8d1bb" opacity=".7" />
          <rect x="288" y="56" width="22" height="30" fill="#b47a56" stroke="#655343" strokeWidth="3" />
          <path d="M292 60h14v22h-14z" fill="#ddc89f" />
          <path d="M295 78h8v2h-8zM298 63h2v10h-2z" fill="#677c6d" />
          <path d="M26 142h668v7H26z" fill="#9f8968" opacity=".28" />
          <path d="M22 154h676v4H22z" fill="#ead6ad" opacity=".36" />
          {/* A low pooled window light softly separates wall, floor, and furniture. */}
          <path d="M67 112 157 112 276 348 134 348Z" fill="#f2d49a" opacity=".055" pointerEvents="none" />
          <path d="M37 161h120M31 166h144" stroke="#f0dfbd" strokeWidth="2" opacity=".16" />
        </g>
        <path d="M20 152h62M638 152h62" stroke="#f2d7a1" strokeWidth="3" opacity=".48" />
        <g aria-hidden="true" shapeRendering="crispEdges">
          <path d="M34 347h54v6H34z" fill="#6d5944" />
          <path d="M39 340h8v8h-8zM51 337h9v11h-9zM64 342h8v6h-8z" fill="#b87b5a" />
          <path d="M40 342h6v2h-6zM53 339h6v2h-6zM66 344h5v2h-5z" fill="#e0bd82" />
          <rect x="618" y="105" width="28" height="4" fill="#7d634c" />
          <path d="M623 102h6v3h-6zM634 99h5v6h-5zM643 101h5v4h-5z" fill="#d0b47f" />
          <path d="M620 109v16M644 109v16" stroke="#80684e" strokeWidth="3" />
          <path d="M621 126h23" stroke="#ddc69a" strokeWidth="2" opacity=".52" />
          <path d="M26 401h668" stroke="#e9d9b8" strokeWidth="2" opacity=".19" />
          <path d="M28 405h664" stroke="#26332e" strokeWidth="3" opacity=".27" />
        </g>
        <path d="M235 360h250v29H235z" fill="#2d382f" opacity=".18" />
        <path d="M242 350h236v31H242z" fill="url(#pol-room-rug-pattern)" stroke="#d0b484" strokeWidth="3" />
        <path d="M250 357h220v17H250z" fill="none" stroke="#dfc79b" strokeWidth="1.5" opacity=".75" />
        <path d="M257 363h206M257 369h206" stroke="#503f37" strokeWidth="1" opacity=".35" />
        <path d="M248 350h224M249 381h221" stroke={layout.accent} strokeWidth="2" opacity=".62" />
        <path d="M253 354v4M463 354v4M253 374v4M463 374v4" stroke="#e4c58c" strokeWidth="2" opacity=".7" />
        <path d="M25 390h670" stroke="#d6c9a9" strokeWidth="2" opacity=".38" />
        <path d="M31 169h658" stroke="#e3d4b4" strokeWidth="2" opacity=".16" />
        <path d="M91 116 300 153 242 305 72 191Z" fill="url(#pol-room-light-beam)" opacity=".42" filter="url(#pol-room-soft-bloom)" pointerEvents="none" />
        <rect x="16" y="16" width="688" height="386" fill="url(#pol-room-light)" pointerEvents="none" />
        <g className="pol-room-material-glints" aria-hidden="true" pointerEvents="none">
          <path d="M247 353h225M253 356h207" stroke="#f1d49a" strokeWidth="2" opacity=".22" />
          <path d="M43 36h116M18 154h684" stroke="#fff0c1" strokeWidth="2" opacity=".18" />
        </g>
        <g className="pol-room-doorway" aria-hidden="true">
          {layout.portals.map((portal) => <g key={portal.to}>
            <rect x={portal.at.x - 24} y={portal.at.y - 33} width="48" height="68" fill="#352f29" opacity=".35" />
            <rect x={portal.at.x - 22} y={portal.at.y - 31} width="44" height="64" fill="#4c4036" stroke="#2d3531" strokeWidth="4" />
            <rect x={portal.at.x - 16} y={portal.at.y - 25} width="32" height="55" fill="#9b7956" />
            <path d={`M${portal.at.x - 12} ${portal.at.y - 21}h24v46h-24z`} fill="#b59a70" />
            <path d={`M${portal.at.x - 9} ${portal.at.y - 18}h18v39h-18z`} fill="#5a5949" />
            <path d={`M${portal.at.x - 6} ${portal.at.y - 15}h12v33h-12z`} fill="#c3a576" opacity=".55" />
            <circle cx={portal.at.x + 10} cy={portal.at.y + 4} r="2.5" fill="#e8cd91" />
            <path d={`M${portal.at.x - 24} ${portal.at.y + 34}h48`} stroke="#d3b889" strokeWidth="4" />
          </g>)}
        </g>
        {layout.furniture.map((item) => <Furniture key={item.id} item={item} />)}
        <g aria-hidden="true" opacity=".74">
          <rect x="626" y="43" width="44" height="40" fill="#8f9a81" stroke="#5b685d" strokeWidth="3" />
          <path d="M648 45v37M628 63h40" stroke="#c5d2c0" strokeWidth="3" />
          <circle cx="646" cy="96" r="11" fill="#71806e" />
          <path d="M646 106v18M637 116h18M646 123l-8 7M646 123l8 7" stroke="#5b715b" strokeWidth="4" />
        </g>
        {layout.residents.map((resident) => {
          const member = FAMILY[resident.kind];
          return (
            <g
              key={resident.kind}
              className="pol-room-resident pol-room-action"
              data-nav-action="true"
              data-testid={`button-room-talk-${resident.kind}`}
              role="button"
              tabIndex={0}
              aria-label={`Поговорить с ${member.name}`}
              onClick={(event) => { event.stopPropagation(); sendTap({ x: resident.x, y: resident.y }, resident.kind); }}
              onKeyDown={(event) => activateWithKeyboard(event, () => sendTap({ x: resident.x, y: resident.y }, resident.kind))}
            >
              <circle cx={resident.x} cy={resident.y - 15} r="40" fill="transparent" />
              <ellipse cx={resident.x} cy={resident.y - 1} rx="25" ry="8" fill="#22312b" opacity=".32" />
              <PixelPerson kind={resident.kind} x={resident.x} y={resident.y} scale={.9} ageStageId={resident.kind === "zeraf" ? state.zerafAgeStageId : undefined} />
              <text x={resident.x} y={resident.y + 36} textAnchor="middle" className="pol-room-name">{member.name}</text>
            </g>
          );
        })}
        {path.length > 1 && <polyline className="pol-room-route" points={path.map((point) => `${point.x},${point.y}`).join(" ")} />}
        {destination && <g className="pol-room-destination" aria-hidden="true">
          <circle cx={destination.x} cy={destination.y} r="31" fill="url(#pol-room-selection)" />
          <circle cx={destination.x} cy={destination.y} r="11" fill="none" stroke="#f4d17b" strokeWidth="3" strokeDasharray="4 3" />
          <circle cx={destination.x} cy={destination.y} r="3" fill="#fff2c6" />
        </g>}
        <ellipse className="pol-room-player-shadow" cx={zeraffamily.x} cy={zeraffamily.y + 1} rx="18" ry="6" />
        <PixelPerson kind="zeraf" x={zeraffamily.x} y={zeraffamily.y} scale={.9} ageStageId={state.zerafAgeStageId} pose={state.roomPath.length > 0 ? "walking" : "standing"} />
        {roomActions.map((item) => (
          <g
            key={item.id}
            className="pol-room-action"
            data-nav-action="true"
            data-testid={item.id.startsWith("portal-")
              ? `button-room-portal-${item.id.slice("portal-".length)}`
              : `button-room-interact-${item.id.slice("object-".length)}`}
            role="button"
            tabIndex={0}
            aria-label={item.label}
            onClick={(event) => { event.stopPropagation(); item.action(); }}
            onKeyDown={(event) => activateWithKeyboard(event, item.action)}
            transform={`translate(${item.x} ${item.y})`}
          >
            <circle className="pol-room-action-hit" r="42" />
            <circle className="pol-room-action-orbit" r="28" />
            <circle className="pol-room-action-halo" r="23" />
            <circle className="pol-room-action-button" r="13" />
            <path d="M-4 0h8M0-4v8" stroke="#fff5d8" strokeWidth="2" />
            <rect className="pol-room-action-label-plate" x={-Math.max(26, compactActionLabel(item.label).length * 2.5 + 10)} y="25" width={Math.max(52, compactActionLabel(item.label).length * 5 + 20)} height="21" rx="2" />
            <text x="0" y="40" textAnchor="middle" className="pol-room-action-label">{compactActionLabel(item.label)}</text>
          </g>
        ))}
        <rect x="14" y="14" width="692" height="388" fill="none" stroke="#f1dfb6" strokeWidth="2" opacity=".42" pointerEvents="none" />
      </svg>
      <SceneEffects mood="home" paused={state.paused} density="room" />
      <div className="pol-room-heading">
        <span className="pol-room-crumb">ДОМ · {layout.title.toLocaleUpperCase("ru-RU")}</span>
        <span>{layout.subtitle}</span>
      </div>
      {state.actionMessage && <div className="pol-room-feedback" role="status" aria-live="polite">{state.actionMessage}</div>}
      <button
        type="button"
        className="pol-room-pause"
        data-testid="button-room-pause"
        onClick={() => onEvent({ type: "toggle-pause" })}
        aria-label={state.paused ? "Продолжить движение" : "Поставить на паузу"}
      >
        {state.paused ? "Продолжить" : "Пауза"}
      </button>
      <div className="pol-room-help" aria-hidden="true">Нажми на пол, предмет или дверь · без джойстика</div>
      {state.paused && <div className="pol-room-paused" role="status">ПАУЗА</div>}
    </div>
  );
}
