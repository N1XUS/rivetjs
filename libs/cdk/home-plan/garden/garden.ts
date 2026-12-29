import { css } from "../colors.ts";
import type { HomeAdded, HomeAddition } from "../painter/types.ts";
import { homeBounds } from "../plan.ts";
import type { Box, GardenPlant, GardenZone, HomePlanShape, Point } from "../plan.ts";
import { gardenPaint } from "./colors.ts";
import type { GardenPaint } from "./colors.ts";
import { drawGround } from "./ground.ts";
import { bedRows } from "./plants.ts";
import { drawCrown, drawPile, fillCircle } from "./shapes.ts";

/** Sizes of plants side by side, so that no two neighbours are alike. */
const PLANT_SIZES = [5.4, 6.4, 4.6, 6, 5];

/** A garden that can be drawn together with its home. */
export interface Garden extends HomeAddition {
  /** The colors it is drawn with from now on. */
  paint: GardenPaint;
}

/**
 * Creates the garden of a plan, ready to be handed to `createHomePainter`: walls and trees hide each other in the right order. Nothing for
 * a plan without a garden.
 */
export function createGarden(plan: HomePlanShape): Garden | undefined {
  const { garden } = plan;
  if (!garden) return undefined;
  const { zones, trees = [], bushes = [], well } = garden;
  const home = homeBounds(plan);
  /** The colors at the moment something is drawn. */
  const paint = (): GardenPaint => drawn.paint;
  const drawn: Garden = {
    paint: gardenPaint(false),
    ground: (brush) => drawGround(brush, garden, home, paint()),
    things: [
      ...trees.map((tree) => createTree(tree, paint)),
      ...bushes.map((bush) => createBush(bush, paint)),
      ...zones.filter(({ kind }) => kind === "bed").flatMap((zone) => createRows(zone, paint)),
      ...(well ? [createWell(well, paint)] : []),
    ],
  };
  return drawn;
}

/** The square around a place, as far as `size` on every side. */
const around = ([x, y]: Point, size: number): Box => [x - size, y - size, x + size, y + size];

/** Creates a tree: a trunk, a crown and some fruit. */
function createTree({ at: [x, y], size }: GardenPlant, paint: () => GardenPaint): HomeAdded {
  return {
    ground: around([x, y], 5),
    /** Draws the trunk, the crown and the fruit. */
    draw(brush) {
      const { pen, at, scale } = brush;
      const { trunk, fruit } = paint();
      pen.strokeStyle = css(trunk);
      pen.lineWidth = 4.5 * scale;
      pen.lineCap = "round";
      pen.beginPath();
      pen.moveTo(...at(x, y));
      pen.lineTo(...at(x, y, size));
      pen.stroke();
      pen.lineCap = "butt";
      const height = size * 1.55;
      drawCrown(brush, { at: [x, y], height, size }, paint());
      pen.fillStyle = css(fruit);
      const [p, q] = at(x, y, height);
      for (let i = 0; i < 4; i++) {
        const turn = i * 2.1 + x;
        const away = size * scale * (0.35 + 0.12 * i);
        fillCircle(pen, p + Math.cos(turn) * away, q + Math.sin(turn) * away, Math.max(1, 2.6 * scale));
      }
    },
  };
}

/** Creates a bush: a crown close to the ground. */
const createBush = ({ at, size }: GardenPlant, paint: () => GardenPaint): HomeAdded => ({
  ground: around(at, size * 0.6),
  /** Draws the crown, which hides all else. */
  draw: (brush) => drawCrown(brush, { at, height: size * 0.8, size }, paint()),
});

/** Creates the rows of a bed, each a thing of its own with its plants. */
function createRows(zone: GardenZone, paint: () => GardenPaint): HomeAdded[] {
  return bedRows(zone).map(({ box, plants }, i) => ({
    ground: box,
    /** Draws the row with its plants. No two alike stand side by side. */
    draw(brush) {
      drawPile(brush, { box, corner: 5, height: 4, side: paint().rowSide, top: paint().row });
      plants.forEach((at, n) => {
        const size = PLANT_SIZES[(i * 7 + n * 3) % PLANT_SIZES.length]! * (i === 2 ? 0.75 : 1);
        drawCrown(brush, { at, height: 6, size }, paint());
      });
    },
  }));
}

/** Creates the well: a ring of stone with water in it. */
function createWell(at: Point, paint: () => GardenPaint): HomeAdded {
  return {
    ground: around(at, 20),
    /** Draws the ring of stone, then the water. */
    draw(brush) {
      const { pen } = brush;
      const { stone, stoneTop, water } = paint();
      drawPile(brush, { box: around(at, 22), corner: 22, height: 9, side: stone, top: stoneTop });
      pen.save();
      brush.layFlat(9);
      pen.fillStyle = css(water);
      pen.globalAlpha *= 0.62;
      fillCircle(pen, ...at, 15);
      pen.restore();
    },
  };
}
