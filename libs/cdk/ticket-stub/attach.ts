// A ticket that is torn along its holes. Reads its parts by attribute:
//   [data-ticket-stub] (`data-state="whole" | "waiting" | "used" | "failed"`)
//     [data-ticket-main]            the part that stays; gets the stamp
//       [data-ticket-stamp]         shown when it is used, optional
//     [data-ticket-part]            a button, the part that comes off; `touch-action: none`
//     [data-ticket-status]          live region, optional
// What the styles do: `waiting` and `used` put the main part where it stays, `data-torn` hides the part that has fallen.
// The corner that is pulled decides where the ticket opens; the far corner is the hinge until the last hole goes.
import {
  animateAfter,
  attachDrag,
  attachHold,
  clamp,
  holderOf,
  moveFocus,
  ownPart,
  reducesMotion,
  samplesDuration,
  springSamples,
  springValue,
  tick,
  type AfterTiming,
  type Gesture,
  type SpringOptions,
} from "../gestures/index.tsx";

/** `whole`: can be torn. `waiting`: the part is off, `onTear` is not done. `failed`: whole again, because `onTear` was rejected. */
export type TicketStubState = "whole" | "waiting" | "used" | "failed";

export interface TicketStubOptions {
  /** Nobody can tear it. */
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** The last hole went. Return a promise and the stamp lands when it is done; when it is rejected the part comes back. */
  onTear?: () => unknown;
  /** `error`: what `onTear` was rejected with, once it is `failed`. */
  onStateChange?: (state: TicketStubState, error?: unknown) => void;
  /** Said by `[data-ticket-status]`. */
  waitingMessage?: string;
  usedMessage?: string;
  errorMessage?: string | ((error: unknown) => string);
}

export interface TicketStubController extends Gesture {
  readonly state: TicketStubState;
  /** Tears it as the keyboard does. `isConfirmed`: it was used somewhere else, so `onTear` is not called and `isDisabled` does not count. */
  tear(options?: { isConfirmed?: boolean }): void;
  /** A new ticket. */
  reset(): void;
}

/** Degrees at the last hole. */
const OPEN = 13;
/** Pixels a finger pulls until the last hole goes. */
const WAY = 118;
/** One hole every so many pixels. */
const HOLE = 16;
/** Let go beyond this share and it tears on alone. */
const ENOUGH = 0.62;
const FAST = 900;
/** How the part falls: frames of a 60th of a second. */
const FALL = 48;
const PULL = 34;
/** The stamp does not land before the part is out of the way. */
const STAMP_AFTER = 200;
/** A finger that rests on the part this long tears it slowly, hole by hole. */
const REST = 420;
const SLOWLY = 66;

const controllers = new WeakMap<HTMLElement, TicketStubController>();

export function attachTicketStub(root: HTMLElement, options: TicketStubOptions = {}): TicketStubController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const find = (name: string): HTMLElement | null => ownPart(root, "[data-ticket-stub]", `[data-ticket-${name}]`);
  const main = find("main");
  const part = find("part");
  if (!main || !part) throw new Error("attachTicketStub: the root needs [data-ticket-main] and [data-ticket-part]");

  let state = (root.getAttribute("data-state") as TicketStubState | null) ?? "whole";
  root.setAttribute("data-state", state);
  /** `-1`: pulled from the left, the right corner is the hinge. */
  let side: 1 | -1 = -1;
  let holes = 0;
  let base = 0;
  let isLoose = false;
  let isConfirmed = false;
  /** Where the finger was when the last hole went, and where the loose part is. */
  let from = { x: 0, y: 0 };
  let at = { x: 0, y: 0 };
  /** Where the part lies while it is fixed to the window. */
  let shift = { x: 0, y: 0 };
  /** Counts the tickets: what an older one was waiting for does not count any more. */
  let turn = 0;

  const isWhole = (): boolean => state === "whole" || state === "failed";
  const feel = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  const say = (text = ""): void => {
    const status = find("status");
    if (status) status.textContent = text;
  };
  const enter = (next: TicketStubState, error?: unknown): void => {
    if (next === state) return;
    state = next;
    root.setAttribute("data-state", next);
    options.onStateChange?.(next, error);
  };

  /** How far it is torn, 0 to 1. */
  const torn = springValue(0, {
    precision: 0.01,
    pose: (share) => [[part, { transform: `translate3d(0, ${3 * clamp(share, 0, 1)}px, 0) rotate(${clamp(share, -0.1, 1) * OPEN * side}deg)` }]],
    follow(share) {
      const count = Math.floor(clamp(share, 0, 1) * Math.max(1, Math.round(root.offsetWidth / HOLE)));
      if (count > holes && !isLoose) feel(5);
      holes = count;
    },
  });
  /** How far the part that stays has moved from its place, in pixels. */
  const kick = springValue(0, { pose: (y) => [[main, { transform: y ? `translateY(${y}px)` : "" }]] });

  const turnFrom = (clientX: number): void => {
    if (Math.abs(torn.get()) > 0.02) return;
    const box = root.getBoundingClientRect();
    side = clientX < box.left + box.width / 2 ? -1 : 1;
    part.style.transformOrigin = side < 0 ? "100% 0" : "0 0";
  };
  const angle = (): number => OPEN * side + (at.x - shift.x) * 0.05;
  const placeLoose = (): void => {
    part.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) rotate(${angle()}deg)`;
  };
  /**
   * The last hole went. From here on the part lies on the window: nothing clips it, and the page does not get longer when it falls.
   */
  const loosen = (): void => {
    isLoose = true;
    torn.stop();
    feel(22);
    const { offsetWidth: width, offsetHeight: height } = part;
    root.style.height = `${root.offsetHeight}px`;
    const before = part.getBoundingClientRect();
    Object.assign(part.style, { position: "fixed", left: "0", top: "0", width: `${width}px`, height: `${height}px`, zIndex: "1" });
    // A transformed element around it is what "fixed" is measured from.
    const now = part.getBoundingClientRect();
    shift = { x: before.left - now.left, y: before.top - now.top };
    at = { x: shift.x, y: shift.y + 3 };
    placeLoose();
    if (!reducesMotion()) {
      kick.set(0);
      kick.to(0, { velocity: -150, stiffness: 500, damping: 14 });
    }
  };
  /** Back into the page. */
  const settle = (): void => {
    for (const name of ["position", "left", "top", "width", "height", "z-index", "transform"]) part.style.removeProperty(name);
    root.style.height = "";
    isLoose = false;
    holes = 0;
  };

  /** The part is there again. */
  const mend = (): void => {
    settle();
    torn.set(0);
    root.removeAttribute("data-torn");
    part.inert = false;
  };

  /** Animations of a ticket that is thrown away with it. */
  let running: Animation[] = [];
  const play = (element: HTMLElement, frames: Keyframe[], timing: AfterTiming, wait = 0): Animation | undefined => {
    if (reducesMotion() || typeof element.animate !== "function") return undefined;
    const animation = animateAfter(element, wait, frames, timing);
    running.push(animation);
    return animation;
  };
  const stopAll = (): void => {
    for (const animation of running.splice(0)) animation.cancel();
  };

  const fall = (vx: number, vy: number): void => {
    const frames: Keyframe[] = [];
    let { x, y } = at;
    let turned = angle();
    let speed = clamp(vy, -2400, 2400);
    const spin = clamp(vx * 0.12, -160, 160) || -40 * side;
    for (let i = 0; i <= FALL; i++) {
      frames.push({ transform: `translate3d(${x}px, ${y}px, 0) rotate(${turned}deg)`, opacity: i < 20 ? 1 : Math.max(0, 1 - (i - 20) / 20) });
      x += clamp(vx, -2400, 2400) / 60;
      y += speed / 60;
      speed += PULL;
      turned += spin / 60;
    }
    const animation = play(part, frames, { duration: 800, fill: "forwards" });
    const gone = (): void => {
      root.setAttribute("data-torn", "");
      settle();
      animation?.cancel();
    };
    if (animation) animation.onfinish = gone;
    else gone();
  };

  const stamp = (wait: number): void => {
    const mark = find("stamp");
    if (mark)
      play(
        mark,
        [
          { opacity: 0, transform: "scale(2.1)", easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
          { opacity: 1, transform: "scale(0.94)", offset: 0.79, easing: "ease-out" },
          { opacity: 1, transform: "scale(1.03)", offset: 0.91 },
          { opacity: 1, transform: "none" },
        ],
        { duration: 380 },
        wait,
      );
    // The ticket gives way under it.
    play(main, [{ transform: "scale(1)" }, { transform: "scale(0.985)" }, { transform: "scale(1)" }], { duration: 300, composite: "add" }, wait + 190);
    const own = turn;
    setTimeout(() => own === turn && feel(18), wait + 200);
  };

  const leave = async (vx: number, vy: number): Promise<void> => {
    const own = ++turn;
    const hadFocus = holderOf(root.ownerDocument) === part;
    const start = performance.now();
    enter("waiting");
    fall(vx, vy);
    // Its place on the page changes by a style of the state; it slides there from where it is.
    slide();
    // Before the part cannot hold it any more: focus that was shown stays shown when it comes back.
    if (hadFocus) moveFocus(main);
    part.inert = true;
    let isDone = true;
    let reason: unknown;
    try {
      const result = isConfirmed ? undefined : options.onTear?.();
      if (result instanceof Promise) {
        say(options.waitingMessage);
        await result;
      }
    } catch (error) {
      isDone = false;
      reason = error;
    }
    if (own !== turn) return;
    if (!isDone) return comeBack(hadFocus, reason);
    enter("used");
    say(options.usedMessage);
    stamp(Math.max(0, STAMP_AFTER - (performance.now() - start)));
  };

  /** The part that stays goes to where the new state has it. */
  const slide = (): void => {
    const now = kick.get();
    kick.stop();
    main.style.transform = "";
    if (reducesMotion()) return;
    const goal = new DOMMatrixReadOnly(getComputedStyle(main).transform).m42;
    if (goal === now) return;
    const samples = springSamples(now, goal, { stiffness: 200, damping: 20 });
    play(
      main,
      samples.map((y) => ({ transform: `translateY(${y}px)` })),
      { duration: samplesDuration(samples) },
    );
  };

  const comeBack = (hadFocus: boolean, reason: unknown): void => {
    stopAll();
    const y = reducesMotion() ? 0 : new DOMMatrixReadOnly(getComputedStyle(main).transform).m42;
    mend();
    enter("failed", reason);
    const { errorMessage } = options;
    say(typeof errorMessage === "function" ? errorMessage(reason) : errorMessage);
    if (hadFocus) moveFocus(part);
    if (reducesMotion()) return;
    const samples = springSamples(1, 0, { stiffness: 260, damping: 24, precision: 0.01 });
    const duration = samplesDuration(samples);
    play(
      part,
      samples.map((left) => ({ transform: `translateY(${120 * left}px) rotate(${6 * left * side}deg)`, opacity: clamp((1 - left) * 1.8, 0, 1) })),
      { duration },
    );
    play(
      main,
      samples.map((left) => ({ transform: `translateY(${y * left}px)` })),
      { duration },
    );
  };

  /** Tears on alone to the last hole. */
  const finish = (how: SpringOptions, vx: number, vy: number): void =>
    torn.to(1, {
      ...how,
      onRest() {
        // The finger that rested on it has nothing in its hand any more.
        drag.cancel();
        loosen();
        void leave(vx, vy);
      },
    });
  const back = (velocity = 0): void => torn.to(0, { velocity, stiffness: 420, damping: 17 });

  const drag = attachDrag(part, {
    threshold: 4,
    canStart: () => isWhole() && !options.isDisabled,
    onStart(event) {
      rest.cancel();
      turnFrom(event.clientX);
      isConfirmed = false;
      base = clamp(torn.get(), 0, 1);
      torn.stop();
      say();
    },
    onMove({ x, y }) {
      if (!isLoose) {
        const share = clamp(base + Math.max(y, Math.hypot(x, Math.max(0, y)) * 0.8) / WAY, 0, 1);
        torn.set(share);
        if (share < 1) return;
        from = { x, y };
        loosen();
      }
      at = { x: shift.x + x - from.x, y: shift.y + 3 + y - from.y };
      placeLoose();
    },
    onEnd({ vx, vy, isCancelled }) {
      if (isLoose) return void leave(vx, vy);
      if (!isCancelled && (torn.get() > ENOUGH || vy > FAST)) finish({ velocity: clamp(vy / WAY, 3, 12), stiffness: 320, damping: 36 }, -60 * side, 120);
      else back();
    },
    onTap() {
      // It gives a little, so that a person sees which part comes off.
      if (Math.abs(torn.get()) < 0.05) back(4);
    },
  });
  // For everyone who cannot pull: a finger that rests on the part. Off it, and the part goes back.
  const rest = attachHold(part, {
    delay: REST,
    canStart: () => isWhole() && !options.isDisabled,
    onHold(event) {
      turnFrom(event.clientX);
      say();
      const start = torn.get();
      finish({ samples: Array.from({ length: SLOWLY + 1 }, (_, i) => start + (1 - start) * (i / SLOWLY) ** 1.3) }, -60 * side, 120);
    },
    onEnd() {
      if (!isLoose && isWhole()) back();
    },
  });

  const tear = (how: { isConfirmed?: boolean } = {}): void => {
    if (!isWhole() || (options.isDisabled && !how.isConfirmed) || isLoose) return;
    if (Math.abs(torn.get()) < 0.02) {
      side = -1;
      part.style.transformOrigin = "100% 0";
    }
    say();
    isConfirmed = how.isConfirmed === true;
    finish({ stiffness: 120, damping: 22 }, 60, 120);
  };

  const self: TicketStubController = {
    get state() {
      return state;
    },
    press(event) {
      drag.press(event);
      rest.press(event);
    },
    cancel() {
      drag.cancel();
      rest.cancel();
    },
    tear,
    reset() {
      if (state === "whole" && !isLoose) return;
      turn++;
      // First back into the page: a finger that lets go of a loose part would use the ticket.
      settle();
      self.cancel();
      stopAll();
      kick.set(0);
      mend();
      enter("whole");
      say();
      const samples = springSamples(0, 1, { stiffness: 240, damping: 22, precision: 0.01 });
      play(
        root,
        samples.map((share) => ({ transform: `translateY(${60 * (1 - share)}px)`, opacity: Math.min(1, share * 1.6) })),
        { duration: samplesDuration(samples) },
      );
    },
    destroy() {
      turn++;
      settle();
      drag.destroy();
      rest.destroy();
      stopAll();
      torn.stop();
      kick.stop();
      for (const element of [main, part]) element.style.transform = element.style.transformOrigin = "";
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
