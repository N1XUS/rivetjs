// Shapes for the voice orb: faces, a heart, a star, or any SVG. A module of its own, so an orb that stays a circle does not load
// it. See ../CLAUDE.md "Orb shapes".
//
//   const figure = createOrbFigure();
//   figure.show("smile");
//   drawEffect(layer, orbField, { state: "speaking", figure, palette: figure.palette });
import type { EffectPalettes } from "../palette.ts";
import type { OrbFigure } from "../orb.ts";
import { createFigure, type LiveShape } from "./figure.ts";
import { figureOf } from "./outline.ts";
import { type OrbShapeDefinition, type OrbShapeName, SHAPES } from "./shapes.ts";
import { svgStrokes } from "./svg.ts";

export type { OrbStroke, Point as OrbPoint } from "./outline.ts";
export type { OrbMove, OrbPlace, OrbShapeDefinition, OrbShapeName } from "./shapes.ts";

/** A name, an SVG (a whole file, some elements, the `d` of a path), or lines of your own with colours and a motion. */
export type OrbShape = OrbShapeName | (string & {}) | OrbShapeDefinition;

export interface OrbFigureController extends OrbFigure {
  /** Pours the orb into another shape, also in the middle of a change. A drawing without lines is a circle. */
  show(shape: OrbShape | undefined): void;
  /** Colours of the shape, if it brings some. */
  readonly palette: EffectPalettes | undefined;
}

const MOST_KEPT = 32;
const known = new Map<string, LiveShape | undefined>();

function build({ strokes, move }: OrbShapeDefinition, isCircle = false): LiveShape | undefined {
  const figure = figureOf(typeof strokes === "string" ? svgStrokes(strokes) : strokes);
  return figure && { ...figure, isCircle, move };
}

const isName = (text: string): text is OrbShapeName => Object.hasOwn(SHAPES, text);

function shapeOf(shape: string): LiveShape | undefined {
  if (known.has(shape)) return known.get(shape);
  if (known.size > MOST_KEPT) known.clear();
  const built = isName(shape) ? build(SHAPES[shape], shape === "circle") : build({ strokes: shape });
  known.set(shape, built);
  return built;
}

/** One per orb. It starts as a circle, so the first shape grows out of it. */
export function createOrbFigure(): OrbFigureController {
  const figure = createFigure(shapeOf("circle")!);
  let shown: OrbShape = "circle";
  let palette: EffectPalettes | undefined;
  return {
    show(next = "circle") {
      const isSame = next === shown || (typeof next === "object" && typeof shown === "object" && next.strokes === shown.strokes && next.move === shown.move);
      shown = next;
      palette = typeof next === "object" ? next.palette : isName(next) ? SHAPES[next].palette : undefined;
      if (!isSame) figure.show((typeof next === "object" ? build(next) : shapeOf(next)) ?? shapeOf("circle")!);
    },
    get palette() {
      return palette;
    },
    get isCircle() {
      return figure.isCircle;
    },
    step: figure.step,
    fill: figure.fill,
    light: figure.light,
  };
}
