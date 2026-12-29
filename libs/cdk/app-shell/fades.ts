import { createEndWays, endAt, FREE, type EndWay } from "./ends.ts";
import type { Place } from "./film.ts";
import {
  barPartsOf,
  endsIn,
  givenNames,
  namesInBar,
  partOf,
  partSelector,
  partsOf,
  wordsIn,
  waitsForPointer,
} from "./parts.ts";
import { share } from "./places.ts";
import type { Stage } from "./stage.ts";
import type { ShellState } from "./state.ts";
import type { FilmValue } from "./track.ts";
import { forgetWindow, isInWindow, placeWindow, roundWindow, windowsIn } from "./windows.ts";

/** What of a shell gets clear or pale, the value of `data-shell-fade`. */
export type FadeKind = "words" | "ends" | "hover" | "count" | "rail" | "dim" | "arrow-menu" | "arrow-aside";

/** Asks the page how open something is in the layout it has now. */
export interface FadeGoals {
  /** Whether names stand beside the icons of the menu. */
  words: () => boolean;
  /** Whether the menu is open, beside the page or over it. */
  menu: () => boolean;
  /** Whether the panel on the other side is open. */
  aside: () => boolean;
  /** Whether the menu lies open over the page, as on a phone. */
  menuOver: () => boolean;
  /** Whether the panel on the other side lies open over the page. */
  asideOver: () => boolean;
  /** Whether that panel also takes the bar for itself, as on a phone but not on a tablet. */
  asideOverBar: () => boolean;
}

/** How far each of these is open at the moment, from 0 to 1. */
export type FadeShares = Record<keyof FadeGoals, number>;

/** Share of the way at which the first word shows, and how long it takes to get clear. */
const WORDS = { from: 0.11, length: 0.54 } as const;

/** Tells how clear a name is when the menu has gone a share of its way. */
const wordsAt = (open: number): number => share((open - WORDS.from) / WORDS.length);

/** Tells how clear something in the bar is that a panel slides over: gone before the panel has gone two thirds of its way. */
const underAt = (open: number): number => 1 - share(open * 1.6);

/** Tells how clear a name in the bar is that comes with the menu: it shows once what stood in its place is gone. */
const nameAt = (open: number): number => share((open * 1.6 - 1) / 0.6);

/** Share of a scroll after which the name of the app is gone, and the pixels between which the names change places. */
const GIVEN = { from: 14, way: 34, speed: 1.6 } as const;

/** Tells how clear the name of the app is on a phone after a scroll. The stylesheet has the same numbers. */
export const givenAt = (scrolled: number): number =>
  1 - share(((scrolled - GIVEN.from) / GIVEN.way) * GIVEN.speed);

/** Tells how clear something is that belongs to an open panel only: it shows in the second half of the way. */
const lateAt = (open: number): number => share(open * 2 - 1);

/** Tells how clear each kind is. The stylesheet has the same ends. */
export const opacityAt: Record<FadeKind, (open: FadeShares) => number> = {
  /** Names of rows and groups. */
  words: (open) => wordsAt(open.words),
  /** What stands behind the names: gone before the edge pushes it over a name of usual length. */
  ends: (open) => endAt(open.words),
  /** A button that shows itself to a pointer, where there is none: it stands there like any other end. */
  hover: (open) => endAt(open.words),
  /** The dot that is left of a count when there is no room for its number. */
  count: (open) => 1 - share(open.words),
  /** What only the narrow menu has, such as the line in place of a group's name. */
  rail: (open) => 1 - wordsAt(open.words),
  /** The shade over the page of a phone. What stands open beside the page casts none. */
  dim: (open) => share(open.menuOver + open.asideOver),
  /** The arrow in the button of the menu. */
  "arrow-menu": (open) => lateAt(open.menu),
  /** The arrow in the button of the panel on the other side. */
  "arrow-aside": (open) => lateAt(open.aside),
};

/** Tells how clear a part of the bar is. A panel leaves only its own corner in sight, the stylesheet has the same ends. */
export function barOpacity(corner: string | null, open: FadeShares): number {
  const underMenu = corner === "menu" ? 1 : underAt(open.menuOver);
  const underAside = corner === "aside" ? 1 : underAt(open.asideOverBar);
  return underMenu * underAside;
}

/** Tells how clear a panel is that lies under the page of a phone: gone before the page is back, or its rows would stay in the gutter. */
const uncoveredAt = (open: number): number => share((open - 0.08) / 0.34);

/** Finds the panels that lie under the page instead of over it, as `inset` has them on a phone, with how clear each of them is. */
function panelsBelow(root: HTMLElement): Map<HTMLElement, (open: FadeShares) => number> {
  const below = new Map<HTMLElement, (open: FadeShares) => number>();
  if (root.dataset.variant !== "inset") return below;
  const [menu, aside] = [partOf(root, "menu"), partOf(root, "aside")];
  if (menu) below.set(menu, (open) => uncoveredAt(open.menuOver));
  if (aside) below.set(aside, (open) => uncoveredAt(open.asideOverBar));
  return below;
}

/** What has to be known to find how clear a part gets. */
interface PartFades {
  /** What stands in the bar on top. */
  bar: ReadonlySet<HTMLElement>;
  /** Names that show only while the menu is open. */
  names: ReadonlySet<HTMLElement>;
  /** The name of the app, where the name of the page takes its place on a phone. */
  given: ReadonlySet<HTMLElement>;
  /** How clear that name is while the menu is shut. */
  givenRest: number;
  /** How something at the end of a row goes along with the edge. */
  wayOf: (end: HTMLElement) => EndWay;
}

/** Finds how clear a part gets, from its place in the shell or from its mark. */
function fadeOf(part: HTMLElement, { bar, names, given, givenRest, wayOf }: PartFades) {
  if (bar.has(part)) return (open: FadeShares) => barOpacity(part.getAttribute("data-shell-corner"), open);
  if (names.has(part)) return (open: FadeShares) => nameAt(open.menu);
  if (given.has(part)) return (open: FadeShares) => Math.max(givenRest, nameAt(open.menuOver));
  const usual: FadeKind = part.matches("svg, img") ? "ends" : "words";
  const kind = (part.getAttribute("data-shell-fade") ?? usual) as FadeKind;
  if (kind !== "ends" && kind !== "hover") return opacityAt[kind];
  const { from } = wayOf(part);
  return (open: FadeShares) => endAt(open.words, from);
}

/** Pixels across of the dot that stands for a count, in a narrow menu and under the count itself. The stylesheet has the same. */
const DOT = { alone: 8, under: 20 } as const;

/** What has a moving share of its own. */
const NAMES = ["words", "menu", "aside", "menuOver", "asideOver", "asideOverBar"] as const;

/** Reads from the state of a shell what is open, and what of it lies over the page. */
export function fadeGoals({ isRail, isOpen, isOver, isNarrow }: ShellState): FadeGoals {
  /** Tells whether names stand beside the icons. */
  const words = () => !isRail();
  /** Tells whether the menu is open in any way. */
  const menu = () => isOpen("menu");
  /** Tells whether the other panel is open in any way. */
  const aside = () => isOpen("aside");
  /** Tells whether the menu covers the page. */
  const menuOver = () => isOver("menu") && menu();
  /** Tells whether the other panel covers the page. */
  const asideOver = () => isOver("aside") && aside();
  /** Tells whether the other panel covers the bar as well. */
  const asideOverBar = () => isNarrow() && aside();
  return { words, menu, aside, menuOver, asideOver, asideOverBar };
}

/** What the fades ask about the page besides the panels. */
export interface FadeOptions {
  /** Tells how many pixels the edge of the menu goes. */
  travel?: () => number;
  /** Tells how many pixels the page is scrolled. */
  scrolled?: () => number;
  /** Tells whether the shell is as narrow as a phone, where the bar has room for one name. */
  isNarrow?: () => boolean;
}

/** Tells how clear the name of the app is on a phone while the menu is shut: a name of the page that always shows has its place. */
const givenRestOf = (root: Element, scrolled: number): number =>
  partOf(root, "title", "always") ? 0 : givenAt(scrolled);

/**
 * Fades the marked parts of a shell with its panels. `travel` tells how many pixels the edge of the menu goes: what stands
 * at the end of a row goes along with it. `scrolled` tells how many pixels the page is scrolled.
 */
export function addFades(
  root: HTMLElement,
  stage: Stage,
  goals: FadeGoals,
  { travel = () => 0, scrolled = () => 0, isNarrow = () => false }: FadeOptions = {},
): void {
  const values = Object.fromEntries(
    NAMES.map((name) => [
      name,
      stage.film.value(`open-${name}`, goals[name]() ? 1 : 0, { stiffness: 300, damping: 34 }),
    ]),
  ) as Record<keyof FadeGoals, FilmValue>;
  let parts = new Map<HTMLElement, (open: FadeShares) => number>();
  let ends = new Set<HTMLElement>();
  /** Those of them that go with the edge; in a window the edge comes over them instead. */
  let carried = new Set<HTMLElement>();
  let windows: HTMLElement[] = [];
  let isMoving = false;
  let way = 0;
  const endWays = createEndWays(root);
  if (goals.words()) endWays.measure();

  /** Tells how something at the end of a row goes. What stands in a window stays where it is. */
  const wayOf = (end: HTMLElement): EndWay => (carried.has(end) ? endWays.wayOf(end, Math.abs(way)) : FREE);

  /** Tells where something at the end of a row stands: it goes with the edge, and a count shrinks to its dot. */
  function placeOfEnd(end: HTMLElement, { words }: FadeShares): Place {
    const x = carried.has(end) ? (words - 1) * way : 0;
    if (!end.matches(partSelector("fade", "count"))) {
      // Shut, nobody sees it any more, and the narrow row has it where the edge would have taken it.
      const room = words > 0 ? wayOf(end).room : Infinity;
      return { x: Math.min(room, Math.max(-room, x)) };
    }
    const size = DOT.alone + (DOT.under - DOT.alone) * words;
    return { x, scaleX: size, scaleY: size };
  }

  /** Finds the parts that fade in ways of their own. */
  const ownFades = (): PartFades => ({
    bar: new Set(barPartsOf(root)),
    names: new Set(namesInBar(root)),
    given: new Set(isNarrow() ? givenNames(root) : []),
    givenRest: givenRestOf(root, scrolled()),
    wayOf,
  });

  /** Finds everything that fades, with how clear it gets. */
  function findParts(): void {
    const own = ownFades();
    const inBar = [...own.bar, ...own.names, ...own.given];
    const marked = partsOf(root, "fade").filter((part) => !waitsForPointer(part));
    const found = [...marked, ...wordsIn(root), ...ends, ...inBar];
    parts = new Map(found.map((part) => [part, fadeOf(part, own)]));
    if (isNarrow()) for (const [panel, opacityOf] of panelsBelow(root)) parts.set(panel, opacityOf);
  }

  stage.add({
    /** Notes which parts there are and where the panels go. */
    read(spring) {
      for (const name of NAMES) {
        const goal = goals[name]() ? 1 : 0;
        if (goal !== values[name].goal && spring) Object.assign(values[name], spring);
        values[name].goal = goal;
      }
      isMoving = NAMES.some((name) => values[name].place !== values[name].goal || values[name].speed !== 0);
      ends = new Set(isMoving ? endsIn(root) : []);
      way = isMoving ? travel() * (getComputedStyle(root).direction === "rtl" ? -1 : 1) : 0;
      windows = isMoving ? windowsIn(root) : [];
      windows.forEach(roundWindow);
      carried = new Set([...ends].filter((end) => !isInWindow(end)));
      parts.clear();
      if (!isMoving) return;
      if (goals.words()) endWays.measure();
      findParts();
    },
    /** Gives every part its opacity, only while a panel is on its way. */
    draw(put) {
      if (!isMoving) return;
      const open = Object.fromEntries(NAMES.map((name) => [name, values[name].place])) as FadeShares;
      for (const [part, opacityOf] of parts)
        put(part, { opacity: opacityOf(open), ...(ends.has(part) && placeOfEnd(part, open)) });
      for (const window of windows) placeWindow(put, window, (open.words - 1) * way);
    },
    /** Leaves the windows to the stylesheet. */
    rest: () => windowsIn(root).forEach(forgetWindow),
  });
}
