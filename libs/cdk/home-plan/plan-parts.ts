import { clamp } from "../gestures/index.tsx";
import type { HomeDevice } from "./devices.ts";
import type { HomeMoment, HomePainter } from "./painter/types.ts";
import {
  centerAt,
  clipTo,
  collectNamed,
  cornersOf,
  insideOf,
  markerPoint,
  placeTag,
  seenBeside,
} from "./placing.ts";
import { roomAt } from "./plan.ts";
import type { HomePlanShape, HomeRoom, Point } from "./plan.ts";

/** What an app holds at a place of the plan. */
interface Marker {
  /** The wrapper that is moved. What is inside is the app's. */
  readonly element: HTMLElement;
  /** The place in the plan it is held at. */
  readonly at: Point;
  /** How high above the floor it is held. */
  readonly height: number;
  /** The room around its place. Outside of all rooms it always stays. */
  readonly room: string | undefined;
}

/** What the parts are placed by in one picture. */
interface SeenPlan {
  /** Finds the pixel of a place in the plan. */
  readonly at: HomePainter["at"];
  /** How far each room is open. */
  readonly open: HomeMoment["open"];
  /** How far the home stands up, 0 to 1. */
  readonly standing: number;
  /** How far all rooms together are open. */
  readonly near: number;
}

/** The parts of the page that lie over the canvas of one plan. */
export interface PlanParts {
  /** Finds all parts in the page again. */
  collect(plan: HomePlanShape): void;
  /** Puts all parts where the painter shows their places. */
  place(plan: HomePlanShape, devices: readonly HomeDevice[], painter: HomePainter, moment: HomeMoment): void;
  /** Cuts the rooms to where they are seen. Only for a home at rest: nobody hits a room that moves. */
  outline(plan: HomePlanShape, painter: HomePainter): void;
}

/** Creates the parts over the canvas of one plan. Only their wrappers are ever moved. */
export function createPlanParts(root: HTMLElement): PlanParts {
  const tags = new Map<string, HTMLElement>();
  const rooms = new Map<string, HTMLElement>();
  const marks = new Map<string, HTMLElement>();
  let markers: Marker[] = [];

  /** Puts the name of a room in its place. The names of other rooms go when one is opened. */
  const placeName = (room: HomeRoom, { at, open, standing, near }: SeenPlan): void => {
    const tag = tags.get(room.id);
    if (!tag) return;
    placeTag(tag, room, at, standing);
    const own = standing < 0.5 ? clamp(open[room.id]!, 0, 1) : 0;
    tag.style.opacity = String(seenBeside(near - own));
    tag.style.setProperty("--stand", String(standing));
  };

  /** Puts a marker in its place. It goes with its room when another one is opened. */
  const placeMarker = ({ element, at, height, room }: Marker, plan: SeenPlan): void => {
    const seen = room === undefined ? 1 : seenBeside(plan.near - clamp(plan.open[room]!, 0, 1));
    centerAt(element, ...plan.at(...at, height * plan.standing));
    element.style.opacity = String(seen);
    element.style.visibility = seen > 0 ? "" : "hidden";
  };

  const parts: PlanParts = {
    collect(plan) {
      collectNamed(root, "tag", tags);
      collectNamed(root, "room", rooms);
      collectNamed(root, "device", marks);
      markers = [...root.querySelectorAll<HTMLElement>("[data-home-plan-marker]")].map((element) => {
        const at = markerPoint(element);
        return { element, at, height: Number(element.dataset.height ?? 0), room: roomAt(plan, ...at)?.id };
      });
    },
    place(plan, devices, painter, moment) {
      const { at } = painter;
      const { open } = moment;
      const standing = clamp(moment.stand, 0, 1);
      let near = 0;
      for (const { id } of plan.rooms) near += clamp(open[id]!, 0, 1);
      const seen: SeenPlan = { at, open, standing, near };
      for (const room of plan.rooms) placeName(room, seen);
      for (const { id, at: spot, height } of devices) {
        const mark = marks.get(id);
        if (mark) centerAt(mark, ...at(...spot, height * standing));
      }
      for (const marker of markers) placeMarker(marker, seen);
    },
    outline(plan, painter) {
      for (const { id, box } of plan.rooms) {
        const button = rooms.get(id);
        if (button) clipTo(button, cornersOf(painter.at, insideOf(box)));
      }
    },
  };
  return parts;
}
