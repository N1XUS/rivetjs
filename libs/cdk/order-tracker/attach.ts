import { swapText } from "../text-transition/index.tsx";
import { readFirstView } from "./first-view.ts";
import { createNotes } from "./notes.ts";
import { createParts, partIn } from "./parts.ts";
import { createRoad } from "./road.ts";
import { isSameText } from "./same-text.ts";
import { createTimeWindow } from "./time-window.ts";
import type { OrderTrackerController, OrderTrackerOptions, OrderView } from "./types.ts";

/** The parcel opens when it has stopped. */
const STOPPED = 560;
/** The status speaks when nothing new has come for this long. */
const QUIET = 400;

const controllers = new WeakMap<HTMLElement, OrderTrackerController>();

/**
 * An order on its way. It has no clock and asks nobody: the app says what is true, and this shows the way there from what was shown
 * before. Its parts are listed in CLAUDE.md; any of them may be missing.
 */
export function attachOrderTracker(
  root: HTMLElement,
  options: OrderTrackerOptions = {},
): OrderTrackerController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const parts = createParts(root);
  const first = readFirstView(root, parts, options.first);
  const road = createRoad(parts, first, options.onReach);
  const timeWindow = createTimeWindow(parts, first.axis);
  const notes = createNotes(parts, options);
  let shown = first;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let speaking: ReturnType<typeof setTimeout> | undefined;

  /** Writes title and detail, and lets the status speak when one of them is news. */
  const writeHeader = (now: OrderView, before: OrderView): void => {
    const changed = (["title", "detail"] as const).filter((name) => !isSameText(before[name], now[name]));
    for (const name of changed) changeText(parts.get(name), now[name]);
    if (!changed.length) return;
    clearTimeout(speaking);
    speaking = setTimeout(speak, QUIET);
  };

  /** Tells screen readers where the order is, once the news have settled. */
  const speak = (): void => {
    const status = parts.get("status");
    const text = shown.detail ? `${shown.title}. ${shown.detail}` : shown.title;
    if (status && status.textContent !== text) status.textContent = text;
  };

  /** Writes the words of the stops and which one is the current. */
  const writeStops = (now: OrderView, before: OrderView): void => {
    const current = Math.max(0, now.reached);
    parts.all("stop").forEach((stop, i) => {
      const label = now.labels[i];
      if (label !== undefined && !isSameText(label, before.labels[i]))
        changeText(partIn(stop, "label"), label);
      if (i === current) stop.setAttribute("aria-current", "step");
      else stop.removeAttribute("aria-current");
    });
  };

  /** Opens or closes the parcel. It opens at the end of its way, also when several steps come in one. */
  const writeParcel = ({ parcel }: OrderView): void => {
    clearTimeout(opening);
    // One that is open stays open, also when more news come before the road is at rest.
    const isOpen = root.dataset.parcel === "delivered";
    const mustArrive = parcel === "delivered" && road.isMoving && !isOpen;
    root.dataset.parcel = mustArrive ? "packed" : parcel;
    if (mustArrive) opening = setTimeout(() => (root.dataset.parcel = parcel), STOPPED);
  };

  const controller: OrderTrackerController = {
    show(view) {
      const before = shown;
      if (view === before) return;
      shown = view;
      writeHeader(view, before);
      root.dataset.status = view.status;
      root.toggleAttribute("data-close", view.isClose);
      writeStops(view, before);
      road.rideTo(view);
      writeParcel(view);
      timeWindow.write(view.axis, before.axis);
      notes.write(view.notes, before.notes);
    },
    destroy() {
      notes.destroy();
      road.destroy();
      timeWindow.destroy();
      clearTimeout(opening);
      clearTimeout(speaking);
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}

/** Changes a text letter by letter, if its element is there. */
const changeText = (element: HTMLElement | null, text: string): void => {
  if (element) swapText(element, text, { animation: "status" });
};
