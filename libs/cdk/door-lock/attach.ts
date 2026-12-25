// A round button that unlocks when it is held and locks with a tap. Reads its parts by attribute, so any markup works:
//   button[data-door-lock]                 needs `touch-action: pan-y`: a scroll takes the finger away, and nothing happens
//     svg [data-lock-ring]                 a circle, dashed once as long as it is; its `stroke-dashoffset` is animated
//     svg [data-lock-glyph] [data-lock-bow]   the padlock and its shackle
// The ring says how far the hold is, then how long the door stays open. Whatever cuts it short goes on from where it is.
import { attachHold, reducesMotion, springValue, tick, type Gesture } from "../gestures/index.tsx";

/** `unlocking` and `locking`: asked, the lock has not answered. */
export type DoorLockFace = "locked" | "unlocking" | "locking" | "unlocked";

export interface DoorLockOptions {
  /** How it stands when it is attached. */
  face: DoorLockFace;
  /** How long to hold, in milliseconds. Read once. @default 700 */
  duration?: number;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  onUnlock: () => void;
  onLock: () => void;
  /**
   * A key or a screen reader pressed once: a second press within four seconds unlocks. `false` when the time is over. Holding the key
   * works too.
   */
  onConfirm?: (isWaiting: boolean) => void;
}

export interface DoorLockController extends Gesture {
  /** How it stands now. `opensFor`: the ring runs down in this many milliseconds while the door is unlocked. */
  show(face: DoorLockFace, opensFor?: number): void;
  /** `keydown` and `keyup`. */
  key(event: KeyboardEvent): void;
  click(event: MouseEvent): void;
}

/** Offset of an empty ring in lengths: a little more than one, or the round end would still be seen. */
const EMPTY = 1.2;
/** A finger may tremble by this much. */
const SLACK = 14;
const CONFIRM = 4000;
/** How far the shackle lifts, in units of a 24 x 24 icon. */
const LIFT = 4.2;

const controllers = new WeakMap<HTMLElement, DoorLockController>();

export function attachDoorLock(button: HTMLElement, options: DoorLockOptions): DoorLockController {
  const existing = controllers.get(button);
  if (existing) return existing;
  const ring = button.querySelector<SVGElement>("[data-lock-ring]")!;
  const length = 2 * Math.PI * Number(ring.getAttribute("r"));
  const glyph = button.querySelector<SVGElement>("[data-lock-glyph]");
  const bow = button.querySelector<SVGElement>("[data-lock-bow]");
  let { face } = options;
  let run: Animation | undefined;
  let key: string | undefined;
  let keyTimer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const buzz = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  /** Where the ring is seen now. */
  const seen = (): { offset: number; opacity: number } => {
    const style = getComputedStyle(ring);
    return { offset: Math.min(1.06, (parseFloat(style.strokeDashoffset) || 0) / length), opacity: Number(style.opacity) };
  };
  /** An empty share of the ring as an offset. */
  const gap = (share: number): string => `${(share * length).toFixed(2)}px`;
  const play = (frames: Keyframe[], timing: KeyframeAnimationOptions): Animation | undefined => {
    const before = run;
    run = typeof ring.animate === "function" ? ring.animate(frames, timing) : undefined;
    before?.cancel();
    return run;
  };
  const clear = (): void => {
    run?.cancel();
    run = undefined;
  };

  const lift = springValue(face === "unlocked" ? 1 : 0, {
    precision: 0.01,
    pose: (value) => (bow ? [[bow, { transform: `translateY(${(-LIFT * value).toFixed(3)}px)` }]] : []),
  });
  // Until the lock answers the shackle stays where it is, whatever the page says about its own state.
  lift.set(lift.get());
  const move = (isUp: boolean): void => {
    lift.to(isUp ? 1 : 0, isUp ? { velocity: 0, stiffness: 420, damping: 15 } : { velocity: 0, stiffness: 620, damping: 26 });
    if (!reducesMotion()) glyph?.animate?.([{ transform: "none" }, { transform: `translateY(${isUp ? -3 : 3}px)` }, { transform: "none" }], 300);
  };

  /* The hold ------------------------------------------------------------------------------------ */
  const duration = (): number => options.duration ?? 700;
  const fill = (rested = 0): void => {
    const { offset } = seen();
    // Also with reduced motion: it says how long to hold.
    play([{ strokeDashoffset: gap(offset) }, { strokeDashoffset: gap(0) }], { duration: duration(), fill: "forwards" });
    if (run) run.currentTime = rested;
    button.setAttribute("data-held", "");
    buzz(6);
  };
  const empty = (): void => {
    button.removeAttribute("data-held");
    const { offset } = seen();
    if (offset >= 1) return clear();
    play([{ strokeDashoffset: gap(offset) }, { strokeDashoffset: gap(EMPTY) }], { duration: reducesMotion() ? 1 : 260 * (1 - offset), easing: "ease-out" });
  };
  const unlock = (): void => {
    button.removeAttribute("data-held");
    buzz(24);
    options.onUnlock();
    confirm(false);
    // Whoever holds the state did not ask.
    if (face === "locked") empty();
  };
  const isReady = (): boolean => face === "locked" && !options.isDisabled;
  const hold = attachHold(button, {
    delay: duration(),
    slack: SLACK,
    canStart: isReady,
    onPress: (event) => fill(Math.min(duration(), Math.max(0, performance.now() - (event.timeStamp || Infinity)))),
    onHold: unlock,
    onAbandon: empty,
  });

  const confirm = (isWaiting: boolean): void => {
    if (!isWaiting && confirmTimer === undefined) return;
    clearTimeout(confirmTimer);
    confirmTimer = isWaiting ? setTimeout(() => confirm(false), CONFIRM) : undefined;
    options.onConfirm?.(isWaiting);
  };
  /** One press without a finger. */
  const once = (): void => (confirmTimer === undefined ? confirm(true) : unlock());
  const dropKey = (): boolean => {
    const wasHeld = keyTimer !== undefined;
    clearTimeout(keyTimer);
    keyTimer = key = undefined;
    if (wasHeld) empty();
    return wasHeld;
  };
  const blur = (): void => void dropKey();
  button.addEventListener("blur", blur);

  const self: DoorLockController = {
    press: hold.press,
    cancel() {
      hold.cancel();
      dropKey();
    },
    show(next, opensFor) {
      if (next === face && next !== "unlocked") return;
      const from = seen();
      const isNew = next !== face;
      face = next;
      confirm(false);
      const isStill = reducesMotion();
      if (next === "unlocked") {
        if (isNew) {
          buzz(20);
          move(true);
        }
        if (opensFor) play([{ strokeDashoffset: gap(0) }, { strokeDashoffset: gap(EMPTY) }], { duration: opensFor, fill: "forwards" });
        else clear();
      } else if (next === "locked") {
        if (lift.get() > 0.5) {
          buzz(20);
          move(false);
        }
        if (isStill || from.offset >= 1) clear();
        else
          play(
            [
              { strokeDashoffset: gap(from.offset), opacity: from.opacity },
              { strokeDashoffset: gap(from.offset), opacity: 0 },
            ],
            { duration: 320, easing: "ease-out" },
          );
      } else if (isStill || from.offset < 0.01) clear();
      else
        play([{ strokeDashoffset: gap(from.offset) }, { strokeDashoffset: gap(0) }], {
          duration: 260 + 260 * from.offset,
          easing: "cubic-bezier(0.3, 0, 0.1, 1)",
        });
    },
    key(event) {
      if (event.key !== " " && event.key !== "Enter") return;
      // A button would be clicked by them.
      event.preventDefault();
      if (event.type === "keyup") {
        if (key === event.key && dropKey()) once();
        return;
      }
      if (event.repeat || key || options.isDisabled) return;
      if (face === "unlocked") return options.onLock();
      if (!isReady()) return;
      key = event.key;
      fill();
      keyTimer = setTimeout(() => {
        keyTimer = undefined;
        unlock();
      }, duration());
    },
    click(event) {
      if (options.isDisabled) return;
      if (face === "unlocked") {
        buzz(8);
        options.onLock();
      } else if (event.detail === 0 && isReady()) once();
    },
    destroy() {
      dropKey();
      clearTimeout(confirmTimer);
      hold.destroy();
      lift.stop();
      clear();
      button.removeAttribute("data-held");
      button.removeEventListener("blur", blur);
      controllers.delete(button);
    },
  };
  controllers.set(button, self);
  return self;
}
