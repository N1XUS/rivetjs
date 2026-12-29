import { springValue } from "../gestures/index.tsx";
import { dotPaths, formOf, graphPaths, piecePaths, PRICE_FORMS } from "./graph.ts";
import type { Uses } from "./modules.ts";
import { goalValue } from "./range-state.ts";
import { countInRange } from "./shelf.ts";
import type { PriceShelf } from "./shelf.ts";

/** From one form to another, and from the products before to those there are now. */
const FORM = { stiffness: 150, damping: 23 };
const BEND = { stiffness: 210, damping: 27 };
const PRECISION = 0.004;

/** The forms as numbers. What lies between two of them is half of each. */
const [HILLS, BARS, DOTS] = [0, 1, 2];

/** What the hill and the bars are drawn from. */
type Shape = Pick<PriceShelf, "counts" | "most" | "hill">;

/** The products as a hill, as bars or as dots, and the ways between them. */
export function createPicture(uses: Uses<"graph" | "state" | "space" | "handles" | "options">) {
  const { graph, handles, options, space, state } = uses;
  const { base, dots, lit, root } = graph;
  /** What the pieces on the page were drawn for, so that the same is not drawn twice. */
  let drawnFor = "";
  /** The products before, while the curve goes from them to the present ones. */
  let before: PriceShelf | undefined;
  let wasPieces: boolean | undefined;

  /** The number of the form that the options ask for. */
  const wantedForm = (): number => PRICE_FORMS.indexOf(formOf(state.shelf, options.form ?? "hills"));
  let target = wantedForm();

  /** Draws the present moment of both ways. */
  const draw = (): void => {
    const at = form.get();
    const isPieces = at > BARS;
    if (isPieces) {
      if (!wasPieces) hideShape();
      drawPieces();
    } else drawShape(at);
    if (wasPieces === isPieces) return;
    wasPieces = isPieces;
    root.toggleAttribute("data-pieces", isPieces);
    // The cut of the two pictures begins or ends here.
    if (!handles.ends.isMoving) handles.rest();
  };
  const form = springValue(target, { precision: PRECISION, draw });
  const bend = springValue(1, { precision: PRECISION, draw });

  /** Takes the hill away before the first pieces are drawn. */
  const hideShape = (): void => {
    for (const svg of [base, lit]) for (const name of ["area", "line"]) writePath(svg, name, "", 0);
  };

  /** Draws the hill or the bars, or something between them. */
  const drawShape = (at: number): void => {
    drawnFor = "";
    const t = bend.get();
    const shape = before && t < 1 ? shapeBetween(before, state.shelf, t) : state.shelf;
    const paths = graphPaths(shape, at, space.size);
    for (const svg of [base, lit]) {
      writePath(svg, "area", paths.area, paths.areaOpacity);
      writePath(svg, "line", paths.line, paths.lineOpacity);
      writePath(svg, "solid", paths.solid, paths.solidOpacity);
    }
    writePath(dots, "out", "");
    writePath(dots, "in", "");
  };

  /** Draws one piece for each product. It is in or out, never half, so this follows the products and not the pixels. */
  const drawPieces = (): void => {
    const { shelf } = state;
    const value = handles.seenValue();
    const at = form.get();
    const [from, to] = value;
    const below = from === null ? "" : countInRange(shelf, [null, from - 0.5]);
    const upTo = to === null ? "" : countInRange(shelf, [null, to]);
    const key = `${at} ${below} ${upTo}`;
    if (key === drawnFor) return;
    drawnFor = key;
    const isRest = at >= DOTS;
    const [solidOut, solidIn] = isRest ? ["", ""] : piecePaths(shelf, value, at, space.size);
    writePath(base, "solid", solidOut, 1);
    writePath(lit, "solid", solidIn, 1);
    const [dotsOut, dotsIn] = isRest ? dotPaths(shelf, value) : ["", ""];
    writePath(dots, "out", dotsOut);
    writePath(dots, "in", dotsIn);
  };

  /** The form that is on the page. It may have been changed before this was attached. */
  const formOnPage = (): number => {
    if (!lit) return target;
    if (root.hasAttribute("data-pieces")) return DOTS;
    return pathOf(lit, "line") ? HILLS : BARS;
  };

  /** Tells whether the page shows the present products in this form. */
  const showsProducts = (shown: number): boolean => {
    if (!lit) return true;
    if (shown === BARS) return graphPaths(state.shelf, BARS).solid === pathOf(lit, "solid");
    if (shown === HILLS) return graphPaths(state.shelf, HILLS).area === pathOf(lit, "area");
    const [out, inside] = dotPaths(state.shelf, goalValue(state));
    return out === pathOf(dots, "out") && inside === pathOf(dots, "in");
  };

  const picture = {
    /** Whether the products are drawn one by one. */
    isPieces: (): boolean => form.get() > BARS,

    /** Draws everything again, now. */
    draw,

    /** Colors the products that the handles have passed. A hill is cut instead, so it needs nothing. */
    followHandles(): void {
      if (picture.isPieces()) drawPieces();
    },

    /** Forgets what was drawn, because there are other products. */
    forget(): void {
      drawnFor = "";
    },

    /** Lets the curve go from these products to the present ones. */
    bendFrom(shelf: PriceShelf): void {
      before = shelf;
      bend.set(0);
      bend.to(1, { ...BEND, onRest: () => (before = undefined) });
    },

    /** Goes to the form the options ask for, if it is another one. */
    showForm(): void {
      const next = wantedForm();
      if (next === target) return;
      target = next;
      space.measure();
      form.to(next, FORM);
    },

    /** Takes over what the page shows. Tells whether these are the present products. */
    takeOver(): boolean {
      const shown = formOnPage();
      wasPieces = shown > BARS;
      if (shown !== target) {
        space.measure();
        form.set(shown);
        form.to(target, FORM);
      }
      return showsProducts(shown);
    },

    /** Ends every motion of the picture at once. */
    destroy(): void {
      form.stop();
      bend.stop();
    },
  };
  return picture;
}

/** What `createPicture` gives back, for the modules that draw with it. */
export type Picture = ReturnType<typeof createPicture>;

/** The curve on its way from the products before to those there are now, `t` from 0 to 1. */
function shapeBetween(before: PriceShelf, now: PriceShelf, t: number): Shape {
  /** Mixes two lists of the same length, value by value. */
  const mix = (from: readonly number[], to: readonly number[]): number[] =>
    to.map((value, i) => from[i]! + (value - from[i]!) * t);
  /** The columns as parts of the highest one. */
  const heights = ({ counts, most }: PriceShelf): number[] => counts.map((count) => count / most);
  return { hill: mix(before.hill, now.hill), counts: mix(heights(before), heights(now)), most: 1 };
}

/** Writes one path of a picture. */
function writePath(svg: Element | null, name: string, path: string, opacity?: number): void {
  if (!svg) return;
  const element = svg.querySelector<SVGElement>(`[data-price-${name}]`)!;
  element.setAttribute("d", path);
  if (opacity !== undefined) element.style.opacity = String(opacity);
}

/** Reads one path of a picture, empty when there is none. */
const pathOf = (svg: Element | null, name: string): string =>
  svg?.querySelector(`[data-price-${name}]`)?.getAttribute("d") ?? "";
