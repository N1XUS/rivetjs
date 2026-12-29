import { AT_BOTTOM_THRESHOLD, distanceFromBottom } from "../chat/index.tsx";
import { springValue } from "../gestures/spring.ts";
import { isInView, reducesMotion } from "../gestures/utils.ts";
import { copyLastLines, letLinesLeave } from "./leaving-lines.ts";

/** Looks finished after 260 ms. */
const FOLLOW = { stiffness: 576, damping: 48 };
const APPEAR = { duration: 180, easing: "cubic-bezier(.2,0,0,1)" };
/** More lines at once than anybody can follow: they are just there. */
const MANY = 12;

/** Lets go of a window that `attachTerminal` has made move. */
export interface TerminalController {
  /** Stops the motion and the watching, and leaves the lines at their place. */
  destroy(): void;
}

/** Where the lines stood when they were looked at. */
interface Look {
  /** The newest line, nothing in an empty window. */
  last: HTMLElement | null;
  /** Distance of the newest line from the top of the sheet. */
  top: number;
  /** Width of the window, which decides how lines are laid out. */
  width: number;
}

/**
 * Makes the lines slide up when new ones come, and keeps the place of somebody who has scrolled up. The end stays in
 * view without this, by CSS. `view` scrolls, `lines` is in it and holds one element per line; both are positioned.
 */
export function attachTerminal(view: HTMLElement, lines: HTMLElement): TerminalController {
  const slide = springValue(0, {
    pose: (y) => [[lines, { transform: y ? `translate3d(0, ${y}px, 0)` : "none" }]],
  });
  let seen = lookAt(view, lines);
  // A page from the server empties the lines of the first run before they go, so their words are kept until then.
  let firstWords: readonly Node[] | undefined = copyLastLines([...lines.children]);

  /** Slides the lines on from where they are and as fast as they are, up to their new places. */
  const slideUp = (distance: number): void => {
    const velocity = slide.velocity();
    slide.set(Math.min(slide.get() + distance, view.clientHeight));
    slide.to(0, { ...FOLLOW, velocity, onRest: () => (lines.style.transform = "") });
  };

  /** Moves what is there after lines came or went. */
  const onChange = (records: readonly MutationRecord[]): void => {
    const before = seen;
    seen = lookAt(view, lines);
    const added = records.flatMap((record) => elementsOf(record.addedNodes));
    const removed = records.flatMap((record) => elementsOf(record.removedNodes));
    const words = firstWords;
    if (added.length || removed.length) firstWords = undefined;

    const isFolded = !view.clientHeight;
    const isAnotherRun = !!before.last && !before.last.isConnected;
    if (isAnotherRun && !isFolded) letLinesLeave(view, lines, removed, words);
    if (!before.last || isAnotherRun || isFolded || seen.width !== before.width) return slide.set(0);

    const distance = before.top - topOf(lines, before.last);
    if (distanceFromBottom(view) > AT_BOTTOM_THRESHOLD) {
      if (distance > 0) view.scrollTop -= distance;
      return;
    }
    const isStill = !added.length || added.length > MANY || reducesMotion() || !isInView(view);
    if (isStill) return slide.set(0);
    if (distance > 0) slideUp(distance);
    for (const line of added) line.animate([{ opacity: 0 }, { opacity: 1 }], APPEAR);
  };

  const observer = new MutationObserver(onChange);
  observer.observe(lines, { childList: true });
  return {
    /** Stops the motion and the watching. */
    destroy() {
      observer.disconnect();
      slide.stop();
      lines.style.transform = "";
    },
  };
}

/** Notes the newest line and its place, to compare with after the next change. */
function lookAt(view: HTMLElement, lines: HTMLElement): Look {
  const last = lines.lastElementChild as HTMLElement | null;
  return { last, top: last ? topOf(lines, last) : 0, width: view.clientWidth };
}

/** Measures how far a line is from the top of the sheet, without the motion. */
const topOf = (lines: HTMLElement, line: HTMLElement): number => lines.offsetTop + line.offsetTop;

/** Picks the lines out of changed nodes, among which are comments too. */
const elementsOf = (nodes: NodeList): HTMLElement[] =>
  [...nodes].filter((node): node is HTMLElement => node instanceof HTMLElement);
