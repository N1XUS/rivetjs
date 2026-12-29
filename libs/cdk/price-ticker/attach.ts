import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { reducesMotion } from "../gestures/index.tsx";
import { createPlaces } from "./places.ts";
import { createRows } from "./rows.ts";
import type { PriceTickerController, PriceTickerOptions } from "./types.ts";

/** Prices that have waited longer than this, in milliseconds, are written without motion. */
const TOO_LATE = 300;
const HOLDS = ["pointerenter", "pointerleave", "pointerdown", "pointerup", "pointercancel"] as const;

/** Writes live prices into the rows of a list: the newest ones, once per frame, while somebody can see them. */
export function attachPriceTicker(root: HTMLElement, options: PriceTickerOptions): PriceTickerController {
  const rows = createRows(root, options);
  const places = createPlaces(root, options, rows);
  /** Rows do not run away from under a mouse or a finger. */
  let isHeld = false;
  let isDirty = false;
  /** Since when something waits to be written. */
  let asked = 0;

  /** Marks that something is new, for the next frame. */
  const refresh = (): void => {
    if (!isDirty) asked = performance.now();
    isDirty = true;
    wakeDrawing(root);
  };
  /** Writes all prices and arranges the rows, without motion when it is quiet. */
  const update = (isQuiet: boolean): void => {
    isDirty = false;
    const { items } = options;
    const written = items.filter((item) => rows.write(item, isQuiet)).map(({ id }) => id);
    if (written.length) options.onPrices?.(written);
    rows.prune();
    const hasOtherRows = places.order.length !== items.length;
    if (hasOtherRows) return places.arrange(isQuiet);
    if (isHeld) return;
    const canWait = !isQuiet && written.length > 0 && options.sort === "move" && !reducesMotion();
    if (canWait) places.arrangeSoon();
    else places.arrange(isQuiet);
  };
  /** Holds the rows while a mouse is over the list or a finger is on it. */
  const hold = ({ pointerType, type }: PointerEvent): void => {
    const isMouse = pointerType === "mouse";
    if (type === "pointerenter" && !isMouse) return;
    isHeld = type === "pointerenter" || type === "pointerdown" || (type === "pointerup" && isMouse);
    if (!isHeld) refresh();
  };

  for (const name of HOLDS) root.addEventListener(name, hold);
  update(true);
  startDrawing(root, {
    interval: 0,
    draw() {
      const now = performance.now();
      // It was off screen, paused or in a hidden tab: what happened meanwhile is not played, it is there.
      if (isDirty && !options.isPaused) update(now - asked > TOO_LATE);
      let isMoving = false;
      for (const { line } of rows.all()) if (line.step(now)) isMoving = true;
      places.step(now, isHeld);
      return isMoving || places.isWaiting;
    },
    resize() {},
  });

  const controller: PriceTickerController = {
    get order() {
      return places.order;
    },
    refresh,
    destroy() {
      stopDrawing(root);
      for (const name of HOLDS) root.removeEventListener(name, hold);
      rows.destroy();
    },
  };
  return controller;
}
