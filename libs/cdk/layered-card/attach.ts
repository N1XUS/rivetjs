// A card that scrolls over a layer that stays. Reads its parts by attribute:
//   [data-layered-card]               as high as you like; `data-away="fold"` keeps the title in sight when the card goes away
//     [data-layer-view]               scrolls
//       [data-layer-back]             sticky, as high as the view; gets `--layered-card-pull` and `--layered-card-reveal`
//       [data-layer-card]             after it, pulled up by the part that shows at rest
//         [data-layer-title]          sticky; holds the button that opens and closes
//         [data-layer-ring]           above the edge of the card, optional; gets `--layered-card-pull`
//     [data-layer-bar]                over the top edge when the card is full, optional
//     [data-layer-close]              brings the card back, optional, anywhere inside
// Scrolling is the browser's. One number says where the card is: above 0 it is the scroll position, below 0 the card is moved down
// by that much. A finger, momentum and springs all go on from that number, so speed is not lost between them.
import {
  attachDrag,
  attachWheelPull,
  clamp,
  isWheelStep,
  holderOf,
  moveFocus,
  reducesMotion,
  resist,
  springValue,
  tick,
  wheelPixels,
  type Gesture,
  type SpringValue,
} from "../gestures/index.tsx";
import { pullOn } from "../gestures/pull-on.ts";

/** `rest`: the lower part shows. `full`: the card covers the layer. `back`: the layer is in front, the card is away. */
export type LayeredCardPosition = "rest" | "full" | "back";

export interface LayeredCardProgress {
  /** `0` at rest, `1` full. */
  progress: number;
  /** `0` at rest, `1` where letting go loads. */
  pull: number;
  /** `0` at rest, `1` when the layer is in front. */
  reveal: number;
}

export interface LayeredCardOptions {
  /** A person is about to change the position. Return `false` to refuse. Scrolling cannot be refused, it is only reported. */
  onPositionChange?: (position: LayeredCardPosition) => unknown;
  /** Every change of the three numbers. Read once. */
  onProgress?: (progress: LayeredCardProgress) => void;
  /** Loads, after the card was pulled down. The ring stays until the promise settles. Without it a pull only springs back. */
  onRefresh?: () => unknown;
  /** When the app keeps the state itself: after `onRefresh` the ring stays as long as this is true. */
  isRefreshing?: boolean;
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** The card comes to rest low or full, never between. The view needs CSS scroll snap for the browser's own scrolling. */
  isSettling?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling. Fingers and the wheel still pull. */
  isSelectable?: boolean;
}

export interface LayeredCardController extends Gesture {
  readonly position: LayeredCardPosition;
  readonly isRefreshing: boolean;
  /** Moves there, or jumps. Does not ask `onPositionChange`. Nothing happens when that is the last position it had. */
  go(position: LayeredCardPosition, options?: { isInstant?: boolean }): void;
  /** What the title does: opens or closes, or brings the card back. */
  toggle(): void;
  refresh(): void;
  setRefreshing(isRefreshing: boolean): void;
}

/** Letting go from here on loads. The card follows the finger one to one up to here. */
const ARMED = 76;
const BEYOND = 140;
/** Where the card waits while it loads. */
const HELD = 68;
/** The shadow of the card has to go too. */
const SHADOW = 44;
/** Momentum goes on for this share of the speed per second. */
const GLIDE = 0.325;
/** The spring that ends like momentum does: critical, and never past its end. */
const MOMENTUM = { stiffness: 37.9, damping: 12.3 };
const FIRM = { stiffness: 132, damping: 23 };
/** Swings a little past the resting place. */
const SOFT = { stiffness: 132, damping: 16.6 };

const controllers = new WeakMap<HTMLElement, LayeredCardController>();

const pulled = (way: number): number => (way < ARMED ? way : ARMED + resist(way - ARMED, BEYOND));
const wayOf = (offset: number): number => {
  if (offset <= ARMED) return offset;
  const share = Math.min(0.98, (offset - ARMED) / BEYOND);
  return ARMED + ((1 / (1 - share) - 1) * BEYOND) / 0.55;
};

export function attachLayeredCard(root: HTMLElement, options: LayeredCardOptions = {}): LayeredCardController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = <T extends HTMLElement>(name: string): T | null => root.querySelector<T>(`[data-layer-${name}]`);
  const view = part("view");
  const back = part("back");
  const card = part("card");
  if (!view || !back || !card) throw new Error("attachLayeredCard: the root needs [data-layer-view], [data-layer-back] and [data-layer-card]");
  const title = part("title");
  const ring = part("ring");
  const bar = part("bar");
  const { onProgress } = options;
  const isClock = !CSS.supports("animation-timeline: scroll()");

  let position = (root.getAttribute("data-position") as LayeredCardPosition | null) ?? "rest";
  let isFront = false;
  let isBusy = root.hasAttribute("data-refreshing");
  let isArmed = false;
  let isOver = false;
  /** The ring shows for a pull, not for the swing of the spring. */
  let hasRing = isBusy;
  /** Scroll position at which the card is full, and how far down it goes when it is away. */
  let full = 1;
  let away = 1;
  /** The card is moved down by this much. */
  let offset = 0;
  let from = 0;
  const last: LayeredCardProgress = { progress: -1, pull: -1, reveal: -1 };

  const measure = (): void => {
    const top = card.offsetTop;
    const isFold = root.getAttribute("data-away") === "fold";
    full = Math.max(1, top - (bar?.offsetHeight ?? 0));
    away = Math.max(1, view.clientHeight - top + (isFold ? -(title?.offsetHeight ?? 0) : SHADOW));
  };

  /** Writes the numbers that changed. */
  const report = (): void => {
    const progress = clamp(view.scrollTop / full, 0, 1);
    const pull = isFront ? 0 : clamp(offset / ARMED, 0, 1);
    const reveal = isFront ? clamp(offset / away, 0, 1) : 0;
    if (progress === last.progress && pull === last.pull && reveal === last.reveal) return;
    if (isClock && progress !== last.progress) root.style.setProperty("--layered-card-progress", progress.toFixed(4));
    if (pull !== last.pull) for (const element of reducesMotion() ? [ring] : [back, ring]) element?.style.setProperty("--layered-card-pull", pull.toFixed(4));
    if (reveal !== last.reveal) back.style.setProperty("--layered-card-reveal", reveal.toFixed(4));
    if ((progress === 1) !== (last.progress === 1)) root.toggleAttribute("data-full", progress === 1);
    Object.assign(last, { progress, pull, reveal });
    onProgress?.({ progress, pull, reveal });
  };

  const setFront = (isOn: boolean): void => {
    if (isOn === isFront) return;
    isFront = isOn;
    root.toggleAttribute("data-front", isOn);
  };
  const poseOf = (place: number) => {
    const styles = [[card, { transform: `translate3d(0, ${-place}px, 0)` }] as const];
    return ring ? [...styles, [ring, { opacity: hasRing ? clamp((-place - 14) / 24, 0, 1) : 0 }] as const] : styles;
  };
  const moved = (place: number): void => {
    offset = Math.max(0, -place);
    report();
  };
  /** Moves the card only: keyframes, off the main thread. */
  const slide = springValue(0, { pose: poseOf, follow: moved });
  /** Crosses into the scroll position: drawn on every frame. */
  const glide = springValue(0, {
    draw(place) {
      if (place >= 0 && position !== "back") setFront(false);
      if (Math.abs(view.scrollTop - Math.max(0, place)) > 0.05) view.scrollTop = Math.max(0, place);
      for (const [element, styles] of poseOf(Math.min(0, place))) Object.assign(element.style, styles);
      moved(place);
    },
  });
  let active: SpringValue = slide;
  let target = 0;

  const placeNow = (): number => (active.isMoving ? active.get() : offset > 0 ? -offset : view.scrollTop);
  const put = (place: number): void => {
    active = glide;
    glide.set(place);
  };
  const rest = (): void => {
    root.removeAttribute("data-moving");
    if (offset > 0) return;
    setFront(false);
    hasRing = false;
    // A transform at rest would keep `position: fixed` inside the card from working.
    card.style.transform = "";
    if (ring) ring.style.opacity = "";
    arrive();
  };
  const stop = (): void => {
    active.stop();
  };
  const fly = (to: number, velocity = active.velocity(), spring = to === 0 ? SOFT : FIRM): void => {
    const place = placeNow();
    stop();
    target = to;
    active = place <= 0 && to <= 0 ? slide : glide;
    root.setAttribute("data-moving", "");
    active.set(place);
    active.to(to, { velocity, ...spring, onRest: rest });
  };

  /** Out of reach while it is away: focus and screen readers stay with the layer. */
  const setInert = (isOn: boolean): void => {
    const isFold = root.getAttribute("data-away") === "fold";
    const holder = holderOf(root.ownerDocument);
    const hadFocus = card.contains(holder) || part("close")?.contains(holder);
    const button = title?.querySelector<HTMLElement>("button") ?? title;
    for (const child of card.children) (child as HTMLElement).inert = isOn && !(isFold && child === title);
    button?.setAttribute("aria-expanded", String(position === "full"));
    if (hadFocus) moveFocus(isOn ? (part("close") ?? back) : button);
  };
  const settle = (next: LayeredCardPosition): void => {
    if (next === position) return;
    const was = position;
    position = next;
    root.setAttribute("data-position", next);
    if (was === "back" || next === "back") setInert(next === "back");
    else (title?.querySelector("button") ?? title)?.setAttribute("aria-expanded", String(next === "full"));
  };
  /** A person wants it there. */
  const ask = (next: LayeredCardPosition): boolean => {
    if (next === position) return true;
    if (options.onPositionChange?.(next) === false) return false;
    settle(next);
    return true;
  };
  /** The scroll has reached a place of its own: that is a fact, nobody is asked. */
  const arrive = (): void => {
    if (isFront || active.isMoving) return;
    const top = view.scrollTop;
    const next = top >= full - 1 ? "full" : top < 1 ? "rest" : position;
    if (next === position) return;
    // First here, then outside: the app may answer with `go(next)`, which must not start a flight into the scroll.
    settle(next);
    options.onPositionChange?.(next);
  };
  const placeOf = (next: LayeredCardPosition): number => (next === "back" ? -away : next === "full" ? full : 0);
  const go = (next: LayeredCardPosition, isInstant?: boolean, velocity?: number): void => {
    clearTimeout(quiet);
    settle(next);
    if (next === "back") {
      hasRing = false;
      setFront(true);
    }
    if (!isInstant) return fly(placeOf(next), velocity);
    stop();
    put(placeOf(next));
    rest();
  };

  const arm = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    root.toggleAttribute("data-armed", isOn);
    if (!options.isSilent) tick(isOn ? 14 : 6);
  };
  const setBusy = (isOn: boolean, velocity?: number): void => {
    if (isOn === isBusy) return;
    isBusy = isOn;
    root.toggleAttribute("data-refreshing", isOn);
    // Only a card that is low waits under the ring. Someone who reads, or has the layer in front, is not moved.
    if (isOn) {
      if (!isFront && position === "rest" && view.scrollTop < 1) {
        hasRing = true;
        fly(-HELD, velocity, SOFT);
      }
    } else if (offset > 0 && !isFront) fly(0);
    options.onRefreshingChange?.(isOn);
  };
  const refresh = (velocity?: number): void => {
    if (isBusy || isOver || isFront || !options.onRefresh) return;
    setBusy(true, velocity);
    const finish = (): void => {
      if (!isOver && !options.isRefreshing) setBusy(false);
    };
    let result: unknown;
    try {
      result = options.onRefresh();
    } catch (error) {
      finish();
      throw error;
    }
    // A failure stays with the app: `finally` passes it on.
    void Promise.resolve(result).finally(finish);
  };

  /** Let go at `velocity`, pixels per second, up is positive. */
  const letGo = (velocity: number): void => {
    const place = placeNow();
    const to = place + velocity * GLIDE;
    if (isFront) {
      const next = velocity <= 250 && place <= -away * 0.7 ? "back" : velocity > 250 && to > full * 0.6 ? "full" : "rest";
      return go(ask(next) ? next : position, false, velocity);
    }
    if (offset >= ARMED && velocity < 300 && options.onRefresh) return refresh(velocity);
    if (options.isSettling && to < full) {
      const next = to > full * (velocity > 0 ? 0.25 : 0.75) ? "full" : "rest";
      return go(ask(next) ? next : position, false, velocity);
    }
    if (to <= 20 || (place < 0 && velocity < 250)) return fly(0, velocity);
    fly(Math.min(to, view.scrollHeight - view.clientHeight), velocity, MOMENTUM);
  };

  /** Nothing between the pointer and the view can still go up. */
  const isAtTop = (event: Event): boolean => {
    for (let element = event.target as Element | null; element && element !== view; element = element.parentElement) if (element.scrollTop >= 1) return false;
    return view.scrollTop < 1;
  };
  /** A drag has the card. */
  let isHeld = false;
  /** Let go after a drag or a pull. */
  const release = (vy: number, isCancelled: boolean): void => {
    isHeld = isArmed = false;
    root.removeAttribute("data-armed");
    if (isCancelled) return isFront ? fly(placeOf(position), 0) : offset > 0 ? fly(0, 0) : letGo(0);
    // Past the mark the card is slower than the finger.
    letGo(clamp(-vy, -3500, 3500) * (offset > ARMED && !isFront ? 0.4 : 1));
  };
  const follow = (place: number): void => {
    active = slide;
    slide.set(place);
  };
  /** Ends the watch over a finger that scrolls: it may pull the card down once the scroll is at its top. */
  let leave: (() => void) | undefined;
  const watch = (press: PointerEvent): void => {
    leave?.();
    leave = pullOn(press, {
      scroller: view,
      canPull: (isMine) => !isBusy && !isFront && (isMine || !isHeld),
      onStart() {
        from = offset > 0 ? -wayOf(offset) : 0;
        stop();
        clearTimeout(quiet);
        hasRing = options.onRefresh !== undefined;
        root.setAttribute("data-moving", "");
      },
      onMove(distance) {
        // The scroll stays the browser's: only the card is moved.
        follow(-pulled(distance - from));
        if (options.onRefresh) arm(offset >= (isArmed ? ARMED - 10 : ARMED));
      },
      onBack() {
        arm(false);
        follow(0);
        rest();
      },
      onEnd: (isCancelled, velocity) => release(velocity, isCancelled),
    });
  };
  const drag = attachDrag(root, {
    axis: "y",
    canStart(event) {
      if (options.isSelectable && event.pointerType === "mouse") return false;
      if (event.pointerType !== "mouse" && !isFront && !isBusy) watch(event);
      return isFront || (!isBusy && (offset > 0 || isAtTop(event)));
    },
    canDrag: (_, dy) => isFront || offset > 0 || (dy > 0 && view.scrollTop < 1),
    onStart() {
      isHeld = true;
      const place = placeNow();
      stop();
      clearTimeout(quiet);
      // Caught in flight: it goes on from there.
      from = place < 0 && !isFront ? -wayOf(-place) : place;
      if (!isFront) hasRing = options.onRefresh !== undefined;
      root.setAttribute("data-moving", "");
    },
    onMove({ y }) {
      const place = from - y;
      if (isFront && place < -away) return put(-away - resist(-place - away, 60));
      put(place < 0 && !isFront ? -pulled(-place) : place);
      if (options.onRefresh && !isFront) arm(offset >= (isArmed ? ARMED - 10 : ARMED));
    },
    onEnd: ({ vy, isCancelled }) => release(vy, isCancelled),
  });

  /** The browser's own momentum reaches the resting place: its speed goes into a small swing instead of stopping dead. */
  let isTouched = false;
  let seen = { top: view.scrollTop, time: 0, speed: 0 };
  const scroll = (): void => {
    const top = view.scrollTop;
    const time = performance.now();
    const gap = time - seen.time;
    report();
    if (active.isMoving || isFront || isBusy || isTouched) seen = { top, time, speed: 0 };
    else {
      arrive();
      if (!active.isMoving && top <= 0 && seen.top > 0 && gap < 90 && seen.speed < -250) fly(0, Math.max(-950, seen.speed * 0.7));
      seen = { top, time, speed: gap > 0 && gap < 90 ? ((top - seen.top) / gap) * 1000 : 0 };
    }
    arrive();
  };
  /** A finger or a wheel takes the scroll over from a flight. A flight of the card alone goes on. */
  const take = (): void => {
    if (active.isMoving && placeNow() > 0) {
      stop();
      rest();
    }
  };
  const touch = (event: TouchEvent): void => {
    isTouched = event.touches.length > 0;
    if (event.type === "touchstart" && !title?.contains(event.target as Node)) take();
  };
  const releaseWheel = attachWheelPull(view, {
    canPull: (event) => !isBusy && !isFront && options.onRefresh !== undefined && isAtTop(event),
    onPull(way, isStep) {
      hasRing = true;
      root.setAttribute("data-moving", "");
      if (isStep) fly(-pulled(way));
      else {
        stop();
        put(-pulled(way));
      }
      arm(way >= ARMED);
    },
    onEnd() {
      const canLoad = isArmed;
      isArmed = false;
      root.removeAttribute("data-armed");
      if (canLoad) refresh(0);
      else fly(0, 0);
    },
  });
  /** In front the wheel carries the card back up; where it arrives the same turn goes on as a scroll. */
  let turned = -1000;
  let isInner = false;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  const canScroll = (event: WheelEvent): boolean => {
    for (let element = event.target as Element | null; element && element !== view; element = element.parentElement) {
      const room = event.deltaY < 0 ? element.scrollTop : element.scrollHeight - element.clientHeight - element.scrollTop;
      if (room >= 1 && /auto|scroll/.test(getComputedStyle(element).overflowY)) return true;
    }
    return false;
  };
  const wheel = (event: WheelEvent): void => {
    if (!isFront) return take();
    // Zoom, sideways, and what somebody else has used.
    if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const gap = event.timeStamp - turned;
    const isStep = isWheelStep(event, gap);
    turned = event.timeStamp;
    // What a turn does is decided when it begins: a list in the layer that can still go that way scrolls.
    if (gap > 400) isInner = canScroll(event);
    if (isInner) return;
    event.preventDefault();
    // On its way back: what is left of the momentum does not hold it.
    if (position !== "back") return;
    clearTimeout(quiet);
    const place = clamp((active.isMoving && isStep ? target : placeNow()) + wheelPixels(event), -away, 0);
    if (place === 0) return go(ask("rest") ? "rest" : "back");
    if (isStep) fly(place);
    else {
      stop();
      put(place);
    }
    quiet = setTimeout(letGo, isStep ? 320 : 140, 0);
  };
  const key = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || position !== "back" || event.defaultPrevented) return;
    event.preventDefault();
    if (ask("rest")) go("rest");
  };

  const passive = { passive: true };
  view.addEventListener("scroll", scroll, passive);
  for (const name of ["touchstart", "touchend", "touchcancel"] as const) view.addEventListener(name, touch, passive);
  view.addEventListener("wheel", wheel, { passive: false });
  root.addEventListener("keydown", key);
  const resize = new ResizeObserver(() => {
    const wasFull = last.progress === 1;
    measure();
    if (!active.isMoving && position !== "rest" && !root.hasAttribute("data-moving")) {
      if (position === "back") go("back", true);
      else if (wasFull && view.scrollTop < full) {
        put(full);
        rest();
      }
    }
    report();
  });
  resize.observe(view);
  measure();
  if (position !== "rest") {
    const first = position;
    position = "rest";
    go(first, true);
  } else if (isBusy) {
    active.set(-HELD);
    root.setAttribute("data-moving", "");
  } else report();

  const self: LayeredCardController = {
    get position() {
      return position;
    },
    get isRefreshing() {
      return isBusy;
    },
    go(next, { isInstant } = {}) {
      if (next !== position) go(next, isInstant);
    },
    toggle() {
      const isUp = active.isMoving ? target > 0 : last.progress > 0.5;
      const next = isFront ? (position === "back" ? "rest" : "back") : isUp ? "rest" : "full";
      // It waits under the ring.
      if (isBusy && offset > 0 && !isFront) return;
      // Halfway the position is still the last one it had: going there is no change, but the card has to move.
      if (ask(next)) go(next);
    },
    refresh: () => refresh(),
    setRefreshing: (isOn) => setBusy(isOn),
    press: drag.press,
    cancel() {
      leave?.();
      drag.cancel();
    },
    destroy() {
      isOver = true;
      leave?.();
      drag.destroy();
      releaseWheel();
      clearTimeout(quiet);
      stop();
      resize.disconnect();
      view.removeEventListener("scroll", scroll);
      for (const name of ["touchstart", "touchend", "touchcancel"] as const) view.removeEventListener(name, touch);
      view.removeEventListener("wheel", wheel);
      root.removeEventListener("keydown", key);
      for (const name of ["data-moving", "data-armed", "data-full"]) root.removeAttribute(name);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
