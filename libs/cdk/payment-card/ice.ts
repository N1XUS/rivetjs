import { clamp, reducesMotion } from "../gestures/index.tsx";
import { drawFrost, FROST_HEIGHT, FROST_WIDTH, growFrost } from "./frost.ts";
import type { Stroke } from "./frost.ts";

/** So long the frost grows, in milliseconds. */
const GROW = 1150;
/** So long it melts, in milliseconds. */
const MELT = 500;
/** Canvas pixels for each unit of the frost. */
const DENSITY = 2;

/** Draws the frost on both faces. A canvas is on the page only while the card is frozen. */
export function createIce(root: HTMLElement) {
  const view = root.ownerDocument.defaultView!;
  let layers: CanvasRenderingContext2D[] = [];
  let strokes: Stroke[] | undefined;
  let frame = 0;

  /** Puts an empty canvas into every place for frost, in the color that the place has in CSS. */
  const addLayers = (): void => {
    const slots = [...root.querySelectorAll<HTMLElement>("[data-card-frost]")];
    const colors = slots.map((slot) => view.getComputedStyle(slot).color);
    layers = slots.flatMap((slot, i) => createLayer(slot, colors[i]!) ?? []);
  };

  /** Adds the strokes that were born since the last picture, until all are there. */
  const grow = (all: readonly Stroke[], isInstant: boolean): void => {
    const lastBirth = all.at(-1)!.birth;
    const start = performance.now();
    let drawn = 0;
    /** Draws the picture of one moment. */
    const draw = (now: number): void => {
      const part = isInstant ? 1 : clamp((now - start) / GROW, 0, 1);
      const time = (1 - (1 - part) ** 1.6) * lastBirth;
      let next = drawn;
      while (next < all.length && all[next]!.birth <= time) next++;
      if (part === 1) next = all.length;
      for (const layer of layers) drawFrost(layer, all, drawn, next);
      drawn = next;
      if (part < 1) frame = view.requestAnimationFrame(draw);
    };
    draw(start);
  };

  const ice = {
    /** Lets the frost grow in from the edges. */
    freeze(isInstant = reducesMotion()): void {
      ice.clear();
      strokes ??= growFrost();
      addLayers();
      grow(strokes, isInstant);
    },

    /** Lets the frost fade away, also when it has not grown to its end. */
    melt(isInstant = reducesMotion()): void {
      if (isInstant) return ice.clear();
      view.cancelAnimationFrame(frame);
      for (const { canvas } of layers) fadeOut(canvas);
      layers = [];
    },

    /** Takes the frost away at once. */
    clear(): void {
      view.cancelAnimationFrame(frame);
      for (const { canvas } of layers) canvas.remove();
      layers = [];
    },
  };
  return ice;
}

/** Creates a canvas in its place, `null` when the browser gives no context for it. */
function createLayer(slot: HTMLElement, color: string): CanvasRenderingContext2D | null {
  const canvas = slot.ownerDocument.createElement("canvas");
  canvas.width = FROST_WIDTH * DENSITY;
  canvas.height = FROST_HEIGHT * DENSITY;
  const context = canvas.getContext("2d");
  if (!context) return null;
  slot.append(canvas);
  context.scale(DENSITY, DENSITY);
  context.lineCap = "round";
  context.strokeStyle = color;
  return context;
}

/** Fades a canvas and removes it, also when something stops the fade. */
function fadeOut(canvas: HTMLCanvasElement): void {
  const fade = canvas.animate({ opacity: [1, 0] }, { duration: MELT, easing: "ease-out", fill: "forwards" });
  /** Takes the canvas off the page. */
  const remove = (): void => canvas.remove();
  fade.finished.then(remove, remove);
}
