import { createGhosts } from "./ghosts.ts";
import { createIcons, type Piece } from "./icons.ts";
import { barPartsOf, itemAround, partOf, partsOf, partSelector } from "./parts.ts";
import { layoutIn, share } from "./places.ts";
import { isStill } from "./still.ts";
import type { Stage } from "./stage.ts";

/** Share of the way after which an icon is gone, or a label is back. */
const SOON = 0.5;
/** Share of the way after which the button of the menu begins to show: the logo has left its place by then. */
const ROOM_FROM = 0.6;
/** Cuts off only what lies below an element. */
const BELOW = "inset(-100vh -100vw 0)";
/** More links than this are never looked at: no bar has room for them. */
const MOST = 40;

/** Finds the links of the menu itself, without the pages in them. */
const linksOf = (nav: HTMLElement): HTMLElement[] =>
  partsOf(nav, "item")
    .filter((item) => !itemAround(item))
    .slice(0, MOST);

/** Finds the row of a link. */
const rowIn = (link: HTMLElement): Element | null => link.querySelector(`:scope > ${partSelector("row")}`);

/** Finds the words, the count and the arrow of a link. */
function insidesOf(link: HTMLElement): HTMLElement[] {
  const row = rowIn(link);
  const inside = [...(row?.children ?? []), ...link.children];
  return inside.filter(
    (part): part is HTMLElement =>
      part instanceof HTMLElement && part !== row && !part.matches(partSelector("branch")),
  );
}

/** Finds what only the menu has: its head and foot, the labels of its groups, and links that may find no room in the bar. */
function menuOnly(root: HTMLElement, nav: HTMLElement): HTMLElement[] {
  const inner = [...(partOf(root, "menu-inner")?.children ?? [])] as HTMLElement[];
  const labels = partsOf(nav, "fade", "words")
    .filter((words) => !words.closest(partSelector("item")))
    .map((words) => words.parentElement!);
  return [
    ...inner.filter((part) => !part.contains(nav)),
    ...labels,
    ...linksOf(nav),
    ...barPartsOf(root).filter(isMenuButton),
  ];
}

/** Tells whether a part of the bar is the button of the menu, which links on top do not need. */
const isMenuButton = (part: HTMLElement): boolean => part.matches(partSelector("trigger", "menu"));

/** Tells whether an element has a place in the layout. */
const isThere = (element: HTMLElement): boolean => element.getClientRects().length > 0;

/**
 * Leads what is in the links, and around them, from the menu to the bar and back. Words, counts and arrows go to their other place in the
 * link, icons fade, and so does everything the bar does not show. Links themselves are followed like all others.
 */
export function addPieces(root: HTMLElement, stage: Stage, isTop: () => boolean): void {
  const way = stage.film.value("flight-pieces", 1);
  const pieces = new Map<HTMLElement, Piece>();
  const ghosts = createGhosts(root);
  const icons = createIcons(root, pieces, way);
  /** Where in the window everything stood that only the menu has: the menu stays in sight while the page scrolls. */
  const places = new Map<HTMLElement, DOMRect>();
  /** The list of links while it cuts nothing off, although it scrolls at rest. */
  let opened: HTMLElement | undefined;
  let coming: HTMLElement[] = [];
  let wasTop = isTop();
  let isLeaving = false;
  /** Whether something of it still has a way to go. */
  let isAway = false;

  /** Notes where the pieces of all links stand, and how far each one has to go. */
  function readPieces(links: readonly HTMLElement[]): void {
    const isRtl = getComputedStyle(root).direction === "rtl";
    /** Tells where the start of an element is. */
    const startOf = (element: HTMLElement): number =>
      layoutIn(root, element).left + (isRtl ? element.offsetWidth : 0);
    const left = 1 - way.place;
    const known = new Map(pieces);
    pieces.clear();
    for (const link of links) {
      if (!isThere(link)) continue;
      const start = startOf(link);
      for (const element of insidesOf(link)) {
        const offset = startOf(element) - start;
        const before = known.get(element);
        const away = before ? before.offset + before.away * left - offset : 0;
        pieces.set(element, { offset, away: isLeaving ? away : (before?.away ?? 0) });
      }
    }
  }

  /** Lets links come in from outside the list, which cuts them off at rest. What is below its end stays hidden: the foot is there. */
  function openList(nav: HTMLElement): void {
    if (wasTop) return;
    opened = nav;
    Object.assign(nav.style, { overflow: "visible", mask: "none", clipPath: BELOW });
  }

  /** Begins the way: the icons and what only one of both layouts has come or go. */
  function begin(links: readonly HTMLElement[], parts: readonly HTMLElement[]): void {
    ghosts.drop();
    if (isStill(root)) return;
    isAway = true;
    coming = parts.filter((part) => isThere(part) && !places.has(part));
    for (const [part, place] of places) if (!isThere(part)) ghosts.leave(part, place);
    Object.assign(way, { place: 0, speed: 0 });
  }

  stage.add({
    /** Notes that the links are about to go elsewhere. */
    leave: () => void (isLeaving = isTop() !== wasTop),
    /** Reads the links, and begins the way when they have just moved. */
    read() {
      wasTop = isTop();
      const nav = partOf(root, "nav");
      if (!nav) return;
      const links = linksOf(nav);
      const parts = menuOnly(root, nav);
      readPieces(links);
      icons.read(links, wasTop);
      if (isLeaving) begin(links, parts);
      if (isLeaving && isAway) openList(nav);
      isLeaving = false;
      places.clear();
      for (const part of parts) if (isThere(part)) places.set(part, part.getBoundingClientRect());
    },
    /** Puts the pieces on their way, and lets the rest come and go. */
    draw(put) {
      if (!isAway) return;
      for (const [element, { away }] of pieces) if (away) put(element, { x: away * (1 - way.place) });
      const soon = share(way.place / SOON);
      icons.draw(put, soon);
      const late = share((way.place - ROOM_FROM) / (1 - ROOM_FROM));
      for (const part of coming) put(part, { opacity: isMenuButton(part) ? late : soon });
    },
    /** Lets go of what came and went. */
    rest() {
      isAway = false;
      coming = [];
      if (opened) Object.assign(opened.style, { overflow: "", mask: "", clipPath: "" });
      opened = undefined;
    },
  });
}
