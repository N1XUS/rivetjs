// Things whose place changes because something else grew, shrank or left. They are where the layout wants them at once and slide
// there from where they were, on the compositor. A second change on the way carries on from the place and the speed they have.
import { springValue, type SpringOptions, type SpringValue } from "./spring.ts";

const offsets = new WeakMap<HTMLElement, SpringValue>();
/** Elements with a `transform` of their own (a button that is pressed) are moved by `translate`, which goes on top of it. */
const others = new WeakSet<HTMLElement>();

const offsetOf = (element: HTMLElement): SpringValue => {
  const hasOwn = getComputedStyle(element).transform !== "none";
  let offset = offsets.get(element);
  if (!offset || hasOwn !== others.has(element)) {
    if (hasOwn) others.add(element);
    else others.delete(element);
    offset = springValue(0, {
      pose: hasOwn ? (y) => [[element, { translate: y ? `0 ${y}px` : "none" }]] : (y) => [[element, { transform: y ? `translate3d(0, ${y}px, 0)` : "none" }]],
    });
    offsets.set(element, offset);
  }
  return offset;
};

const release = (element: HTMLElement): void => {
  if (others.has(element)) element.style.translate = "";
  else element.style.transform = "";
};

interface Slack {
  value: SpringValue;
  /** Its own margin. */
  base: number;
  /** What the style attribute said. */
  own: string;
}
const slacks = new WeakMap<HTMLElement, Slack>();

const slackOf = (list: HTMLElement): Slack => {
  let slack = slacks.get(list);
  if (!slack) {
    const made: Slack = { base: 0, own: "", value: springValue(0, { pose: (y) => [[list, { marginBottom: `${(made.base + y).toFixed(2)}px` }]] }) };
    slacks.set(list, (slack = made));
  }
  if (!slack.value.isMoving) {
    slack.own = list.style.marginBottom;
    slack.base = parseFloat(getComputedStyle(list).marginBottom) || 0;
  }
  return slack;
};

export interface GlideOptions extends Pick<SpringOptions, "stiffness" | "damping"> {
  /**
   * What the elements are in, when its height changes with them. What comes after it (a button, the edge of a card, the rest of the
   * page) follows too. This one is layout: its bottom margin makes up for the difference and runs out.
   */
  list?: HTMLElement | null;
}

/** Runs `change` and lets `elements` slide up or down to their new places. Reads the layout twice, once before and once after. */
export function glide(elements: Iterable<HTMLElement>, change: () => void, { list, ...spring }: GlideOptions = {}): void {
  const all = [...elements];
  const before = all.map((element) => element.getBoundingClientRect().top);
  const slack = list ? slackOf(list) : undefined;
  const height = list ? list.offsetHeight + slack!.value.get() : 0;
  const speed = slack?.value.velocity() ?? 0;
  const speeds = all.map((element) => offsets.get(element)?.velocity() ?? 0);
  endGlide(all);
  change();
  if (slack) {
    const rest = height - list!.offsetHeight;
    // First of all, so that a page in the middle of the screen has not moved when the others are measured.
    if (Math.abs(rest) >= 0.5) slack.value.set(rest);
    if (Math.abs(rest) >= 0.5 || slack.value.isMoving)
      slack.value.to(0, { stiffness: 320, damping: 32, ...spring, velocity: speed, onRest: () => (list!.style.marginBottom = slack.own) });
  }
  const after = all.map((element) => element.getBoundingClientRect().top);
  all.forEach((element, i) => {
    const way = before[i]! - after[i]!;
    if (Math.abs(way) < 0.5) return;
    const offset = offsetOf(element);
    offset.set(way);
    offset.to(0, { stiffness: 320, damping: 32, ...spring, velocity: speeds[i]!, onRest: () => release(element) });
  });
}

/** Everything that `glide` moves is at its place, at once. */
export function endGlide(elements: Iterable<HTMLElement>): void {
  for (const element of elements) {
    if (!offsets.get(element)?.isMoving) continue;
    offsets.get(element)!.set(0);
    release(element);
  }
}
