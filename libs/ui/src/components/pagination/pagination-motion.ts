// The moving page numbers of a Pagination with `total`: the on-demand side of `@rivetjs/cdk/selection-mark`, as in
// `../segment/segment-motion.ts`. The markup says that it moves (`data-pages-motion`). The module is loaded with the component's code when the
// page has such a pagination, so the very first press already moves; one made in the browser asks for it when it is created.
import type { PageSlide } from "@rivetjs/cdk/selection-mark";
import { effect, onCleanup, untrack } from "@rivetjs/reactivity";

let slideOf: typeof import("@rivetjs/cdk/selection-mark").pageSlide | undefined;
const load = (): Promise<unknown> => import("@rivetjs/cdk/selection-mark").then(({ pageSlide }) => (slideOf = pageSlide));

if (typeof document !== "undefined" && document.querySelector("[data-pages-motion]")) await load();

/**
 * Starts the motion of the row; the result is the ref of its list. Called before the numbers are rendered: its effect runs before theirs, so
 * the row is remembered while the page still shows the old one. In the browser only.
 */
export function movePages(page: () => number, isAnimated: () => boolean): (list: HTMLElement | null) => void {
  let list: HTMLElement | null = null;
  let slide: PageSlide | undefined;
  let was: number | undefined;
  let from: number | undefined;
  let isGone = false;
  const start = (): void => {
    if (!isGone) slide = slideOf!({ list: () => list, chosen: '[data-active="true"]', gap: '[data-slot="pagination-jump"]' });
  };
  if (slideOf) start();
  else if (untrack(isAnimated)) void load().then(start);
  effect(() => {
    const now = page();
    const last = was;
    was = now;
    if (last === undefined || last === now || from !== undefined || !slide) return;
    if (!untrack(isAnimated)) return slide.end();
    // Several changes before the page is drawn are one.
    from = last;
    slide.note();
    queueMicrotask(() => {
      const direction = Math.sign(was! - from!);
      from = undefined;
      if (!isGone) slide!.go(direction);
    });
  });
  onCleanup(() => {
    isGone = true;
    slide?.end();
  });
  return (element) => {
    list = element;
  };
}
