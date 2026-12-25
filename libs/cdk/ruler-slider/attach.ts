// A ruler that moves under a needle. Reads its parts by attribute, so any markup works:
//   [data-ruler-slider]
//     [data-ruler-value] > [data-ruler-number]     optional: the number, geared to the ruler, and a unit beside it
//     [data-ruler-scale]                           what the finger moves; clips
//       [data-ruler-tape data-base]                a point at the needle; everything on it is placed from mark `data-base`
//         [data-ruler-minor], [data-ruler-major]   strips of short and long marks
//         [data-ruler-label]…
//     input[type=range]                            the slider for keys, assistive technology and forms
// The tape holds only the part of the ruler that can be seen or passed before the next stop.
import { attachDrag, clamp, directionOf, resist, springValue, tick, type Gesture } from "../gestures/index.tsx";
import { writeText } from "../text-transition/stage.ts";
import { gearedDigits, type GearedDigits } from "./digits.ts";
import { rulerIndex, rulerSpan, rulerSteps, rulerValue, type RulerRange } from "./scale.ts";

export interface RulerSliderOptions extends RulerRange {
  /** Every how many marks one is long and has a label. @default 5 */
  labelEvery?: number;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** The number, and what a screen reader hears unless `valueText` is given. */
  formatValue: (value: number) => string;
  /** Beside the marks. @default formatValue */
  formatLabel?: (value: number) => string;
  valueText?: (value: number) => string;
  /** With every mark that passes the needle. */
  onChange?: (value: number) => void;
  /** The ruler has stopped. */
  onChangeEnd?: (value: number) => void;
}

export interface RulerSliderController extends Gesture {
  readonly value: number;
  /** Someone else changed the value: the ruler moves there. Ignored while a finger or a glide moves it. */
  show(value: number): void;
  /** `input` of the range input: a key, or a screen reader. */
  input(event: Event): void;
  /** `min`, `max`, `step` or a format changed. */
  refresh(): void;
}

/** Marks this far to each side are ready, in pixels: more than half of the widest ruler that makes sense. */
const REACH = 700;
/** How far a flick carries: the way of this many seconds at the speed it had. */
const CARRY = 0.32;

const controllers = new WeakMap<HTMLElement, RulerSliderController>();

export function attachRulerSlider(root: HTMLElement, options: RulerSliderOptions): RulerSliderController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-ruler-${name}]`);
  const scale = part("scale")!;
  const tape = part("tape")!;
  const strips = [part("minor")!, part("major")!] as const;
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;
  const number = part("number");
  const labels = [...tape.querySelectorAll<HTMLElement>("[data-ruler-label]")];
  const spare = labels[0];

  let base = Number(tape.dataset.base) || 0;
  let sign: 1 | -1 = directionOf(root);
  let gap = 20;
  /** The marks on the tape. */
  let ready: readonly [number, number] = [Number(strips[0].dataset.from) || 0, Number(strips[0].dataset.to) || 0];
  let index = rulerIndex(input.valueAsNumber, options);
  /** What moves the ruler. `show`: a value from outside, nothing to report. */
  let mover: "finger" | "glide" | "keys" | "show" | undefined;
  let start = 0;
  let isCaught = false;

  const digits: GearedDigits | undefined =
    number && (part("value") ?? number.parentElement)
      ? gearedDigits(number, part("value") ?? number.parentElement!, {
          steps: () => rulerSteps(options),
          textAt: (at) => options.formatValue(rulerValue(at, options)),
        })
      : undefined;

  /** Pixels from the first mark to the needle. */
  const place = springValue(index * gap, {
    pose: (value) => [[tape, { transform: `translate3d(${-sign * (value - base * gap)}px, 0, 0)` }]],
    follow(value) {
      if (mover) digits?.show(value / gap);
      // With a key, and from outside, the value is there first and the ruler follows.
      if (mover !== "finger" && mover !== "glide") return;
      const next = clamp(Math.round(value / gap), 0, rulerSteps(options));
      if (next === index) return;
      index = next;
      write();
      if (!options.isSilent) tick(4);
      options.onChange?.(rulerValue(index, options));
    },
  });

  const write = (): void => {
    const value = rulerValue(index, options);
    input.value = String(value);
    input.setAttribute("aria-valuetext", (options.valueText ?? options.formatValue)(value));
  };
  const measure = (): void => {
    sign = directionOf(root);
    const next = gapOf();
    if (next === gap) return;
    const at = place.get() / gap;
    gap = next;
    place.set(at * gap);
  };
  /** The distance of two marks: the strip is as wide as its marks and one line. */
  const gapOf = (): number => {
    const [from, to] = [Number(strips[0].dataset.from), Number(strips[0].dataset.to)];
    if (!(to > from)) return gap;
    const look = getComputedStyle(strips[0]);
    return (parseFloat(look.width) - (parseFloat(look.getPropertyValue("--ruler-line")) || 0)) / (to - from) || gap;
  };
  const lay = (strip: HTMLElement, from: number, to: number): void => {
    strip.dataset.from = String(from);
    strip.dataset.to = String(to);
    strip.style.setProperty("--from", String(from - base));
    strip.style.setProperty("--marks", String(to - from));
    strip.hidden = from < 0;
  };
  /** Puts the marks between two places (in pixels) on the tape. */
  const cover = (from: number, to: number, isForced = false): void => {
    const steps = rulerSteps(options);
    const first = clamp((from - REACH) / gap, 0, steps);
    const last = clamp((to + REACH) / gap, 0, steps);
    if (!isForced && first >= ready[0] && last <= ready[1]) return;
    // More than needed now, so a finger that goes on does not ask again with the next pixel.
    const span = rulerSpan(first - REACH / gap, last + REACH / gap, options.labelEvery ?? 5, options);
    const at = place.get();
    ready = [span.from, span.to];
    base = Math.round(at / gap);
    tape.dataset.base = String(base);
    lay(strips[0], span.from, span.to);
    lay(strips[1], span.majorFrom, span.majorTo);
    span.labels.forEach((mark, i) => {
      let label = labels[i];
      if (!label) {
        label = (spare?.cloneNode(false) as HTMLElement | undefined) ?? root.ownerDocument.createElement("span");
        label.setAttribute("data-ruler-label", "");
        tape.append(label);
        labels.push(label);
      }
      label.hidden = false;
      label.style.setProperty("--at", String(mark - base));
      label.textContent = (options.formatLabel ?? options.formatValue)(rulerValue(mark, options));
    });
    for (const label of labels.slice(span.labels.length)) label.hidden = true;
    place.set(at);
  };

  const begin = (next: typeof mover): void => {
    mover = next;
    measure();
    root.setAttribute("data-active", "");
  };
  const rest = (): void => {
    const last = mover;
    mover = undefined;
    root.removeAttribute("data-active");
    digits?.close();
    if (last && last !== "show") options.onChangeEnd?.(rulerValue(index, options));
  };
  const goTo = (mark: number, spring: { velocity?: number; stiffness?: number; damping?: number } = {}): void => {
    const target = mark * gap;
    // From far away only the last bit of the way is shown.
    const far = 2 * REACH;
    if (Math.abs(target - place.get()) > far && spring.velocity === undefined) place.set(target - Math.sign(target - place.get()) * far);
    // A spring at its end goes a little too far.
    cover(Math.min(place.get(), target), Math.max(place.get(), target));
    place.to(target, { ...spring, onRest: rest });
  };
  const nearest = (value: number): number => clamp(Math.round(value / gap), 0, rulerSteps(options));
  const release = (velocity: number): void => {
    mover = "glide";
    const end = rulerSteps(options);
    const mark = nearest(place.get() + velocity * CARRY);
    goTo(mark, mark === 0 || mark === end ? { velocity, stiffness: 120, damping: 20 } : { velocity, stiffness: 36, damping: 11.5 });
  };

  /** A finger on a gliding ruler stops it. If it then does nothing else, the ruler still has to come to a mark. */
  const settle = (): void => {
    if (isCaught && mover !== "finger") release(0);
    const view = root.ownerDocument.defaultView!;
    view.removeEventListener("pointerup", settle);
    view.removeEventListener("pointercancel", settle);
  };
  const drag = attachDrag(scale, {
    axis: "x",
    canStart(event) {
      // The handler of the page may sit further out.
      if (options.isDisabled || !scale.contains(event.target as Node)) return false;
      isCaught = place.isMoving;
      if (isCaught) {
        mover = "glide";
        // Written, not only stopped: the number has to say what lies under the needle.
        place.set(place.get());
        const view = root.ownerDocument.defaultView!;
        view.addEventListener("pointerup", settle);
        view.addEventListener("pointercancel", settle);
      }
      return true;
    },
    onStart() {
      begin("finger");
      start = place.get();
      cover(start, start);
    },
    onMove({ x }) {
      const value = start - sign * x;
      const end = rulerSteps(options) * gap;
      const held = value < 0 ? resist(value, 90) : value > end ? end + resist(value - end, 90) : value;
      cover(held, held);
      place.set(held);
    },
    onEnd({ vx, isCancelled }, event) {
      if (isCancelled) {
        mover = "glide";
        return goTo(nearest(start));
      }
      release(-sign * vx);
      if (event?.pointerType === "mouse") input.focus({ preventScroll: true });
    },
    onTap(event) {
      if (event.pointerType === "mouse") input.focus({ preventScroll: true });
      if (isCaught) return;
      const box = scale.getBoundingClientRect();
      begin("glide");
      goTo(nearest(place.get() + sign * (event.clientX - box.left - box.width / 2)));
    },
  });

  const reset = (event: Event): void => {
    // The browser gives the input its first value after this event.
    if (event.target === input.form) setTimeout(() => self.input());
  };
  root.ownerDocument.addEventListener("reset", reset);

  const self: RulerSliderController & { input(event?: Event): void } = {
    get value() {
      return rulerValue(index, options);
    },
    press: drag.press,
    cancel: drag.cancel,
    show(value) {
      const next = rulerIndex(value, options);
      if ((mover && mover !== "show") || (next === index && !mover)) return;
      begin("show");
      index = next;
      write();
      goTo(next);
    },
    input() {
      const next = rulerIndex(input.valueAsNumber, options);
      if (next === index && !mover) return;
      begin("keys");
      if (next !== index) {
        index = next;
        write();
        options.onChange?.(rulerValue(index, options));
      }
      goTo(next);
    },
    refresh() {
      const value = input.valueAsNumber;
      place.stop();
      mover = undefined;
      measure();
      index = rulerIndex(value, options);
      place.set(index * gap);
      cover(index * gap, index * gap, true);
      write();
      rest();
      if (number) writeText(number, options.formatValue(rulerValue(index, options)));
    },
    destroy() {
      drag.destroy();
      settle();
      place.stop();
      mover = undefined;
      rest();
      root.ownerDocument.removeEventListener("reset", reset);
      controllers.delete(root);
    },
  };
  measure();
  place.set(index * gap);
  controllers.set(root, self);
  return self;
}
