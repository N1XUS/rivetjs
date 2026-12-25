// A dial that turns like a knob. Reads its parts by attribute, so any markup works:
//   [data-radial-dial]
//     [data-dial-wheel]                        what the finger turns, a square; what can be grabbed needs `touch-action: none`
//       [data-dial-mark data-at]…              the scale; gets --near and --lit, 0 to 1
//       [data-dial-knob]                       turned by `transform`
//       [data-dial-number]                     optional: [data-dial-place]… and [data-dial-small]
//       [data-dial-middle]…                    optional: here the finger is the page's, it only stops a dial that still turns
//     input[type=range]                        the slider for keys, assistive technology and forms
import { clamp, claimTouch, reducesMotion, resist, springSamples, springValue, tick, watchInput, type Gesture } from "../gestures/index.tsx";
import { placedDigits, type PlacedDigits } from "./digits.ts";
import { dialAngle, dialIndex, dialSteps, dialValue, markLit, markNear, SWEEP, type DialRange } from "./scale.ts";

export interface RadialDialOptions extends DialRange {
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** The number, and what a screen reader hears unless `valueText` is given. */
  formatValue: (value: number) => string;
  valueText?: (value: number) => string;
  /** With every step the pointer passes. */
  onChange?: (value: number) => void;
  /** The dial has stopped. */
  onChangeEnd?: (value: number) => void;
}

export interface RadialDialController extends Gesture {
  readonly value: number;
  /** Someone else changed the value: the dial turns there. Ignored while a finger or a flick turns it. */
  show(value: number): void;
  /** `input` of the range input: a key, or a screen reader. */
  input(event: Event): void;
  /** `min`, `max`, `step`, the marks or a format changed. */
  refresh(): void;
  /** One wave around the marks: time is up, it is done. */
  wave(): void;
}

/** Near the middle a small move would be a wild turn, so a finger never counts as closer than this share of the radius. */
const NEAREST = 0.44;
/** How far the pointer goes past an end, in degrees. */
const PAST = 25;
/** After a flick only friction slows the dial, until this many degrees per second. Then it goes to a step. */
const SLOW = 45;
const FRICTION = 2.6;
const FASTEST = 1300;
/** A tap further out than this share of the radius means the scale. */
const SCALE_FROM = 0.62;
/** Milliseconds from mark to mark for the wave. */
const WAVE = 9;

const controllers = new WeakMap<HTMLElement, RadialDialController>();

/** The whole way after a flick, 60 values a second: friction, then a spring to the nearest step. */
export function dialFlight(from: number, speed: number, range: DialRange): { index: number; samples: number[] } {
  let value = from;
  let velocity = speed;
  const samples = [from];
  while (Math.abs(velocity) >= SLOW && value >= 0 && value <= SWEEP) {
    velocity *= Math.exp(-FRICTION / 60);
    value += velocity / 60;
    samples.push(value);
  }
  const isPast = value < 0 || value > SWEEP;
  const index = clamp(Math.round((value + velocity * 0.07) / dialAngle(1, range)), 0, dialSteps(range));
  const rest = springSamples(value, dialAngle(index, range), { velocity, stiffness: 260, damping: isPast ? 22 : 27, precision: 0.1 });
  return { index, samples: samples.concat(rest.slice(1)) };
}

export function attachRadialDial(root: HTMLElement, options: RadialDialOptions): RadialDialController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const view = root.ownerDocument.defaultView!;
  const wheel = root.querySelector<HTMLElement>("[data-dial-wheel]")!;
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;
  watchInput(root.ownerDocument);

  let knob: HTMLElement;
  let number: HTMLElement | null;
  let digits: PlacedDigits | undefined;
  let marks: { node: HTMLElement; angle: number; warm: number; near: string; lit: string }[] = [];
  let gap = 5;
  let index = dialIndex(input.valueAsNumber, options);
  /** The mark the pointer was at in the last frame. */
  let passed = 0;
  /** What turns the dial. `show`: a value from outside, nothing to report. */
  let mover: "finger" | "glide" | "keys" | "show" | undefined;
  let frame = 0;
  let last = 0;
  /** When the wave began, and how many marks it has reached. */
  let waveFrom = 0;
  let waved = 0;

  const drawn = (value: number): number => (value < 0 ? resist(value, PAST) : value > SWEEP ? SWEEP + resist(value - SWEEP, PAST) : value);
  const steps = (): number => dialSteps(options);

  const read = (): void => {
    knob = root.querySelector<HTMLElement>("[data-dial-knob]")!;
    number = root.querySelector<HTMLElement>("[data-dial-number]");
    digits = number ? placedDigits(number, { min: options.min, max: options.max, step: options.step }) : undefined;
    marks = [...root.querySelectorAll<HTMLElement>("[data-dial-mark]")].map((node) => ({
      node,
      angle: dialAngle(Number(node.dataset.at), options),
      warm: 0,
      near: "",
      lit: "",
    }));
    gap = marks.length > 1 ? marks[1]!.angle - marks[0]!.angle : SWEEP;
  };

  const place = springValue(dialAngle(index, options), {
    precision: 0.1,
    pose: (value) => [[knob, { transform: `rotate(${(drawn(value) - SWEEP / 2).toFixed(3)}deg)` }]],
    follow(value) {
      const mark = clamp(Math.round(value / gap), 0, marks.length - 1);
      if (mark !== passed) {
        // The marks it went by are still large for a moment.
        if (!reducesMotion()) for (let i = Math.min(mark, passed); i <= Math.max(mark, passed); i++) if (marks[i]) marks[i]!.warm = 1;
        passed = mark;
      }
      if (mover === "finger" || mover === "glide") turnTo(clamp(Math.round(value / dialAngle(1, options)), 0, steps()));
      if (place.isMoving) paint();
      else ask();
    },
  });

  const paint = (now = performance.now()): boolean => {
    const passedTime = Math.min(0.034, (now - last) / 1000);
    last = now;
    const pointer = drawn(place.get());
    let isWarm = waveFrom > 0;
    marks.forEach((mark, i) => {
      if (waveFrom && i >= waved && now - waveFrom >= i * WAVE) {
        mark.warm = 1;
        waved = i + 1;
      }
      mark.warm = mark.warm > 0.02 ? mark.warm * Math.exp(-6 * passedTime) : 0;
      if (mark.warm) isWarm = true;
      const near = Math.max(markNear(mark.angle, pointer), mark.warm * 0.7).toFixed(2);
      const lit = markLit(mark.angle, pointer, gap).toFixed(2);
      if (near !== mark.near) mark.node.style.setProperty("--near", (mark.near = near));
      if (lit !== mark.lit) mark.node.style.setProperty("--lit", (mark.lit = lit));
    });
    if (waved >= marks.length) waveFrom = 0;
    return isWarm;
  };
  /** One drawing a frame, however many moves the finger made in it. Goes on while marks shrink back. */
  const ask = (): void => {
    if (frame) return;
    if (performance.now() - last > 100) last = performance.now();
    frame = view.requestAnimationFrame((now) => {
      frame = 0;
      if (paint(now) && !place.isMoving) ask();
    });
  };

  const write = (isUp: boolean): void => {
    const value = dialValue(index, options);
    input.value = String(value);
    input.setAttribute("aria-valuetext", (options.valueText ?? options.formatValue)(value));
    digits?.show(options.formatValue(value), isUp, mover === "keys" || mover === "show");
  };
  const turnTo = (next: number): void => {
    if (next === index) return;
    const isUp = next > index;
    index = next;
    write(isUp);
    if (mover === "show") return;
    if (!options.isSilent && mover !== "keys") tick(4);
    options.onChange?.(dialValue(index, options));
  };
  const begin = (next: typeof mover): void => {
    mover = next;
    root.setAttribute("data-active", "");
  };
  const rest = (): void => {
    const ended = mover;
    mover = undefined;
    root.removeAttribute("data-active");
    if (ended && ended !== "show") options.onChangeEnd?.(dialValue(index, options));
  };
  const goTo = (next: number, stiffness: number, damping: number): void => place.to(dialAngle(next, options), { stiffness, damping, onRest: rest });

  /* The finger ---------------------------------------------------------------------------------- */
  let press: { id: number; middle: [number, number]; radius: number; x: number; y: number; way: number; time: number; isCaught: boolean } | undefined;
  let start = 0;
  let trail: [value: number, time: number][] = [];
  let seen: PointerEvent | undefined;

  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  };
  const down = (event: PointerEvent): void => {
    if (event === seen) return;
    seen = event;
    if (event.button !== 0 || !event.isPrimary || options.isDisabled || !wheel.contains(event.target as Node)) return;
    // The end of an earlier press never came.
    if (press) cancel();
    if ((event.target as Element).closest?.("[data-dial-middle]")) {
      if (place.isMoving && mover === "glide") goTo(index, 140, 24);
      return;
    }
    const box = wheel.getBoundingClientRect();
    const middle: [number, number] = [box.left + box.width / 2, box.top + box.height / 2];
    const isCaught = place.isMoving && mover === "glide";
    press = {
      id: event.pointerId,
      middle,
      radius: box.width / 2,
      x: event.clientX - middle[0],
      y: event.clientY - middle[1],
      way: 0,
      time: event.timeStamp,
      isCaught,
    };
    // Written, not only stopped: the number has to say what the needle stands on.
    if (place.isMoving) place.set(place.get());
    start = index;
    trail = [[place.get(), event.timeStamp]];
    begin("finger");
    root.setAttribute("data-held", "");
    listen(true);
    try {
      wheel.setPointerCapture(event.pointerId);
    } catch {
      // The pointer is gone already: a replayed first press.
    }
  };
  function move(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    if (event.pointerType === "mouse" && event.buttons === 0) return cancel();
    let value = place.get();
    const all = event.getCoalescedEvents?.() ?? [];
    for (const point of all.length ? all : [event]) {
      const x = point.clientX - press.middle[0];
      const y = point.clientY - press.middle[1];
      const near = Math.min(1, Math.hypot((press.x + x) / 2, (press.y + y) / 2) / (NEAREST * press.radius));
      value += Math.atan2(press.x * y - press.y * x, press.x * x + press.y * y) * near * near * (180 / Math.PI);
      press.way += Math.hypot(x - press.x, y - press.y);
      press.x = x;
      press.y = y;
    }
    value = clamp(value, -70, SWEEP + 70);
    trail.push([value, event.timeStamp]);
    if (trail.length > 12) trail.shift();
    place.set(value);
  }
  const letGo = (): typeof press => {
    const ended = press;
    press = undefined;
    listen(false);
    root.removeAttribute("data-held");
    return ended;
  };
  function up(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    if (event.type === "pointercancel") return cancel();
    const ended = letGo()!;
    mover = "glide";
    if (event.pointerType === "mouse") input.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    if (ended.way < 6 && event.timeStamp - ended.time < 300) {
      const isScale = Math.hypot(ended.x, ended.y) > ended.radius * SCALE_FROM;
      const pointed = isScale && !ended.isCaught ? (Math.atan2(ended.x, -ended.y) * 180) / Math.PI + SWEEP / 2 : place.get();
      return goTo(clamp(Math.round(pointed / dialAngle(1, options)), 0, steps()), 140, 24);
    }
    const now = trail[trail.length - 1]!;
    const before = trail.find(([, time]) => now[1] - time < 80) ?? now;
    const isResting = event.timeStamp - now[1] > 60 || now[1] <= before[1];
    const speed = isResting ? 0 : clamp(((now[0] - before[0]) / (now[1] - before[1])) * 1000, -FASTEST, FASTEST);
    const { index: next, samples } = dialFlight(place.get(), speed, options);
    place.to(dialAngle(next, options), { samples, onRest: rest });
  }
  function cancel(): void {
    if (!press) return;
    letGo();
    mover = "glide";
    goTo(start, 260, 27);
  }
  const release = claimTouch(wheel, () => press !== undefined);
  wheel.addEventListener("pointerdown", down);

  const reset = (event: Event): void => {
    // The browser gives the input its first value after this event.
    if (event.target === input.form) setTimeout(() => self.input());
  };
  root.ownerDocument.addEventListener("reset", reset);

  const self: RadialDialController & { input(event?: Event): void } = {
    get value() {
      return dialValue(index, options);
    },
    press: down,
    cancel,
    show(value) {
      const next = dialIndex(value, options);
      if ((mover && mover !== "show") || (next === index && !mover)) return;
      begin("show");
      turnTo(next);
      goTo(next, 300, 26);
    },
    input() {
      const next = dialIndex(input.valueAsNumber, options);
      if (next === index && !mover) return;
      if (press) letGo();
      begin("keys");
      turnTo(next);
      goTo(next, 380, 34);
    },
    refresh() {
      if (press) letGo();
      const isUp = dialIndex(input.valueAsNumber, options) > index;
      index = dialIndex(input.valueAsNumber, options);
      const at = place.get();
      // Knob and marks may be new elements.
      place.stop();
      read();
      passed = clamp(Math.round(at / gap), 0, marks.length - 1);
      begin("show");
      write(isUp);
      place.set(at);
      goTo(index, 90, 17);
    },
    wave() {
      if (reducesMotion()) return;
      last = waveFrom = performance.now();
      waved = 0;
      number?.parentElement?.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 520, easing: "ease-out" });
      ask();
    },
    destroy() {
      if (press) letGo();
      place.stop();
      mover = undefined;
      root.removeAttribute("data-active");
      view.cancelAnimationFrame(frame);
      release();
      wheel.removeEventListener("pointerdown", down);
      root.ownerDocument.removeEventListener("reset", reset);
      controllers.delete(root);
    },
  };
  read();
  passed = clamp(Math.round(place.get() / gap), 0, marks.length - 1);
  controllers.set(root, self);
  return self;
}
