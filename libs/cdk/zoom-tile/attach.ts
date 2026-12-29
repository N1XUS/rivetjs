// Content that lifts off the page under two fingers and goes back into its place. Reads its parts by attribute:
//   [data-zoom-tile] (`data-zoomed` while it is off the page)
//     [data-zoom-content]    the picture, the chart: the element itself moves to a layer above the page, so it stays alive
//     [data-zoom-handle]     a button over the content, takes every press; `touch-action: pan-y`
//     [data-zoom-overlay]    optional, `hidden`: lies over everything while the content stays big. Its controls work
// The layer is made on the first lift and taken away when everything is back:
//   [data-zoom-layer] > [data-zoom-backdrop], [data-zoom-content] (`data-near`: big enough for small print)
import { claimTouch, clamp, isEditable, moveFocus, reducesMotion, springValue, swallowClick, type Gesture } from "../gestures/index.tsx";
import { portalHooks } from "../portal/index.tsx";
import { bigPose, HOME, mixPose, pinchPose, zoomPose, type Spot, type TilePose } from "./pose.ts";

export interface ZoomTileOptions {
  isDisabled?: boolean;
  /** How far two fingers can zoom. @default 4 */
  maxScale?: number;
  /** It stays big: after a double tap, a double click or a key. `false` when it goes back. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Big enough for more detail, or not any more. */
  onNearChange?: (isNear: boolean) => void;
  layerClass?: string;
  backdropClass?: string;
}

export interface ZoomTileController extends Gesture {
  /** It stays big. */
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  /** A click on the handle. The browser's own are heard; pass on the one that began the page. */
  click(event: MouseEvent): void;
}

/** Scale at which small print can be read. */
const NEAR = 1.45;
const BIGGEST = 2.6;
const TWICE = 320;
/** A finger that moved further did not tap. */
const TAP = 10;
/** The click of a tap comes this soon after it, at the latest. */
const CLICK_AFTER = 500;
/** So long after it opened, in ms, a scroll is still the one that brought the tile into view: the focus came with the same keys. */
const OPENING = 150;
/** The wheel has no end; it is over after so many milliseconds without one. */
const WHEEL_REST = 180;
/** Pull the big one this far and it goes back. */
const PULLED = 90;
const FAST = 600;

/** The pinch of a trackpad in Safari. */
interface GestureEvent extends UIEvent {
  scale: number;
  rotation: number;
  clientX: number;
  clientY: number;
}

/** What the content had from its place on the page and would lose above it. */
const INHERITED = ["borderRadius", "color", "direction", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "textAlign"] as const;

const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex='-1'])";

const controllers = new WeakMap<HTMLElement, ZoomTileController>();

export function attachZoomTile(tile: HTMLElement, options: ZoomTileOptions = {}): ZoomTileController {
  const existing = controllers.get(tile);
  if (existing) return existing;
  const content = tile.querySelector<HTMLElement>("[data-zoom-content]")!;
  const handle = tile.querySelector<HTMLElement>("[data-zoom-handle]")!;
  if (!content || !handle) throw new Error("attachZoomTile: the tile needs [data-zoom-content] and [data-zoom-handle]");
  const page = tile.ownerDocument;
  const view = page.defaultView!;
  const most = (): number => options.maxScale ?? 4;

  let layer: HTMLElement | undefined;
  let backdrop: HTMLElement | undefined;
  /** What the app shows over the big one, and where it waits in the tile. */
  let overlay: HTMLElement | null = null;
  let after: Node | null = null;
  /** Inline size the app gave the tile. */
  let size = ["", ""];
  /** Where the content belongs, in the window, when it was lifted. */
  let place: DOMRect;
  /** From the corner of the content to the corner of the tile. */
  let offset = { x: 0, y: 0 };
  let next: Node | null = null;
  /** Inline styles the app gave the content. */
  const written = content.getAttribute("style");
  /** It stays big. */
  let isOpen = false;
  let openedAt = -Infinity;
  let isNear = false;
  /** Fingers on it, and where they and the content were when the last one came or went. */
  const fingers = new Map<number, Spot>();
  let start: { pose: TilePose; fingers: Spot[] } | undefined;
  let trail: [number, number][] = [];
  let resting: ReturnType<typeof setTimeout> | undefined;
  let lastClick = -Infinity;
  /** When the last two taps of a finger ended. Safari on iPhone sends no click for the first of two quick ones. */
  let taps = [-Infinity, -Infinity];
  let down: Spot | undefined;
  let seen: MouseEvent | undefined;
  /** The click that ends a drag of the big one. */
  let clicks: ReturnType<typeof swallowClick> | undefined;
  let dimming: Animation | undefined;

  /** The way from one pose to another; between the ends while it flies. */
  let from = HOME;
  let to = HOME;
  const css = ({ x, y, scale, turn }: TilePose): string => `translate(${x}px, ${y}px) rotate(${turn}rad) scale(${scale})`;
  const way = springValue(1, { precision: 0.005, pose: (share) => [[content, { transform: css(mixPose(from, to, share)) }]] });
  const now = (): TilePose => mixPose(from, to, way.get());

  const dimFor = (pose: TilePose): number => (isOpen ? 0.85 : clamp((pose.scale - 1) * 0.8, 0, 1));
  const setNear = (next: boolean): void => {
    if (next === isNear) return;
    isNear = next;
    content.toggleAttribute("data-near", next);
    options.onNearChange?.(next);
  };
  const setOpen = (next: boolean): void => {
    if (next === isOpen) return;
    isOpen = next;
    layer?.toggleAttribute("data-open", next);
    if (layer) layer.style.pointerEvents = next ? "auto" : "none";
    if (overlay) {
      // The focus is in something that goes now.
      if (!next && overlay.contains(page.activeElement)) moveFocus(handle);
      overlay.inert = !next;
      if (next) overlay.style.visibility = "";
    }
    options.onOpenChange?.(next);
  };
  const fade = (element: HTMLElement, target: number, duration: number): Animation | undefined => {
    const seen = duration ? Number(getComputedStyle(element).opacity) : 0;
    element.style.opacity = String(target);
    if (!duration || reducesMotion() || typeof element.animate !== "function") return undefined;
    return element.animate([{ opacity: seen }, { opacity: target }], { duration, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  };
  const dim = (target: number, duration: number): void => {
    const last = dimming;
    dimming = fade(backdrop!, target, duration);
    last?.cancel();
    if (overlay && duration) fade(overlay, isOpen ? 1 : 0, duration);
  };
  const isOverlay = (target: EventTarget | null): boolean => !!overlay && target !== overlay && target instanceof Node && overlay.contains(target);

  /** Takes the content off the page. The tile keeps its size. */
  const lift = (): void => {
    if (layer) return;
    const box = content.getBoundingClientRect();
    const own = tile.getBoundingClientRect();
    place = box;
    offset = { x: own.left - box.left, y: own.top - box.top };
    const looks = getComputedStyle(content);
    const inherited = Object.fromEntries(INHERITED.map((name) => [name, looks[name]]));
    next = content.nextSibling;
    size = [tile.style.width, tile.style.height];
    Object.assign(tile.style, { width: `${tile.offsetWidth}px`, height: `${tile.offsetHeight}px` });
    layer = page.createElement("div");
    layer.setAttribute("data-zoom-layer", "");
    layer.className = options.layerClass ?? "";
    Object.assign(layer.style, { position: "fixed", inset: "0", zIndex: "100", touchAction: "none", pointerEvents: "none", overflow: "clip" });
    backdrop = page.createElement("div");
    backdrop.setAttribute("data-zoom-backdrop", "");
    backdrop.className = options.backdropClass ?? "";
    Object.assign(backdrop.style, { position: "absolute", inset: "0", opacity: "0" });
    layer.append(backdrop);
    page.body.append(layer);
    portalHooks.place?.(layer, tile);
    Object.assign(content.style, {
      position: "absolute",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      margin: "0",
      transformOrigin: "0 0",
      pointerEvents: "none",
      ...inherited,
    });
    layer.append(content);
    overlay = tile.querySelector<HTMLElement>("[data-zoom-overlay]");
    if (overlay) {
      after = overlay.nextSibling;
      Object.assign(overlay.style, { opacity: "0", visibility: "hidden" });
      overlay.hidden = false;
      layer.append(overlay);
    }
    tile.setAttribute("data-zoomed", "");
    from = to = HOME;
    listen(true);
  };
  /** Back into the page. */
  const land = (): void => {
    if (!layer) return;
    listen(false);
    clicks?.destroy();
    way.stop();
    content.removeAttribute("style");
    if (written) content.setAttribute("style", written);
    // Taken off the page while it is big, the tile may be empty already.
    if (tile.isConnected) tile.insertBefore(content, [next, handle].find((node) => node?.parentNode === tile) ?? null);
    if (overlay) {
      overlay.hidden = true;
      overlay.inert = false;
      overlay.style.opacity = overlay.style.visibility = "";
      if (tile.isConnected) tile.insertBefore(overlay, after?.parentNode === tile ? after : null);
      overlay = after = null;
    }
    layer.remove();
    layer = backdrop = undefined;
    [tile.style.width, tile.style.height] = size as [string, string];
    tile.removeAttribute("data-zoomed");
  };

  const put = (pose: TilePose): void => {
    way.stop();
    from = to = pose;
    way.set(1);
    // Sharp again as soon as it is let go.
    content.style.willChange = "transform";
    dim(dimFor(pose), 0);
    setNear(isOpen || pose.scale > NEAR);
  };
  const flyTo = (target: TilePose, how: { stiffness: number; damping: number }, onRest?: () => void): void => {
    const here = now();
    // The part of its speed that goes the new way.
    const speed = way.velocity();
    const size = Math.max(place.width, place.height);
    const old = [to.x - from.x, to.y - from.y, (to.scale - from.scale) * size];
    const goal = [target.x - here.x, target.y - here.y, (target.scale - here.scale) * size];
    const length = goal.reduce((sum, value) => sum + value * value, 0);
    const velocity = length > 1 ? (speed * old.reduce((sum, value, i) => sum + value * goal[i]!, 0)) / length : 0;
    way.stop();
    content.style.willChange = "";
    from = here;
    to = target;
    way.set(0);
    way.to(1, { ...how, velocity: clamp(velocity, -30, 30), onRest });
  };
  const goHome = (): void => {
    if (!layer) return;
    clearTimeout(resting);
    start = undefined;
    setOpen(false);
    setNear(false);
    // Where it belongs may have moved since.
    follow(true);
    dim(0, 280);
    flyTo(HOME, { stiffness: 260, damping: 24 }, land);
  };
  const open = (): void => {
    if (options.isDisabled || isOpen) return;
    clearTimeout(resting);
    lift();
    follow(true);
    setOpen(true);
    openedAt = performance.now();
    setNear(true);
    dim(0.85, 260);
    flyTo(bigPose(place, { width: page.documentElement.clientWidth, height: view.innerHeight }, BIGGEST), { stiffness: 240, damping: 26 });
  };

  /** How far the tile is now from the place it was taken from. */
  function driftOf(): { x: number; y: number } {
    const box = tile.getBoundingClientRect();
    return { x: place.left - (box.left - offset.x), y: place.top - (box.top - offset.y) };
  }
  /** Tells a page that scrolled from one that only says so. */
  function hasMoved(): boolean {
    const { x, y } = driftOf();
    return Math.abs(x) >= 1 || Math.abs(y) >= 1;
  }

  /**
   * The page scrolled under the layer: the way home leads to where the tile is now. What flies home already scrolls along, what is in
   * the hand or big stays where it is in the window.
   */
  function follow(isHeld: boolean): void {
    const { x, y } = driftOf();
    if (!x && !y) return;
    place = new DOMRect(place.left - x, place.top - y, place.width, place.height);
    Object.assign(content.style, { left: `${place.left}px`, top: `${place.top}px` });
    if (!isHeld) return;
    const pose = now();
    from = to = { ...pose, x: pose.x + x, y: pose.y + y };
    way.set(1);
  }

  /* Fingers. One takes the content only when it is big; two always do. */
  const canTake = (): boolean => fingers.size > 1 || (isOpen && fingers.size > 0);
  const take = (): void => {
    if (!canTake()) return void (start = undefined);
    lift();
    const pose = now();
    put(pose);
    start = { pose, fingers: inPlace() };
    trail = [];
  };
  const inPlace = (): Spot[] => [...fingers.values()].slice(0, 2).map(({ x, y }) => ({ x: x - place.left, y: y - place.top }));
  const onDown = (event: PointerEvent): void => {
    if (options.isDisabled || fingers.has(event.pointerId) || event.button !== 0) return;
    if (!fingers.size && isOverlay(event.target)) return;
    // A second finger may land beside the tile, a first one may not.
    if (!fingers.size && !(event.target instanceof Node && (handle.contains(event.target) || layer?.contains(event.target)))) return;
    down = !fingers.size && event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : undefined;
    if (!fingers.size) hear(true);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    take();
  };
  const onMove = (event: PointerEvent): void => {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!start) return;
    const pose = pinchPose(start.pose, start.fingers, inPlace(), most());
    if (isOpen && Math.hypot(pose.x - start.pose.x, pose.y - start.pose.y) > 6) clicks?.arm();
    put(pose);
    trail.push([event.clientY, event.timeStamp]);
    if (trail.length > 8) trail.shift();
  };
  const onUp = (event: PointerEvent): void => {
    if (!fingers.delete(event.pointerId)) return;
    if (!fingers.size) hear(false);
    if (down && event.type === "pointerup" && Math.hypot(event.clientX - down.x, event.clientY - down.y) < TAP) taps = [taps[1]!, event.timeStamp];
    down = undefined;
    if (!start) return;
    // One of two went: the big one stays in the other hand.
    if (canTake()) return take();
    const first = trail.find(([, time]) => event.timeStamp - time < 90);
    const speed = first ? ((event.clientY - first[0]) / Math.max(1, event.timeStamp - first[1])) * 1000 : 0;
    const begun = start.pose;
    start = undefined;
    if (!isOpen) return goHome();
    const pose = now();
    const goal = bigPose(place, { width: page.documentElement.clientWidth, height: view.innerHeight }, BIGGEST);
    const isGone = pose.scale < goal.scale * 0.8 || (fingers.size === 0 && Math.abs(pose.y - begun.y) > PULLED) || Math.abs(speed) > FAST;
    if (isGone && event.type !== "pointercancel") goHome();
    else flyTo(goal, { stiffness: 240, damping: 26 });
  };
  let isHearing = false;
  const hear = (isOn: boolean): void => {
    if (isOn === isHearing) return;
    isHearing = isOn;
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointerdown", onDown as EventListener);
    view[change]("pointermove", onMove as EventListener);
    view[change]("pointerup", onUp as EventListener);
    view[change]("pointercancel", onUp as EventListener);
  };

  /* A trackpad: a wheel with the control key, or a gesture in Safari. */
  const zoomBy = (at: Spot, by: number): void => {
    if (options.isDisabled || isOpen || fingers.size) return;
    lift();
    follow(true);
    put(zoomPose(now(), { x: at.x - place.left, y: at.y - place.top }, by, most()));
    clearTimeout(resting);
    resting = setTimeout(goHome, WHEEL_REST);
  };
  const onWheel = (event: WheelEvent): void => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomBy({ x: event.clientX, y: event.clientY }, Math.exp(-event.deltaY * 0.012));
  };
  let lastScale = 1;
  const onGesture = (event: Event): void => {
    const { scale, clientX, clientY } = event as GestureEvent;
    event.preventDefault();
    // Fingers on the glass are seen as pointers already.
    if (fingers.size) return;
    if (event.type !== "gesturestart") zoomBy({ x: clientX, y: clientY }, scale / lastScale);
    lastScale = scale;
    if (event.type === "gestureend") goHome();
  };

  const onKey = (event: KeyboardEvent): void => {
    if (!isOpen) return;
    // The page behind is covered: Tab goes round between the handle and what lies over the big one.
    if (event.key === "Tab" && overlay) {
      const stops = [handle, ...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const at = stops.indexOf(page.activeElement as HTMLElement);
      if (stops.length < 2) return;
      event.preventDefault();
      stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]!.focus();
      return;
    }
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    goHome();
  };
  const onScroll = (event: Event): void => {
    if (event.target !== page && !(event.target as Element).contains?.(tile)) return;
    if (start) return;
    if (!isOpen) follow(false);
    // The event of a scroll that ended before it opened comes late: the tile is still where it was.
    else if (hasMoved() && performance.now() - openedAt > OPENING) goHome();
  };
  const onLeave = (event: Event): void => {
    if (isOpen && !(event.type === "blur" && isOverlay((event as FocusEvent).relatedTarget))) goHome();
  };
  /** What is heard only while the content is off the page. */
  function listen(isOn: boolean): void {
    const change = isOn ? "addEventListener" : "removeEventListener";
    page[change]("keydown", onKey as EventListener, true);
    view[change]("scroll", onScroll, { passive: true, capture: true });
    view[change]("resize", onLeave);
    if (!isOn || !layer) return;
    layer.addEventListener("pointerdown", onDown);
    layer.addEventListener("click", (event) => {
      if (!isOverlay(event.target)) goHome();
    });
    layer.addEventListener("wheel", onWheel, { passive: false });
    // The focus stays on the handle.
    layer.addEventListener("mousedown", (event) => {
      if (!isEditable(event.target)) event.preventDefault();
    });
    clicks = swallowClick(layer);
  }

  const click = (event: MouseEvent): void => {
    if (event === seen || options.isDisabled) return;
    seen = event;
    // Keyboards and screen readers click without a place.
    if (event.detail === 0) return isOpen ? goHome() : open();
    // The click of a tap that was counted already.
    const isTwice = event.timeStamp - taps[1]! < CLICK_AFTER ? taps[1]! - taps[0]! < TWICE : event.timeStamp - lastClick < TWICE;
    if (isTwice) {
      lastClick = -Infinity;
      taps = [-Infinity, -Infinity];
      open();
    } else lastClick = event.timeStamp;
  };

  const release = claimTouch(handle, (_x, _y, event) => event.touches.length > 1);
  /** iOS starts its own zoom with the second finger. */
  const onTouch = (event: TouchEvent): void => {
    if (event.touches.length > 1 && event.cancelable && !options.isDisabled) event.preventDefault();
  };
  handle.addEventListener("touchstart", onTouch, { passive: false });
  handle.addEventListener("pointerdown", onDown);
  handle.addEventListener("click", click);
  handle.addEventListener("wheel", onWheel, { passive: false });
  handle.addEventListener("blur", onLeave);
  for (const type of ["gesturestart", "gesturechange", "gestureend"]) handle.addEventListener(type, onGesture, { passive: false });

  const self: ZoomTileController = {
    get isOpen() {
      return isOpen;
    },
    open,
    close: goHome,
    click,
    press: onDown,
    cancel() {
      fingers.clear();
      hear(false);
      if (start) goHome();
    },
    destroy() {
      clearTimeout(resting);
      fingers.clear();
      hear(false);
      release();
      land();
      handle.removeEventListener("touchstart", onTouch);
      handle.removeEventListener("pointerdown", onDown);
      handle.removeEventListener("click", click);
      handle.removeEventListener("wheel", onWheel);
      handle.removeEventListener("blur", onLeave);
      for (const type of ["gesturestart", "gesturechange", "gestureend"]) handle.removeEventListener(type, onGesture);
      controllers.delete(tile);
    },
  };
  controllers.set(tile, self);
  return self;
}
