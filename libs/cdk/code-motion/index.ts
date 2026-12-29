// `@rivetjs/cdk/code-motion`: a code that is typed into boxes. A digit comes from above, the frame of the box that is typed into glides to the
// next one, a wrong code nudges the row, a right one turns the boxes into one result.
//
// - Whoever renders the boxes puts digits in and takes them out as always, and marks the state with `data-active` on a box, `data-invalid` and
//   `data-confirmed` on the row or on the field in it. The change is seen before the browser draws it, and only then the motion begins.
// - The gliding frame is a copy of the box itself without its fill, so it is the frame the app gave it. It is there only on its way.
// - Several digits at once run through: 35 ms apart when they come (a paste), 30 ms apart, last first, when they go.
// - The digits of the result come from their boxes and draw together, and go back when the code is a field again. Where they stand at rest is
//   for the styles; only the font of the digits and the corners of the boxes are handed over, in case the app gave the boxes their own.
// - What is there in the first picture stands still. Nothing is written, measured or running at rest.
import { nudgeField } from "../field-message/index.ts";
import { samplesDuration, springSamples, springValue, type SpringValue } from "../gestures/spring.ts";
import { clamp } from "../gestures/utils.ts";
import { animateAfter } from "../gestures/wait.ts";
import { changesAtOnce } from "../text-transition/stage.ts";

/** CSS selectors of the parts, looked for inside the row. */
export interface CodeMotionParts {
  /** A box. */
  slot: string;
  /** What stands in a box, one element while there is a digit. */
  value: string;
  /** The result of a confirmed code. */
  result: string;
  /** One digit of the result. */
  char: string;
  /** What is under the digits of the result: one box in place of all of them. */
  plate: string;
  /** The tick: the lines of an `svg` in it are drawn, anything else fades in. */
  mark: string;
}

/** Springs without overshoot: `w` is how fast. */
const spring = (w: number): { stiffness: number; damping: number } => ({ stiffness: w * w, damping: 2 * w });
const COME = springSamples(0, 1, { ...spring(26), precision: 0.01 });
const GO = springSamples(0, 1, { ...spring(32), precision: 0.01 });
const APART = springSamples(0, 1, { ...spring(20), precision: 0.01 });
const PLATE = springSamples(0, 1, { ...spring(30), precision: 0.01 });
const DRAW = springSamples(0, 1, { ...spring(17), precision: 0.01 });
const WIPE = springSamples(0, 1, { ...spring(34), precision: 0.01 });
const STEP = spring(24);
const RUN = spring(14);

const ABOVE = -14;
const DOWN = 10;
const UP = -12;
const COME_APART = 35;
const GO_APART = 30;
const PUSH = 620;

/** What a frame of a box is drawn with. */
const RING = ["border-color", "box-shadow", "outline"] as const;

/** What a letter is drawn with. The short `font` is empty when one of its parts cannot be said in it. */
const LETTER = ["font-family", "font-size", "font-weight", "font-style", "font-variant-numeric", "letter-spacing"] as const;

const poseOf = (y: number, there: number): Keyframe => ({
  transform: `translateY(${y.toFixed(2)}px) scale(${(0.7 + 0.3 * clamp(there, 0, 1)).toFixed(3)})`,
  opacity: clamp(there / 0.7, 0, 1),
});

const play = (element: Element, samples: readonly number[], pose: (share: number) => Keyframe, wait = 0): Animation =>
  animateAfter(element, wait, samples.map(pose), { duration: samplesDuration(samples) });

const zoomOf = (element: HTMLElement): number => element.getBoundingClientRect().width / element.offsetWidth || 1;

const tidy = (element: HTMLElement): void => {
  if (!element.getAttribute("style")) element.removeAttribute("style");
};

interface Frame {
  element: HTMLElement;
  x: SpringValue;
  /** The box it goes to, whose own frame is not seen meanwhile. */
  slot: HTMLElement;
}

export interface CodeMotionOptions {
  /** `false`: every change is there at once. @default true */
  isAnimated?: boolean;
}

export function attachCodeMotion(root: HTMLElement, parts: CodeMotionParts, { isAnimated = true }: CodeMotionOptions = {}): { destroy(): void } {
  const slotsOf = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(parts.slot)].filter((slot) => slot !== frame?.element);
  const valueOf = (slot: Element): HTMLElement | null => slot.querySelector<HTMLElement>(`${parts.value}:not([data-leaving])`);
  const activeOf = (slots: HTMLElement[]): HTMLElement | undefined => {
    const active = slots.filter((slot) => slot.hasAttribute("data-active"));
    return active.length === 1 ? active[0] : undefined;
  };

  const has = (name: string): boolean => root.hasAttribute(name) || !!root.querySelector("input")?.hasAttribute(name);

  let frame: Frame | undefined;
  /** What was seen a moment ago. */
  let digits: { text: string; copy: HTMLElement | undefined; coming?: Animation; wait?: number }[] = [];
  let active: HTMLElement | undefined;
  let isInvalid = false;
  let isConfirmed = false;
  /** The result as it was seen last, for its way out. */
  let shown: HTMLElement | undefined;
  let dressed: HTMLElement | undefined;

  const look = (slots: HTMLElement[]): void => {
    digits = slots.map((slot, i) => {
      const value = valueOf(slot);
      const text = value?.textContent ?? "";
      const last = digits[i];
      return last?.text === text ? last : { text, copy: value ? (value.cloneNode(true) as HTMLElement) : undefined, coming: last?.coming, wait: last?.wait };
    });
    active = activeOf(slots);
    isInvalid = has("data-invalid");
    isConfirmed = has("data-confirmed");
  };

  /* Digits ---------------------------------------------------------------------------------------- */

  const leave = (slot: HTMLElement, digit: (typeof digits)[number], way: number, wait: number): void => {
    for (const old of slot.querySelectorAll("[data-leaving]")) old.remove();
    const copy = digit.copy;
    if (!copy) return;
    copy.setAttribute("data-leaving", "");
    copy.setAttribute("aria-hidden", "true");
    for (const name of ["id", "data-slot"]) copy.removeAttribute(name);
    // Where it stood: in the middle of its box, whatever comes there now. As wide as the box: a moving layer starts on a whole pixel, a digit does not.
    Object.assign(copy.style, {
      position: "absolute",
      inset: "0",
      margin: "auto",
      width: "auto",
      height: "fit-content",
      textAlign: "center",
      animation: "none",
    });
    slot.append(copy);
    // One that has just come goes from where it is.
    const time = digit.coming?.playState === "running" ? Math.max(0, Number(digit.coming.currentTime ?? 0) - (digit.wait ?? 0)) : Infinity;
    const there = COME[Math.min(COME.length - 1, Math.round((time / 1000) * 60))]!;
    const y = ABOVE * (1 - there);
    const animation = play(copy, GO, (share) => poseOf(y + (way - y) * share, there * (1 - share)), wait);
    animation.onfinish = () => copy.remove();
  };

  const change = (slots: HTMLElement[]): boolean => {
    const now = slots.map((slot) => valueOf(slot)?.textContent ?? "");
    const come = now.flatMap((text, i) => (text && text !== digits[i]?.text ? [i] : []));
    const go = now.flatMap((text, i) => (digits[i]?.text && text !== digits[i]!.text ? [i] : []));
    go.forEach((i, k) => {
      const isMany = go.length > 1 && !come.length;
      leave(slots[i]!, digits[i]!, isMany ? UP : DOWN, isMany ? (go.length - 1 - k) * GO_APART : 0);
    });
    const coming = come.map((i, k) => [i, play(valueOf(slots[i]!)!, COME, (share) => poseOf(ABOVE * (1 - share), share), k * COME_APART)] as const);
    look(slots);
    coming.forEach(([i, animation], k) => Object.assign(digits[i]!, { coming: animation, wait: k * COME_APART }));
    return come.length > 1;
  };

  /* The frame ------------------------------------------------------------------------------------- */

  /** Styles that are ours come and go in one step, whatever transitions the box has. */
  const atOnce = (slot: HTMLElement, write: () => void): void => {
    slot.style.transition = "none";
    write();
    void getComputedStyle(slot).boxShadow;
    slot.style.transition = "";
    tidy(slot);
  };
  const showFrame = (slot: HTMLElement): void => atOnce(slot, () => RING.forEach((name) => slot.style.removeProperty(name)));
  const hideFrame = (slot: HTMLElement): void =>
    atOnce(slot, () => {
      const { value } = slot.getAttributeNode("data-active") ?? { value: "" };
      slot.removeAttribute("data-active");
      const style = getComputedStyle(slot);
      const plain = RING.map((name) => [name, style.getPropertyValue(name)] as const);
      slot.setAttribute("data-active", value);
      for (const [name, own] of plain) slot.style.setProperty(name, own);
    });

  const endFrame = (): void => {
    if (!frame) return;
    const { element, x, slot } = frame;
    frame = undefined;
    x.stop();
    element.remove();
    showFrame(slot);
  };

  const glide = (from: HTMLElement, to: HTMLElement, isFar: boolean): void => {
    const row = root.getBoundingClientRect();
    const zoom = zoomOf(root);
    const at = (slot: HTMLElement): DOMRect => slot.getBoundingClientRect();
    const place = at(to);
    const x = (place.left - row.left) / zoom - root.clientLeft;
    if (!frame) {
      const element = to.cloneNode(false) as HTMLElement;
      for (const name of ["id", "data-slot"]) element.removeAttribute(name);
      element.setAttribute("aria-hidden", "true");
      Object.assign(element.style, {
        position: "absolute",
        left: "0",
        margin: "0",
        boxSizing: "border-box",
        background: "none",
        pointerEvents: "none",
        transition: "none",
        zIndex: "10",
      });
      const start = (at(from).left - row.left) / zoom - root.clientLeft;
      frame = { element, slot: to, x: springValue(start, { pose: (value) => [[element, { transform: `translate3d(${value.toFixed(2)}px, 0, 0)` }]] }) };
      root.append(element);
      atOnce(from, () => {});
    } else showFrame(frame.slot);
    frame.slot = to;
    Object.assign(frame.element.style, {
      top: `${(place.top - row.top) / zoom - root.clientTop}px`,
      width: `${place.width / zoom}px`,
      height: `${place.height / zoom}px`,
    });
    hideFrame(to);
    frame.x.to(x, { ...(isFar ? RUN : STEP), onRest: endFrame });
  };

  /* The result ------------------------------------------------------------------------------------ */

  /** The digits keep the letter they were typed in and the plate the corners of the boxes, also when the app gave the boxes their own. */
  const dress = (slots: HTMLElement[]): void => {
    const result = root.querySelector<HTMLElement>(parts.result);
    const value = slots.map(valueOf).find(Boolean);
    if (!result || !value || result === dressed) return;
    dressed = result;
    const look = getComputedStyle(value);
    for (const name of LETTER) result.style.setProperty(name, look.getPropertyValue(name));
    const plate = result.querySelector<HTMLElement>(parts.plate);
    if (plate) plate.style.borderRadius = getComputedStyle(slots[0]!).borderRadius;
    shown = result.cloneNode(true) as HTMLElement;
  };

  /** Way from the middle of one element to the middle of another. */
  const way = (from: Element, to: Element): readonly [x: number, y: number] => {
    const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
    const zoom = zoomOf(root);
    return [(b.left + b.width / 2 - a.left - a.width / 2) / zoom, (b.top + b.height / 2 - a.top - a.height / 2) / zoom];
  };
  const faded = (share: number): Keyframe => ({ opacity: clamp(share, 0, 1) });
  const platePose = (share: number): Keyframe => ({ transform: `scaleY(${(0.9 + 0.1 * share).toFixed(3)})`, opacity: clamp(share / 0.6, 0, 1) });
  const LINES = ["path", "rect", "circle", "ellipse", "line", "polyline", "polygon"];
  const linesOf = (result: Element): SVGGeometryElement[] => [
    ...result.querySelectorAll<SVGGeometryElement>(LINES.map((name) => `${parts.mark} ${name}`).join()),
  ];
  /** From the end of the path: lucide's `Check` begins at its long arm. */
  const drawn = (path: SVGGeometryElement): ((share: number) => Keyframe) => {
    const length = path.getTotalLength();
    return (share) => ({
      strokeDasharray: `${length} ${length * 2}`,
      strokeDashoffset: `${-length * (1 - clamp(share, 0, 1))}px`,
      opacity: share < 0.02 ? 0 : 1,
    });
  };

  const confirm = (slots: HTMLElement[]): void => {
    const result = root.querySelector<HTMLElement>(parts.result);
    if (!result) return;
    for (const slot of slots) {
      play(slot, PLATE, (share) => ({ visibility: "visible", opacity: clamp(1 - share, 0, 1) }), 30);
      // Its digit is on the way in the result already.
      valueOf(slot)?.animate([{ visibility: "hidden" }, { visibility: "hidden" }], { duration: samplesDuration(PLATE) + 30 });
    }
    const plate = result.querySelector(parts.plate);
    if (plate) play(plate, PLATE, platePose);
    const { color } = getComputedStyle(result);
    result.querySelectorAll(parts.char).forEach((char, i) => {
      const value = slots[i] && valueOf(slots[i]);
      if (!value) return;
      const [x, y] = way(char, value);
      play(char, APART, (share) => ({ transform: `translate(${(x * (1 - share)).toFixed(2)}px, ${(y * (1 - share)).toFixed(2)}px)` }), 40);
      char.animate([{ color: getComputedStyle(value).color }, { color }], { duration: 160 });
    });
    const lines = linesOf(result);
    for (const line of lines) play(line, DRAW, drawn(line), 200);
    const mark = result.querySelector(parts.mark);
    if (mark && !lines.length) play(mark, PLATE, faded, 200);
  };

  /** The code is a field again: the result goes the way it came, over the boxes. */
  const reopen = (slots: HTMLElement[]): void => {
    for (const slot of slots) play(slot, PLATE, faded);
    const [first, last] = [slots[0], slots.at(-1)];
    if (!shown || !first || !last) return;
    const result = shown;
    shown = undefined;
    const zoom = zoomOf(root);
    const [row, a, b] = [root, first, last].map((element) => element.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    for (const name of ["id", "data-slot"]) result.removeAttribute(name);
    result.setAttribute("data-leaving", "");
    result.setAttribute("aria-hidden", "true");
    Object.assign(result.style, {
      position: "absolute",
      left: `${(a.left - row.left) / zoom - root.clientLeft}px`,
      top: `${(a.top - row.top) / zoom - root.clientTop}px`,
      width: `${(b.right - a.left) / zoom}px`,
      height: `${a.height / zoom}px`,
      pointerEvents: "none",
    });
    root.append(result);
    const plate = result.querySelector(parts.plate);
    const chars = [...result.querySelectorAll(parts.char)];
    const ways: Animation[] = plate ? [play(plate, PLATE, (share) => platePose(1 - share))] : [];
    chars.forEach((char, i) => {
      const value = slots[i] && valueOf(slots[i]);
      if (value && value.textContent === char.textContent) {
        const [x, y] = way(char, value);
        const back = play(char, APART, (share) => ({ transform: `translate(${(x * share).toFixed(2)}px, ${(y * share).toFixed(2)}px)` }));
        value.animate([{ visibility: "hidden" }, { visibility: "hidden" }], { duration: samplesDuration(APART) });
        ways.push(back);
      } else ways.push(play(char, GO, (share) => poseOf(UP * share, 1 - share), (chars.length - 1 - i) * GO_APART));
    });
    const lines = linesOf(result);
    for (const line of lines) {
      const pose = drawn(line);
      ways.push(play(line, WIPE, (share) => pose(1 - share)));
    }
    const mark = result.querySelector(parts.mark);
    if (mark && !lines.length) ways.push(play(mark, WIPE, (share) => faded(1 - share)));
    for (const animation of ways) {
      // Each part stays where it went until all of them are there.
      animation.effect?.updateTiming({ fill: "both" });
    }
    void Promise.allSettled(ways.map((animation) => animation.finished)).then(() => result.remove());
  };

  /* Changes --------------------------------------------------------------------------------------- */

  const observer = new MutationObserver(() => {
    const slots = slotsOf();
    if (has("data-confirmed")) dress(slots);
    if (!isAnimated || changesAtOnce(root)) {
      endFrame();
      look(slots);
      return;
    }
    const was = { active, isInvalid, isConfirmed };
    // A result takes its digits along, whatever happens to the boxes.
    if (isConfirmed && !has("data-confirmed")) for (const digit of digits) digit.copy = undefined;
    const isMany = change(slots);
    if (isInvalid && !was.isInvalid) nudgeField(root, PUSH);
    if (isConfirmed !== was.isConfirmed) {
      endFrame();
      if (isConfirmed) confirm(slots);
      else reopen(slots);
    } else if (!active) endFrame();
    else if (active !== was.active && was.active) glide(was.active, active, isMany);
    observer.takeRecords();
  });

  look(slotsOf());
  if (isConfirmed) dress(slotsOf());
  observer.observe(root, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-active", "data-invalid", "data-confirmed"],
  });
  return {
    destroy() {
      observer.disconnect();
      endFrame();
      for (const left of root.querySelectorAll("[data-leaving]")) left.remove();
    },
  };
}
