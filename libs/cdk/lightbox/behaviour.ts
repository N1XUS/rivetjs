// Ported from yet-another-react-lightbox (src/modules/Controller/{Controller.tsx,usePointerSwipe.ts,useWheelSwipe.ts,
// usePreventWheelDefaults.ts}, src/modules/Navigation/{useKeyboardNavigation.ts,useNavigationState.ts}, v3.32.2), MIT,
// © Igor Danchenko.
// Rivet:
// - Motion = springs (`../gestures/spring`, keyframes that run while the page is busy): the carousel track sideways and the pulled slide
//   (YARL: FLIP keyframe animations with CSS easings). Navigation keeps the visual position (the track jumps by the slide step the re-keyed
//   slides moved) and settles to 0 with the speed the finger had; a track that still moves can be caught. Reduced motion
//   (`prefers-reduced-motion: reduce`) jumps.
// - Buttons, keys and thumbnails turn the page the short way (`turnPage`): both pictures move at most 160 px, one fades out before the other
//   fades in. A whole page in a third of a second is up to 300 px per frame on a wide screen, which looks like missing frames.
// - Gestures (Rivet, spec 2026-12-24-dialogs-design): one to one from 8 px on, no jump (30 px when they begin on a button: a tap is never
//   lost), resistance past the ends of a finite carousel and against a pull that does not close; a page turns where the finger would have
//   thrown it, once for every quick swipe, a pull closes past 110 px, speed included. Wheel swipe intent 30 px / 20 % finish / inertia filter, keyboard throttle for a
//   key that is held (navigation or swipe duration) / 2, RTL mirrored: YARL's.
// - The dimmed page follows a pull: with `motion` its light (`lightboxFlights`), else `--rv-lightbox-pull-opacity` on the container.
// - DOM-agnostic state, handlers bound by the parts (resumable inline arrows call these functions); the per-container
//   runtime (motions, pointers, timers) lives in a WeakMap keyed by the container element — never serialized.
// - Escape and focus containment / restoration belong to the cdk overlay (`ModalOverlay`); `closeLightbox` closes the
//   overlay state the root keeps in `state.overlay`.
// - Media controls: a pointer down within 40 px of the bottom of a `<video controls>` never starts a swipe (YARL: WebKit
//   only), so the scrubber works in every browser.
import { batch, untrack } from "@rivetjs/reactivity";
import { springValue, type SpringValue } from "../gestures/spring.ts";
import { clamp, resist } from "../gestures/utils.ts";
import { closeOverlay } from "../state/overlays.ts";
import {
  calculatePreload,
  getSlideIndex,
  lengthPx,
  lightboxNavigation,
  lightboxSlides,
  parseLength,
  round,
  setLightboxGlobalIndex,
  type LightboxState,
} from "./state.ts";
import type { LightboxFlight } from "./motion.ts";

/** A finger that moved less has not decided yet. */
const SLOP = 8;
/** The same on a button. */
const CONTROL_SLOP = 30;
/** Where a page turns: this part of its width, but never more pixels than a flick on a wide screen has. */
const TURN = 0.4;
const FAR = 200;
/** How far a thrown page flies on, in seconds of its speed. */
const THROW = 0.16;
/** A pull closes past this many pixels, the way it would still go included. */
const PULL = 110;
const PULL_THROW = 0.12;
/** Milliseconds of a gesture that say how fast it is. */
const RECENT = 90;
const PULL_MIN_OPACITY = 0.5;
/** The short way of a page: this many pixels, on a small screen this part of its width. */
const WAY = 160;
const WAY_PART = 0.22;
/** How long the short way takes unless the app says it, in milliseconds. */
const WAY_MS = 420;
/** One picture is gone before the next one comes: fades out, waits, fades in, in milliseconds. */
const FADE_OUT = 100;
const FADE_WAIT = 66;
const FADE_IN = 117;
const PULL_OPACITY_THRESHOLD = 60;

interface PointerSample {
  id: number;
  x: number;
  y: number;
  target: EventTarget | null;
  /** Pixels before it is a gesture. */
  slop: number;
}

/** A slide on the short way: how far from the middle (px, physical x) and how visible. */
interface Seen {
  x: number;
  opacity: number;
}

/** A page that turns the short way. */
interface Turn {
  into: HTMLElement;
  out: HTMLElement | undefined;
  /** Where `into` and `out` are from the middle and how visible, `ms` after the start. */
  seen: (ms: number) => [into: Seen, out: Seen];
  value: SpringValue;
  start: number;
  /** `out` was taken out of the page by the move and lies there again until it is gone. */
  isBorrowed: boolean;
}

interface Controller {
  container: HTMLElement;
  turn: Turn | undefined;
  /** A page that is about to turn: the slide that was shown and its position. */
  turning: { out: HTMLElement | null; position: number } | undefined;
  /** Track offset (px, physical x). */
  x: SpringValue;
  /** Pull offset (px), of `pulled`. */
  y: SpringValue;
  /** The slide that is pulled, how far it went sideways, and how far down it was then: it goes back in a straight line. */
  pulled: HTMLElement | undefined;
  side: number;
  held: number;
  /** The last moments of the gesture. */
  trace: { time: number; x: number; y: number }[];
  pointers: PointerSample[];
  active: number | undefined;
  gesture: "swipe" | "pull" | undefined;
  /** What the finger added, and where the track or the slide was when it took it. */
  offset: number;
  base: number;
  baseSide: number;
  /** Wheel swipe (YARL useWheelSwipe refs). */
  wheel: {
    offset: number;
    intent: number;
    inertia: number;
    start: number;
    swiping: boolean;
    timers: Record<string, ReturnType<typeof setTimeout> | undefined>;
  };
  lastKey: number;
  installed: boolean;
}

const controllers = new WeakMap<Element, Controller>();

/** Events a plugin handled (Zoom pans / zooms): the core swipe, wheel and arrow navigation skip them (YARL stopPropagation). */
export const lightboxHandled = new WeakSet<Event>();

/** The motion of an open lightbox, by its container: it dims the page while a slide is pulled. */
export const lightboxFlights = new WeakMap<Element, LightboxFlight>();

const doc = (): Document | undefined => globalThis.document;

/** The lightbox container element (`<id>-container`). */
export const lightboxContainer = (state: LightboxState): HTMLElement | null => doc()?.getElementById(`${state.id}-container`) ?? null;
/** The carousel track element (`<id>-carousel`). */
export const lightboxCarousel = (state: LightboxState): HTMLElement | null => doc()?.getElementById(`${state.id}-carousel`) ?? null;

/** Whether animations jump (`prefers-reduced-motion: reduce`). */
export function lightboxReducesMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const isRTL = (el: Element): boolean => typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";

const moved = (value: number): string => `${round(value, 2)}px`;

/** Without `motion` the page is dimmed less by a style of its own. */
function dimPage(c: Controller, state: LightboxState, y: number): void {
  if (lightboxFlights.has(c.container)) return;
  const ctl = state.controller;
  const pull = (ctl.closeOnPullDown && y > 0) || (ctl.closeOnPullUp && y < 0) ? Math.abs(y) : 0;
  const opacity = Math.min(Math.max(round(1 - (pull / PULL_OPACITY_THRESHOLD) * (1 - PULL_MIN_OPACITY), 2), PULL_MIN_OPACITY), 1);
  if (opacity < 1) c.container.style.setProperty("--rv-lightbox-pull-opacity", String(opacity));
  else c.container.style.removeProperty("--rv-lightbox-pull-opacity");
}

/** The runtime controller of a lightbox (created on first use; `undefined` before the container exists). */
export function lightboxController(state: LightboxState): Controller | undefined {
  const container = lightboxContainer(state);
  if (!container) return undefined;
  let c = controllers.get(container);
  if (c) return c;
  const created: Controller = {
    container,
    turn: undefined,
    turning: undefined,
    x: springValue(0, {
      pose: (x) => {
        const track = lightboxCarousel(state);
        return track ? [[track, { transform: `translate3d(${moved(x)}, 0, 0)` }]] : [];
      },
    }),
    y: springValue(0, {
      pose: (y) => {
        const { pulled, side, held } = created;
        if (!pulled) return [];
        // It gets a little smaller in the hand: it is on its way out.
        const size = lightboxFlights.has(container) ? 1 - clamp(Math.abs(y), 0, 400) / 1400 : 1;
        return [[pulled, { transform: `translate(${moved(held ? (side * y) / held : side)}, ${moved(y)}) scale(${round(size, 4)})` }]];
      },
    }),
    pulled: undefined,
    side: 0,
    held: 0,
    trace: [],
    pointers: [],
    active: undefined,
    gesture: undefined,
    offset: 0,
    base: 0,
    baseSide: 0,
    wheel: { offset: 0, intent: 0, inertia: 0, start: 0, swiping: false, timers: {} },
    lastKey: 0,
    installed: false,
  };
  c = created;
  controllers.set(container, c);
  return c;
}

/** Nothing of a motion is left on an element that stands where it belongs. */
function settle(state: LightboxState, c: Controller): void {
  if (!c.x.isMoving && c.x.get() === 0) {
    lightboxCarousel(state)?.style.removeProperty("transform");
    untrack(() => state.trail.set(0));
  }
  if (!c.y.isMoving && c.y.get() === 0) {
    c.pulled?.style.removeProperty("transform");
    c.pulled = undefined;
    dimPage(c, state, 0);
  }
  if (!c.x.isMoving && !c.y.isMoving && !c.turn && !c.turning && !c.gesture) untrack(() => state.gesture.set(undefined));
}

/** Closes the lightbox (no-op inline). */
export function closeLightbox(state: LightboxState): void {
  if (state.overlay) closeOverlay(state.overlay);
}

/** Width of the carousel track (0 before layout). */
function trackWidth(state: LightboxState): number {
  return lightboxCarousel(state)?.clientWidth ?? lightboxContainer(state)?.clientWidth ?? 0;
}

/** Distance between two neighbouring slides in px (width + spacing). */
export function lightboxStep(state: LightboxState): number {
  const width = trackWidth(state);
  return width + lengthPx(state.carousel.spacing, width);
}

/** YARL `isSwipeValid`: a finite carousel cannot swipe past its ends (`offset` in physical px). */
function isSwipeValid(state: LightboxState, offset: number, rtl: boolean): boolean {
  const count = lightboxSlides(state).length;
  if (count < 2) return false;
  if (!state.carousel.finite) return true;
  const current = getSlideIndex(untrack(state.globalIndex), count);
  const value = (rtl ? -1 : 1) * offset;
  return !((value > 0 && current === 0) || (value < 0 && current === count - 1));
}

/**
 * Back to its place, in about `ms` milliseconds (0: at once), with the speed it has or is given. A swipe of 500 ms is what the Photos
 * app of an iPhone does (measured there: pace 15): it goes on as fast as the finger was, is halfway after 0.11 s and ends softly.
 */
function rest(state: LightboxState, c: Controller, value: SpringValue, ms: number, velocity?: number): void {
  const onRest = () => settle(state, c);
  // Faster than this it is a jump, and a spring that cannot be computed.
  const pace = Math.min(60, (value === c.x ? 7500 : 12000) / ms);
  if (ms > 0) value.to(0, { velocity, stiffness: pace * pace, damping: 2 * pace, onRest });
  else {
    value.set(0);
    onRest();
  }
}

/** Ends the short way: every slide is where it belongs. */
function endTurn(c: Controller): void {
  const { turn } = c;
  if (!turn) return;
  c.turn = undefined;
  turn.value.stop();
  for (const slide of [turn.into, turn.out]) {
    slide?.style.removeProperty("transform");
    slide?.style.removeProperty("opacity");
  }
  if (turn.isBorrowed) turn.out?.remove();
}

/** The same for the motion that closes it, which moves the slides itself. */
export function endLightboxTurn(container: Element): void {
  const c = controllers.get(container);
  if (c) endTurn(c);
}

const px = (value: number): string => `translate3d(${moved(value)}, 0, 0)`;

/** The slide that is current now comes a short way from the side it was on, the one shown before leaves to the other side. */
function turnPage(state: LightboxState, c: Controller, ms: number): void {
  const { turning } = c;
  c.turning = undefined;
  // The slides have to stand on their new places, also after the first press on a page, whose changes come a task later.
  batch(() => {});
  const track = lightboxCarousel(state);
  const into = track?.querySelector<HTMLElement>("[data-lightbox-slide][data-current]");
  const steps = turning ? untrack(state.globalIndex) - turning.position : 0;
  let out = turning?.out ?? undefined;
  if (!track || !into || !steps || into === out) return settle(state, c);

  const before = c.turn;
  const [wasInto, wasOut] = before ? before.seen(performance.now() - before.start) : [];
  const seenOf = (slide: HTMLElement | undefined): Seen | undefined =>
    !slide ? undefined : slide === before?.into ? wasInto : slide === before?.out ? wasOut : undefined;
  const from = seenOf(into);
  const left = seenOf(out) ?? { x: 0, opacity: 1 };
  endTurn(c);

  const sign = isRTL(c.container) ? -1 : 1;
  const way = sign * Math.sign(steps) * Math.min(WAY, trackWidth(state) * WAY_PART);
  let place = -sign * steps * lightboxStep(state);
  const isBorrowed = !!out && !out.isConnected;
  if (out && isBorrowed) {
    // A thumbnail far away: the slide is no longer drawn. A picture can be shown again, what plays would load again.
    if (out.querySelector("iframe, video, object, embed")) out = undefined;
    else {
      out.removeAttribute("data-lightbox-slide");
      out.removeAttribute("data-current");
      out.inert = true;
      out.style.insetInlineStart = "0";
      place = 0;
      track.append(out);
    }
  }

  const begin = from ?? { x: way, opacity: 0 };
  const wait = from?.opacity ? 0 : FADE_WAIT;
  const at = (share: number, time: number): [Seen, Seen] => [
    { x: begin.x * share, opacity: share ? Math.min(1, begin.opacity + (1 - begin.opacity) * clamp((time - wait) / FADE_IN, 0, 1)) : 1 },
    { x: left.x * share - way * (1 - share), opacity: share ? left.opacity * clamp(1 - time / FADE_OUT, 0, 1) : 0 },
  ];
  const value = springValue(way, {
    pose: (offset, time) => {
      const [a, b] = at(offset / way, time);
      const poses: [HTMLElement, Record<string, string | number>][] = [[into, { transform: px(a.x), opacity: round(a.opacity, 3) }]];
      if (out) poses.push([out, { transform: px(b.x - place), opacity: round(b.opacity, 3) }]);
      return poses;
    },
  });
  const turn: Turn = { into, out, value, start: performance.now(), isBorrowed: isBorrowed && !!out, seen: (time) => at(value.get() / way, time) };
  c.turn = turn;
  const pace = Math.min(60, 12000 / ms);
  value.to(0, {
    velocity: 0,
    stiffness: pace * pace,
    damping: 2 * pace,
    onRest() {
      if (c.turn !== turn) return;
      endTurn(c);
      settle(state, c);
    },
  });
}

/**
 * Pauses media of slides that are no longer current and autoplays the current slide's `video[data-autoplay]` (YARL Video
 * plugin: pause on leave, autoplay when viewed). DOM-driven (no effect), so resumed / inline pages run nothing at load.
 */
export function syncLightboxMedia(state: LightboxState): void {
  const container = lightboxContainer(state);
  if (!container) return;
  for (const video of container.querySelectorAll<HTMLVideoElement>("[data-lightbox-slide]:not([data-current]) video")) if (!video.paused) video.pause();
  const current = container.querySelector<HTMLVideoElement>("[data-lightbox-slide][data-current] video[data-autoplay]");
  if (current && current.paused) current.play()?.catch(() => {});
}

/** After a slide change (bindings flushed): refocus the container when focus sits in a slide that moved off screen or on
 * a button that became disabled (YARL CarouselSlide `focus()` effect + `useLoseFocus`), sync media. */
function afterNavigate(state: LightboxState): void {
  queueMicrotask(() => {
    syncLightboxMedia(state);
    const container = lightboxContainer(state);
    if (container) {
      // Thumbnails: keep the current one in view (YARL ThumbnailsTrack offset animation).
      container
        .querySelector("[data-lightbox-thumbnail][data-current]")
        ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: lightboxReducesMotion() ? "auto" : "smooth" });
      // Plugins that run while active (Slideshow) listen for this.
      container.dispatchEvent(new (container.ownerDocument.defaultView ?? globalThis).CustomEvent("rv-lightbox-view"));
    }
    const active = doc()?.activeElement as HTMLElement | null | undefined;
    if (!container || !active || !container.contains(active) || active === container) return;
    const slide = active.closest("[data-lightbox-slide]");
    if ((slide && !slide.hasAttribute("data-current")) || active.matches(":disabled")) container.focus({ preventScroll: true });
  });
}

/**
 * Navigates by `increment` slides (YARL `swipe` action): the current index changes at once. With `ms` (a swipe) the track jumps by the
 * distance the slides moved and settles to its rest position (`velocity` = px / s of the finger); without it (a button, a key) the page
 * turns the short way, unless the track is still moving from a swipe.
 */
export function lightboxNavigate(state: LightboxState, increment: number, ms?: number, velocity?: number): void {
  if (!increment) return;
  const count = untrack(() => lightboxSlides(state)).length;
  if (!count) return;
  const nav = untrack(() => lightboxNavigation(state));
  if ((increment < 0 && nav.prevDisabled) || (increment > 0 && nav.nextDisabled)) return;
  let target = untrack(state.globalIndex) + increment;
  if (state.carousel.finite) {
    const current = getSlideIndex(untrack(state.globalIndex), count);
    target = untrack(state.globalIndex) + Math.max(-current, Math.min(count - 1 - current, increment));
  }
  const steps = target - untrack(state.globalIndex);
  const c = lightboxController(state);
  const { navigation, swipe } = state.animation;
  const isShort = !!c && ms === undefined && Math.abs(c.x.get()) < SLOP;
  if (isShort && steps) c.turning ??= { out: c.container.querySelector<HTMLElement>("[data-lightbox-slide][data-current]"), position: target - steps };
  setLightboxGlobalIndex(state, target);
  untrack(() => state.on.onView?.({ index: getSlideIndex(target, count) }));
  if (isShort) {
    c.x.set(0);
    c.y.set(0);
    const time = navigation ?? Math.min(swipe, WAY_MS);
    if (time > 0 && !lightboxReducesMotion()) {
      state.gesture.set("animation");
      queueMicrotask(() => {
        if (c.turning) turnPage(state, c, time);
      });
    } else {
      c.turning = undefined;
      endTurn(c);
    }
    settle(state, c);
  } else if (c) {
    endTurn(c);
    const sign = isRTL(c.container) ? -1 : 1;
    const speed = velocity ?? c.x.velocity();
    const step = lightboxStep(state);
    c.x.set(c.x.get() + sign * steps * step);
    // Swipes that come faster than pages settle: what the track still shows stays drawn, and one more for a finger that pulls it back.
    const behind = (-sign * c.x.get()) / step;
    const pages = Math.ceil(Math.abs(behind)) + 1;
    untrack(() => state.trail.set(pages > calculatePreload(state.carousel, count, 1) + 1 ? Math.sign(behind) * pages : 0));
    state.gesture.set("animation");
    rest(state, c, c.x, ms ?? navigation ?? swipe, speed);
  }
  afterNavigate(state);
}

/** Previous slide (YARL `prev`, `count` slides). */
export const lightboxPrev = (state: LightboxState, count = 1): void => lightboxNavigate(state, -count);
/** Next slide (YARL `next`). */
export const lightboxNext = (state: LightboxState, count = 1): void => lightboxNavigate(state, count);

/** Jumps to slide `index` (shortest way round when not finite), animated. */
export function lightboxGoTo(state: LightboxState, index: number): void {
  const count = untrack(() => lightboxSlides(state)).length;
  if (!count) return;
  const current = getSlideIndex(untrack(state.globalIndex), count);
  let delta = getSlideIndex(index, count) - current;
  if (!state.carousel.finite && Math.abs(delta) > count / 2) delta -= Math.sign(delta) * count;
  lightboxNavigate(state, delta);
}

/** Syncs the rendered slide with the controlled `index` (external change: jump, no animation). */
export function syncLightboxIndex(state: LightboxState): void {
  const count = lightboxSlides(state).length;
  const index = state.index.value();
  untrack(() => {
    const g = state.globalIndex();
    if (count && getSlideIndex(g, count) !== getSlideIndex(index, count)) {
      state.globalIndex.set(g - getSlideIndex(g, count) + getSlideIndex(index, count));
      if (!doc()) return;
      const c = lightboxController(state);
      if (c) {
        endTurn(c);
        c.turning = undefined;
        for (const value of [c.x, c.y]) value.set(0);
        settle(state, c);
      }
      afterNavigate(state);
    }
  });
}

/** Focuses the container (YARL `focus`). */
export function focusLightbox(state: LightboxState): void {
  lightboxContainer(state)?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------------------------------------
 * Pointer swipe / pull (YARL usePointerSwipe)
 * ----------------------------------------------------------------------------------------------*/

function clearPointer(c: Controller, id: number): void {
  if (c.active === id) {
    c.active = undefined;
    c.gesture = undefined;
  }
  c.pointers = c.pointers.filter((p) => p.id !== id);
}

function isMediaControls(event: PointerEvent): boolean {
  const target = event.target;
  if (!(target instanceof HTMLMediaElement) || !target.controls) return false;
  return target.getBoundingClientRect().bottom - event.clientY < 40;
}

const isControl = (target: EventTarget | null): boolean =>
  target instanceof Element && !!target.closest("button, a[href], input, select, textarea, [role=slider], [contenteditable]");

/** `pointerdown` on the container. */
export function lightboxPointerDown(state: LightboxState, event: PointerEvent): void {
  const c = lightboxController(state);
  if (!c) return;
  ensureLightbox(state);
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (isMediaControls(event)) return;
  clearPointer(c, event.pointerId);
  const slop = isControl(event.target) ? CONTROL_SLOP : SLOP;
  c.pointers.push({ id: event.pointerId, x: event.clientX, y: event.clientY, target: event.target, slop });
  // A second pointer (pinch) cancels a running swipe / pull.
  if (c.pointers.length > 1) {
    if (c.active !== undefined) cancelGesture(state, c);
    return;
  }
  // What still moves is caught where it is.
  if (slop !== SLOP || untrack(state.zoom) > 1 || untrack(state.isFlying)) return;
  // The last pixels of a swipe are not worth catching: a pull or a tap can begin.
  if (c.x.isMoving && Math.abs(c.x.get()) >= SLOP && !state.controller.disableSwipeNavigation) startGesture(state, c, event, "swipe");
  else if (c.y.isMoving) startGesture(state, c, event, "pull");
}

function startGesture(state: LightboxState, c: Controller, event: PointerEvent, gesture: "swipe" | "pull"): void {
  c.active = event.pointerId;
  c.gesture = gesture;
  c.offset = 0;
  c.trace = [];
  if (c.turn) {
    // The finger takes over the picture that comes, where it is.
    const [{ x }] = c.turn.seen(performance.now() - c.turn.start);
    endTurn(c);
    if (gesture === "swipe") c.x.set(x);
  }
  if (gesture === "swipe") {
    c.x.stop();
    c.base = c.x.get();
  } else {
    c.y.stop();
    c.base = c.y.get();
    c.baseSide = c.pulled && c.held ? (c.side * c.base) / c.held : 0;
    c.pulled ??= c.container.querySelector<HTMLElement>("[data-lightbox-slide][data-current]") ?? undefined;
  }
  state.gesture.set(gesture);
  try {
    c.container.setPointerCapture(event.pointerId);
  } catch {
    // pointer already released
  }
}

function cancelGesture(state: LightboxState, c: Controller): void {
  const gesture = c.gesture;
  c.active = undefined;
  c.gesture = undefined;
  c.offset = 0;
  if (gesture === "swipe") rest(state, c, c.x, state.animation.swipe, 0);
  if (gesture === "pull") putBack(state, c, 0);
}

/** The slide was let go too early to close. */
function putBack(state: LightboxState, c: Controller, velocity: number): void {
  lightboxFlights.get(c.container)?.lightTo(1);
  dimPage(c, state, 0);
  rest(state, c, c.y, state.animation.fade * 2, velocity);
}

const closesAt = (state: LightboxState, y: number): boolean => (y > 0 ? state.controller.closeOnPullDown : state.controller.closeOnPullUp);

/** How fast the finger is, in px / s. */
function speedOf(c: Controller, time: number): { x: number; y: number } {
  const recent = c.trace.filter((sample) => time - sample.time <= RECENT);
  const first = recent[0],
    last = recent.at(-1);
  if (!first || !last || first === last) return { x: 0, y: 0 };
  const seconds = Math.max(16, last.time - first.time) / 1000;
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}

/** `pointermove` on the container. */
export function lightboxPointerMove(state: LightboxState, event: PointerEvent): void {
  const c = lightboxController(state);
  if (!c) return;
  const pointer = c.pointers.find((p) => p.id === event.pointerId);
  if (!pointer) return;
  if (event.buttons === 0) {
    // Released over an opaque element / out-of-order events (YARL #48, #59).
    if (c.active === event.pointerId) lightboxPointerUp(state, event);
    else clearPointer(c, event.pointerId);
    return;
  }
  // Zoomed in or pinching: the Zoom plugin pans / zooms.
  if (untrack(state.zoom) > 1 || c.pointers.length > 1) return;
  // It is still opening: the gesture begins when the picture is there.
  if (untrack(state.isFlying)) return void Object.assign(pointer, { x: event.clientX, y: event.clientY });
  let dx = event.clientX - pointer.x;
  let dy = event.clientY - pointer.y;
  if (c.active === undefined) {
    if (Math.hypot(dx, dy) < pointer.slop) return;
    const isSwipe = Math.abs(dx) > Math.abs(dy);
    if (isSwipe ? state.controller.disableSwipeNavigation : !(state.controller.closeOnPullDown || state.controller.closeOnPullUp)) return;
    // From here on, so that nothing jumps under the finger.
    pointer.x += isSwipe ? Math.sign(dx) * pointer.slop : dx;
    pointer.y += isSwipe ? dy : Math.sign(dy) * pointer.slop;
    dx = event.clientX - pointer.x;
    dy = event.clientY - pointer.y;
    startGesture(state, c, event, isSwipe ? "swipe" : "pull");
  }
  if (c.active !== event.pointerId) return;
  c.trace.push({ time: event.timeStamp, x: event.clientX, y: event.clientY });
  if (c.trace.length > 40) c.trace.shift();
  if (c.gesture === "swipe") {
    c.offset = dx;
    const x = c.base + dx;
    c.x.set(isSwipeValid(state, x, isRTL(c.container)) ? x : resist(x, trackWidth(state) * 0.6));
    return;
  }
  c.offset = dy;
  const y = c.base + dy;
  c.held = closesAt(state, y) ? y : resist(y, 120);
  c.side = c.baseSide + dx;
  c.y.set(c.held);
  dimPage(c, state, c.held);
  lightboxFlights.get(c.container)?.light(closesAt(state, y) ? 1 - clamp(Math.abs(y), 0, 320) / 420 : 1);
}

/** `pointerup` / `pointercancel` on the container. */
export function lightboxPointerUp(state: LightboxState, event: PointerEvent): void {
  const c = lightboxController(state);
  if (!c) return;
  const pointer = c.pointers.find((p) => p.id === event.pointerId);
  if (pointer) {
    if (c.active === event.pointerId) {
      if (event.type === "pointercancel") cancelGesture(state, c);
      else release(state, c, event);
    } else if (event.type === "pointerup") {
      // A click: close on the backdrop (the slide box or a media wrapper, not the media).
      const target = event.target;
      if (
        state.controller.closeOnBackdropClick &&
        target instanceof Element &&
        target === pointer.target &&
        (target.hasAttribute("data-lightbox-slide") || target.hasAttribute("data-lightbox-backdrop"))
      )
        closeLightbox(state);
    }
  }
  clearPointer(c, event.pointerId);
}

/** The finger lets go: on, back or closed. */
function release(state: LightboxState, c: Controller, event: PointerEvent): void {
  const { gesture, offset } = c;
  const speed = speedOf(c, event.timeStamp);
  c.active = undefined;
  c.gesture = undefined;
  c.offset = 0;
  if (gesture === "swipe") {
    // What this finger did counts, not how far the page still has to go: every quick swipe is a page, also when it catches the one before.
    const goal = offset + speed.x * THROW;
    let side = Math.sign(goal) === Math.sign(offset) && Math.abs(goal) > Math.min(TURN * trackWidth(state), FAR) ? Math.sign(goal) : 0;
    // Caught and put down again: the nearest one. A tap that only caught it: on to where it was going.
    if (!side && c.base && Math.abs(offset) >= 1 && Math.abs(c.x.get()) > lightboxStep(state) / 2) side = Math.sign(c.x.get());
    const rtl = isRTL(c.container);
    if (side && isSwipeValid(state, side, rtl)) lightboxNavigate(state, (rtl ? -1 : 1) * side > 0 ? -1 : 1, state.animation.swipe, speed.x);
    else {
      state.gesture.set("animation");
      rest(state, c, c.x, state.animation.swipe, speed.x);
    }
    return;
  }
  const y = c.y.get();
  const goal = y + speed.y * PULL_THROW;
  if (!closesAt(state, y) || Math.sign(goal) !== Math.sign(y) || Math.abs(goal) <= PULL) return putBack(state, c, speed.y);
  // With `motion` it comes back while it flies into the small one; else it fades where it is.
  if (lightboxFlights.has(c.container)) rest(state, c, c.y, state.animation.fade * 2, speed.y);
  closeLightbox(state);
  queueMicrotask(() => {
    // The app keeps it open.
    if (untrack(() => state.overlay?.isOpen())) putBack(state, c, c.y.velocity());
  });
}

/* ------------------------------------------------------------------------------------------------
 * Keyboard (YARL useKeyboardNavigation)
 * ----------------------------------------------------------------------------------------------*/

/** `keydown` on the container: ArrowLeft / ArrowRight (mirrored in RTL), throttled while held. Escape is the overlay's. */
export function lightboxKeyDown(state: LightboxState, event: KeyboardEvent): void {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  // The Zoom plugin pans with the arrows while zoomed in (it marks the event handled).
  if (lightboxHandled.has(event) || untrack(state.zoom) > 1) return;
  const c = lightboxController(state);
  event.stopPropagation();
  const throttle = (state.animation.navigation ?? Math.min(state.animation.swipe, WAY_MS)) / 2;
  const now = Date.now();
  if (c) {
    // A key that is held; every press counts.
    if (event.repeat && now - c.lastKey < throttle) return;
    c.lastKey = now;
  }
  const rtl = c ? isRTL(c.container) : false;
  const prev = event.key === "ArrowLeft" ? !rtl : rtl;
  if (prev) lightboxPrev(state);
  else lightboxNext(state);
}

/* ------------------------------------------------------------------------------------------------
 * Wheel (YARL useWheelSwipe + usePreventWheelDefaults)
 * ----------------------------------------------------------------------------------------------*/

function wheelSwipe(state: LightboxState, c: Controller, event: WheelEvent): void {
  if (event.ctrlKey) return; // zoom
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) return; // pan-y
  if (untrack(state.zoom) > 1) return;
  const w = c.wheel;
  const width = trackWidth(state);
  const swipeMs = state.animation.swipe;
  const setInertia = (inertia: number) => {
    w.inertia = inertia;
    clearTimeout(w.timers.inertia);
    w.timers.inertia =
      inertia > 0
        ? setTimeout(() => {
            w.inertia = 0;
            w.timers.inertia = undefined;
          }, 300)
        : undefined;
  };
  if (!w.swiping) {
    if (c.gesture || untrack(state.gesture) === "animation") {
      setInertia(event.deltaX);
      return;
    }
    if (Math.abs(event.deltaX) <= 1.2 * Math.abs(w.inertia)) {
      setInertia(event.deltaX);
      return;
    }
    if (!isSwipeValid(state, -event.deltaX, isRTL(c.container))) return;
    w.intent += event.deltaX;
    clearTimeout(w.timers.intent);
    if (Math.abs(w.intent) > 30) {
      w.intent = 0;
      setInertia(0);
      w.start = Date.now();
      w.swiping = true;
      w.offset = 0;
      c.x.stop();
      c.base = c.x.get();
      state.gesture.set("swipe");
    } else {
      const intent = w.intent;
      w.timers.intent = setTimeout(() => {
        w.timers.intent = undefined;
        if (intent === w.intent) w.intent = 0;
      }, swipeMs);
    }
    return;
  }
  let offset = w.offset - event.deltaX;
  offset = Math.min(Math.abs(offset), width) * Math.sign(offset);
  w.offset = offset;
  c.x.set(c.base + offset);
  clearTimeout(w.timers.reset);
  if (Math.abs(offset) > 0.2 * width) {
    setInertia(event.deltaX);
    w.swiping = false;
    w.offset = 0;
    const rtl = isRTL(c.container);
    lightboxNavigate(state, (rtl ? -1 : 1) * offset > 0 ? -1 : 1, swipeMs);
    return;
  }
  w.timers.reset = setTimeout(() => {
    w.timers.reset = undefined;
    if (w.swiping && w.offset === offset) {
      w.swiping = false;
      w.offset = 0;
      rest(state, c, c.x, swipeMs / 2);
    }
  }, 2 * swipeMs);
}

/**
 * Installs the browser-only listeners (non-passive `wheel`) once per container: called when the lightbox opens and from
 * the first pointer / focus interaction of an inline lightbox (nothing runs on a resumed page before that).
 */
export function ensureLightbox(state: LightboxState): void {
  const c = lightboxController(state);
  if (!c || c.installed) return;
  c.installed = true;
  c.container.addEventListener(
    "wheel",
    (event: WheelEvent) => {
      const { preventDefaultWheelX, preventDefaultWheelY } = state.controller;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if ((horizontal && preventDefaultWheelX) || (!horizontal && preventDefaultWheelY) || event.ctrlKey) event.preventDefault();
      if (lightboxHandled.has(event)) return;
      wheelSwipe(state, c, event);
    },
    { passive: false },
  );
}

/** `padding` / `spacing` of the carousel as CSS (`calc` of px + % of the carousel width). */
export function lightboxLengthCss(value: Parameters<typeof parseLength>[0]): string {
  const v = parseLength(value);
  return `calc(${v.pixel ?? 0}px + ${v.percent ?? 0}%)`;
}
