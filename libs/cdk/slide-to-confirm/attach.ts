// A slider that confirms at its end. Reads its parts by attribute, so any markup works:
//   [data-slide-to-confirm]
//     [data-slide-half=left] > *, [data-slide-half=right] > *    the bar: two halves of one pill
//     [data-slide-label] > [data-slide-text]                     "Slide to pay"
//     [data-slide-hint], [data-slide-glow]                       optional
//     [data-slide-fill], [data-slide-action]                     what the thumb leaves behind it, and its text
//     [data-slide-thumb]                                         role="slider"
//     [data-slide-result] > [data-slide-result-label]            the answer
// The bar closes to a circle and opens again without a change of width: each half is a still window with a full pill behind it,
// and the two pills slide towards the middle. So the browser moves layers, it never lays anything out.
import { attachDrag, clamp, directionOf, reducesMotion, springValue, tick, type Gesture } from "../gestures/index.tsx";

export type SlideToConfirmState = "idle" | "waiting" | "done";

export interface SlideToConfirmOptions {
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** Runs at the end of the way. The bar waits for the promise; a rejected one lets the thumb spring back. */
  onConfirm?: () => unknown;
  /** `error` comes with `idle` after a rejected promise. */
  onStateChange?: (state: SlideToConfirmState, error?: unknown) => void;
  /** Ready for the next time this many ms after `done`. Without it the bar stays done. */
  resetAfter?: number;
  /** `0` to `1`, with every movement of the thumb. Also written to `--slide-progress`. */
  onProgress?: (progress: number) => void;
  /** What a screen reader hears while the keys move the thumb. `isReady`: Enter confirms now. */
  valueText?: (percent: number, isReady: boolean) => string;
}

export interface SlideToConfirmController extends Gesture {
  readonly state: SlideToConfirmState;
  /** Arrow keys move the thumb, Home and End go to the ends, Enter or Space confirms at the end. */
  key(event: KeyboardEvent): void;
  /** The focus left: an unfinished move goes back. */
  blur(): void;
  /** As if the thumb had reached the end. */
  confirm(): void;
  /** Back to the start. */
  reset(): void;
}

/** The end counts from here on. */
const NEAR = 0.92;
/** How long the circle stays at least, so that a quick answer does not flash. */
const SHORTEST_WAIT = 450;
/** Letters fade over this many pixels before the thumb. */
const FADE = 46;
/** Joined scripts and right-to-left runs would fall apart as single letters. */
const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u1800-\u18af\ufb1d-\ufdff\ufe70-\ufeff]/;

const controllers = new WeakMap<HTMLElement, SlideToConfirmController>();

const splitText = (text: string): string[] => {
  if (JOINED.test(text)) return text.split(/(?<=\s)/);
  if (typeof Intl.Segmenter === "function") return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment);
  return [...text];
};

export function attachSlideToConfirm(root: HTMLElement, options: SlideToConfirmOptions = {}): SlideToConfirmController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-slide-${name}]`);
  const need = (name: string): HTMLElement => {
    const found = part(name);
    if (!found) throw new Error(`attachSlideToConfirm: there is no [data-slide-${name}]`);
    return found;
  };
  const thumb = need("thumb");
  const label = need("label");
  const text = need("text");
  const fill = need("fill");
  const action = need("action");
  const result = need("result");
  const resultLabel = need("result-label");
  const hint = part("hint");
  const glow = part("glow");
  const halves = [...root.querySelectorAll<HTMLElement>("[data-slide-half] > *")];

  let state: SlideToConfirmState = "idle";
  let isNear = false;
  let from = 0;
  /** Where the keys have sent the thumb; it may still be on its way. */
  let goal = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;

  let width = 0;
  let height = 0;
  let thumbWidth = 0;
  let actionWidth = 0;
  let sign: 1 | -1 = 1;
  let letters: { element: HTMLElement; middle: number }[] = [];
  let shownText: string | undefined;
  let layer: HTMLElement | undefined;

  /** The letters lie over the text and look the same; the text itself is only hidden, so it can still change. */
  const split = (): void => {
    const now = text.textContent ?? "";
    if (layer && now === shownText) return;
    shownText = now;
    layer?.remove();
    layer = root.ownerDocument.createElement("span");
    layer.setAttribute("aria-hidden", "true");
    layer.setAttribute("data-slide-letters", "");
    layer.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;white-space:pre";
    letters = splitText(now).map((letter) => {
      const element = root.ownerDocument.createElement("span");
      element.style.display = "inline-block";
      element.textContent = letter;
      layer!.append(element);
      return { element, middle: 0 };
    });
    label.append(layer);
    text.style.visibility = "hidden";
  };
  /** Read once, when a movement starts. */
  const measure = (): void => {
    split();
    sign = directionOf(root);
    width = root.offsetWidth;
    height = root.offsetHeight;
    thumbWidth = thumb.offsetWidth;
    actionWidth = action.offsetWidth;
    // From the edge of the bar, whatever stands between the two.
    let start = 0;
    for (let box: HTMLElement | null = label; box && box !== root; box = box.offsetParent as HTMLElement | null) start += box.offsetLeft;
    for (const letter of letters) {
      const middle = start + letter.element.offsetLeft + letter.element.offsetWidth / 2;
      letter.middle = sign === 1 ? middle : width - middle;
    }
  };
  const inset = (): number => (height - thumbWidth) / 2;
  const longest = (): number => Math.max(1, width - thumbWidth - 2 * inset());

  type Styled = [HTMLElement, Record<string, string | number>];
  const x = springValue(0, {
    pose(value) {
      const share = clamp(value / longest(), 0, 1);
      // The old text keeps to the middle of the way that is left, the new one to the middle of the way that is done.
      const half = value / 2;
      const room = clamp((value - actionWidth * 0.35) / (actionWidth * 0.75), 0, 1);
      const edge = value + inset() + thumbWidth + 2;
      const parts: Styled[] = [
        [thumb, { transform: `translate3d(${sign * value}px, 0, 0)` }],
        [fill, { transform: `translate3d(calc(${-sign * 100}% + ${sign * (thumbWidth + value)}px), 0, 0)` }],
        [action, { transform: `translate3d(${sign * (half - actionWidth / 2)}px, 0, 0) scale(${0.8 + 0.2 * room})`, opacity: room }],
      ];
      if (glow) parts.push([glow, { transform: `translate3d(${sign * value}px, 0, 0)`, opacity: clamp(value / 50, 0, 1) * 0.7 }]);
      if (hint) parts.push([hint, { opacity: clamp(1 - 2.4 * share, 0, 1) }]);
      for (const { element, middle } of letters) {
        const free = clamp((middle + half - edge) / FADE, 0, 1);
        parts.push([
          element,
          { transform: `translate3d(${sign * (half + (1 - free) * 8)}px, 0, 0) scale(${0.6 + 0.4 * free})`, opacity: free * (1 - 0.5 * share) },
        ]);
      }
      return parts;
    },
    follow: options.onProgress
      ? (value) => {
          const progress = clamp(value / longest(), 0, 1);
          root.style.setProperty("--slide-progress", progress.toFixed(3));
          options.onProgress?.(progress);
        }
      : undefined,
  });

  /** 0: the bar is as wide as it is. 1: it is a circle. In between it holds the answer. */
  let opened = 0;
  let resultShift = 0;
  const gather = springValue(0, {
    precision: 0.01,
    pose(value) {
      const way = ((width - height) / 2) * value;
      const share = opened < 1 ? clamp((1 - value) / (1 - opened), 0, 1.2) : 0;
      return [
        [halves[0]!, { transform: `translate3d(${way}px, 0, 0)` }],
        [halves[1]!, { transform: `translate3d(${-way}px, 0, 0)` }],
        // The mark stands in the middle of the circle and moves aside for the words.
        [result, { transform: `translate3d(${sign * resultShift * (1 - share)}px, 0, 0)` }],
        [resultLabel, { opacity: clamp((share - 0.3) / 0.5, 0, 1) }],
      ];
    },
  });
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(() => state !== "idle" && refit()) : undefined;
  const readResult = (): void => {
    const gap = parseFloat(getComputedStyle(result).columnGap) || 0;
    resultShift = (resultLabel.offsetWidth + gap) / 2;
    const wide = Math.min(width, result.offsetWidth + height * 0.75);
    opened = state === "done" ? 1 - (wide - height) / Math.max(1, width - height) : 1;
  };
  const refit = (): void => {
    if (root.offsetWidth === width) return;
    measure();
    readResult();
    gather.set(opened);
  };

  const buzz = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  const speak = (value: number): void => {
    const percent = Math.round(clamp(value / longest(), 0, 1) * 100);
    thumb.setAttribute("aria-valuenow", String(percent));
    const isReady = percent >= NEAR * 100;
    thumb.setAttribute("aria-valuetext", options.valueText?.(percent, isReady) ?? (isReady ? "Press Enter to confirm" : `${percent}%`));
  };
  const setNear = (isOn: boolean): void => {
    if (isOn === isNear) return;
    isNear = isOn;
    root.toggleAttribute("data-near", isOn);
    if (isOn) buzz(10);
  };
  const setState = (next: SlideToConfirmState, error?: unknown): void => {
    state = next;
    if (next === "idle") root.removeAttribute("data-state");
    else root.setAttribute("data-state", next);
    options.onStateChange?.(next, error);
  };
  const wake = (): void => {
    if (!root.hasAttribute("data-active")) measure();
    root.setAttribute("data-active", "");
    root.removeAttribute("data-failed");
  };
  /** At rest the page holds the plain text again. */
  const rest = (): void => {
    root.removeAttribute("data-active");
    layer?.remove();
    layer = undefined;
    text.style.visibility = "";
  };
  /** What the app shows for the new state is in the page a moment later. */
  const afterRender = (then: () => void): void => {
    const mine = run;
    setTimeout(() => mine === run && then(), 20);
  };
  const back = (velocity?: number): void => {
    goal = 0;
    setNear(false);
    speak(0);
    x.to(0, { velocity, stiffness: 240, damping: 22, onRest: rest });
  };

  const fail = (error: unknown): void => {
    root.setAttribute("data-failed", "");
    setState("idle", error);
    buzz(30);
    afterRender(() => {
      measure();
      gather.to(0, { stiffness: 260, damping: 30 });
      back();
      if (!reducesMotion())
        root.animate?.(
          [0, -8, 6, -3, 0].map((shift) => ({ transform: `translateX(${shift}px)` })),
          { duration: 400, easing: "cubic-bezier(0.2, 0, 0, 1)" },
        );
    });
  };
  const succeed = (): void => {
    setState("done");
    afterRender(() => {
      readResult();
      buzz(14);
      gather.to(opened, { stiffness: 230, damping: 21 });
    });
    if (options.resetAfter !== undefined) timer = setTimeout(reset, options.resetAfter);
  };
  const confirm = (): void => {
    if (state !== "idle" || options.isDisabled) return;
    wake();
    drag.cancel();
    setNear(true);
    goal = longest();
    x.set(goal);
    speak(goal);
    buzz(24);
    opened = 1;
    setState("waiting");
    readResult();
    gather.to(1, { stiffness: 260, damping: 30 });
    const mine = ++run;
    const since = performance.now();
    const settle = (then: () => void): void => {
      if (mine !== run) return;
      timer = setTimeout(() => mine === run && then(), Math.max(0, SHORTEST_WAIT - (performance.now() - since)));
    };
    // Called right here, not in a promise: a payment sheet needs the press that is still going on.
    try {
      Promise.resolve(options.onConfirm?.()).then(
        () => settle(succeed),
        (error: unknown) => settle(() => fail(error)),
      );
    } catch (error) {
      settle(() => fail(error));
    }
  };
  const reset = (): void => {
    run++;
    clearTimeout(timer);
    if (state === "idle") return;
    root.removeAttribute("data-failed");
    setNear(false);
    goal = 0;
    x.set(0);
    speak(0);
    setState("idle");
    gather.to(0, { stiffness: 260, damping: 30, onRest: rest });
  };

  const drag = attachDrag(thumb, {
    axis: "x",
    canStart: () => state === "idle" && !options.isDisabled,
    onStart() {
      from = x.get();
      x.stop();
      wake();
    },
    onMove(delta) {
      const value = clamp(from + sign * delta.x, 0, longest());
      x.set(value);
      setNear(value > longest() * NEAR);
    },
    onEnd({ vx, isCancelled }) {
      const speed = sign * vx;
      if (!isCancelled && !options.isDisabled && (isNear ? speed > -500 : x.get() + speed * 0.08 > longest())) confirm();
      else if (state === "idle") back(speed);
    },
    onTap() {
      if (options.isDisabled) return back();
      if (goal >= longest() * NEAR && isNear) return confirm();
      // Shows which way it goes.
      wake();
      x.to(0, { velocity: 420, stiffness: 240, damping: 18, onRest: rest });
    },
  });

  const self: SlideToConfirmController = {
    get state() {
      return state;
    },
    press(event) {
      if (thumb.contains(event.target as Node)) drag.press(event);
    },
    cancel: drag.cancel,
    key(event) {
      if (state !== "idle" || options.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const { key } = event;
      const side = directionOf(root);
      const step = key === "ArrowUp" ? 1 : key === "ArrowDown" ? -1 : key === "ArrowRight" ? side : key === "ArrowLeft" ? -side : 0;
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        if (isNear && !event.repeat) confirm();
        return;
      }
      if (!step && key !== "Home" && key !== "End") return;
      event.preventDefault();
      wake();
      goal = key === "Home" ? 0 : key === "End" ? longest() : clamp(goal + (step * longest()) / 5, 0, longest());
      speak(goal);
      setNear(goal > longest() * NEAR);
      x.to(goal, { stiffness: 600, damping: 50, onRest: goal ? undefined : rest });
    },
    blur() {
      if (state === "idle" && goal) back();
    },
    confirm,
    reset,
    destroy() {
      run++;
      clearTimeout(timer);
      drag.destroy();
      sizes?.disconnect();
      x.stop();
      gather.stop();
      layer?.remove();
      text.style.visibility = "";
      controllers.delete(root);
    },
  };
  sizes?.observe(root);
  controllers.set(root, self);
  return self;
}
