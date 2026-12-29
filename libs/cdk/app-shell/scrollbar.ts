import { clamp } from "../gestures/utils.ts";
import { partOf, partSelector } from "./parts.ts";
import { rectIn, zoomOf } from "./places.ts";
import type { Stage } from "./stage.ts";

/** What of a shell scrolls by itself, below a bar that stays. */
const VIEWS = (["page", "nav", "aside-inner"] as const).map((name) => partSelector(name)).join();
/** How long the bar stays after the last move, in ms. */
const LINGER = 900;
/** How long the stylesheet takes to fade it, in ms. */
const FADE = 160;
/** Pixels across, with the room around the thumb that makes it easy to hit. */
const ACROSS = 10;
/** Pixels it keeps from the edge at its side. */
const FROM_EDGE = 1;
/** The least length of the thumb in pixels: a shorter one is hard to catch. */
const SHORTEST = 32;

/** One bar for everything in a shell that scrolls by itself: it lies over the content where the pointer is. */
export interface Scrollbar {
  /** Stops listening and hides the bar. */
  destroy(): void;
}

/** Tells whether an element has more to show than fits, and may be scrolled. */
const isScrollable = (view: HTMLElement): boolean =>
  view.scrollHeight > view.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(view).overflowY);

/** Tells how high a row is that stays at one end while the rest scrolls, 0 when there is none. */
function stayingAt(row: Element | null, side: "top" | "bottom"): number {
  if (!(row instanceof HTMLElement)) return 0;
  const style = getComputedStyle(row);
  return style.position === "sticky" && style[side] !== "auto" ? row.offsetHeight : 0;
}

/** Tells where everything lies that scrolls. Not how high: a panel that stays in sight moves through the page while that scrolls. */
const placesOf = (root: HTMLElement): string =>
  [...root.querySelectorAll<HTMLElement>(VIEWS)]
    .map((view) => `${rectIn(root, view).left} ${view.offsetWidth} ${view.offsetHeight}`)
    .join();

/** Scrolls to a place at once, also in an app whose own jumps are smooth. */
const scrollTo = (view: HTMLElement, top: number): void => view.scrollTo({ top, behavior: "instant" });

/**
 * Shows how far the menu, the page or the side panel is scrolled, in a bar over the content: it takes no room, so nothing moves when it
 * comes. It is seen while a mouse moves over the content or something scrolls. A finger keeps what its browser shows.
 */
export function attachScrollbar(root: HTMLElement, stage: Stage): Scrollbar | undefined {
  const bar = partOf(root, "scrollbar");
  const thumb = bar?.firstElementChild as HTMLElement | null | undefined;
  if (!bar || !thumb) return undefined;
  const page = root.ownerDocument;
  /** What the bar belongs to at the moment. */
  let view: HTMLElement | undefined;
  /** Pixels from the top of the thumb to the pointer that holds it. */
  let grabbed: number | undefined;
  /** Pixels the thumb can go. */
  let room = 0;
  /** Where the panels were when the layout was read last, and whether they are on their way elsewhere. */
  const layout = { places: "", isMoving: false };
  let hiding = 0;
  let clearing = 0;

  /** Lays the bar along the end of what scrolls, between the rows that stay there and clear of round corners. */
  function layOut(home: HTMLElement): void {
    const { left, top, width, height } = rectIn(root, home);
    const { direction, borderTopRightRadius } = getComputedStyle(home);
    const round = Math.max(2, Number.parseFloat(borderTopRightRadius) / 2 || 0);
    const above = stayingAt(home.firstElementChild, "top") || round;
    const below = stayingAt(home.lastElementChild, "bottom") || round;
    const start = direction === "rtl" ? left + FROM_EDGE : left + width - ACROSS - FROM_EDGE;
    const tall = Math.max(0, height - above - below);
    const length = Math.min(tall, Math.max(SHORTEST, (tall * home.clientHeight) / home.scrollHeight));
    Object.assign(bar!.style, { left: `${start}px`, top: `${top + above}px`, height: `${tall}px` });
    thumb!.style.height = `${length}px`;
    room = tall - length;
  }

  /** Puts the thumb where the content is scrolled to. */
  function follow(home: HTMLElement): void {
    const share = clamp(home.scrollTop / (home.scrollHeight - home.clientHeight), 0, 1);
    thumb!.style.transform = `translateY(${share * room}px)`;
  }

  /** Lets the bar fade, and takes it out of the layout after that. */
  function hide(): void {
    clearTimeout(hiding);
    view = undefined;
    grabbed = undefined;
    bar!.removeAttribute("data-on");
    clearTimeout(clearing);
    clearing = window.setTimeout(() => Object.assign(bar!.style, { top: "0", height: "0" }), FADE);
  }

  /** Lets the bar go a while after the last move, unless the pointer is on it. */
  function hideLater(): void {
    clearTimeout(hiding);
    hiding = window.setTimeout(() => (isInUse() ? hideLater() : hide()), LINGER);
  }

  /** Tells whether somebody has the bar under the pointer or in the hand. */
  const isInUse = (): boolean => grabbed !== undefined || bar.matches(":hover");

  /** Shows the bar for something that scrolls. Measures it only when it comes. */
  function show(home: HTMLElement): void {
    if ((layout.isMoving && stage.film.isPlaying) || grabbed !== undefined) return;
    if (view !== home) {
      if (!isScrollable(home)) return;
      clearTimeout(clearing);
      view = home;
      layOut(home);
      follow(home);
      bar!.setAttribute("data-on", "");
    }
    hideLater();
  }

  /** Shows the bar where a mouse moves. */
  function onMove(event: PointerEvent): void {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const home = (event.target as Element).closest<HTMLElement>(VIEWS);
    if (home) show(home);
  }

  /** Goes along with a scroll. When the whole document moves, a bar beside a panel would stay behind. */
  function onScroll({ target }: Event): void {
    if (target === page) return view && hide();
    if (!(target instanceof HTMLElement) || !root.contains(target) || !target.matches(VIEWS)) return;
    if (target === view && grabbed === undefined) layOut(target);
    show(target);
    if (target === view) follow(target);
  }

  /** Scrolls to where the thumb is held. */
  function pull(event: PointerEvent): void {
    if (!view || grabbed === undefined) return;
    const zoom = zoomOf(root);
    const place = (event.clientY - bar!.getBoundingClientRect().top) / zoom - grabbed;
    if (room > 0) scrollTo(view, clamp(place / room, 0, 1) * (view.scrollHeight - view.clientHeight));
  }

  /** Takes the thumb into the hand. A press beside it brings its middle there first. */
  function onDown(event: PointerEvent): void {
    if (!view || event.button !== 0) return;
    event.preventDefault();
    const { top, height } = thumb!.getBoundingClientRect();
    const isOnThumb = event.clientY >= top && event.clientY <= top + height;
    grabbed = (isOnThumb ? event.clientY - top : height / 2) / zoomOf(root);
    bar!.setPointerCapture(event.pointerId);
    bar!.setAttribute("data-held", "");
    pull(event);
  }

  /** Lets the thumb go again when the button is up. */
  function onUp(): void {
    grabbed = undefined;
    bar!.removeAttribute("data-held");
    if (view) hideLater();
  }

  const listeners = new AbortController();
  const passive = { passive: true, signal: listeners.signal };
  root.addEventListener("pointermove", onMove, passive);
  page.addEventListener("scroll", onScroll, { ...passive, capture: true });
  bar.addEventListener("pointerdown", onDown, { signal: listeners.signal });
  bar.addEventListener("pointermove", pull, passive);
  bar.addEventListener("lostpointercapture", onUp, passive);
  stage.add({
    /** Leaves before what it lies on goes elsewhere. A mark that goes to another row is no reason. */
    leave() {
      if (placesOf(root) === layout.places) return;
      layout.isMoving = true;
      if (view) hide();
    },
    /** Notes where the panels are now. */
    read: () => void (layout.places = placesOf(root)),
    /** May come again: everything has arrived. */
    rest: () => void (layout.isMoving = false),
  });

  return {
    /** Takes the bar away with everything it listens to. */
    destroy() {
      listeners.abort();
      hide();
    },
  };
}
