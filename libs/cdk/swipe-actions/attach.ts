// A row that slides aside and shows actions. Reads its parts by attribute, so any markup works:
//   [data-swipe-actions]
//     [data-swipe-side=start] > [data-swipe-action] > [data-swipe-action-label]
//     [data-swipe-side=end]   > …
//     [data-swipe-content]
// The actions of a side share the opened width. The one at the edge of the row (first of start, last of end) runs on a long
// swipe: past the mark it slides over the others and rides with the row. A long swipe clicks its button, so there is one way
// an action runs.
import {
  attachDrag,
  clamp,
  directionOf,
  moveFocus,
  ownPart,
  ownParts,
  reducesMotion,
  resist,
  springValue,
  swallowClick,
  tick,
  type Gesture,
  type SpringOptions,
} from "../gestures/index.tsx";

export type SwipeSide = "start" | "end";

export interface SwipeActionsOptions {
  isDisabled?: boolean;
  /** The edge action runs when the row is swiped far. @default true */
  allowsFullSwipe?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  onOpenChange?: (side: SwipeSide | null) => void;
  /**
   * How far the row is open: `0` closed, `1` the start side open, `-1` the end side open, more while it is pulled further. Also written
   * to `--swipe-progress` on the row.
   */
  onProgress?: (progress: number) => void;
}

export interface SwipeActionsController extends Gesture {
  /** The side that is open. */
  readonly side: SwipeSide | null;
  open(side: SwipeSide): void;
  close(): void;
  /**
   * Runs an action: `run`, then the row closes. With `isDismissing` the row leaves first, the rows below move up, then `run`
   * removes the row from the data. A row that is still there after that comes back.
   */
  act(action: HTMLElement, run: () => void, options?: { isDismissing?: boolean }): void;
  /** The keyboard reached an action: its side opens. */
  focus(event: FocusEvent): void;
  key(event: KeyboardEvent): void;
}

/** Width of an action, unless `--swipe-actions-size` says another one. Small phones get narrower ones, so there is way left for the long swipe. */
const SLOT = 68;
const SLOT_SHARE = 0.2;
/** A resting finger trembles: going back takes this much. */
const SLACK = 28;
const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";

interface Side {
  name: SwipeSide;
  /** Direction the row moves: 1 to the right, -1 to the left. */
  sign: 1 | -1;
  /** From the row outwards. */
  actions: HTMLElement[];
  labels: HTMLElement[];
}

const controllers = new WeakMap<HTMLElement, SwipeActionsController>();
/** One open row per page, as on a phone. */
let opened: SwipeActionsController | undefined;

/** The list item around the row, or the row itself. */
const itemOf = (row: HTMLElement): HTMLElement => {
  const parent = row.parentElement;
  return parent && parent.childElementCount === 1 && parent.matches("li, [role=listitem], [role=row]") ? parent : row;
};

/** What `item` takes up in its list, the space to its neighbour with it. */
const roomOf = (item: HTMLElement): number => {
  const rect = item.getBoundingClientRect();
  const [next, previous] = [item.nextElementSibling, item.previousElementSibling];
  if (next) return next.getBoundingClientRect().top - rect.top;
  return previous ? rect.bottom - previous.getBoundingClientRect().bottom : rect.height;
};

/**
 * Closes the gap `item` leaves, or opens it again: the items after it slide, and a list as high as its items gets shorter or longer with
 * them. Both only for the eye: the layout changes once, when the item goes, before `cancel`.
 */
function moveGap(item: HTMLElement, isOpening = false): { done: Promise<unknown>; cancel(): void } {
  const room = roomOf(item);
  const timing: KeyframeAnimationOptions = { duration: reducesMotion() ? 0 : 300, easing: FLUID, fill: "both" };
  const run = (element: Element, open: Keyframe, closed: Keyframe, more?: KeyframeAnimationOptions): Animation =>
    element.animate(isOpening ? [closed, open] : [open, closed], { ...timing, ...more });
  const animations = [run(item, { opacity: 1 }, { opacity: 0 })];
  for (let below = item.nextElementSibling; below; below = below.nextElementSibling)
    // On top of what is there: a virtual list places its rows by a transform.
    animations.push(run(below, { transform: "none" }, { transform: `translateY(${-room}px)` }, { composite: "add" }));
  const list = item.parentElement;
  // A list that scrolls, or whose rows have places of their own, is not as high as they are.
  if (list && getComputedStyle(item).position !== "absolute" && list.scrollHeight <= list.clientHeight) {
    const height = parseFloat(getComputedStyle(list).height);
    if (height >= room) animations.push(run(list, { height: `${height}px` }, { height: `${height - room}px` }));
  }
  const cancel = (): void => animations.forEach((animation) => animation.cancel());
  return { done: Promise.allSettled(animations.map((animation) => animation.finished)), cancel };
}

/** What was dismissed from a list: the app may bring it back, as an undo does. */
interface Dismissed {
  text: string | null;
  side: SwipeSide;
  /** The edge action covered the row. */
  isFull: boolean;
}
const dismissed = new WeakMap<Element, Dismissed[]>();
/** An undo that comes after this many others is no undo. */
const REMEMBERED = 20;

/** Resolves with whether `item` left the document. Before the next paint, so nothing jumps. */
const hasLeft = (item: HTMLElement): Promise<boolean> =>
  new Promise((resolve) => {
    if (!item.isConnected) return resolve(true);
    const observer = new MutationObserver(() => {
      if (!item.isConnected) finish(true);
    });
    const timer = setTimeout(() => finish(!item.isConnected), 400);
    const finish = (isGone: boolean): void => {
      observer.disconnect();
      clearTimeout(timer);
      resolve(isGone);
    };
    observer.observe(item.ownerDocument.body, { childList: true, subtree: true });
  });

/** The keyboard goes on from the row that took the place. */
const focusNear = (item: Element | null | undefined): void => {
  if (!item) return;
  const target =
    item.querySelector<HTMLElement>("[data-swipe-content] :is(a[href], button:not(:disabled), input, [tabindex])") ??
    item.querySelector<HTMLElement>("[data-swipe-content]");
  if (!target) return;
  if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) target.tabIndex = -1;
  moveFocus(target);
};

export function attachSwipeActions(row: HTMLElement, options: SwipeActionsOptions = {}): SwipeActionsController {
  const existing = controllers.get(row);
  if (existing) return existing;
  const content = ownPart(row, "[data-swipe-actions]", "[data-swipe-content]");
  if (!content) throw new Error("attachSwipeActions: the row has no [data-swipe-content]");

  let width = 0;
  /** Width of the box a label stands in, and of its action when the row is open. */
  let box = SLOT;
  let slot = SLOT;
  let sides: Record<SwipeSide, Side> = { start: { name: "start", sign: 1, actions: [], labels: [] }, end: { name: "end", sign: -1, actions: [], labels: [] } };
  let from = 0;
  let isArmed = false;
  let isLeaving = false;
  let side: SwipeSide | null = null;
  const clicks = swallowClick(content);

  /** Sizes and parts are read when a gesture starts: actions may come and go between two of them. */
  const measure = (): void => {
    width = row.offsetWidth;
    box = parseFloat(getComputedStyle(row).getPropertyValue("--swipe-actions-size")) || SLOT;
    slot = Math.min(box, (width * SLOT_SHARE * box) / SLOT);
    const direction = directionOf(row);
    const read = (name: SwipeSide): Side => {
      const actions = ownParts(row, "[data-swipe-actions]", `[data-swipe-side=${name}] [data-swipe-action]`);
      if (name === "start") actions.reverse();
      return {
        name,
        sign: (name === "start" ? direction : -direction) as 1 | -1,
        actions,
        labels: actions.map((action) => action.querySelector<HTMLElement>("[data-swipe-action-label]") ?? action),
      };
    };
    sides = { start: read("start"), end: read("end") };
  };
  const sideAt = (value: number): Side => (value * sides.start.sign > 0 ? sides.start : sides.end);
  const openWidth = (of: Side): number => of.actions.length * slot;
  /** Where the long swipe takes over: past the middle, past the buttons, and still within reach. */
  const markOf = (of: Side): number => Math.min(Math.max(width * 0.5, openWidth(of) + 44), width * 0.76);

  type Styled = [HTMLElement, Record<string, string | number>];
  const poseSide = ({ sign, actions, labels }: Side, value: number, ms: number): Styled[] => {
    const shown = Math.max(0, value * sign);
    const count = actions.length;
    const share = shown / count;
    const taken = full.at(ms);
    const size = 0.7 + 0.3 * clamp(share / slot, 0, 1);
    return actions.flatMap((action, i): Styled[] => {
      const isEdge = i === count - 1;
      const reach = isEdge ? share + (shown - share) * taken : (shown * (count - i)) / count;
      // The label keeps to the middle of its action; on a long swipe it rides at the edge of the row.
      const middle = share > slot && isEdge ? share - slot / 2 : share / 2;
      const at = isEdge ? middle + (slot / 2 - middle) * taken : middle;
      return [
        [action, { transform: `translate3d(calc(${-sign * 100}% + ${sign * reach}px), 0, 0)` }],
        [
          labels[i]!,
          {
            opacity: clamp((share - 30) / 22, 0, 1),
            transform: `translate3d(${-sign * (at - box / 2)}px, 0, 0) scale(${isEdge ? size + 0.12 * taken : size})`,
          },
        ],
      ];
    });
  };

  /** Puts all actions where the row and the cover are now. */
  const placeSides = (): void => {
    for (const each of [sides.start, sides.end]) for (const [element, styles] of poseSide(each, x.get(), 0)) Object.assign(element.style, styles);
  };

  /** 0: every action has its share. 1: the edge action covers them. */
  const full = springValue(0, {
    precision: 0.01,
    // The keyframes of a row on its way know about the cover already. A place of the way, written under them, would stay after they end.
    draw: () => {
      if (!x.isMoving) placeSides();
    },
  });
  const x = springValue(0, {
    pose: (value, ms) => [[content, { transform: `translate3d(${value}px, 0, 0)` }], ...poseSide(sides.start, value, ms), ...poseSide(sides.end, value, ms)],
    follow: options.onProgress
      ? (value) => {
          const of = sideAt(value);
          const progress = value ? ((of.name === "start" ? 1 : -1) * Math.abs(value)) / Math.max(1, openWidth(of)) : 0;
          row.style.setProperty("--swipe-progress", progress.toFixed(3));
          options.onProgress?.(progress);
        }
      : undefined,
  });

  /** Sends the row to a place. The cover may have changed on the way, so the actions are put right at the end. */
  const move = (to: number, how: SpringOptions): void =>
    x.to(to, {
      ...how,
      onRest() {
        placeSides();
        how.onRest?.();
      },
    });

  const arm = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    row.toggleAttribute("data-armed", isOn);
    full.to(isOn ? 1 : 0, { stiffness: 420, damping: 32 });
    if (!options.isSilent) tick(isOn ? 14 : 6);
  };
  /** Presses outside close the row. */
  const outside = (event: Event): void => {
    if (!row.contains(event.target as Node)) close();
  };
  const setSide = (next: SwipeSide | null): void => {
    if (next === side) return;
    side = next;
    if (next) {
      if (opened !== self) opened?.close();
      opened = self;
      row.setAttribute("data-open", next);
      row.ownerDocument.addEventListener("pointerdown", outside, true);
    } else {
      if (opened === self) opened = undefined;
      row.removeAttribute("data-open");
      row.ownerDocument.removeEventListener("pointerdown", outside, true);
    }
    options.onOpenChange?.(next);
  };
  const rest = (): void => row.removeAttribute("data-swiping");
  const close = (velocity?: number): void => {
    if (isLeaving) return;
    arm(false);
    setSide(null);
    move(0, { velocity, stiffness: 300, damping: 30, onRest: rest });
  };
  const open = (name: SwipeSide, velocity?: number): void => {
    if (isLeaving) return;
    if (!width) measure();
    const of = sides[name];
    if (!of.actions.length) return;
    row.setAttribute("data-swiping", "");
    setSide(name);
    move(of.sign * openWidth(of), { velocity, stiffness: 300, damping: 27 });
  };

  /** The row flies out, the gap closes, then the app takes it out of its data. */
  const leave = async (action: HTMLElement, run: () => void): Promise<void> => {
    const of = sides.start.actions.includes(action) ? sides.start : sides.end;
    const item = itemOf(row);
    const hadFocus = row.contains(row.ownerDocument.activeElement);
    const near = item.nextElementSibling ?? item.previousElementSibling;
    isLeaving = true;
    if (action === of.actions.at(-1)) arm(true);
    setSide(null);
    move(of.sign * width, { stiffness: 260, damping: 32 });
    if (!reducesMotion()) await new Promise((resolve) => setTimeout(resolve, 120));
    const gap = moveGap(item);
    await gap.done;
    const list = item.parentElement!;
    const memory: Dismissed = { text: content.textContent, side: of.name, isFull: isArmed };
    dismissed.set(list, [...(dismissed.get(list) ?? []), memory].slice(-REMEMBERED));
    const left = hasLeft(item);
    try {
      run();
    } finally {
      const isGone = await left;
      gap.cancel();
      isLeaving = false;
      isArmed = false;
      row.removeAttribute("data-armed");
      if (isGone) {
        if (hadFocus) focusNear(near);
      } else {
        // The app kept it.
        dismissed.set(
          list,
          dismissed.get(list)!.filter((each) => each !== memory),
        );
        full.to(0);
        move(0, { stiffness: 300, damping: 30, onRest: rest });
      }
    }
  };

  /** The way out, backwards: the gap opens on the colour of the action, and the row comes in over it. */
  const comeBack = (): void => {
    const item = itemOf(row);
    const known = item.parentElement && dismissed.get(item.parentElement);
    const text = content.textContent;
    const at = known ? known.findIndex((each) => each.text === text) : -1;
    if (at < 0 || !row.isConnected) return;
    const [memory] = known!.splice(at, 1);
    if (reducesMotion()) return;
    measure();
    const of = sides[memory!.side];
    if (!of.actions.length) return;
    row.setAttribute("data-swiping", "");
    full.set(memory!.isFull ? 1 : 0);
    x.set(of.sign * width);
    const gap = moveGap(item, true);
    void gap.done.then(gap.cancel);
    move(0, {
      stiffness: 260,
      damping: 32,
      onRest() {
        full.set(0);
        rest();
      },
    });
  };

  const drag = attachDrag(row, {
    axis: "x",
    canStart: () => !isLeaving && !options.isDisabled,
    onStart() {
      measure();
      from = x.get();
      x.stop();
      // Caught while it came back.
      if (!isArmed) full.to(0, { stiffness: 420, damping: 32 });
      row.setAttribute("data-swiping", "");
      if (opened !== self) opened?.close();
    },
    onMove(delta) {
      const raw = from + delta.x;
      const of = sideAt(raw);
      const sign = Math.sign(raw);
      const way = Math.abs(raw);
      const end = of.actions.length ? width * 0.86 : 0;
      x.set(way > end ? sign * (end + resist(way - end, end ? 60 : 28)) : raw);
      const canRun = options.allowsFullSwipe !== false && of.actions.at(-1)?.matches(":disabled, [aria-disabled=true]") === false;
      arm(canRun && way > markOf(of) - (isArmed ? SLACK : 0));
    },
    onEnd({ vx, isCancelled }) {
      const value = x.get();
      const of = sideAt(value);
      const outwards = vx * of.sign;
      // Disabled while the finger was down: what it did does not count.
      if (options.isDisabled) return close();
      if (isCancelled) {
        arm(false);
        return side ? open(side) : close();
      }
      if (isArmed) {
        // Flicked back at the last moment: no.
        if (outwards > -500) return of.actions.at(-1)!.click();
        arm(false);
      }
      const isOpen = of.actions.length > 0 && (value + vx * 0.12) * of.sign > openWidth(of) * 0.45 && outwards > -300;
      if (isOpen) open(of.name, vx);
      else close(vx);
    },
    onTap(_, target) {
      // A tap on an open row closes it, and does nothing else.
      if (!side || !content.contains(target)) return;
      clicks.arm();
      close();
    },
  });

  const self: SwipeActionsController = {
    get side() {
      return side;
    },
    open: (name) => {
      if (options.isDisabled) return;
      measure();
      open(name);
    },
    close: () => close(),
    press: drag.press,
    cancel: drag.cancel,
    act(action, run, { isDismissing = false } = {}) {
      if (isLeaving) return;
      if (!width) measure();
      if (isDismissing) return void leave(action, run);
      run();
      close();
    },
    focus(event) {
      const action = (event.target as Element).closest?.<HTMLElement>("[data-swipe-action]");
      if (!action || !row.contains(action) || !action.matches(":focus-visible")) return;
      measure();
      open(action.closest("[data-swipe-side=start]") ? "start" : "end");
    },
    key(event) {
      if (event.key !== "Escape" || !side) return;
      event.stopPropagation();
      close();
    },
    destroy() {
      drag.destroy();
      clicks.destroy();
      row.removeEventListener("focusout", blur);
      x.stop();
      full.stop();
      if (side) row.ownerDocument.removeEventListener("pointerdown", outside, true);
      if (opened === self) opened = undefined;
      controllers.delete(row);
    },
  };
  const blur = (event: FocusEvent): void => {
    if (side && !row.contains(event.relatedTarget as Node | null) && event.relatedTarget) close();
  };
  row.addEventListener("focusout", blur);
  controllers.set(row, self);
  comeBack();
  return self;
}
