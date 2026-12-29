import { clamp } from "../../gestures/index.tsx";
import { createLayerBrush } from "../layer/brush.ts";
import type { LayerColors } from "../layer/colors.ts";
import type { HomeLayerBrush, HomeLevel } from "../layer/types.ts";
import type { HomeBrush, HomePainter } from "../painter/types.ts";
import type { HomeRoom } from "../plan.ts";
import type { LayerRun } from "./layers.ts";

/** One floor in the picture that is being drawn. */
interface FloorNow {
  /** The painter that has drawn this floor. */
  readonly painter: HomePainter;
  /** The floor itself, as layers get it. */
  readonly floor: HomeLevel;
  /** How far each room of the house is open. */
  readonly open: Readonly<Record<string, number>>;
  /** How far all rooms of this floor are open together, 0 to 1. */
  readonly near: number;
}

/** Draws what layers have on one floor. */
type DrawLayerFloors = (runs: readonly LayerRun[], now: FloorNow) => void;

/** Lets the pen draw only on the ground of these rooms, until `restore`. */
function clipToRooms(pen: CanvasRenderingContext2D, rooms: readonly HomeRoom[]): void {
  pen.beginPath();
  for (const { box } of rooms) pen.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
  pen.clip();
}

/** Creates the drawing of layers on the floor. Every layer keeps one brush for each painter. */
export function createLayerFloors(colors: LayerColors): DrawLayerFloors {
  const brushes = new WeakMap<HomeBrush, WeakMap<LayerRun, HomeLayerBrush>>();

  /** The brush of a layer for one painter, made when it is needed the first time. */
  const brushOf = (raw: HomeBrush, run: LayerRun): HomeLayerBrush => {
    let own = brushes.get(raw);
    if (!own) brushes.set(raw, (own = new WeakMap()));
    let brush = own.get(run);
    if (!brush) own.set(run, (brush = createLayerBrush(raw, run.state, colors, true)));
    return brush;
  };

  return (runs, { painter, floor, open, near }) => {
    const lying = runs.filter(({ layer, share }) => layer.floor && share.get() > 0.004);
    if (!lying.length) return;
    painter.onFloor((pen, raw) => {
      /** Draws all layers in these rooms. */
      const drawIn = (rooms: readonly HomeRoom[], strength: number): void => {
        pen.save();
        clipToRooms(pen, rooms);
        for (const run of lying) {
          pen.save();
          pen.globalAlpha = strength * run.state.share;
          run.layer.floor!(brushOf(raw, run), floor);
          pen.restore();
        }
        pen.restore();
      };
      // The veil over the other rooms is there already: they get a pale drawing, the open one the rest of it.
      drawIn(floor.rooms, 1 - 0.84 * near);
      if (near < 0.01) return;
      for (const room of floor.rooms) {
        const share = clamp(open[room.id]!, 0, 1);
        if (share) drawIn([room], share);
      }
    });
  };
}
