import { attachDrag, type DragEnd } from "../gestures/drag.ts";
import { clamp } from "../gestures/utils.ts";
import { zoomOf } from "./places.ts";
import type { Scrub, Stage } from "./stage.ts";

/** Widths of a panel in pixels. */
export interface EdgeLimits {
  /** Width of the closed panel: that of its icons, or 0. */
  closed: number;
  /** The narrowest width in which names can be read. */
  least: number;
  /** The widest the panel may get. */
  most: number;
}

/** What an edge needs to know of its panel, and what it can do with it. */
export interface EdgeOptions {
  /** The shell around the panel. */
  root: HTMLElement;
  /** The stage that plays the way after the hand has let go. */
  stage: Stage;
  /** On which side of the panel the edge lies, on the screen. */
  side: () => "left" | "right";
  /** The widths as the page has them now. */
  limits: () => EdgeLimits;
  /** Whether the panel can be shut by its edge. */
  canClose: () => boolean;
  /** Whether the panel is open at the moment. */
  isOpen: () => boolean;
  /** The width of the open panel. */
  width: () => number;
  /** The width a double click brings back. */
  usual: () => number;
  /** Writes the width into the page, while it is pulled and at its end. */
  setWidth: (width: number, isEnd: boolean) => void;
  /** Opens or shuts the panel in the page, at once and without a way. */
  setOpen: (isOpen: boolean) => void;
}

/** An edge that can be pulled. */
export interface Edge {
  /** Takes a press that came before this code did. */
  press: (event: PointerEvent) => void;
  /** Takes where that press went and how it ended. */
  follow: (event: PointerEvent) => void;
  /** Takes a key that came before this code did. */
  key: (event: KeyboardEvent) => void;
  /** Stops listening to the hand and to keys. */
  destroy: () => void;
}

/** Pixels an arrow key moves the edge by, and the same with Shift. */
const KEY_STEP = 16;
const BIG_KEY_STEP = 64;
/** Seconds of its speed that a flick counts for when it is let go. */
const REACH = 0.12;
/** A flick is never faster than this, in pixels per second. */
const FASTEST = 2400;

/** One pull at the edge, from the press to letting go. */
interface Pull {
  /** Width of the panel when the hand took it. */
  from: number;
  /** Width the panel had when it was open, to come back to. */
  before: number;
  /** The way between the narrowest open panel and the closed one, while the hand is in it. */
  way?: Scrub;
  /** Whether that way began at the open panel. */
  isWayFromOpen: boolean;
}

/**
 * Lets a hand pull the edge of a panel. The edge stays under the hand all the way from closed to widest: between the narrowest open width
 * and the closed one everything in the panel goes over by the place of the edge, and moves on to the nearer side when it is let go.
 */
export function attachEdge(handle: HTMLElement, options: EdgeOptions): Edge {
  const { root, stage, side, limits, canClose, isOpen, width, usual, setWidth, setOpen } = options;
  let pull: Pull | undefined;

  /** Tells screen readers how wide the panel is, and between which widths it can be. */
  function speak(): void {
    const { closed, least, most } = limits();
    handle.setAttribute("aria-valuemin", `${Math.round(canClose() ? closed : least)}`);
    handle.setAttribute("aria-valuemax", `${Math.round(most)}`);
    handle.setAttribute("aria-valuenow", `${Math.round(isOpen() ? width() : closed)}`);
  }

  /** Turns pixels on the screen into pixels that make the panel wider. */
  const wider = (x: number): number => (x / zoomOf(root)) * (side() === "right" ? 1 : -1);

  /** Takes the panel where it is. */
  function onStart(): void {
    stage.film.settle();
    pull = { from: isOpen() ? width() : limits().closed, before: width(), isWayFromOpen: true };
    root.setAttribute("data-resizing", "");
  }

  /** Begins the way between narrow and closed, from the side the hand comes from. */
  function enterWay(current: Pull): Scrub {
    current.isWayFromOpen = isOpen();
    if (current.isWayFromOpen) {
      setWidth(limits().least, false);
      stage.jump();
      return stage.scrub(() => setOpen(false));
    }
    return stage.scrub(() => {
      setWidth(limits().least, false);
      setOpen(true);
    });
  }

  /** Ends that way, because the panel is open and has its width from the hand again. */
  function leaveWay(current: Pull): void {
    if (!current.way) return;
    current.way = undefined;
    if (!isOpen()) setOpen(true);
  }

  /** Tells how far along the way a width is, 0 where the hand came from. */
  function shareOf(current: Pull, wanted: number): number {
    const { closed, least } = limits();
    const open = clamp((wanted - closed) / Math.max(1, least - closed), 0, 1);
    return current.isWayFromOpen ? 1 - open : open;
  }

  /** Puts the edge where the hand is. */
  function onMove({ x }: Pick<DragEnd, "x">): void {
    if (!pull) return;
    const { least, most } = limits();
    const wanted = pull.from + wider(x);
    if (wanted < least && canClose()) {
      pull.way ??= enterWay(pull);
      return pull.way.to(shareOf(pull, wanted));
    }
    leaveWay(pull);
    setWidth(clamp(wanted, least, most), false);
    stage.jump();
  }

  /** Lets the panel go to the nearer side, with the speed of the hand. */
  function onEnd({ x, vx, isCancelled }: DragEnd): void {
    const last = pull;
    pull = undefined;
    root.removeAttribute("data-resizing");
    if (!last) return;
    if (!last.way) {
      setWidth(width(), true);
      return speak();
    }

    const { closed, least } = limits();
    const speed = clamp(wider(vx), -FASTEST, FASTEST);
    const wanted = isCancelled ? last.from : last.from + wider(x) + speed * REACH;
    const goesOpen = wanted > (closed + least) / 2;
    if (goesOpen !== isOpen()) setOpen(goesOpen);
    const waysPerSecond = (speed / Math.max(1, least - closed)) * (last.isWayFromOpen ? -1 : 1);
    last.way.release(waysPerSecond);
    // Shut by its edge, the panel comes back as wide as it was.
    setWidth(goesOpen ? least : Math.max(last.before, least), true);
    speak();
  }

  /** Opens or shuts the panel with a way. */
  function fold(open: boolean): void {
    setOpen(open);
    stage.play();
  }

  /** Makes the panel wider or narrower by keys. */
  function stepBy(step: number): void {
    const { least, most } = limits();
    if (!isOpen()) return step > 0 ? fold(true) : undefined;
    const wanted = width() + step;
    if (wanted < least && canClose()) return fold(false);
    setWidth(clamp(wanted, least, most), true);
    stage.play();
  }

  /** Gives the panel its usual width. */
  function reset(): void {
    setWidth(usual(), true);
    fold(true);
    speak();
  }

  /** Listens to the keys of a splitter: arrows, Home, End and Enter. */
  function onKey(event: KeyboardEvent): void {
    const step = event.shiftKey ? BIG_KEY_STEP : KEY_STEP;
    const towards = side() === "right" ? 1 : -1;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => stepBy(-step * towards),
      ArrowRight: () => stepBy(step * towards),
      Home: () => stepBy(limits().least - width()),
      End: () => stepBy(limits().most - width()),
      Enter: () => (canClose() ? fold(!isOpen()) : reset()),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
    speak();
  }

  const drag = attachDrag(handle, { axis: "x", threshold: 4, countsWay: true, onStart, onMove, onEnd });
  handle.addEventListener("focus", speak);
  handle.addEventListener("keydown", onKey);
  handle.addEventListener("dblclick", reset);
  return {
    press: drag.press,
    follow: drag.follow,
    key: onKey,
    /** Leaves the edge without listeners. */
    destroy() {
      drag.destroy();
      handle.removeEventListener("focus", speak);
      handle.removeEventListener("keydown", onKey);
      handle.removeEventListener("dblclick", reset);
    },
  };
}
