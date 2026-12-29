import { reducesMotion } from "../gestures/index.tsx";
import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";
import { createLight, keepNear, openLight } from "./light.ts";
import { createNote } from "./note.ts";
import { lightOver, noteBeside } from "./place.ts";
import { bringIntoView, cornersOf, whenStill } from "./target.ts";
import { listenForMoves } from "./tour-events.ts";
import type { TourController, TourOptions } from "./types.ts";

/** The note comes up to its first place from so far below. */
const RISE = 16;

/**
 * Leads the light and the note of one tour from target to target. The layer and its parts are listed in CLAUDE.md. The words in the
 * note are the app's: change them first, then call `go`.
 */
export function attachTour(layer: HTMLElement, options: TourOptions = {}): TourController {
  const noteElement = layer.querySelector<HTMLElement>("[data-tour-note]")!;
  const light = createLight(layer.querySelector<HTMLElement>("[data-tour-light]")!);
  const note = createNote(noteElement);
  const page = layer.ownerDocument;
  const view = page.defaultView!;

  let target: Element | undefined;
  /** Where the target was, or will be, when light and note were sent to it. */
  let lastBox: DOMRect | undefined;
  let isPlaced = false;
  /** The page scrolls to the target by itself; the light is on its way to where it will be. */
  let isScrolling = false;
  let stopWaiting: (() => void) | undefined;
  /** What `open` started, empty while the layer is closed. */
  let undo: (() => void)[] = [];

  /** Brings light and note to a target with this box: at once, or on their springs. */
  function place(box: DOMRect, isAnimated: boolean): void {
    lastBox = box;
    const goal = keepNear(lightOver(box, cornersOf(target!, box)), {
      width: view.innerWidth,
      height: view.innerHeight,
    });
    const beside = noteBeside(box, note.size(), {
      width: page.documentElement.clientWidth,
      height: view.innerHeight,
    });
    if (!isPlaced) {
      isPlaced = true;
      light.startAt(openLight(goal));
      note.startAt({ x: beside.x, y: beside.y + RISE });
    }
    if (isAnimated) {
      light.flyTo(goal);
      note.flyTo(beside);
    } else {
      light.jumpTo(goal);
      note.jumpTo(beside);
    }
  }

  /** Waits for the end of the scrolling, then corrects the place where the target really is. */
  function waitForPage(element: Element): void {
    stopWaiting?.();
    stopWaiting = whenStill(element, (box) => {
      isScrolling = false;
      const isElsewhere = !!lastBox && Math.hypot(box.top - lastBox.top, box.left - lastBox.left) > 1;
      if (isElsewhere) place(box, true);
    });
  }

  /** Keeps the light on its target while a person scrolls or the window changes. */
  function follow(): void {
    if (!target || isScrolling) return;
    const box = target.getBoundingClientRect();
    if (!lastBox || !isSameBox(box, lastBox)) place(box, false);
  }

  /** Finds a new place for a note that has changed its height by itself. */
  function refit(): void {
    if (!target || !lastBox || !note.hasOtherHeight()) return;
    // On its way it goes on to the new place; at rest it is there at once, as the content is.
    place(lastBox, note.isOnTheWay());
  }

  /** Shows the layer, makes the page behind it inert and starts listening. */
  function open(): void {
    layer.setAttribute("data-open", "");
    const stopListening = listenForMoves(layer, { element: noteElement, isHeld: note.isHeld }, options);
    view.addEventListener("scroll", follow, { passive: true, capture: true });
    view.addEventListener("resize", follow);
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(refit) : undefined;
    sizes?.observe(noteElement);
    undo = [
      () => sizes?.disconnect(),
      ariaHideOutside([layer], { shouldUseInert: true }),
      stopListening,
      () => view.removeEventListener("scroll", follow, { capture: true }),
      () => view.removeEventListener("resize", follow),
    ];
  }

  /** Gives the page back and forgets the target. */
  function release(): void {
    stopWaiting?.();
    for (const step of undo.splice(0)) step();
    isScrolling = false;
    target = undefined;
    note.stopGrowing();
  }

  const controller: TourController = {
    go(next) {
      const isFirst = undo.length === 0;
      if (isFirst) isPlaced = false;
      note.fitWords(isFirst);
      target = next;
      const arrival = bringIntoView(next);
      // A page that was on its way to the step before still is.
      isScrolling ||= arrival.isScrolling;
      place(arrival.box, true);
      if (isFirst) open();
      else note.showWords();
      note.takeFocus(isFirst);
      if (isScrolling) waitForPage(next);
    },
    async close() {
      release();
      layer.removeAttribute("data-open");
      const { opacity } = getComputedStyle(layer);
      if (reducesMotion() || typeof layer.animate !== "function" || opacity === "0") return;
      await Promise.allSettled(layer.getAnimations().map((animation) => animation.finished));
    },
    destroy() {
      release();
      light.stop();
      note.stop();
    },
  };
  return controller;
}

/** Tells whether two boxes have the same place and size. */
const isSameBox = (one: DOMRect, other: DOMRect): boolean =>
  one.top === other.top &&
  one.left === other.left &&
  one.width === other.width &&
  one.height === other.height;
