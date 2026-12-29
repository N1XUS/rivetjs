import { clamp } from "../../gestures/utils.ts";
import { homeBounds, middleOf } from "../plan.ts";
import type { HomePlanShape } from "../plan.ts";
import { createCamera } from "./camera.ts";
import type { Camera } from "./camera.ts";
import { createDoors } from "./doors.ts";
import { createFloor } from "./floor.ts";
import { createBrush, createFrame } from "./frame.ts";
import type { PaintFrame } from "./frame.ts";
import { createFurniture } from "./furniture.ts";
import { createLampsLight } from "./lamp-light.ts";
import type { LampsLight } from "./lamp-light.ts";
import { drawLampMask, readLampMasks } from "./lamp-masks.ts";
import { createLamps } from "./lamps.ts";
import { createMarks } from "./marks.ts";
import { createOrder } from "./order.ts";
import { isInFront } from "./things.ts";
import type { Thing } from "./things.ts";
import type { HomeAdded, HomeAddition, HomeBrush, HomePainter } from "./types.ts";
import { createWallThings } from "./wall-drawing.ts";
import { cutWalls } from "./walls.ts";

/** What everything that draws a part of the home needs. */
export interface PaintTools {
  /** What holds for the picture that is drawn now. */
  readonly frame: PaintFrame;
  /** Where things are seen, and how much the open rooms take. */
  readonly camera: Camera;
  /** Draws in units of the plan. */
  readonly brush: HomeBrush;
  /** The light of all lamps in this picture. */
  readonly light: LampsLight;
}

/**
 * Draws a home on a canvas, flat or standing up, from any side. There is no engine behind it: everything that stands is a few four-sided
 * shapes in the right order.
 */
export function createHomePainter(plan: HomePlanShape, page: Document, addition?: HomeAddition): HomePainter {
  const bounds = homeBounds(plan);
  const camera = createCamera(plan);
  const frame = createFrame();
  const brush = createBrush(frame, camera);
  const masks = (plan.lamps ?? []).map((lamp) => drawLampMask(page, plan, bounds, lamp));
  const light = createLampsLight(page, masks, frame);
  const tools: PaintTools = { frame, camera, brush, light };

  const { own, rims } = buildThings(plan, tools, readLampMasks(masks, bounds));
  const floor = createFloor(plan, rims, tools);
  const drawMarks = createMarks(plan, tools);

  /** Puts a thing of somebody else among those of the home. */
  const toThing = ({ ground, rooms = [], draw }: HomeAdded): Thing => ({
    rooms,
    ground,
    /** Draws the thing as much as all added things are there. */
    draw() {
      const share = frame.now.addition ?? 1;
      if (share <= 0.004) return;
      frame.pen.globalAlpha *= share;
      draw(brush);
    },
  });
  /** Sorts the home together with other things. */
  const orderWith = (added: readonly HomeAdded[]) => createOrder([...own, ...added.map(toThing)]);
  let order = orderWith(addition?.things ?? []);

  /** Draws the garden, or whatever lies around the home. */
  const drawAround = (share: number): void => {
    if (!addition || share <= 0.004) return;
    frame.pen.save();
    frame.pen.globalAlpha = share;
    addition.ground(brush);
    frame.pen.restore();
  };

  /** Everything that stands, back to front. The front walls of a closed floor hide all of it, also the ends of the inner walls. */
  const thingsInOrder = (): readonly Thing[] => {
    const sorted = order(camera);
    if ((frame.now.closed ?? 0) <= 0.3) return sorted;
    /** Whether a thing is a wall between you and the rooms. */
    const isFront = ({ wall }: Thing): boolean => wall !== undefined && isInFront(wall, camera);
    return [...sorted.filter((thing) => !isFront(thing)), ...sorted.filter(isFront)];
  };

  const painter: HomePainter = {
    at: camera.at,
    aim: camera.aim,
    draw(context, moment, paint) {
      painter.ground(context, moment, paint);
      painter.things();
    },
    ground(context, moment, paint) {
      frame.pen = context;
      frame.paint = paint;
      frame.now = moment;
      frame.standing = clamp(moment.stand, 0, 1);
      camera.aim(moment);
      light.begin();
      context.save();
      drawAround(moment.addition ?? 1);
      if (frame.standing > 0.01) floor.drawSlab();
      floor.drawFloor();
      context.restore();
    },
    onFloor(paint, z = 0) {
      frame.pen.save();
      brush.layFlat(z);
      paint(frame.pen, brush);
      frame.pen.restore();
    },
    things(context = frame.pen) {
      frame.pen = context;
      context.save();
      for (const thing of thingsInOrder()) {
        // Walls find their own strength.
        context.globalAlpha = thing.wall ? 1 : camera.fade(thing.rooms);
        thing.draw();
      }
      drawMarks();
      context.restore();
    },
    add(things) {
      order = orderWith(things);
    },
  };
  return painter;
}

/** Everything of the home that stands. The order among things that do not hide each other is the one they are listed in. */
function buildThings(plan: HomePlanShape, tools: PaintTools, reach: ReturnType<typeof readLampMasks>) {
  const { pieces, rims } = cutWalls(plan, reach);
  const lamps = createLamps(plan, tools);
  // Read now: a drawing that kept `reach` would keep the pixels of every lamp, half a megabyte each.
  const reaches = (plan.furniture ?? []).map(({ box }) => reach(...middleOf(box)));
  const own: readonly Thing[] = [
    ...createWallThings(pieces, tools, lamps.lightIn),
    ...createFurniture(plan, tools, reaches),
    ...createDoors(plan, tools),
    ...lamps.things,
  ];
  return { own, rims };
}
