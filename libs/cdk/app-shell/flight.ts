import { itemAround, partOf, partsOf, partSelector } from "./parts.ts";
import { share } from "./places.ts";
import type { Stage } from "./stage.ts";

/** Seconds between the start of one link and the next. */
const STEP = 0.018;
/** The links after this one start together with it: a long menu must not take longer. */
const LAST = 12;
/** How clear the page is while links fly over it. */
const PALE = 0.16;
/** Shares of the way after which the page is pale, and from which it comes back. */
const TURN = { pale: 0.3, back: 0.75 } as const;

/** Finds the link of the menu itself that something lies in, not one of its pages. */
function outermost(item: HTMLElement): HTMLElement {
  const around = itemAround(item);
  return around ? outermost(around) : item;
}

/**
 * Sends the links of a menu one after another when they move into the bar, or back into the menu. They cross the page on the way, so it
 * gets pale meanwhile and they can be read.
 */
export function addFlight(root: HTMLElement, stage: Stage, isTop: () => boolean): void {
  let wasTop = isTop();
  let isLeaving = false;
  /** How far the first link is, and how far the last one: the page gets pale with the first and comes back with the last. */
  const first = stage.film.value("flight-first", 1);
  const last = stage.film.value("flight-last", 1);

  /** Tells how clear the page is. */
  const clearness = (): number =>
    1 - (1 - PALE) * (share(first.place / TURN.pale) - share((last.place - TURN.back) / (1 - TURN.back)));

  /** Lets everything of the menu that lies in a link, or under it, wait for its turn. */
  function letWait(nav: HTMLElement): number {
    const links = [...new Set(partsOf(nav, "item").map(outermost))].filter((link) => {
      const place = stage.followers.valueOf(link, "y");
      return !!place && (place.place !== place.goal || place.speed !== 0);
    });
    /** Tells how many seconds a link waits. */
    const turnOf = (link: HTMLElement | null): number => Math.min(LAST, links.indexOf(link!)) * STEP;
    const current = nav.querySelector<HTMLElement>(`${partSelector("row")}[aria-current]`);
    const marked = current?.closest<HTMLElement>(partSelector("item"));
    for (const element of partsOf(nav, "follow")) {
      const own = element.closest<HTMLElement>(partSelector("item"));
      const isMark = !!element.closest(partSelector("box", "current"));
      const link = own ?? (isMark ? marked : null);
      const wait = link ? Math.max(0, turnOf(outermost(link))) : 0;
      for (const side of ["x", "y", "width"] as const) {
        const value = stage.followers.valueOf(element, side);
        if (value) Object.assign(value, { wait, speed: 0 });
      }
    }
    return Math.max(0, turnOf(links.at(-1) ?? null));
  }

  stage.add({
    /** Notes that the links are about to go elsewhere. */
    leave: () => void (isLeaving = isTop() !== wasTop),
    /** Gives every link its turn. The page stays as clear as it is, also when the links turn around halfway. */
    read() {
      wasTop = isTop();
      const nav = partOf(root, "nav");
      if (!isLeaving || !nav) return;
      isLeaving = false;
      const from = ((1 - clearness()) / (1 - PALE)) * TURN.pale;
      const wait = letWait(nav);
      Object.assign(first, { place: from, speed: 0 });
      Object.assign(last, { place: 0, speed: 0, wait });
    },
    /** Keeps the page pale under the links. */
    draw(put) {
      if (first.place !== 1 || last.place !== 1) put(partOf(root, "page"), { opacity: clearness() });
    },
  });
}
