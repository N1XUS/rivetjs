// Loaded together with the code of a Pagination, when the page has one that moves (`data-pages-motion`): the first press already moves.
// One that is made in the browser asks for the motion when it is made.
import type { PageSlide } from "@rivetjs/cdk/selection-mark";
import { effect, onCleanup, untrack } from "@rivetjs/reactivity";

let slideOf: typeof import("@rivetjs/cdk/selection-mark").pageSlide | undefined;

/** Fetches the motion, which is a file of its own. */
const load = (): Promise<unknown> =>
  import("@rivetjs/cdk/selection-mark").then(({ pageSlide }) => (slideOf = pageSlide));

if (typeof document !== "undefined" && document.querySelector("[data-pages-motion]")) await load();

/**
 * Lets the mark glide and the numbers slide when the page changes. The result is the ref of the list. In the browser only, and
 * before the numbers are made: its effect then runs before theirs, while the page still shows the old ones.
 */
export function movePages(page: () => number, isAnimated: () => boolean): (list: HTMLElement | null) => void {
  let list: HTMLElement | null = null;
  let slide: PageSlide | undefined;
  let shown: number | undefined;
  /** The page before the changes that are not drawn yet. */
  let from: number | undefined;
  let isGone = false;

  /** Starts to follow the list, unless the pagination is gone by now. */
  const start = (): void => {
    if (isGone) return;
    const chosen = '[data-active="true"]';
    slide = slideOf!({ list: () => list, chosen, gap: '[data-slot="pagination-jump"]' });
  };
  /** Moves everything to its new place, toward the side the pages went. */
  const go = (): void => {
    const direction = Math.sign(shown! - from!);
    from = undefined;
    if (!isGone) slide!.go(direction);
  };

  if (slideOf) start();
  else if (untrack(isAnimated)) void load().then(start);
  effect(() => {
    const last = shown;
    shown = page();
    const hasChanged = last !== undefined && last !== shown;
    if (!hasChanged || from !== undefined || !slide) return;
    if (!untrack(isAnimated)) return slide.end();
    // Several changes before the page is drawn are one.
    from = last;
    slide.note();
    queueMicrotask(go);
  });
  onCleanup(() => {
    isGone = true;
    slide?.end();
  });
  return (element) => {
    list = element;
  };
}
