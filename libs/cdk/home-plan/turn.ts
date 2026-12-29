import { attachDrag, clamp, reducesMotion, springValue, usesArrows } from "../gestures/index.tsx";
import type { SpringOptions, SpringValue } from "../gestures/index.tsx";
import { isApart, isForControl } from "./press-targets.ts";

const STAND = { stiffness: 120, damping: 17 };
const LIE_DOWN = { stiffness: 190, damping: 26 };
const TURN = { stiffness: 120, damping: 19 };
const RUN_ON = { stiffness: 34, damping: 11.5 };
/** Degrees the home turns for one pixel of the finger. */
const GEAR = 0.42;
/** Degrees the home turns for one press of an arrow key. */
const KEY_TURN = 30;
/** Where each arrow key turns the home, in degrees. */
const KEY_WAYS: Readonly<Record<string, number>> = { ArrowLeft: KEY_TURN, ArrowRight: -KEY_TURN };
/** The home stands up this long after it was seen, in ms. */
const STAND_DELAY = 700;

/** What an app decides about turning, for one plan and for a house. */
export interface HomeTurnOptions {
  /** Where the home is turned to at the beginning, in degrees. @default -26 */
  readonly turn?: number | undefined;
  /** The home stands up this long after it has come into view, in ms. @default 700 */
  readonly standDelay?: number | undefined;
  /** Called when the home came to rest after it was turned. */
  onTurnEnd?(degrees: number): void;
}

/** What the home around it says about standing and turning. */
interface HomeTurnHost {
  /** Whether the home should stand. */
  shouldStand: () => boolean;
  /** Draws again, because the home has moved. */
  wake: () => void;
  /** Whether another gesture has the finger, so that the home must not turn. */
  isTaken?: () => boolean;
}

/** Stands a home up and turns it: a finger sideways, the arrow keys, a button. The page keeps scrolling. */
export interface HomeTurn {
  /** How far the home stands up, 0 is flat. */
  readonly stand: SpringValue;
  /** How far the home is turned, in degrees. */
  readonly turn: SpringValue;
  /** Turns the home by some degrees. Presses that follow quickly add up. */
  turnBy(degrees: number): void;
  /** Stands up or lies down, once the home was seen. */
  rise(): void;
  /** Lets go of the home, because another gesture took over. */
  cancel(): void;
  /** Stops everything and lets go of the root. */
  destroy(): void;
}

/** Attaches standing up and turning to the root of a home. */
export function attachHomeTurn(root: HTMLElement, options: HomeTurnOptions, host: HomeTurnHost): HomeTurn {
  // No `draw`: every frame reads all springs together, so nothing is drawn twice.
  const stand = springValue(0, { precision: 0.01 });
  const turn = springValue(options.turn ?? -26, { precision: 0.2 });
  /** Where presses have sent the home, so that the next one goes on from there. */
  let goal: number | undefined;

  /* Standing up ----------------------------------------------------------------------------------- */

  let isStanding = false;
  let wasSeen = false;

  /** Stands up or lies down when that was asked and somebody can see it. */
  function rise(): void {
    if (!wasSeen || isStanding === host.shouldStand()) return;
    isStanding = !isStanding;
    root.dataset.view = isStanding ? "3d" : "flat";
    stand.to(isStanding ? 1 : 0, isStanding ? STAND : LIE_DOWN);
    host.wake();
  }

  const stopWatching = whenSeen(
    root,
    () => (reducesMotion() ? 0 : (options.standDelay ?? STAND_DELAY)),
    () => {
      wasSeen = true;
      rise();
    },
  );

  /* Turning --------------------------------------------------------------------------------------- */

  /** Sends the home to an angle and tells the app when it is there. */
  function turnTo(degrees: number, spring: SpringOptions): void {
    turn.to(degrees, {
      ...spring,
      onRest() {
        goal = undefined;
        options.onTurnEnd?.(turn.get());
      },
    });
    host.wake();
  }

  /** Turns the home by some degrees, on top of what earlier presses asked for. */
  function turnBy(degrees: number): void {
    goal = (goal ?? turn.get()) + degrees;
    turnTo(goal, TURN);
  }

  let from = 0;
  const drag = attachDrag(root, {
    axis: "x",
    canStart: (event) => isStanding && !host.isTaken?.() && !isForControl(event.target, root),
    onStart() {
      turn.stop();
      goal = undefined;
      from = turn.get();
      root.dataset.dragging = "";
    },
    onMove({ x }) {
      turn.set(from - x * GEAR);
      host.wake();
    },
    onEnd({ vx, isCancelled }) {
      delete root.dataset.dragging;
      const velocity = isCancelled ? 0 : clamp(-vx * GEAR, -900, 900);
      turnTo(turn.get() + velocity * 0.32, { ...RUN_ON, velocity });
    },
  });

  /** Turns with the arrow keys, unless a control in the home needs them. */
  const onKey = (event: KeyboardEvent): void => {
    const way = KEY_WAYS[event.key];
    if (!way || !isStanding || event.defaultPrevented || usesArrows(event.target) || isApart(event.target))
      return;
    event.preventDefault();
    turnBy(way);
  };
  root.addEventListener("keydown", onKey);

  const turning: HomeTurn = {
    stand,
    turn,
    turnBy,
    rise,
    cancel: () => drag.cancel(),
    destroy() {
      stopWatching();
      drag.destroy();
      root.removeEventListener("keydown", onKey);
      stand.stop();
      turn.stop();
    },
  };
  return turning;
}

/** Calls back once, some time after a good part of an element has come into view. Returns how to stop waiting. */
function whenSeen(element: HTMLElement, delay: () => number, onSeen: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const watcher = new element.ownerDocument.defaultView!.IntersectionObserver(
    ([entry]) => {
      if (!entry!.isIntersecting) return;
      watcher.disconnect();
      timer = setTimeout(onSeen, delay());
    },
    { threshold: 0.35 },
  );
  watcher.observe(element);
  return () => {
    clearTimeout(timer);
    watcher.disconnect();
  };
}
