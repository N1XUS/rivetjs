import { partOf, partSelector } from "./parts.ts";
import { zoomOf } from "./places.ts";
import { laidWidthOf } from "./resized.ts";
import { hasGround } from "./grounds.ts";
import type { Stage } from "./stage.ts";

/** More elements than this are never looked at: a screen shows fewer, and reading them has to stay cheap. */
const MOST = 400;
/** More than this many elements are not laid out anew for every picture. */
const MOST_INSIDE = 1500;
/** A shift inside the page below this many pixels is not seen. */
const LEAST = 1;

/** How the new layout moved an element, and what brings it back on the way. */
interface Shift {
  /** Pixels the element stands away from its old place. */
  by: number;
  /** Element around it, or itself, that travels for both. */
  carrier: HTMLElement;
}

/** Something on the page that is in sight, with the place it had while the page was as wide as before. */
interface Seen {
  /** The element itself, on its own or inside another one of the list. */
  element: HTMLElement;
  /** Pixels from the edge of the page where text starts to the same edge of the element. */
  place: number;
  /** Its width, when it has a ground of its own that has to grow with the page. */
  width?: number;
}

/** Tells whether an element can be carried: text in a line cannot, and what has a transform of its own keeps it. */
function canTravel(element: HTMLElement): boolean {
  const { display, position, transform } = getComputedStyle(element);
  const isFree = transform === "none" || new DOMMatrixReadOnly(transform).isIdentity;
  return isFree && display !== "inline" && position !== "fixed";
}

/** Tells how far from the start of the page an element begins, in pixels of the shell. */
function createRuler(root: HTMLElement, page: HTMLElement): (element: HTMLElement) => number {
  const side = getComputedStyle(root).direction === "rtl" ? "right" : "left";
  const zoom = zoomOf(root);
  const from = page.getBoundingClientRect()[side];
  return (element) => (element.getBoundingClientRect()[side] - from) / zoom;
}

/** Finds what of the page is in sight, outer elements before those inside them. */
function seenOn(root: HTMLElement, page: HTMLElement): Seen[] {
  const placeOf = createRuler(root, page);
  const height = root.ownerDocument.defaultView!.innerHeight;
  const seen: Seen[] = [];
  /** How many elements may still be laid out anew for every picture. */
  let room = MOST_INSIDE;

  /** Tells whether something is laid out anew on the way, with all that is in it. */
  function isGround(element: HTMLElement): boolean {
    const count = element.getElementsByTagName("*").length;
    if (count > room || element.querySelector(partSelector("follow"))) return false;
    if (!hasGround(element) || !canTravel(element)) return false;
    room -= count;
    return true;
  }

  /** Looks at the children of an element that is in sight itself. */
  function look(parent: HTMLElement): void {
    for (const child of parent.children) {
      if (seen.length === MOST) return;
      if (!(child instanceof HTMLElement)) continue;
      const { top, bottom } = child.getBoundingClientRect();
      if (bottom <= 0 || top >= height) continue;
      const isWhole = isGround(child);
      seen.push({ element: child, place: placeOf(child), width: isWhole ? laidWidthOf(child) : undefined });
      if (!isWhole) look(child);
    }
  }
  look(page);
  return seen;
}

/**
 * Follows what changes its place inside the page when a panel makes the page wider or narrower: a time at the end of a row, a second column,
 * a block in the middle. What has a ground of its own gets wider and narrower as well. The page itself travels from its start, so without this all of them would jump. An app marks nothing.
 */
export function addShifted(root: HTMLElement, stage: Stage): void {
  const known = new Set<HTMLElement>();
  let page: HTMLElement | null = null;
  let width = 0;
  let rootWidth = 0;

  /** Notes how wide the page is, for the next time it changes. */
  function note(): void {
    page = partOf(root, "page");
    width = page?.offsetWidth ?? 0;
    rootWidth = root.clientWidth;
  }

  /** Looks at the page as wide as it was before. Its layout is still that one, so this costs the browser next to nothing. */
  function seenBefore(home: HTMLElement): Seen[] {
    const own = home.style.width;
    home.style.width = `${width}px`;
    const seen = seenOn(root, home);
    home.style.width = own;
    return seen;
  }

  /** Follows one element from the place, and the width, it had. */
  function follow({ element, place, width }: Seen, inside: HTMLElement): void {
    stage.followers.add(element, { inside, sides: width === undefined ? ["x"] : ["x", "size"] });
    known.add(element);
    const start = stage.followers.valueOf(page!, "x");
    const value = stage.followers.valueOf(element, "x");
    const size = stage.followers.valueOf(element, "size");
    // The goal is put there too: whoever reads the layout next sees a way, and gives it the spring of all others.
    if (start && value) value.place = value.goal = start.place + place;
    if (size) size.place = size.goal = width!;
  }

  /** Tells whether something with a ground of its own got wider or narrower. */
  const isResized = ({ element, width }: Seen): boolean =>
    width !== undefined && Math.abs(laidWidthOf(element) - width) > LEAST;

  /** Finds what stands elsewhere on the page now, and has it travel there. */
  function followShifted(home: HTMLElement, before: readonly Seen[]): void {
    const placeOf = createRuler(root, home);
    /** How far each element was shifted, and the element that carries it. */
    const shifts = new Map<Element, Shift>([[home, { by: 0, carrier: home }]]);
    const found: [Seen, HTMLElement][] = [];
    for (const one of before) {
      const { element, place } = one;
      const around = shifts.get(element.parentElement!)!;
      const by = placeOf(element) - place;
      const isShifted = Math.abs(by - around.by) > LEAST && !element.matches(partSelector("follow"));
      const travels = known.has(element) || isResized(one) || (isShifted && canTravel(element));
      shifts.set(element, travels ? { by, carrier: element } : around);
      if (travels && !known.has(element)) found.push([one, around.carrier]);
    }
    for (const [one, carrier] of found) follow(one, carrier);
  }

  stage.add({
    /** Compares the page as it was with the page as it is. */
    leave() {
      if (!page?.isConnected || !width || rootWidth !== root.clientWidth) return;
      const before = seenBefore(page);
      if (page.offsetWidth !== width) followShifted(page, before);
    },
    read: note,
    /** Lets go of everything that has arrived. */
    rest() {
      known.forEach(stage.followers.remove);
      known.clear();
    },
  });
}
