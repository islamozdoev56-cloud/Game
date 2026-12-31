import type { FamilyMemberId, InteractionTarget, RoomId, RoomPoint } from "./types";

export type RoomFurnitureKind = "sofa" | "coffee-table" | "dining-table" | "counter" | "cabinet" | "bed" | "desk" | "bench" | "shelf";

export interface RoomFurniture {
  id: string;
  kind: RoomFurnitureKind;
  x: number;
  y: number;
  width: number;
  height: number;
  solid: boolean;
}

export interface RoomResident {
  kind: FamilyMemberId;
  x: number;
  y: number;
}

export interface RoomInteractable {
  target: InteractionTarget;
  label: string;
  at: RoomPoint;
  approach: RoomPoint;
}

export interface RoomPortal {
  to: RoomId;
  label: string;
  at: RoomPoint;
  approach: RoomPoint;
  arrival: RoomPoint;
}

export interface RoomLayout {
  title: string;
  subtitle: string;
  wall: string;
  floor: string;
  accent: string;
  furniture: RoomFurniture[];
  residents: RoomResident[];
  interactables: RoomInteractable[];
  portals: RoomPortal[];
}

export const ROOM_LAYOUTS: Record<RoomId, RoomLayout> = {
  "living-room": {
    title: "Гостиная",
    subtitle: "Тихое место для семейных дел",
    wall: "#d9d5c2",
    floor: "#918d78",
    accent: "#a6654e",
    furniture: [
      { id: "sofa", kind: "sofa", x: 70, y: 208, width: 210, height: 60, solid: true },
      { id: "coffee-table", kind: "coffee-table", x: 330, y: 286, width: 116, height: 45, solid: true },
      { id: "book-shelf", kind: "shelf", x: 35, y: 150, width: 84, height: 34, solid: true },
      { id: "console-cabinet", kind: "cabinet", x: 512, y: 212, width: 122, height: 40, solid: true },
    ],
    residents: [
      { kind: "kim", x: 320, y: 326 },
      { kind: "michelle", x: 432, y: 326 },
      { kind: "ronda", x: 536, y: 322 },
    ],
    interactables: [
      { target: "kim", label: "Поговорить с Кимом", at: { x: 320, y: 326 }, approach: { x: 284, y: 352 } },
      { target: "michelle", label: "Поговорить с Мишель", at: { x: 432, y: 326 }, approach: { x: 398, y: 354 } },
      { target: "ronda", label: "Поговорить с Рондой", at: { x: 536, y: 322 }, approach: { x: 572, y: 350 } },
      { target: "console", label: "Поиграть", at: { x: 574, y: 232 }, approach: { x: 574, y: 274 } },
      { target: "table", label: "Перекусить", at: { x: 388, y: 306 }, approach: { x: 382, y: 352 } },
    ],
    portals: [
      { to: "kitchen", label: "Кухня", at: { x: 680, y: 260 }, approach: { x: 650, y: 310 }, arrival: { x: 52, y: 315 } },
      { to: "hallway", label: "Прихожая", at: { x: 360, y: 154 }, approach: { x: 360, y: 188 }, arrival: { x: 360, y: 352 } },
    ],
  },
  kitchen: {
    title: "Кухня",
    subtitle: "Стол и место для еды",
    wall: "#d7d4c2",
    floor: "#8f9079",
    accent: "#9b6b4e",
    furniture: [
      { id: "kitchen-counter", kind: "counter", x: 94, y: 174, width: 520, height: 44, solid: true },
      { id: "kitchen-cabinet", kind: "cabinet", x: 112, y: 145, width: 144, height: 28, solid: true },
      { id: "dining-table", kind: "dining-table", x: 302, y: 284, width: 154, height: 46, solid: true },
      { id: "sideboard", kind: "cabinet", x: 520, y: 266, width: 94, height: 45, solid: true },
    ],
    residents: [],
    interactables: [
      { target: "table", label: "Перекусить", at: { x: 380, y: 306 }, approach: { x: 380, y: 350 } },
    ],
    portals: [
      { to: "living-room", label: "Гостиная", at: { x: 38, y: 256 }, approach: { x: 66, y: 310 }, arrival: { x: 646, y: 315 } },
      { to: "hallway", label: "Прихожая", at: { x: 678, y: 256 }, approach: { x: 650, y: 310 }, arrival: { x: 655, y: 350 } },
    ],
  },
  hallway: {
    title: "Прихожая",
    subtitle: "Проходы в комнаты и ко входной двери",
    wall: "#d6d1bf",
    floor: "#898879",
    accent: "#a4604c",
    furniture: [
      { id: "hall-bench", kind: "bench", x: 260, y: 280, width: 156, height: 34, solid: true },
      { id: "hall-cabinet", kind: "cabinet", x: 455, y: 214, width: 92, height: 78, solid: true },
      { id: "coat-shelf", kind: "shelf", x: 202, y: 150, width: 110, height: 30, solid: true },
    ],
    residents: [],
    interactables: [
      { target: "school-exit", label: "Выйти в школу", at: { x: 682, y: 260 }, approach: { x: 638, y: 306 } },
    ],
    portals: [
      { to: "living-room", label: "Гостиная", at: { x: 352, y: 148 }, approach: { x: 352, y: 186 }, arrival: { x: 360, y: 190 } },
      { to: "kitchen", label: "Кухня", at: { x: 38, y: 266 }, approach: { x: 70, y: 318 }, arrival: { x: 645, y: 350 } },
      { to: "zeraf-room", label: "Комната Зерафа", at: { x: 682, y: 166 }, approach: { x: 636, y: 204 }, arrival: { x: 66, y: 340 } },
    ],
  },
  "zeraf-room": {
    title: "Комната Зерафа",
    subtitle: "Игры, отдых и личные вещи",
    wall: "#d4d6c6",
    floor: "#8f927f",
    accent: "#58736f",
    furniture: [
      { id: "zeraf-bed", kind: "bed", x: 70, y: 218, width: 220, height: 100, solid: true },
      { id: "zeraf-desk", kind: "desk", x: 418, y: 205, width: 156, height: 48, solid: true },
      { id: "room-shelf", kind: "shelf", x: 548, y: 150, width: 92, height: 34, solid: true },
    ],
    residents: [],
    interactables: [
      { target: "bed", label: "Отдохнуть", at: { x: 180, y: 266 }, approach: { x: 180, y: 334 } },
      { target: "console", label: "Поиграть", at: { x: 494, y: 228 }, approach: { x: 492, y: 278 } },
    ],
    portals: [
      { to: "hallway", label: "Прихожая", at: { x: 38, y: 168 }, approach: { x: 78, y: 205 }, arrival: { x: 638, y: 206 } },
    ],
  },
};

const GRID_SIZE = 24;
const GRID_COLUMNS = 30;
const GRID_ROWS = 17;
const WALK_BOUNDS = { left: 28, right: 692, top: 168, bottom: 394 };
const ACTOR_RADIUS = 12;

function pointIsWalkable(layout: RoomLayout, point: RoomPoint): boolean {
  if (point.x < WALK_BOUNDS.left || point.x > WALK_BOUNDS.right || point.y < WALK_BOUNDS.top || point.y > WALK_BOUNDS.bottom) return false;
  return !layout.furniture.some((item) => item.solid
    && point.x + ACTOR_RADIUS > item.x
    && point.x - ACTOR_RADIUS < item.x + item.width
    && point.y + ACTOR_RADIUS > item.y
    && point.y - ACTOR_RADIUS < item.y + item.height);
}

function segmentIsWalkable(layout: RoomLayout, from: RoomPoint, to: RoomPoint): boolean {
  const samples = Math.max(1, Math.ceil(roomPointDistance(from, to) / 6));
  for (let index = 1; index <= samples; index++) {
    const progress = index / samples;
    if (!pointIsWalkable(layout, {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress,
    })) return false;
  }
  return true;
}

function cellPoint(index: number): RoomPoint {
  const column = index % GRID_COLUMNS;
  const row = Math.floor(index / GRID_COLUMNS);
  return { x: column * GRID_SIZE + GRID_SIZE / 2, y: row * GRID_SIZE + GRID_SIZE / 2 };
}

function nearestWalkableCell(layout: RoomLayout, point: RoomPoint): number | null {
  let bestIndex: number | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let column = 0; column < GRID_COLUMNS; column++) {
      const index = row * GRID_COLUMNS + column;
      const center = cellPoint(index);
      if (!pointIsWalkable(layout, center)) continue;
      const distance = (center.x - point.x) ** 2 + (center.y - point.y) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }
  }
  return bestIndex;
}

export function findRoomPath(roomId: RoomId, from: RoomPoint, to: RoomPoint): RoomPoint[] | null {
  const layout = ROOM_LAYOUTS[roomId];
  const start = nearestWalkableCell(layout, from);
  const goal = nearestWalkableCell(layout, to);
  if (start === null || goal === null) return null;
  if (start === goal) {
    if (roomPointDistance(from, to) < 4) return [];
    return segmentIsWalkable(layout, from, to) ? [to] : [cellPoint(goal)];
  }

  const previous = new Int32Array(GRID_COLUMNS * GRID_ROWS).fill(-1);
  const queue = new Int32Array(GRID_COLUMNS * GRID_ROWS);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  previous[start] = start;
  const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

  while (head < tail && previous[goal] === -1) {
    const current = queue[head++];
    const row = Math.floor(current / GRID_COLUMNS);
    const column = current % GRID_COLUMNS;
    for (const [deltaColumn, deltaRow] of directions) {
      const nextColumn = column + deltaColumn;
      const nextRow = row + deltaRow;
      if (nextRow < 0 || nextRow >= GRID_ROWS || nextColumn < 0 || nextColumn >= GRID_COLUMNS) continue;
      const next = nextRow * GRID_COLUMNS + nextColumn;
      if (previous[next] !== -1 || !pointIsWalkable(layout, cellPoint(next))
        || !segmentIsWalkable(layout, cellPoint(current), cellPoint(next))) continue;
      previous[next] = current;
      queue[tail++] = next;
    }
  }
  if (previous[goal] === -1) return null;

  const cells: number[] = [];
  for (let current = goal; current !== start; current = previous[current]) cells.push(current);
  cells.reverse();
  const path = cells.map(cellPoint);
  if (pointIsWalkable(layout, to) && roomPointDistance(path[path.length - 1], to) >= 4
    && segmentIsWalkable(layout, path[path.length - 1], to)) path.push(to);
  return path;
}

export function isRoomPositionWalkable(roomId: RoomId, point: RoomPoint): boolean {
  return pointIsWalkable(ROOM_LAYOUTS[roomId], point);
}

export function roomFeature(roomId: RoomId, target: InteractionTarget): RoomInteractable | undefined {
  return ROOM_LAYOUTS[roomId].interactables.find((item) => item.target === target);
}

export function roomPortal(roomId: RoomId, destination: RoomId): RoomPortal | undefined {
  return ROOM_LAYOUTS[roomId].portals.find((portal) => portal.to === destination);
}

export function clampRoomPoint(point: RoomPoint): RoomPoint {
  return {
    x: Math.max(WALK_BOUNDS.left, Math.min(WALK_BOUNDS.right, point.x)),
    y: Math.max(WALK_BOUNDS.top, Math.min(WALK_BOUNDS.bottom, point.y)),
  };
}

export function roomPointDistance(a: RoomPoint, b: RoomPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
