// A header that folds with the scroll of its container. The folding itself is CSS on the scroll timeline; this file does what CSS
// cannot: it comes to rest open or folded, stretches when the list is pulled past its top, reports the progress, and is the clock
// where the browser has no scroll timeline. Reads its parts by attribute:
//   [data-collapsible-header]      sticky, 0 high, a child of what scrolls; `--collapsible-header-length` = px of scroll until folded
//     [data-header-cover]          grows from its bottom edge when pulled
//     [data-header-title]          grows a little when pulled
//     [data-header-fold]           hidden while folded: the focus in it, or typing, opens the header
import { clamp, reducesMotion } from "../gestures/index.tsx";

export interface CollapsibleHeaderOptions {
  /** Rest open or folded, never between. @default true */
  isSettling?: boolean;
  /** 0 open, 1 folded. Read once. */
  onProgress?: (progress: number) => void;
}

export interface CollapsibleHeaderController {
  /** 0 open, 1 folded. */
  readonly progress: number;
  /** Scrolls until the header is open. */
  expand(): void;
  destroy(): void;
}

/** The scroll and the finger rest this long before the header moves on its own. */
const REST = 110;

const controllers = new WeakMap<HTMLElement, CollapsibleHeaderController>();

const scrollerOf = (header: HTMLElement): HTMLElement => {
  for (let parent = header.parentElement; parent && parent !== header.ownerDocument.body; parent = parent.parentElement)
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  return header.ownerDocument.scrollingElement as HTMLElement;
};

export function attachCollapsibleHeader(header: HTMLElement, options: CollapsibleHeaderOptions = {}): CollapsibleHeaderController {
  const existing = controllers.get(header);
  if (existing) return existing;
  const document = header.ownerDocument;
  const scroller = scrollerOf(header);
  const source: HTMLElement | Document = scroller === document.scrollingElement ? document : scroller;
  const cover = header.querySelector<HTMLElement>("[data-header-cover]");
  const title = header.querySelector<HTMLElement>("[data-header-title]");
  const { onProgress } = options;
  const isClock = !CSS.supports("animation-timeline: scroll()");

  let length = 1;
  let height = 1;
  let progress = -1;
  let isPulled = false;
  let isDown = false;
  /** The last scroll came from a finger: a wheel, a key and the scrollbar have no release to judge. */
  let isTouch = false;
  let last = 0;
  let isDownwards = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const measure = (): void => {
    length = parseFloat(getComputedStyle(header).getPropertyValue("--collapsible-header-length")) || 1;
    height = cover?.offsetHeight || 1;
  };
  const settle = (): void => {
    clearTimeout(timer);
    if (isDown || options.isSettling === false) return;
    timer = setTimeout(() => {
      const y = scroller.scrollTop;
      // One notch of a wheel or one arrow key is less than half the way: going to the nearer end would undo it every time.
      const isFolding = isTouch ? y > length / 2 : isDownwards;
      if (y > 1 && y < length - 1) scroller.scrollTo({ top: isFolding ? length : 0, behavior: reducesMotion() ? "instant" : "smooth" });
    }, REST);
  };
  const stretch = (pull: number): void => {
    if (!pull && !isPulled) return;
    isPulled = pull > 0;
    if (cover) cover.style.scale = pull ? `${1 + pull / height}` : "";
    else if (title) title.style.scale = pull ? `${1 + Math.min(0.12, pull / 900)}` : "";
  };
  const read = (): void => {
    const y = scroller.scrollTop;
    const next = clamp(y / length, 0, 1);
    if (next !== progress) {
      progress = next;
      if (isClock) header.style.setProperty("--collapsible-header-progress", `${next}`);
      header.toggleAttribute("data-folded", next === 1);
      onProgress?.(next);
    }
    stretch(Math.max(0, -y));
  };
  const scroll = (): void => {
    const y = scroller.scrollTop;
    if (y !== last) isDownwards = y > last;
    last = y;
    read();
    settle();
  };
  const other = (): void => void (isTouch = false);
  const down = (): void => {
    isDown = isTouch = true;
    clearTimeout(timer);
  };
  const up = (event: TouchEvent): void => {
    if (event.touches.length) return;
    isDown = false;
    settle();
  };
  /** The focus went into a part that is folded away, or it was there and something is typed. */
  const reveal = (event: Event): void => {
    if ((event.target as Element).closest("[data-header-fold]") && progress > 0) scroller.scrollTo({ top: 0, behavior: "instant" });
  };

  const passive = { passive: true };
  source.addEventListener("scroll", scroll, passive);
  source.addEventListener("touchstart", down, passive);
  source.addEventListener("wheel", other, passive);
  source.addEventListener("keydown", other, passive);
  source.addEventListener("touchend", up as EventListener, passive);
  source.addEventListener("touchcancel", up as EventListener, passive);
  header.addEventListener("focusin", reveal);
  header.addEventListener("input", reveal);
  const resize = new ResizeObserver(() => {
    measure();
    read();
  });
  resize.observe(cover ?? header);
  measure();
  last = scroller.scrollTop;
  read();

  const self: CollapsibleHeaderController = {
    get progress() {
      return progress;
    },
    expand: () => scroller.scrollTo({ top: 0, behavior: reducesMotion() ? "instant" : "smooth" }),
    destroy() {
      clearTimeout(timer);
      stretch(0);
      resize.disconnect();
      source.removeEventListener("scroll", scroll);
      source.removeEventListener("touchstart", down);
      source.removeEventListener("wheel", other);
      source.removeEventListener("keydown", other);
      source.removeEventListener("touchend", up as EventListener);
      source.removeEventListener("touchcancel", up as EventListener);
      header.removeEventListener("focusin", reveal);
      header.removeEventListener("input", reveal);
      header.removeAttribute("data-folded");
      header.style.removeProperty("--collapsible-header-progress");
      controllers.delete(header);
    },
  };
  controllers.set(header, self);
  return self;
}
