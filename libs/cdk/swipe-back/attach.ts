// A page that follows the finger back. Reads its parts by attribute, so any markup works:
//   [data-swipe-back]                    clips; `data-open` while the page is shown
//     [data-swipe-back-under]            optional: the page below, a little to the side while it is covered
//     [data-swipe-back-dim]              optional: darkens the page below
//     [data-swipe-back-page]             the page on top
//       [data-swipe-back-layer]          optional, any number: moves inside the page (`data-shift`, `data-grow`, `data-fade`)
//
// The progress, 0 the page covers all and 1 it is gone, is always public: `--swipe-back-progress` on the root and `onProgress`.
import { attachDrag, clamp, directionOf, holderOf, moveFocus, springValue, type Gesture, type Pose } from "../gestures/index.tsx";

export interface SwipeBackOptions {
  isDisabled?: boolean;
  /** A mouse selects text instead of swiping. Fingers still swipe. */
  isSelectable?: boolean;
  /** Where a swipe may start, as a share of the width from the side the page came from. `1` is anywhere. @default 0.5 */
  startArea?: number;
  /**
   * The page has left, or something on the page below is pressed while it leaves. Until the promise settles nothing moves; a page that is
   * still open then comes back.
   */
  onBack?: () => unknown;
  /** Called with every step, `0` to `1`: while the finger moves, and while the page leaves or comes back. */
  onProgress?: (progress: number) => void;
  /**
   * Is the page still wanted after `onBack`? Left out, the page is put back at once: the app shows something else in it, as a
   * router does.
   */
  isOpen?: () => boolean;
}

export interface SwipeBackController extends Gesture {
  readonly isOpen: boolean;
  readonly progress: number;
  /** The page comes in from the side. */
  open(): void;
  /** The page leaves without asking: the app closed it. */
  close(): void;
  /** What a back button does: the page leaves, then `onBack`. */
  back(): void;
}

const SPRING = { stiffness: 260, damping: 32 };
/** Past this share of the width, counting where the speed would take it, the page goes. */
const COMMIT = 0.45;
const REACH = 0.15;
/** A little further than the edge, so its shadow leaves too. */
const OUT = 1.05;
/** The page below comes from here. */
const UNDER = -25;
const DIM = 0.18;
/** A page that was emptied this many milliseconds ago or less was emptied because it closes. */
const JUST_NOW = 50;
const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex='-1'])";

const controllers = new WeakMap<HTMLElement, SwipeBackController>();

/** Something between the finger and the page wants to move sideways itself. */
const isTaken = (target: Element, page: HTMLElement, direction: 1 | -1): boolean => {
  for (let element: Element | null = target; element && element !== page; element = element.parentElement) {
    if (
      element.matches(
        "[role=slider], [data-swipe-actions], [data-swipe-reply], [data-card-deck], [data-ruler-slider], [data-select-grid], [data-swipe-back][data-open]",
      )
    )
      return true;
    const { overflowX, touchAction } = getComputedStyle(element);
    // It keeps the browser from scrolling sideways, so it has a use for that movement.
    if (/^(none|pan-y)/.test(touchAction)) return true;
    if (element.scrollWidth > element.clientWidth && element.scrollLeft * direction > 0 && /auto|scroll/.test(overflowX)) return true;
  }
  return false;
};

export function attachSwipeBack(root: HTMLElement, options: SwipeBackOptions = {}): SwipeBackController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const own = (name: string): HTMLElement | undefined =>
    [...root.querySelectorAll<HTMLElement>(`[data-swipe-back-${name}]`)].find((each) => each.closest("[data-swipe-back]") === root);
  const page = own("page");
  if (!page) throw new Error("attachSwipeBack: no [data-swipe-back-page]");
  const under = own("under");
  const dim = own("dim");

  let isOpen = root.hasAttribute("data-open");
  let isLeaving = false;
  let direction = directionOf(root);
  let layers: { element: HTMLElement; shift: [number, string]; grow: number; fade: number }[] = [];
  let opener: HTMLElement | null = null;
  /** The focus was in the page when it left. */
  let wasFocused = false;
  /** The page crossed the edge: the app may go on. */
  let onGone: (() => void) | undefined;

  /**
   * The app closed the page, as with the back button of the browser: a router empties it just before or just after. What goes is put
   * back for the way out, or an empty page would leave.
   */
  let isClosing = false;
  let taken: { at: number; records: MutationRecord[] } = { at: -Infinity, records: [] };
  let stills: ChildNode[] = [];
  const putBack = (records: MutationRecord[]): void => {
    // From the last one to the first: then what stood behind each is there again.
    for (const { target, removedNodes, nextSibling } of records.reverse()) {
      if (!page.contains(target)) continue;
      for (const node of [...removedNodes] as ChildNode[]) {
        if (node.isConnected || node.nodeType === Node.COMMENT_NODE) continue;
        target.insertBefore(node, nextSibling?.parentNode === target ? nextSibling : null);
        stills.push(node);
      }
    }
    watch.takeRecords();
  };
  const watch = new MutationObserver((records) => {
    if (isClosing) putBack(records);
    else taken = { at: performance.now(), records };
  });
  watch.observe(page, { childList: true, subtree: true });
  const dropContent = (): void => {
    isClosing = false;
    for (const node of stills) node.remove();
    stills = [];
    watch.takeRecords();
  };

  const pose: Pose = (value) => {
    const p = clamp(value, 0, 1);
    return [
      [page, { transform: `translate3d(${direction * value * 100}%, 0, 0)` }],
      ...(under ? ([[under, { transform: `translate3d(${direction * UNDER * (1 - p)}%, 0, 0)` }]] as const) : []),
      ...(dim ? ([[dim, { opacity: DIM * (1 - p) }]] as const) : []),
      ...layers.map(
        ({ element, shift, grow, fade }) =>
          [
            element,
            { transform: `translate3d(${direction * shift[0] * p}${shift[1]}, 0, 0) scale(${1 + (grow - 1) * p})`, opacity: 1 + (fade - 1) * p },
          ] as const,
      ),
    ];
  };
  const x = springValue(isOpen ? 0 : OUT, {
    precision: 0.003,
    pose,
    follow(value) {
      const progress = clamp(value, 0, 1);
      root.style.setProperty("--swipe-back-progress", progress.toFixed(3));
      options.onProgress?.(progress);
      if (value < 1 || !onGone) return;
      const gone = onGone;
      onGone = undefined;
      gone();
    },
  });

  /** Parts may come and go with the content of the page: they are read when a movement starts. */
  const start = (): void => {
    direction = directionOf(root);
    layers = [...page.querySelectorAll<HTMLElement>("[data-swipe-back-layer]")]
      // A page on top of this one moves its own.
      .filter((element) => element.closest("[data-swipe-back-page]") === page)
      .map((element) => {
        const { shift = "0px", grow = "1", fade = "1" } = element.dataset;
        return { element, shift: [parseFloat(shift) || 0, shift.trim().endsWith("%") ? "%" : "px"], grow: Number(grow), fade: Number(fade) };
      });
    root.setAttribute("data-swiping", "");
  };
  /** At rest the page is ordinary markup again: a transform would catch its fixed and sticky parts. */
  const rest = (): void => {
    root.removeAttribute("data-swiping");
    dropContent();
    for (const element of [page, under, ...layers.map((layer) => layer.element)]) element?.style.removeProperty("transform");
    for (const element of [dim, ...layers.map((layer) => layer.element)]) element?.style.removeProperty("opacity");
  };
  const mark = (next: boolean): void => {
    isOpen = next;
    root.toggleAttribute("data-open", next);
    page.inert = !next;
    if (under) under.inert = next;
  };
  const focus = (element: HTMLElement | null | undefined, fallback: HTMLElement | undefined): void => {
    const target = element?.isConnected ? element : (fallback?.querySelector<HTMLElement>(FOCUSABLE) ?? fallback);
    if (!target) return;
    if (target === fallback && !target.hasAttribute("tabindex")) target.tabIndex = -1;
    moveFocus(target);
  };
  const hadFocus = (): boolean => {
    const holder = holderOf(root.ownerDocument);
    // The back button may sit in a header next to the page.
    return !holder || (root.contains(holder) && !under?.contains(holder));
  };
  /** The page is in front again: it takes the focus back, unless the person has gone somewhere else. */
  const stay = (): void => {
    const active = root.ownerDocument.activeElement;
    mark(true);
    if (wasFocused && (!active || active === root.ownerDocument.body || under?.contains(active)))
      focus(page.querySelector<HTMLElement>("[data-swipe-back-button]") ?? root.querySelector<HTMLElement>("[data-swipe-back-button]"), page);
  };

  const enter = (velocity?: number): void => {
    onGone = undefined;
    isLeaving = false;
    dropContent();
    start();
    x.to(0, { ...SPRING, velocity, onRest: rest });
  };
  const leave = (velocity: number | undefined, then?: () => void): void => {
    wasFocused = hadFocus();
    start();
    mark(false);
    if (wasFocused && under) focus(opener, under);
    onGone = then;
    x.to(OUT, { ...SPRING, velocity, onRest: rest });
  };

  const goBack = (velocity?: number): void => {
    if (isLeaving) return;
    isLeaving = true;
    leave(velocity, () => void ask());
  };
  const ask = async (): Promise<void> => {
    try {
      await options.onBack?.();
    } finally {
      if (isLeaving && root.isConnected) {
        isLeaving = false;
        if (!options.isOpen) {
          // Whatever the app shows now belongs at the front, without a movement of its own.
          stay();
          x.set(0);
          rest();
        } else if (options.isOpen()) {
          stay();
          enter();
        }
      }
    }
  };

  /**
   * Somebody already presses something on the page below, while this one is still on its way out. The app goes back now: a link pressed
   * there starts from the page it is on, and not from the one that leaves.
   */
  const hurry = (): void => {
    if (!isLeaving || !onGone || !options.isOpen) return;
    const gone = onGone;
    onGone = undefined;
    gone();
  };
  under?.addEventListener("pointerdown", hurry, true);

  const drag = attachDrag(page, {
    axis: "x",
    canStart(event) {
      if (options.isDisabled || !isOpen || isLeaving || (options.isSelectable && event.pointerType === "mouse")) return false;
      direction = directionOf(root);
      const rect = root.getBoundingClientRect();
      const from = direction > 0 ? event.clientX - rect.left : rect.right - event.clientX;
      return from <= rect.width * (options.startArea ?? 0.5) && !isTaken(event.target as Element, page, direction);
    },
    onStart() {
      grabbed = x.get();
      x.stop();
      start();
      width = root.offsetWidth || 1;
    },
    onMove: ({ x: moved }) => x.set(Math.max(0, grabbed + (moved * direction) / width)),
    onEnd({ vx, isCancelled }) {
      const velocity = (vx * direction) / width;
      if (!isCancelled && x.get() + velocity * REACH > COMMIT) goBack(velocity);
      else enter(velocity);
    },
  });
  let grabbed = 0;
  let width = 1;

  const self: SwipeBackController = {
    get isOpen() {
      return isOpen;
    },
    get progress() {
      return clamp(x.get(), 0, 1);
    },
    open() {
      if (isOpen) return;
      const holder = holderOf(root.ownerDocument);
      opener = holder && under?.contains(holder) ? holder : null;
      const isFocused = opener !== null || !holder;
      mark(true);
      enter();
      if (isFocused) focus(page.querySelector<HTMLElement>("[data-swipe-back-button]"), page);
    },
    close() {
      if (!isOpen && !isLeaving) return;
      if (isLeaving) {
        // It is on its way already: nobody has to be asked any more.
        isLeaving = false;
        onGone = undefined;
        return;
      }
      const records = [...(performance.now() - taken.at < JUST_NOW ? taken.records : []), ...watch.takeRecords()];
      isClosing = true;
      putBack(records);
      leave(undefined);
    },
    back() {
      if (isOpen) goBack();
    },
    press: drag.press,
    cancel: drag.cancel,
    destroy() {
      drag.destroy();
      under?.removeEventListener("pointerdown", hurry, true);
      watch.disconnect();
      x.stop();
      onGone = undefined;
      rest();
      root.style.removeProperty("--swipe-back-progress");
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
