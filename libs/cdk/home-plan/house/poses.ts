import { clamp } from "../../gestures/index.tsx";
import { HOUSE_AROUND, HOUSE_GAP, HOUSE_ROOM, HOUSE_SIDE, HOUSE_TOP, HOUSE_WIDE } from "../floors.ts";
import { heightSeen, mix, smooth } from "../numbers.ts";
import { OUTER } from "../painter/camera.ts";
import type { HomeMoment, HomeSight } from "../painter/types.ts";
import { homeView, middleOf } from "../plan.ts";
import type { HouseModel } from "./model.ts";

/** How high one floor lies above the other, in units. */
const STOREY = 48;
/** How much ground is seen below the lowest floor, in units. */
const DEEP = 6;

/** Where one floor is at this moment, and how much of it is seen. */
export interface Pose {
  /** Floors between it and the one that is looked at. Below zero it lies under that one. */
  readonly way: number;
  /** How far its outer walls stand because another floor lies on it, 0 to 1. */
  readonly closed: number;
  /** How much of the floor is there, 0 to 1. */
  readonly alpha: number;
  /** How much of its ceiling is there, 0 to 1. */
  readonly lid: number;
  /** How large it is drawn. Seen from above, floors come from in front and go behind. */
  readonly grow: number;
  /** Where it is seen, nothing for a single plan: its painter knows that itself. */
  readonly view: HomeSight | undefined;
}

/** The poses of all floors at one moment. */
export interface HousePoses {
  /** One pose for each floor, the lowest one first. */
  readonly floors: readonly Pose[];
  /** How high the next floor lies, in units. */
  readonly storey: number;
}

/** What the poses follow from, besides the house. */
interface PoseInput {
  /** Everything that moves in the house, as it is now. */
  readonly moment: HomeMoment;
  /** Which floor is looked at, also between two of them. */
  readonly floor: number;
  /** How far the floors are apart, 0 to 1. May swing past both. */
  readonly apart: number;
  /** Whether the page is written from right to left. */
  readonly isRtl: boolean;
}

const SINGLE: HousePoses = {
  floors: [{ way: 0, closed: 0, alpha: 1, lid: 0, grow: 1, view: undefined }],
  storey: OUTER,
};

/** Pixels at the top that belong to something else. A house needs some even when the app says nothing. */
export const topOf = (house: HouseModel, top: number | undefined): number =>
  top ?? (house.isHouse ? HOUSE_TOP : 0);

/** Works out where every floor is. One camera looks at the whole house. */
export function poseFloors(house: HouseModel, input: PoseInput): HousePoses {
  if (!house.isHouse) return SINGLE;
  const { floor, apart, moment } = input;
  const { sight, gap, near } = aimAtHouse(house, input);
  const standing = clamp(moment.stand, 0, 1);
  const isOpen = clamp(apart, 0, 1);
  const floors = house.floors.map((_, i): Pose => {
    const way = i - floor;
    const over = clamp(way, 0, 1);
    const under = clamp(-way, 0, 1);
    const rise = mix(i * STOREY + 100 * smooth(over) * over, i * gap, apart);
    // Going away: the walls close and the ceiling comes before the next floor lands. Coming back: the other way round, by itself.
    const closed = smooth(under / 0.62) * standing * (1 - isOpen);
    return {
      way,
      closed,
      alpha: mix(shareAlone(way, standing, near), 1, isOpen),
      lid: closed * mix(smooth((under - 0.45) / 0.4), 1, near),
      grow: 1 + (1 - standing) * (over * 0.12 - under * 0.05),
      view: { ...sight, rise },
    };
  });
  return { floors, storey: mix(OUTER, gap, isOpen) };
}

/** How much of a floor is there while only one is looked at. Those above it go, those below shine through the flat plan. */
function shareAlone(way: number, standing: number, near: number): number {
  const over = clamp(way, 0, 1);
  const under = clamp(-way, 0, 1);
  const below = way < -1 ? 0.16 * clamp(2 + way, 0, 1) : 0.16;
  const pale = mix(1, below, smooth(under / 0.9));
  return mix(pale, 1, standing) * (1 - smooth((over - 0.22) / 0.7)) * mix(1, 1 - near, under);
}

/** Where the camera of the house looks. */
interface HouseAim {
  /** What is the same for all floors. */
  readonly sight: Omit<HomeSight, "rise">;
  /** How high a floor lies above the one below it when they are apart, in units. */
  readonly gap: number;
  /** How open a room is, all of them together. */
  readonly near: number;
}

/** Points the camera at the house, at one floor or into a room, and at everything in between. */
function aimAtHouse(house: HouseModel, { moment, floor, apart, isRtl }: PoseInput): HouseAim {
  const { width, height, top, stand, open } = moment;
  const { bounds, floors } = house;
  const last = floors.length - 1;
  const [w, h] = [bounds[2] - bounds[0], bounds[3] - bounds[1]];
  const [middleX, middleY] = middleOf(bounds);
  const side = last > 0 ? HOUSE_SIDE : 0;
  const head = mix(top, Math.min(top, 60), stand);
  const { cos, sin, flat, up } = leanOf(moment);
  /** Pixels per unit, so that so much ground and height can be seen. */
  const fit = (wide: number, deep: number, around: number, tall: number): number => {
    const across = (width - side) / (wide * cos + deep * sin + around);
    const down = (height - head) / ((wide * sin + deep * cos) * flat + tall + around);
    return Math.max(0.01, Math.min(across, down));
  };
  const gap = last > 0 ? (HOUSE_GAP * (w * sin + h * cos) * flat) / up : 0;
  const one = fit(w, h, HOUSE_AROUND, (DEEP + 2 + last * STOREY * 0.8) * up);
  const all = fit(w, h, HOUSE_WIDE, (last * gap + 12) * up);

  let scale = one * (all / one) ** apart;
  let [x, y] = [middleX, middleY];
  let look = mix(14 + clamp(floor, 0, last) * 27, last * 0.5 * gap + 6, apart);
  let near = 0;
  floors.forEach((plan, i) => {
    for (const { id, box } of plan.rooms) {
      const share = open[id]!;
      if (!share) continue;
      const [wide, deep] = [box[2] - box[0], box[3] - box[1]];
      const close = homeView(plan, id);
      scale *= (fit(wide, deep, close.width - wide + HOUSE_ROOM, 40 * up) / one) ** share;
      x += (close.x - middleX) * share;
      y += (close.y - middleY) * share;
      look += (14 + i * STOREY - look) * share;
      near += clamp(share, 0, 1);
    }
  });
  const halfX = (isRtl ? side : 0) + (width - side) / 2;
  const halfY = height / 2 + mix(top / 2, 22, stand);
  return { sight: { x, y, scale, drop: look * up, halfX, halfY }, gap, near: Math.min(1, near) };
}

/** How the house leans and turns, as shares of what is seen of its sides and heights. */
interface Lean {
  /** How much of the width is seen from left to right. */
  readonly cos: number;
  /** How much of the depth is seen from left to right. */
  readonly sin: number;
  /** How much of the ground is seen from top to bottom. */
  readonly flat: number;
  /** How much of a height is seen. Never zero, because sizes are divided by it. */
  readonly up: number;
}

/** Works out how the house leans at this moment. */
function leanOf({ stand, yaw }: HomeMoment): Lean {
  const angle = (yaw * stand * Math.PI) / 180;
  const tilt = ((90 - 39 * stand) * Math.PI) / 180;
  return {
    cos: Math.abs(Math.cos(angle)),
    sin: Math.abs(Math.sin(angle)),
    flat: Math.sin(tilt),
    up: heightSeen(tilt),
  };
}
