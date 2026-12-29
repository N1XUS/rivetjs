import { clamp } from "../../gestures/index.tsx";
import { clearCanvas } from "../canvas.ts";
import type { Paint } from "../colors.ts";
import type { LayerColors } from "../layer/colors.ts";
import { mix } from "../numbers.ts";
import type { HomeMoment } from "../painter/types.ts";
import type { HomePlanShape } from "../plan.ts";
import { createLayerFloors } from "./layer-floors.ts";
import type { HouseLayers } from "./layers.ts";
import type { HouseModel } from "./model.ts";
import type { Pose } from "./poses.ts";
import { drawHole, drawLid } from "./roof.ts";

/** What the canvas shows by now, and where every floor is in it. */
export interface HousePicture {
  /** The house that was drawn. */
  readonly house: HouseModel;
  /** Everything that moves in the house, as it was drawn. */
  readonly moment: HomeMoment;
  /** Where each floor is, the lowest one first. */
  readonly poses: readonly Pose[];
  /** Which floor is looked at, also between two of them. */
  readonly floor: number;
  /** How far the floors are apart, 0 to 1. May swing past both. */
  readonly apart: number;
}

/** How open the rooms of this floor are, all of them together. */
export function nearOf(plan: HomePlanShape, open: HomeMoment["open"]): number {
  let near = 0;
  for (const { id } of plan.rooms) near += clamp(open[id]!, 0, 1);
  return Math.min(1, near);
}

/** Lets the light of all lamps, the sun and the dots of all devices go down, for a layer that is alone. */
export function dim(moment: HomeMoment, aside: number): void {
  moment.aside = aside;
  moment.daylight *= 1 - 0.75 * aside;
  if (!aside) return;
  const { lamps, marks } = moment;
  const darker = Object.entries(lamps).map(([id, lamp]) => [
    id,
    { ...lamp, level: lamp.level * (1 - 0.94 * aside) },
  ]);
  const fewer = Object.entries(marks).map(([id, mark]) => [id, { ...mark, share: mark.share * (1 - aside) }]);
  moment.lamps = Object.fromEntries(darker);
  moment.marks = Object.fromEntries(fewer);
}

/** Creates the drawing of a house. A floor that is not fully there is drawn on a canvas of its own first, so that it fades as one. */
export function createHousePicture(
  context: CanvasRenderingContext2D,
  colors: LayerColors,
): (picture: HousePicture, layers: HouseLayers, paint: Paint) => void {
  const drawLayers = createLayerFloors(colors);
  let extra: CanvasRenderingContext2D | undefined;

  /** The second canvas, which only a house on its way from floor to floor needs. */
  const extraPen = (): CanvasRenderingContext2D =>
    (extra ??= context.canvas.ownerDocument.createElement("canvas").getContext("2d")!);

  /** Puts a floor from its own canvas into the picture, larger or smaller around the middle of the house. */
  const fadeIn = (
    from: HTMLCanvasElement,
    { alpha, grow, view }: Pose,
    { width, height, zoom }: HomeMoment,
  ): void => {
    const { scale, x, y } = zoom!;
    const [middleX, middleY] = [view!.halfX * scale + x, view!.halfY * scale + y];
    context.save();
    context.globalAlpha = alpha;
    context.drawImage(from, middleX - middleX * grow, middleY - middleY * grow, width * grow, height * grow);
    context.restore();
  };

  return ({ house, moment, poses, apart }, layers, paint) => {
    const { width, height, open } = moment;
    const tallness = mix(1, 0.62, clamp(apart, 0, 1));

    /** Draws one floor with its layers, the stairs that come up and its ceiling. */
    const drawFloor = (pen: CanvasRenderingContext2D, i: number, own: HomeMoment): void => {
      const [plan, painter] = [house.floors[i]!, house.painters[i]!];
      const near = nearOf(plan, open);
      painter.ground(pen, own, paint);
      drawLayers(layers.runs, { painter, floor: plan, open, near });
      for (const stairs of house.stairs) {
        if (stairs.from !== house.floors[i - 1]?.id) continue;
        drawHole(painter, stairs, paint, 1 - near + (open[stairs.rooms[1]] ?? 0));
      }
      painter.things();
      drawLid(painter, plan, paint, poses[i]!.lid);
    };

    clearCanvas(context, width, height);
    poses.forEach((pose, i) => {
      const { alpha, closed, view } = pose;
      const low = 1 - 0.3 * layers.aside * (1 - closed);
      const own: HomeMoment = { ...moment, closed, view, tallness: tallness * low };
      // It is not seen, but its parts may ask where they are.
      if (alpha < 0.004) return house.painters[i]!.aim(own);
      if (alpha > 0.996) return drawFloor(context, i, own);
      const pen = extraPen();
      clearCanvas(pen, width, height);
      drawFloor(pen, i, own);
      fadeIn(pen.canvas, pose, moment);
    });
  };
}
