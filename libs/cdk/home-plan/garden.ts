// The garden around a home: lawns, beds, trees, bushes and a well. It is an addition to the painter of the home, so walls and trees hide
// each other in the right order; an app that shows only the home never loads this file.
import { mixRgb, type Rgb } from "../light-tone/tone.ts";
import { css, times } from "./colors.ts";
import type { HomeAddition, HomeBrush } from "./draw.ts";
import { homeBounds, isIn, type Box, type GardenHead, type GardenShape, type GardenZone, type HomePlanShape, type Point } from "./plan.ts";

export interface GardenColors {
  grass?: string;
  /** Trees, bushes and plants. */
  leaf?: string;
  soil?: string;
  water?: string;
}
export type GardenColorName = keyof GardenColors;

/** Colors of the garden in numbers. */
export interface GardenPaint {
  paving: Rgb;
  edge: Rgb;
  grass: Rgb;
  stripe: Rgb;
  soil: Rgb;
  row: Rgb;
  rowSide: Rgb;
  leaf: Rgb;
  leafLit: Rgb;
  trunk: Rgb;
  fruit: Rgb;
  stone: Rgb;
  stoneTop: Rgb;
  water: Rgb;
  shade: string;
}

const LIGHT: GardenPaint = {
  paving: [236, 236, 238],
  edge: [205, 205, 211],
  grass: [210, 228, 199],
  stripe: [218, 233, 209],
  soil: [223, 206, 186],
  row: [207, 185, 159],
  rowSide: [191, 167, 139],
  leaf: [163, 198, 152],
  leafLit: [189, 216, 179],
  trunk: [171, 150, 128],
  fruit: [224, 142, 95],
  stone: [195, 195, 203],
  stoneTop: [211, 211, 217],
  water: [47, 127, 230],
  shade: "rgba(24,24,27,0.08)",
};
const DARK: GardenPaint = {
  paving: [38, 38, 43],
  edge: [15, 15, 17],
  grass: [38, 54, 43],
  stripe: [42, 60, 48],
  soil: [56, 47, 39],
  row: [75, 63, 52],
  rowSide: [64, 54, 44],
  leaf: [62, 92, 69],
  leafLit: [78, 113, 86],
  trunk: [100, 86, 74],
  fruit: [201, 138, 90],
  stone: [63, 63, 72],
  stoneTop: [74, 74, 84],
  water: [91, 157, 245],
  shade: "rgba(0,0,0,0.22)",
};
const WHITE: Rgb = [255, 255, 255];

/** The look from the colors that are given; the rest is worked out from them. */
export function gardenPaint(isDark: boolean, given: { readonly [name in GardenColorName]?: Rgb | undefined } = {}): GardenPaint {
  const paint = { ...(isDark ? DARK : LIGHT) };
  const { grass, leaf, soil, water } = given;
  if (grass) {
    paint.grass = grass;
    paint.stripe = mixRgb(grass, WHITE, isDark ? 0.04 : 0.18);
  }
  if (leaf) {
    paint.leaf = leaf;
    paint.leafLit = mixRgb(leaf, WHITE, isDark ? 0.1 : 0.28);
  }
  if (soil) {
    paint.soil = soil;
    paint.row = times(soil, isDark ? 1.3 : 0.9);
    paint.rowSide = times(soil, isDark ? 1.12 : 0.81);
  }
  if (water) paint.water = water;
  return paint;
}

const ROW = 19;
/** Rows of a bed, and the place of every plant in them. */
export function bedRows({ box: [a, b, c, d] }: GardenZone): { box: Box; plants: readonly Point[] }[] {
  const count = Math.max(1, Math.round((d - b - 12) / ROW));
  const deep = (d - b - 12) / count;
  const each = Math.max(1, Math.round((c - a - 24) / 15));
  return Array.from({ length: count }, (_, i) => {
    const top = b + 6 + i * deep + (deep - 11) / 2;
    return {
      box: [a + 9, top, c - 9, top + 11],
      plants: Array.from({ length: each }, (_, n): Point => [a + 12 + ((c - a - 24) * (n + 0.5)) / each, top + 5.5]),
    };
  });
}

/** Where water comes out in a zone and how far it goes: sprinklers side by side on a lawn, a ring of drops at every tree, drops along rows. */
export function zoneHeads(garden: GardenShape, zone: GardenZone): readonly GardenHead[] {
  if (zone.heads) return zone.heads;
  const [a, b, c, d] = zone.box;
  if (zone.kind === "bed") return bedRows(zone).flatMap(({ plants }, i) => plants.filter((_, n) => n % 3 === i % 2).map(([x, y]): GardenHead => [x, y, 30]));
  const trees = zone.kind === "trees" ? (garden.trees ?? []).filter(({ at }) => isIn(zone.box, ...at)) : [];
  if (trees.length) return trees.map(({ at, size }) => [at[0], at[1], size * 2.3]);
  const isWide = c - a >= d - b;
  const [long, short] = isWide ? [c - a, d - b] : [d - b, c - a];
  const count = Math.max(1, Math.round(long / (short * 1.25)));
  const reach = Math.hypot(long / count / 2, short / 2) * 1.04;
  return Array.from({ length: count }, (_, n) => {
    const along = (long * (n + 0.5)) / count;
    return isWide ? [a + along, (b + d) / 2, reach] : [(a + c) / 2, b + along, reach];
  });
}

export interface Garden extends HomeAddition {
  /** The colors it is drawn with from now on. */
  paint: GardenPaint;
}

/** The garden of a plan, ready to be handed to `createHomePainter`. */
export function createGarden(plan: HomePlanShape): Garden | undefined {
  const { garden } = plan;
  if (!garden) return undefined;
  const { lot, zones, trees = [], bushes = [], well } = garden;
  const home = homeBounds(plan);
  const round = (pen: CanvasRenderingContext2D, [a, b, c, d]: Box, corner: number): void => {
    pen.beginPath();
    pen.roundRect(a, b, c - a, d - b, corner);
  };
  /** Slices one above the other: rounded shapes without any geometry of their own. */
  const pile = (brush: HomeBrush, box: Box, corner: number, height: number, side: Rgb, top: Rgb): void => {
    const { pen } = brush;
    pen.fillStyle = css(side);
    const step = Math.max(0.7, 1 / (brush.scale * brush.up + 0.01));
    for (let z = 0; z <= height; z += step) {
      const isTop = z + step > height;
      if (isTop) pen.fillStyle = css(top);
      pen.save();
      brush.layFlat(isTop ? height : z);
      round(pen, box, corner);
      pen.fill();
      pen.restore();
    }
  };
  /** A crown seen from any side is a circle, lit from the top left. */
  const ball = ({ pen, at, scale }: HomeBrush, x: number, y: number, z: number, size: number): void => {
    const [p, q] = at(x, y, z);
    const r = size * scale;
    pen.save();
    pen.fillStyle = css(drawn.paint.leaf);
    pen.beginPath();
    pen.arc(p, q, r, 0, 7);
    pen.fill();
    pen.clip();
    pen.fillStyle = css(drawn.paint.leafLit);
    pen.beginPath();
    pen.arc(p - r * 0.26, q - r * 0.3, r * 0.82, 0, 7);
    pen.fill();
    pen.restore();
  };
  const spot = (x: number, y: number, size: number): Box => [x - size, y - size, x + size, y + size];
  const drawn: Garden = {
    paint: LIGHT,
    ground(brush) {
      const { pen } = brush;
      const { paint } = drawn;
      pen.fillStyle = css(paint.edge);
      const step = Math.max(0.7, 1 / (brush.scale * brush.up + 0.01));
      for (let z = -9; z < 0; z += step) {
        pen.save();
        brush.layFlat(z);
        round(pen, lot, 16);
        pen.fill();
        pen.restore();
      }
      pen.save();
      brush.layFlat();
      pen.fillStyle = css(paint.paving);
      round(pen, lot, 16);
      pen.fill();
      for (const { box, kind } of zones) {
        const [a, b, c, d] = box;
        pen.save();
        round(pen, box, 10);
        pen.clip();
        pen.fillStyle = css(kind === "bed" ? paint.soil : paint.grass);
        pen.fillRect(a, b, c - a, d - b);
        if (kind !== "bed") {
          pen.fillStyle = css(paint.stripe);
          for (let x = a; x < c; x += 48) pen.fillRect(x, b, 24, d - b);
        }
        pen.restore();
      }
      // A tree that stands on stone has some earth around it.
      pen.fillStyle = css(paint.grass);
      for (const { at, size } of trees) {
        if (zones.some(({ box }) => isIn(box, ...at))) continue;
        pen.beginPath();
        pen.arc(...at, size * 0.82, 0, 7);
        pen.fill();
      }
      pen.fillStyle = paint.shade;
      for (const {
        at: [x, y],
        size,
      } of trees) {
        pen.beginPath();
        pen.ellipse(x + size * 0.5, y + size * 0.35, size * 1.05, size * 0.95, 0, 0, 7);
        pen.fill();
      }
      // The shadow of the home.
      const [a, b, c, d] = home;
      pen.beginPath();
      pen.moveTo(c, b);
      pen.lineTo(c + 14, b + 12);
      pen.lineTo(c + 14, d + 14);
      pen.lineTo(a + 14, d + 14);
      pen.lineTo(a, d);
      pen.lineTo(c, d);
      pen.fill();
      pen.restore();
    },
    things: [
      ...trees.map(({ at: [x, y], size }) => ({
        ground: spot(x, y, 5),
        draw(brush: HomeBrush) {
          const { pen, at, scale } = brush;
          pen.strokeStyle = css(drawn.paint.trunk);
          pen.lineWidth = 4.5 * scale;
          pen.lineCap = "round";
          pen.beginPath();
          pen.moveTo(...at(x, y));
          pen.lineTo(...at(x, y, size));
          pen.stroke();
          pen.lineCap = "butt";
          ball(brush, x, y, size * 1.55, size);
          pen.fillStyle = css(drawn.paint.fruit);
          const [p, q] = at(x, y, size * 1.55);
          for (let i = 0; i < 4; i++) {
            const turn = i * 2.1 + x;
            const away = size * scale * (0.35 + 0.12 * i);
            pen.beginPath();
            pen.arc(p + Math.cos(turn) * away, q + Math.sin(turn) * away, Math.max(1, 2.6 * scale), 0, 7);
            pen.fill();
          }
        },
      })),
      ...bushes.map(({ at: [x, y], size }) => ({ ground: spot(x, y, size * 0.6), draw: (brush: HomeBrush) => ball(brush, x, y, size * 0.8, size) })),
      ...zones
        .filter(({ kind }) => kind === "bed")
        .flatMap((zone) =>
          bedRows(zone).map(({ box, plants }, i) => ({
            ground: box,
            draw(brush: HomeBrush) {
              pile(brush, box, 5, 4, drawn.paint.rowSide, drawn.paint.row);
              // Not two alike side by side.
              plants.forEach(([x, y], n) => ball(brush, x, y, 6, [5.4, 6.4, 4.6, 6, 5][(i * 7 + n * 3) % 5]! * (i === 2 ? 0.75 : 1)));
            },
          })),
        ),
      ...(well
        ? [
            {
              ground: spot(...well, 20),
              draw(brush: HomeBrush) {
                const { pen } = brush;
                pile(brush, spot(...well, 22), 22, 9, drawn.paint.stone, drawn.paint.stoneTop);
                pen.save();
                brush.layFlat(9);
                pen.fillStyle = css(drawn.paint.water);
                pen.globalAlpha *= 0.62;
                pen.beginPath();
                pen.arc(...well, 15, 0, 7);
                pen.fill();
                pen.restore();
              },
            },
          ]
        : []),
    ],
  };
  return drawn;
}
