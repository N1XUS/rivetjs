// A button that has to be held. Reads its parts by attribute, so any markup works:
//   button[data-hold-button]
//     [data-hold-labels]                              what the button says
//     [data-hold-fill] > [data-hold-fill-content]     a filled layer that comes in from the side; its content stands still and gets
//                                                     a copy of the labels while there is a fill
//     [data-hold-ring=first] > *, [data-hold-ring=second] > *     or a ring of two half circles
// The fill is one linear animation the browser runs on its own, off the main thread; letting go turns it into a spring.
import { attachHold, clamp, directionOf, reducesMotion, springValue, tick, type Gesture } from "../gestures/index.tsx";

/** `hint`: pressed too shortly, say what to do. */
export type HoldButtonState = "idle" | "holding" | "hint" | "busy" | "done";

export interface HoldButtonOptions {
  /** How long to hold, in ms. @default 1100 */
  duration?: number;
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** Held long enough. The button stays filled while the promise is open; a rejected one lets it go back. */
  onHold?: () => unknown;
  onStateChange?: (state: HoldButtonState, error?: unknown) => void;
  /** How long `done` stays, in ms. `Infinity`: until `reset()`. @default 1600 */
  resetAfter?: number;
}

export interface HoldButtonController extends Gesture {
  readonly state: HoldButtonState;
  /** `keydown` and `keyup`: Space and Enter hold too. */
  key(event: KeyboardEvent): void;
  /** A click no finger made, such as one of a screen reader. */
  click(event: MouseEvent): void;
  reset(): void;
}

/** The finger may leave the button by this much. */
const MARGIN = 24;
const HINT = 2000;
/** Let go before this share of the time: it was a press, not a change of mind. */
const SHORT = 0.35;

const controllers = new WeakMap<HTMLElement, HoldButtonController>();

export function attachHoldButton(button: HTMLElement, options: HoldButtonOptions = {}): HoldButtonController {
  const existing = controllers.get(button);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => button.querySelector<HTMLElement>(`[data-hold-${name}]`);
  const fill = part("fill");
  const content = part("fill-content");
  const labels = part("labels");
  const rings = [...button.querySelectorAll<HTMLElement>("[data-hold-ring] > *")];

  let state: HoldButtonState = "idle";
  let sign: 1 | -1 = 1;
  let box: DOMRect | undefined;
  let key: string | undefined;
  /** The run to the end: when it was, or would have been, at 0. */
  let run: { start: number; duration: number; animations: Animation[] } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  type Styled = [HTMLElement, Record<string, string | number>];
  const pose = (value: number): Styled[] => {
    const share = clamp(value, 0, 1);
    const parts: Styled[] = [];
    // One pixel more: buttons are rarely a whole number of pixels wide, and the rest would shine through at the edge.
    const shift = (side: number): string => `translate3d(calc(${side * (1 - share) * 100}% + ${side * (1 - share)}px), 0, 0)`;
    if (fill) parts.push([fill, { transform: shift(-sign) }]);
    if (content) parts.push([content, { transform: shift(sign) }]);
    // Each half of the ring turns behind a still window: the first one in the first half of the time.
    rings.forEach((ring, i) => {
      const part = clamp(share * 2 - i, 0, 1);
      parts.push([ring, { transform: `rotate(${(part - 1) * 180}deg)` }], [ring.parentElement!, { opacity: part ? 1 : 0 }]);
    });
    return parts;
  };
  const squeeze = (value: number): Styled[] => [[button, { transform: value ? `scale(${1 - 0.03 * clamp(value, 0, 1)})` : "" }]];
  const fillValue = springValue(0, { pose, precision: 0.01 });
  /** How far the button is pressed in. It comes out again when the time is over, the fill stays. */
  const pressValue = springValue(0, { pose: squeeze, precision: 0.01 });

  const progress = (): number => (run ? clamp((performance.now() - run.start) / run.duration, 0, 1) : fillValue.get());
  /** Stops the run where it is and hands the value to the spring. */
  const settle = (): number => {
    const value = progress();
    clearTimeout(timer);
    const animations = run?.animations;
    const wasHeld = run !== undefined;
    run = undefined;
    fillValue.set(value);
    if (wasHeld) pressValue.set(value);
    animations?.forEach((animation) => animation.cancel());
    return value;
  };
  const setState = (next: HoldButtonState, error?: unknown): void => {
    if (next === state && error === undefined) return;
    state = next;
    if (next === "idle") button.removeAttribute("data-state");
    else button.setAttribute("data-state", next);
    options.onStateChange?.(next, error);
  };
  /** An answer that comes after a reset or the end belongs to nobody. */
  let turn = 0;
  const back = (): void => {
    button.setAttribute("data-active", "");
    pressValue.to(0, { velocity: 0, stiffness: 180, damping: 24 });
    fillValue.to(0, {
      velocity: 0,
      stiffness: 180,
      damping: 24,
      onRest: () => {
        button.removeAttribute("data-active");
        content?.replaceChildren();
      },
    });
  };
  const buzz = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };

  /** For the eye only. A copy made now and not a second set of labels in the page: names stay single, and it is up to date. */
  const copy = (): void => {
    if (!content || !labels) return;
    const twin = labels.cloneNode(true) as HTMLElement;
    for (const element of [twin, ...twin.querySelectorAll("[id]")]) element.removeAttribute("id");
    content.replaceChildren(twin);
  };
  const begin = (since: number): void => {
    if (state === "busy" || state === "done") return;
    const from = settle();
    sign = directionOf(button);
    const duration = Math.max(1, options.duration ?? 1100);
    const rested = clamp(performance.now() - since, 0, duration);
    const start = performance.now() - from * duration - rested;
    button.setAttribute("data-active", "");
    copy();
    setState("holding");
    const first = clamp((performance.now() - start) / duration, 0, 1);
    // Half way the ring changes over, so that moment needs a keyframe of its own.
    const stops = first < 0.5 ? [first, 0.5, 1] : [first, 1];
    // A half of the ring is there at once when its time begins, it does not fade in.
    const frames = stops.map((value) =>
      [...pose(value), ...squeeze(value)].map(([element, style]): Styled => [element, "opacity" in style ? { ...style, easing: "steps(1, start)" } : style]),
    );
    const left = (1 - first) * duration;
    run = { start, duration, animations: [] };
    // Not a decoration: with reduced motion it still shows how long to hold.
    if (typeof button.animate === "function")
      run.animations = frames[0]!.map(([element], i) =>
        element.animate(frames.map((parts, at) => ({ ...parts[i]![1], offset: first < 1 ? (stops[at]! - first) / (1 - first) : at })) as Keyframe[], {
          duration: left,
          fill: "forwards",
        }),
      );
    timer = setTimeout(finish, left);
  };
  const release = (isCancelled = false): void => {
    if (state !== "holding") return;
    const value = settle();
    back();
    if (isCancelled || value > SHORT) setState("idle");
    else hint();
  };
  const hint = (): void => {
    setState("hint");
    clearTimeout(timer);
    timer = setTimeout(() => state === "hint" && setState("idle"), HINT);
  };
  const reset = (): void => {
    if (state === "idle") return;
    settle();
    back();
    setState("idle");
  };
  const done = (): void => {
    setState("done");
    button.removeAttribute("data-active");
    const after = options.resetAfter ?? 1600;
    if (Number.isFinite(after)) timer = setTimeout(reset, after);
  };
  const finish = (): void => {
    // Disabled while it was held.
    if (options.isDisabled) return release(true);
    settle();
    fillValue.set(1);
    pressValue.to(0, { velocity: 0, damping: 24 });
    buzz(24);
    let answer: unknown;
    try {
      answer = options.onHold?.();
    } catch (error) {
      return fail(error);
    }
    if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return done();
    setState("busy");
    const mine = ++turn;
    (answer as PromiseLike<unknown>).then(
      () => mine === turn && state === "busy" && done(),
      (error: unknown) => mine === turn && state === "busy" && fail(error),
    );
  };
  const fail = (error: unknown): void => {
    back();
    setState("idle", error ?? new Error("The action failed"));
    if (reducesMotion()) return;
    button.animate?.(
      [0, -6, 4, -2, 0].map((shift) => ({ translate: `${shift}px` })),
      { duration: 320, easing: "ease-out" },
    );
  };

  const hold = attachHold(button, {
    // The gesture only tracks the finger; the time is counted here, because it goes on from where the fill is.
    delay: 0,
    slack: Infinity,
    canStart: () => !options.isDisabled && state !== "busy" && state !== "done",
    onPress(event) {
      box = button.getBoundingClientRect();
      begin(event.timeStamp || performance.now());
    },
    onHold() {},
    onMove(event) {
      if (!box) return;
      const isOut =
        event.clientX < box.left - MARGIN || event.clientX > box.right + MARGIN || event.clientY < box.top - MARGIN || event.clientY > box.bottom + MARGIN;
      if (isOut) release(true);
    },
    onEnd: (_, end) => release(end.isCancelled),
    onAbandon: () => release(),
  });

  const blur = (): void => {
    key = undefined;
    release(true);
  };
  button.addEventListener("blur", blur);

  const self: HoldButtonController = {
    get state() {
      return state;
    },
    press: hold.press,
    cancel: hold.cancel,
    key(event) {
      if (event.key !== " " && event.key !== "Enter") return;
      // A button would be clicked by them.
      event.preventDefault();
      if (event.type === "keyup") {
        if (key === event.key) release();
        key = undefined;
        return;
      }
      if (event.repeat || key || options.isDisabled) return;
      key = event.key;
      begin(performance.now());
    },
    click(event) {
      if (event.detail === 0 && state === "idle" && !options.isDisabled) hint();
    },
    reset,
    destroy() {
      turn++;
      hold.destroy();
      button.removeEventListener("blur", blur);
      settle();
      clearTimeout(timer);
      fillValue.set(0);
      pressValue.set(0);
      content?.replaceChildren();
      controllers.delete(button);
    },
  };
  controllers.set(button, self);
  return self;
}
