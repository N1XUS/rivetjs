import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { clamp, ownPart } from "../gestures/index.tsx";
import { createAppRows } from "./app-rows.ts";
import { bookKey, bookRows, sideOf } from "./book.ts";
import type { BookOrder } from "./book.ts";
import { createGeometry } from "./geometry.ts";
import { createLadderEvents } from "./ladder-events.ts";
import { createMarking, levelsOf } from "./marking.ts";
import { createMiddle } from "./middle.ts";
import type { FindPart } from "./middle.ts";
import type { DrawMode } from "./row.ts";
import { createRows } from "./rows.ts";
import type { OrderBookController, OrderBookOptions } from "./types.ts";

/** A change that waited longer than this, off screen or paused, is simply there when it is drawn. */
const LATE = 300;

/** Connects a book in the page to its data: each change is drawn in the next frame. The parts are listed in CLAUDE.md. */
export function attachOrderBook(root: HTMLElement, options: OrderBookOptions): OrderBookController {
  /** Finds a part of this book, and none of another one that stands inside. */
  const find: FindPart = (name) => ownPart(root, "[data-order-book]", `[data-book-${name}]`);
  const ladder = find("ladder");
  const geometry = createGeometry(ladder, options);
  const { countOf } = geometry;
  const rows = createRows({ ladder, options, topOf: geometry.topOf });
  const appRows = options.onRows && createAppRows(ladder, options.onRows);
  const middle = createMiddle(root, find, options);
  const marking = createMarking({
    options,
    countOf,
    show(order, reach) {
      const reached = keysOf(order);
      rows.mark(reached);
      appRows?.mark(reached);
      middle.show(order, reach);
    },
  });
  const events = createLadderEvents(ladder, geometry, marking);

  /** Names the levels that an order takes. */
  function keysOf(order: BookOrder | null): Set<string> {
    if (!order) return new Set();
    const side = sideOf(order);
    const taken = levelsOf(options, side).slice(0, order.levels);
    return new Set(taken.map((level) => bookKey(side, level.price)));
  }

  /* Drawing --------------------------------------------------------------------------------------- */

  /** There is something to draw in the next frame. */
  let isDirty = false;
  /** When it was asked for, to tell a change that is late. */
  let askedAt = 0;
  let isRewritten = false;

  /** Draws the book of this moment. Returns whether a new level still has to slide in. */
  function draw(isQuiet: boolean): boolean {
    const mode: DrawMode = { isQuiet, isRewritten };
    const count = countOf();
    const book = bookRows(options.asks.slice(0, count), options.bids.slice(0, count), marking.order);
    appRows?.draw(book, isQuiet);
    const isSliding = rows.draw(book, mode);
    middle.draw(mode);
    isRewritten = false;
    marking.refresh();
    return isSliding;
  }

  /** Has the book drawn in the next frame, however often this is called until then. */
  function wake(): void {
    if (!isDirty) askedAt = performance.now();
    isDirty = true;
    wakeDrawing(root);
  }

  /** Names the order of somebody else, to see that there is another one. */
  const keyOfGiven = (): string => (options.order ? `${options.order.side} ${options.order.amount}` : "");
  let keyOfLast = keyOfGiven();

  /** Lets go of the pressed level when the order in the form is newer than the press. */
  function followGiven(): void {
    const next = keyOfGiven();
    if (next !== keyOfLast) marking.forgetPicked();
    keyOfLast = next;
  }

  const view = root.ownerDocument.defaultView!;
  view.addEventListener("scroll", geometry.forgetBox, { capture: true, passive: true });
  view.addEventListener("resize", geometry.forgetBox);
  rows.adopt(bookRows(options.asks, options.bids));
  draw(true);
  // An app may draw what is new after this: then it is placed in the next frame.
  isDirty = rows.isMissing;
  startDrawing(root, {
    interval: 0,
    draw() {
      if (!isDirty || options.isPaused) return false;
      isDirty = draw(performance.now() - askedAt > LATE);
      if (isDirty) askedAt = performance.now();
      return isDirty;
    },
    resize: geometry.forgetBox,
  });

  const controller: OrderBookController = {
    get order() {
      return marking.order;
    },
    press: events.press,
    hover: events.hover,
    key: events.key,
    input() {
      const value = clamp(Math.round(middle.input?.valueAsNumber ?? 0) || 0, -countOf(), countOf());
      marking.moveTo(value ? { side: value > 0 ? "ask" : "bid", count: Math.abs(value) } : null);
    },
    blur: () => marking.moveTo(null),
    pick(key) {
      for (const side of ["ask", "bid"] as const) {
        const index = levelsOf(options, side).findIndex(({ price }) => bookKey(side, price) === key);
        if (index >= 0) marking.toggle({ side, count: index + 1 });
      }
    },
    refresh(isNewText) {
      if (isNewText) isRewritten = true;
      followGiven();
      wake();
    },
    destroy() {
      stopDrawing(root);
      events.destroy();
      appRows?.destroy();
      view.removeEventListener("scroll", geometry.forgetBox, { capture: true });
      view.removeEventListener("resize", geometry.forgetBox);
      rows.destroy();
      middle.destroy();
    },
  };
  return controller;
}
