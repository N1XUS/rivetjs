import { clamp } from "../../gestures/utils.ts";
import { heightSeen, mix } from "../numbers.ts";
import { homeBounds, homeView, middleOf } from "../plan.ts";
import type { HomePlanShape, HomeRoom } from "../plan.ts";
import type { HomeMoment } from "./types.ts";

/** How high an outer wall is. */
export const OUTER = 42;
/** How thick the slab under the floor is. */
export const SLAB = 6;
/** How much of what is outside of the open room is taken away. */
const FADED = 0.86;

/** A room that is open, or on its way there or back. */
export interface OpenedRoom {
  /** The room that is looked at. */
  readonly room: HomeRoom;
  /** How far the room is open, 0 to 1. */
  readonly share: number;
}

/**
 * Looks at the home from far away, so parallel lines stay parallel and the floor is one flat picture under a plain matrix. Its fields
 * hold for one picture and are written by `aim`.
 */
export interface Camera {
  /** Cosine of how far the home is turned. */
  cos: number;
  /** Sine of how far the home is turned. */
  sin: number;
  /** How much of the depth of a floor is seen from this height. */
  flat: number;
  /** How much of a height is seen from this height. */
  up: number;
  /** Pixels for one unit of the plan. */
  scale: number;
  /** Rooms that are open or on the way. */
  opened: OpenedRoom[];
  /** How far all rooms together are open, 0 to 1. */
  near: number;
  /** Finds the pixel of a point of the plan, `z` above the floor. */
  at(x: number, y: number, z?: number): [number, number];
  /** Points the camera at a moment. */
  aim(moment: HomeMoment): void;
  /** How much of the view is given to other rooms than these, 0 to 1. */
  awayFrom(rooms: readonly string[]): number;
  /** How strong something in these rooms is drawn: what is not in the open room steps back. */
  fade(rooms: readonly string[]): number;
}

/** What has to fit into the canvas, in units. */
interface FitSize {
  /** Its size from left to right. */
  wide: number;
  /** Its size from back to front. */
  deep: number;
  /** Free space around it, both sides together. */
  space: number;
  /** Its height, which a standing home needs too. */
  tall: number;
}

/** Creates the camera of one plan. It fits the home and its rooms, unless the moment brings a camera of its own. */
export function createCamera(plan: HomePlanShape): Camera {
  const bounds = homeBounds(plan);
  const [middleX, middleY] = middleOf(bounds);
  const [homeWidth, homeDepth] = [bounds[2] - bounds[0], bounds[3] - bounds[1]];
  const around = homeView(plan).width - homeWidth;
  /** The point in the middle, and how the picture is moved. Written for every picture. */
  const sight = { x: middleX, y: middleY, drop: 0, rise: 0, halfX: 0, halfY: 0 };

  /** Turns and leans the camera. */
  const lean = ({ yaw, stand, camera: own }: HomeMoment): void => {
    const turn = (yaw * stand * Math.PI) / 180;
    const tilt = own ? Math.PI / 2 - own.tilt : ((90 - 39 * stand) * Math.PI) / 180;
    camera.cos = Math.cos(turn);
    camera.sin = Math.sin(turn);
    camera.flat = Math.sin(tilt);
    camera.up = heightSeen(tilt);
  };

  /** Pixels per unit with which something of this size fits into the canvas. */
  const fit = (moment: HomeMoment, { wide, deep, space, tall }: FitSize): number => {
    const { cos, sin, flat, up } = camera;
    const acrossX = wide * Math.abs(cos) + deep * Math.abs(sin) + space;
    const acrossY = (wide * Math.abs(sin) + deep * Math.abs(cos)) * flat + tall * up + space;
    const free = moment.height - mix(moment.top, 44, moment.stand);
    return Math.max(0.01, Math.min(moment.width / acrossX, free / acrossY));
  };

  /** Moves the camera towards every room as far as that room is open. */
  const goIntoRooms = (moment: HomeMoment, whole: number): void => {
    for (const room of plan.rooms) {
      const open = moment.open[room.id];
      if (!open) continue;
      const [a, b, c, d] = room.box;
      const close = homeView(plan, room.id);
      const scale = fit(moment, { wide: c - a, deep: d - b, space: close.width - (c - a), tall: OUTER - 4 });
      camera.scale *= (scale / whole) ** open;
      sight.x += (close.x - middleX) * open;
      sight.y += (close.y - middleY) * open;
      // A spring may swing past both ends: the camera does, the light does not.
      const share = clamp(open, 0, 1);
      if (share) camera.opened.push({ room, share });
      camera.near += share;
    }
    camera.near = Math.min(1, camera.near);
  };

  /** Fits the whole home into the canvas, then goes into the rooms that are open. */
  const lookAtPlan = (moment: HomeMoment): void => {
    const { stand, top } = moment;
    const whole = fit(moment, { wide: homeWidth, deep: homeDepth, space: around, tall: SLAB + 2 });
    sight.halfY = moment.height / 2 + (top / 2) * (1 - stand);
    sight.drop = 14 * camera.up + (20 * stand) / whole;
    sight.x = middleX;
    sight.y = middleY;
    camera.scale = whole;
    goIntoRooms(moment, whole);
  };

  /** Takes the camera of the moment as it is. */
  const lookThrough = (own: NonNullable<HomeMoment["camera"]>, moment: HomeMoment): void => {
    sight.halfY = moment.height / 2;
    sight.drop = 0;
    sight.x = own.x;
    sight.y = own.y;
    camera.scale = own.scale;
  };

  const camera: Camera = {
    cos: 1,
    sin: 0,
    flat: 1,
    up: 0,
    scale: 1,
    opened: [],
    near: 0,
    at(x, y, z = 0) {
      const { cos, sin, flat, up, scale } = camera;
      const dx = x - sight.x;
      const dy = y - sight.y;
      return [
        (dx * cos - dy * sin) * scale + sight.halfX,
        ((dx * sin + dy * cos) * flat - (z + sight.rise) * up + sight.drop) * scale + sight.halfY,
      ];
    },
    aim(moment) {
      const { view, zoom } = moment;
      lean(moment);
      sight.rise = 0;
      sight.halfX = moment.width / 2;
      camera.opened = [];
      camera.near = 0;
      if (moment.camera) lookThrough(moment.camera, moment);
      else lookAtPlan(moment);
      if (view) {
        camera.scale = view.scale;
        sight.x = view.x;
        sight.y = view.y;
        sight.drop = view.drop;
        sight.rise = view.rise;
        sight.halfX = view.halfX;
        sight.halfY = view.halfY;
      }
      if (!zoom) return;
      camera.scale *= zoom.scale;
      sight.halfX = sight.halfX * zoom.scale + zoom.x;
      sight.halfY = sight.halfY * zoom.scale + zoom.y;
    },
    awayFrom(rooms) {
      let share = camera.near;
      for (const one of camera.opened) if (rooms.includes(one.room.id)) share -= one.share;
      return Math.max(0, share);
    },
    fade: (rooms) => 1 - FADED * camera.awayFrom(rooms),
  };
  return camera;
}
