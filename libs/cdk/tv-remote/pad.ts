// The touch pad of a remote: a swipe moves on, a quick one by several steps, a tap is OK. Keys do the same.
import {
  attachDrag,
  clamp,
  controlIn,
  springValue,
  targetOf,
  tick,
  type Gesture,
} from "../gestures/index.tsx";

/** Where a swipe or an arrow key goes. Left is left in every language. */
export type TvDirection = "up" | "down" | "left" | "right";

/** What the pad asks its component for, and what it tells it. */
export interface TvPadOptions {
  /** Whether swipes, taps and keys do nothing. */
  readonly isDisabled?: boolean;
  /** Called with every step. `steps` is more than one after a quick swipe. */
  onMove: (direction: TvDirection, steps: number) => void;
  /** Called by a tap, Enter or Space. */
  onSelect: () => void;
  /** Called by Escape or Backspace. */
  onBack?: () => void;
  /** How far the finger is on its way to the next step, -1 to 1 on both axes. `(0, 0)` when it let go or a step was made. */
  onLean?: (x: number, y: number) => void;
}

/** What a component does with its pad. */
export interface TvPadController extends Gesture {
  /** Takes a `keydown` on the pad or on something inside it. */
  key(event: KeyboardEvent): void;
}

/** Pixels for one step, along the rows and between them. */
const STEP = { x: 54, y: 46 } as const;
/** Pixels a second: quicker than this, letting go makes a step of its own. */
const FLICK = 420;
/** Pixels a second for one more step of a quick swipe. */
const MORE = 900;

const KEYS: Readonly<Record<string, TvDirection>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};
const controllers = new WeakMap<HTMLElement, TvPadController>();

/** Makes an element a touch pad. The knob on it, `[data-tv-knob]`, may be missing or come later. */
export function attachTvPad(pad: HTMLElement, options: TvPadOptions): TvPadController {
  const existing = controllers.get(pad);
  if (existing) return existing;
  const knob = createKnob(pad);
  /** How much of the way of the finger was turned into steps. */
  let used = { x: 0, y: 0 };
  /** Makes steps on one axis. `way` is positive to the right and down. */
  const move = (axis: "x" | "y", way: number, steps = 1): void => {
    tick(6);
    options.onMove(directionTo(axis, way), steps);
  };
  /** One step under the finger. The other axis starts again: a slanted swipe is not two. */
  const stepUnderFinger = (axis: "x" | "y", left: number, at: typeof used): void => {
    used = { ...at, [axis]: used[axis] + Math.sign(left) * STEP[axis] };
    options.onLean?.(0, 0);
    move(axis, left);
  };

  const drag = attachDrag(pad, {
    canStart: () => !options.isDisabled,
    onStart() {
      used = { x: 0, y: 0 };
      knob.hold();
    },
    onMove({ x, y }) {
      knob.follow(x, y);
      const [leftX, leftY] = [x - used.x, y - used.y];
      if (Math.abs(leftX) > STEP.x && Math.abs(leftX) > Math.abs(leftY))
        stepUnderFinger("x", leftX, { x, y });
      else if (Math.abs(leftY) > STEP.y) stepUnderFinger("y", leftY, { x, y });
      options.onLean?.(clamp((x - used.x) / STEP.x, -1, 1), clamp((y - used.y) / STEP.y, -1, 1));
    },
    onEnd({ x, vx, vy, isCancelled }) {
      knob.letGo();
      options.onLean?.(0, 0);
      if (isCancelled) return;
      const isAcross = Math.abs(vx) > Math.abs(vy);
      const speed = Math.max(Math.abs(vx), Math.abs(vy));
      const left = x - used.x;
      if (speed > FLICK && isAcross) move("x", vx, clamp(Math.round(speed / MORE), 1, 3));
      else if (speed > FLICK) move("y", vy);
      else if (Math.abs(left) > STEP.x / 2) move("x", left);
    },
    onTap(_event, target) {
      if (controlIn(target, pad)) return;
      knob.tap();
      tick(10);
      options.onSelect();
    },
  });

  const self: TvPadController = {
    press(event) {
      if (!controlIn(targetOf(event), pad)) drag.press(event);
    },
    cancel: drag.cancel,
    key(event) {
      if (options.isDisabled || event.ctrlKey || event.metaKey || event.altKey) return;
      if (pressKey(event, pad, options)) event.preventDefault();
    },
    destroy() {
      drag.destroy();
      knob.stop();
      controllers.delete(pad);
    },
  };
  controllers.set(pad, self);
  return self;
}

/** The direction of a way on an axis. */
const directionTo = (axis: "x" | "y", way: number): TvDirection => {
  if (axis === "x") return way < 0 ? "left" : "right";
  return way < 0 ? "up" : "down";
};

/** Does what a key means, and says whether it meant anything. A button on the pad keeps all but its arrow keys. */
const pressKey = (event: KeyboardEvent, pad: HTMLElement, options: TvPadOptions): boolean => {
  const direction = KEYS[event.key];
  if (direction) {
    options.onMove(direction, 1);
    return true;
  }
  if (event.target !== pad) return false;
  if (event.key === "Enter" || event.key === " ") {
    if (!event.repeat) options.onSelect();
    return true;
  }
  if ((event.key !== "Escape" && event.key !== "Backspace") || !options.onBack) return false;
  options.onBack();
  return true;
};

/** The disc in the middle of the pad, which gives way under the finger. */
interface Knob {
  /** The finger is down: the pad says so, and the disc gets smaller. */
  hold(): void;
  /** Follows the finger a little, never far. */
  follow(x: number, y: number): void;
  /** Goes back to the middle and to its size. */
  letGo(): void;
  /** Gives way for a moment. */
  tap(): void;
  /** Stops both springs where they are. */
  stop(): void;
}

/** Finds the knob with every picture, so that an app may draw it anew. */
const createKnob = (pad: HTMLElement): Knob => {
  let reach = { x: 0, y: 0 };
  /** Finds a part of the pad that may be missing. */
  const part = (name: string): HTMLElement | null => pad.querySelector<HTMLElement>(`[data-tv-${name}]`);
  const place = springValue(0, {
    precision: 0.01,
    pose(much) {
      const knob = part("knob");
      const transform = `translate(${(reach.x * much).toFixed(2)}px, ${(reach.y * much).toFixed(2)}px)`;
      return knob ? [[knob, { transform }]] : [];
    },
  });
  const size = springValue(1, {
    precision: 0.01,
    pose(scale) {
      const face = part("knob-face");
      return face ? [[face, { transform: `scale(${scale.toFixed(4)})` }]] : [];
    },
  });
  const knob: Knob = {
    hold() {
      place.stop();
      pad.toggleAttribute("data-held", true);
      size.to(0.86, { stiffness: 340, damping: 34 });
    },
    follow(x, y) {
      reach = { x: clamp(x * 0.3, -34, 34), y: clamp(y * 0.3, -24, 24) };
      place.set(1);
    },
    letGo() {
      pad.toggleAttribute("data-held", false);
      size.to(1, { stiffness: 340, damping: 16 });
      place.to(0, { stiffness: 300, damping: 20, velocity: 0 });
    },
    tap() {
      size.set(0.8);
      size.to(1, { stiffness: 340, damping: 16 });
    },
    stop() {
      place.stop();
      size.stop();
    },
  };
  return knob;
};
