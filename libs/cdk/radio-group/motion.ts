// The dot of a radio group goes to the new choice: it leaves its circle towards the other one and comes into that from the side of the old one,
// whatever the layout: a column, a row, several rows, right to left. With `ring`, the frame around the chosen card glides over with it.
// Parts, in the label of each radio: `data-radio-dot` (its parent is the circle and cuts it off), `data-radio-card` on the label itself.
// While they move they say so, for the stylesheet: `out` / `in` / `still`. So that a look of the app's own travels too, the dot has variables,
// all read from the circle that is left: `--radio-dot-fill` = its background, `--radio-dot-color` = the dot in it, `--radio-dot-edge` = from the
// edge of the element to the dot, `--radio-dot-rim` = from the edge of the element to the circle. `--radio-dot-ground` (only `in`) = background
// the other circle had while it was empty. Nothing is left on them at rest.
import { reducesMotion } from "../gestures/utils.ts";

export interface MoveRadioOptions {
  /** Class of the frame that glides from card to card. It is made for the way and gone after it. */
  ring?: string;
}

const DOT = 200;
/** The new one follows the old one. */
const AFTER = 50;
const RING = 260;
const EASE = "cubic-bezier(0.2, 0, 0, 1)";
const styleOf = (element: HTMLElement): CSSStyleDeclaration => element.ownerDocument.defaultView!.getComputedStyle(element);
const LOOK = ["--radio-dot-fill", "--radio-dot-color", "--radio-dot-edge", "--radio-dot-rim"] as const;
const GROUND = "--radio-dot-ground";
const running = new WeakMap<Element, Animation>();

/** Back to what the stylesheet makes of it by itself, without a transition from what it looked like on the way. */
function rest(element: HTMLElement, name: "radioDot" | "radioCard"): void {
  element.dataset[name] = "still";
  for (const name of [...LOOK, GROUND]) element.style.removeProperty(name);
  if (!element.getAttribute("style")) element.removeAttribute("style");
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (element.dataset[name] === "still") element.dataset[name] = "";
    }),
  );
}

/** Starts where the element is now. */
function run(element: HTMLElement, from: Keyframe, to: Keyframe, options: KeyframeAnimationOptions, done: () => void): void {
  const before = running.get(element);
  let start = from;
  if (before) {
    const style = styleOf(element);
    start = Object.fromEntries(Object.keys(to).map((key) => [key, style[key as "translate"]]));
    before.cancel();
  }
  const animation = element.animate([start, to], { easing: EASE, fill: "both", ...options });
  running.set(element, animation);
  animation.onfinish = () => {
    running.delete(element);
    done();
    animation.cancel();
  };
}

const centre = (element: HTMLElement): [number, number] => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};

/** What the chosen circle looks like, in the order of `LOOK`. The dot is the element, or its `::before` that a scale makes small. */
function lookOf(dot: HTMLElement): string[] {
  // Halfway through a change the circle is still empty: the dot knows.
  if (dot.style.getPropertyValue(LOOK[0])) return LOOK.map((name) => dot.style.getPropertyValue(name));
  const before = dot.ownerDocument.defaultView!.getComputedStyle(dot, "::before");
  const mark = before.content === "none" ? styleOf(dot) : before;
  const circle = dot.parentElement!;
  const edge = (dot.offsetWidth * (1 - (parseFloat(mark.scale) || 1))) / 2;
  return [styleOf(circle).backgroundColor, mark.backgroundColor, `${edge}px`, `${(circle.offsetWidth - dot.offsetWidth) / 2}px`];
}

function moveDot(from: HTMLElement, to: HTMLElement): void {
  const [x0, y0] = centre(from.parentElement!);
  const [x1, y1] = centre(to.parentElement!);
  const way = Math.hypot(x1 - x0, y1 - y0);
  if (!way) return;
  const look = lookOf(from);
  const ground = styleOf(to.parentElement!).backgroundColor;
  const go = (dot: HTMLElement, isIn: boolean): void => {
    const far = (dot.parentElement!.offsetWidth * 1.1) / way;
    const x = (x1 - x0) * far;
    const y = (y1 - y0) * far;
    const home = { translate: "0px 0px" };
    dot.dataset.radioDot = isIn ? "in" : "out";
    LOOK.forEach((name, i) => dot.style.setProperty(name, look[i]!));
    if (isIn) dot.style.setProperty(GROUND, ground);
    else dot.style.removeProperty(GROUND);
    run(dot, isIn ? { translate: `${-x}px ${-y}px` } : home, isIn ? home : { translate: `${x}px ${y}px` }, { duration: DOT, delay: isIn ? AFTER : 0 }, () =>
      rest(dot, "radioDot"),
    );
  };
  go(from, false);
  go(to, true);
}

/** Its place in the group before any scale of a press. */
function placeIn(group: HTMLElement, card: HTMLElement): Keyframe {
  let left = 0;
  let top = 0;
  for (let element: HTMLElement | null = card; element && element !== group; element = element.offsetParent as HTMLElement | null) {
    left += element.offsetLeft;
    top += element.offsetTop;
  }
  return { translate: `${left}px ${top}px`, width: `${card.offsetWidth}px`, height: `${card.offsetHeight}px` };
}

function moveRing(group: HTMLElement, from: HTMLElement, to: HTMLElement, className: string): void {
  let ring = group.querySelector<HTMLElement>(":scope > [data-radio-ring]");
  if (!ring) {
    ring = document.createElement("span");
    ring.className = className;
    ring.dataset.radioRing = "";
    ring.ariaHidden = "true";
    group.append(ring);
  }
  const line = ring;
  line.style.borderRadius = styleOf(to).borderRadius;
  for (const card of group.querySelectorAll<HTMLElement>('[data-radio-card="in"]')) card.dataset.radioCard = "out";
  from.dataset.radioCard = "out";
  to.dataset.radioCard = "in";
  run(line, placeIn(group, from), placeIn(group, to), { duration: RING }, () => {
    for (const card of group.querySelectorAll<HTMLElement>('[data-radio-card="in"], [data-radio-card="out"]')) rest(card, "radioCard");
    line.remove();
  });
}

/** Call it before the page shows the new choice, for example in `onChange`. `group`: the element with the radios in it. */
export function moveRadio(group: HTMLElement, value: string, { ring }: MoveRadioOptions = {}): void {
  if (reducesMotion()) return;
  let from: HTMLElement | undefined;
  let to: HTMLElement | undefined;
  for (const input of group.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
    if (input.closest('[role="radiogroup"]') !== group) continue;
    const label = input.closest("label") ?? undefined;
    if (input.value === value) to = label;
    else if (label?.hasAttribute("data-selected")) from = label;
  }
  if (!from || !to) return;
  const dots = [from, to].map((label) => label.querySelector<HTMLElement>("[data-radio-dot]"));
  if (dots[0] && dots[1]) moveDot(dots[0], dots[1]);
  if (ring && from.dataset.radioCard !== undefined) moveRing(group, from, to, ring);
}
