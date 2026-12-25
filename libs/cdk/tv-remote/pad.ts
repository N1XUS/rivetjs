// The touch pad of a remote: a swipe moves on, a quick one by several steps, a tap is OK. Keys do the same.
//   [data-tv-pad]            focusable; `data-held` while a finger is on it
//     [data-tv-knob]         follows the finger a little
//     button …               stay buttons: a press on one of them is not a tap on the pad
import { attachDrag, clamp, springValue, targetOf, tick, type Gesture } from "../gestures/index.tsx";

export type TvDirection = "up" | "down" | "left" | "right";

export interface TvPadOptions {
  readonly isDisabled?: boolean;
  /** `steps` is more than one after a quick swipe. */
  onMove: (direction: TvDirection, steps: number) => void;
  /** A tap, Enter or Space. */
  onSelect: () => void;
  /** Escape or Backspace. */
  onBack?: () => void;
  /** How far the finger is on its way to the next step, -1 to 1 on both axes. `(0, 0)` when it let go or a step was made. */
  onLean?: (x: number, y: number) => void;
}

export interface TvPadController extends Gesture {
  key(event: KeyboardEvent): void;
}

/** Pixels for one step, along the rows and between them. */
const STEP = { x: 54, y: 46 } as const;
/** Pixels a second: quicker than this, letting go makes a step of its own, and one more for every `MORE`. */
const FLICK = 420;
const MORE = 900;

const KEYS: Readonly<Record<string, TvDirection>> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const controllers = new WeakMap<HTMLElement, TvPadController>();

export function attachTvPad(pad: HTMLElement, options: TvPadOptions): TvPadController {
  const existing = controllers.get(pad);
  if (existing) return existing;
  const knob = pad.querySelector<HTMLElement>("[data-tv-knob]");
  let [reachX, reachY] = [0, 0];
  let [usedX, usedY] = [0, 0];

  const back = springValue(0, {
    precision: 0.01,
    pose: (much) => (knob ? [[knob, { transform: `translate(${(reachX * much).toFixed(2)}px, ${(reachY * much).toFixed(2)}px)` }]] : []),
  });
  const press = springValue(1, {
    precision: 0.01,
    pose: (size) => (knob?.firstElementChild ? [[knob.firstElementChild as HTMLElement, { transform: `scale(${size.toFixed(4)})` }]] : []),
  });
  const hold = (isHeld: boolean): void => {
    pad.toggleAttribute("data-held", isHeld);
    press.to(isHeld ? 0.86 : 1, { stiffness: 340, damping: isHeld ? 34 : 16 });
  };
  const move = (axis: "x" | "y", way: number, steps = 1): void => {
    tick(6);
    options.onMove(axis === "x" ? (way < 0 ? "left" : "right") : way < 0 ? "up" : "down", steps);
  };

  const drag = attachDrag(pad, {
    canStart: () => !options.isDisabled,
    onStart() {
      back.stop();
      usedX = usedY = 0;
      hold(true);
    },
    onMove({ x, y }) {
      reachX = clamp(x * 0.3, -34, 34);
      reachY = clamp(y * 0.3, -24, 24);
      back.set(1);
      const [leftX, leftY] = [x - usedX, y - usedY];
      if (Math.abs(leftX) > STEP.x && Math.abs(leftX) > Math.abs(leftY)) {
        usedX += Math.sign(leftX) * STEP.x;
        // The other axis starts again: a slanted swipe is not two.
        usedY = y;
        options.onLean?.(0, 0);
        move("x", leftX);
      } else if (Math.abs(leftY) > STEP.y) {
        usedY += Math.sign(leftY) * STEP.y;
        usedX = x;
        options.onLean?.(0, 0);
        move("y", leftY);
      }
      options.onLean?.(clamp((x - usedX) / STEP.x, -1, 1), clamp((y - usedY) / STEP.y, -1, 1));
    },
    onEnd({ x, vx, vy, isCancelled }) {
      hold(false);
      options.onLean?.(0, 0);
      back.to(0, { stiffness: 300, damping: 20, velocity: 0 });
      if (isCancelled) return;
      const isAcross = Math.abs(vx) > Math.abs(vy);
      const speed = Math.max(Math.abs(vx), Math.abs(vy));
      if (speed > FLICK) move(isAcross ? "x" : "y", isAcross ? vx : vy, isAcross ? clamp(Math.round(speed / MORE), 1, 3) : 1);
      else if (Math.abs(x - usedX) > STEP.x / 2) move("x", x - usedX);
    },
    onTap(_event, target) {
      if (target.closest("button")) return;
      press.set(0.8);
      press.to(1, { stiffness: 340, damping: 16 });
      tick(10);
      options.onSelect();
    },
  });

  const self: TvPadController = {
    press(event) {
      if (!targetOf(event)?.closest("button")) drag.press(event);
    },
    cancel: drag.cancel,
    key(event) {
      if (options.isDisabled || event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = KEYS[event.key];
      if (direction) options.onMove(direction, 1);
      else if (event.target !== pad) return;
      else if (event.key === "Enter" || event.key === " ") {
        if (!event.repeat) options.onSelect();
      } else if ((event.key === "Escape" || event.key === "Backspace") && options.onBack) options.onBack();
      else return;
      event.preventDefault();
    },
    destroy() {
      drag.destroy();
      back.stop();
      press.stop();
      controllers.delete(pad);
    },
  };
  controllers.set(pad, self);
  return self;
}
