import { claimTouch } from "../gestures/index.tsx";
import type { ColumnsController } from "./columns.ts";
import type { Point, SelectGridOptions } from "./types.ts";

/** How much the distance of two fingers changes for one column. */
const SPREAD = 1.25;
/** How far the wheel of a trackpad pinch turns for one column. */
const ROLL = 24;

/** What the pinch needs from the grid around it. */
interface PinchHost {
  /** The number of columns, which a pinch changes. */
  columns: ColumnsController;
  /** Called when a second finger comes down: the first one did not mean to select. */
  onSecondFinger: () => void;
}

/** Changing the size with two fingers, for the grid around it. */
export interface PinchController {
  /** Whether more than one finger is down. */
  isPinching(): boolean;
  /** Hands in a press that began before the code was there. */
  press(event: PointerEvent): void;
  /** Lets go of all listeners, also those of the window. */
  destroy(): void;
}

/** Two fingers at one moment: the point in the middle between them. */
interface Pair extends Point {
  /** How far the two fingers are from each other, in pixels. */
  apart: number;
}

/** The point between the first two fingers, and how far they are apart. */
function between(fingers: Map<number, Point>): Pair {
  const [a, b] = [...fingers.values()];
  return { apart: Math.hypot(a!.x - b!.x, a!.y - b!.y), x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
}

/** A pinch on a trackpad arrives as a wheel with the Control key. */
function attachWheel(grid: HTMLElement, options: SelectGridOptions, columns: ColumnsController): () => void {
  let rolled = 0;
  /** Adds up small turns until they are enough for one column. */
  const roll = (event: WheelEvent): void => {
    if (!event.ctrlKey || options.isDisabled) return;
    event.preventDefault();
    const isSameWay = Math.sign(rolled) === Math.sign(event.deltaY);
    rolled = isSameWay ? rolled + event.deltaY : event.deltaY;
    if (Math.abs(rolled) < ROLL) return;
    columns.set(options.columns + Math.sign(rolled), { x: event.clientX, y: event.clientY });
    rolled = 0;
  };
  grid.addEventListener("wheel", roll, { passive: false });
  return () => grid.removeEventListener("wheel", roll);
}

/** Pinching with two fingers, or on a trackpad: fewer or more columns. */
export function attachPinch(
  grid: HTMLElement,
  options: SelectGridOptions,
  { columns, onSecondFinger }: PinchHost,
): PinchController {
  const view = grid.ownerDocument.defaultView!;
  const fingers = new Map<number, Point>();
  let apart = 0;

  /** Follows the fingers in the whole window while one is down. */
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", moveFinger as EventListener);
    view[change]("pointerup", liftFinger as EventListener);
    view[change]("pointercancel", liftFinger as EventListener);
  };

  /** Counts a finger that came down. The second one starts the pinch. */
  const putFinger = (event: PointerEvent): void => {
    if (event.pointerType === "mouse" || options.isDisabled) return;
    // The primary finger is the first one: the end of an earlier touch never came.
    if (event.isPrimary) fingers.clear();
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    listen(true);
    if (fingers.size !== 2) return;
    apart = between(fingers).apart;
    onSecondFinger();
  };

  /** Changes the columns by one when the two fingers are far enough from where they were. */
  function moveFinger(event: PointerEvent): void {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (fingers.size !== 2) return;
    const now = between(fingers);
    const spread = now.apart / Math.max(1, apart);
    if (spread < SPREAD && spread > 1 / SPREAD) return;
    apart = now.apart;
    columns.set(options.columns + (spread > 1 ? -1 : 1), now);
  }

  /** Forgets a finger that is up. After the last one nothing listens any more. */
  function liftFinger(event: PointerEvent): void {
    fingers.delete(event.pointerId);
    if (!fingers.size) listen(false);
  }

  grid.addEventListener("pointerdown", putFinger);
  const release = claimTouch(grid, (_dx, _dy, event) => event.touches.length > 1);
  const releaseWheel = attachWheel(grid, options, columns);

  const self: PinchController = {
    isPinching: () => fingers.size > 1,
    press: putFinger,
    destroy() {
      release();
      listen(false);
      grid.removeEventListener("pointerdown", putFinger);
      releaseWheel();
    },
  };
  return self;
}
