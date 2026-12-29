import { clamp, directionOf, moveFocus, springValue, targetOf, tick } from "../gestures/index.tsx";
import type { SpringOptions } from "../gestures/index.tsx";
import { pageKey } from "../keys/big-step.ts";
import { createLean } from "./lean.ts";
import { createLid } from "./lid.ts";
import { createMarks } from "./marks.ts";
import { createParts } from "./parts.ts";
import { createSeekDrag } from "./seek-drag.ts";
import { createTalk } from "./talk.ts";
import { createTimeline } from "./timeline.ts";
import { cameraEventAt, cameraNeedlePlace, cameraNext, cameraThumbnailPlace } from "./track.ts";
import type { CameraEvent } from "./track.ts";
import type { CameraTileController, CameraTileOptions } from "./types.ts";
import { createWords } from "./words.ts";

/** An event holds the needle from this many pixels away. */
const HOLDS = { underFinger: 7, afterRelease: 16, afterTap: 18, afterKey: 4, afterSeek: 1 } as const;
/** So near to the end a finger means live, as a share of the track. A key or the app says it exactly. */
const LIVE_SHARE = 0.015;
/** How far a flick carries on, in seconds of its speed. */
const THROW = 0.14;

const RELEASE = { stiffness: 180, damping: 26 };
const STEP = { stiffness: 320, damping: 36 };
const NEXT_EVENT = { stiffness: 260, damping: 32 };
const TO_LIVE = { stiffness: 120, damping: 22 };

/** How the needle goes to a place on the track. */
interface Way {
  /** The spring that carries the needle there. */
  spring: SpringOptions;
  /** An event this many pixels around the place takes the needle. */
  reach: number;
  /** Whether the app put the needle there, which then needs no report. @default false */
  isByApp?: boolean;
  /** So near to the end it goes live, as a share of the track. @default 0 */
  liveShare?: number;
}

const controllers = new WeakMap<HTMLElement, CameraTileController>();

/** A camera somebody looks back through with a finger. Its parts are listed in CLAUDE.md. */
export function attachCameraTile(root: HTMLElement, options: CameraTileOptions): CameraTileController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const parts = createParts(root);
  const timeline = createTimeline(root, parts, options);
  const marks = createMarks(parts, options, timeline);
  const lean = createLean(parts);
  const words = createWords(parts);

  let isHeld = false;
  /** An earlier moment is seen, not the live picture. */
  let isAway = false;
  /** The needle is on its way to where the app put it. */
  let isLed = false;
  /** The event the picture stands at. */
  let event: CameraEvent | undefined;
  /** What the app was told last, to know a wish of its own from an echo. */
  let told: number | null = options.at ?? null;
  /** The options at the last refresh. */
  let known = { now: options.now, isIdle: options.isIdle ?? false };

  /** Where the needle stands: a share of the track, 1 is now. */
  const place = springValue(1, {
    precision: 0.002,
    draw(share) {
      const { needle, thumbnail } = parts;
      if (needle) needle.style.transform = cameraNeedlePlace(share);
      if (thumbnail) thumbnail.style.transform = cameraThumbnailPlace(share);
      marks.pull(share, isHeld || isAway, isAway);
      if (!isAway) return;
      showWords(true);
      if (!isLed) reportSeek(isHeld && event ? event.at : timeline.momentAt(share));
    },
  });

  /** Tells whether there is a picture of earlier to look at. */
  const canSeek = (): boolean => !known.isIdle && !lid.isDown();
  /** The moment that is seen: exactly the one of the event, not what rounding made of it. */
  // Live is now, also while the needle is still on its way back there.
  const momentSeen = (): number => event?.at ?? (isAway ? timeline.momentAt(place.get()) : options.now);

  /* Telling --------------------------------------------------------------------------------------- */

  /** Tells the app what is seen now. */
  function reportView(): void {
    options.onView?.({ at: isAway ? momentSeen() : null, event, isHeld });
  }

  /** Tells the app about a moment it does not know yet. */
  function reportSeek(at: number | null): void {
    if (told === at) return;
    told = at;
    options.onSeek?.(at);
  }

  /** Writes the words for what is seen, and tells the app about it. */
  function showWords(isMoving: boolean): void {
    words.write(isAway ? options.words(momentSeen(), event) : options.rest(), isMoving);
    reportView();
  }

  /** Tells the slider where the needle goes. Never on the way: the next key counts from here. */
  function setSlider(share: number): void {
    const { slider } = parts;
    if (slider) slider.value = String(Math.round(share * Number(slider.max)));
  }

  /* Looking back ---------------------------------------------------------------------------------- */

  /** Leaves the live picture for an earlier one. */
  function leaveLive(): void {
    if (isAway) return;
    isAway = true;
    root.toggleAttribute("data-away", true);
  }

  /** Lets the picture stand at an event, or at none. */
  function standAt(next: CameraEvent | undefined): void {
    if (next === event) return;
    event = next;
    lean.to(next);
    if (next) tick();
    words.showCaption(next);
  }

  /** Sends the needle to a place, or to an event near to it. */
  function goTo(share: number, way: Way): void {
    if (share >= 1 - (way.liveShare ?? 0)) return goLive(way.spring, way.isByApp);
    const next = cameraEventAt(options.events, timeline.momentAt(share), timeline.timeIn(way.reach));
    const target = next ? timeline.placeOf(next.at) : share;
    leaveLive();
    isLed = way.isByApp ?? false;
    standAt(next);
    setSlider(target);
    place.to(target, { ...way.spring, onRest: () => settle(target, !way.isByApp) });
  }

  /** Reports the moment at which the needle came to rest. */
  function settle(share: number, isReported: boolean): void {
    const at = event?.at ?? timeline.momentAt(share);
    if (isReported) reportSeek(at);
    showWords(true);
    if (isReported) options.onSeekEnd?.(at);
  }

  /** Goes back to the live picture. */
  function goLive(spring?: SpringOptions, isByApp = false): void {
    setSlider(1);
    standAt(undefined);
    const wasAway = isAway;
    isAway = false;
    root.removeAttribute("data-away");
    place.to(1, { ...TO_LIVE, ...spring });
    if (!wasAway) return reportView();
    if (!isByApp) {
      reportSeek(null);
      options.onSeekEnd?.(null);
    }
    showWords(false);
  }

  /** Goes to the next event on one side, or to live after the last one. */
  function goToNextEvent(direction: 1 | -1): void {
    const next = cameraNext(options.events, momentSeen(), direction);
    if (next) goTo(timeline.placeOf(next.at), { spring: NEXT_EVENT, reach: HOLDS.underFinger });
    else if (direction > 0) goLive();
  }

  /* Following the options ------------------------------------------------------------------------- */

  /** Lets go of everything while the camera does not answer. */
  function becomeIdle(): void {
    controller.cancel();
    talk.release();
    standAt(undefined);
    if (isAway) goLive();
  }

  /** Goes where the app wants to be, unless it only repeats what it was told. */
  function followWish(): void {
    const wish = options.at;
    if (wish !== undefined && wish !== told && !isHeld) {
      timeline.measure();
      told = wish;
      if (wish === null) goLive(undefined, true);
      else goTo(timeline.placeOf(wish), { spring: STEP, reach: HOLDS.afterSeek, isByApp: true });
    } else if (!isAway) showWords(false);
    else if (!place.isMoving && !isHeld) showWords(true);
  }

  /** Shows an earlier moment at once, on a page that starts with it. */
  function startAt(at: number): void {
    leaveLive();
    timeline.measure();
    standAt(cameraEventAt(options.events, at, timeline.timeIn(HOLDS.afterSeek)));
    place.set(timeline.placeOf(at));
  }

  /* Controller ------------------------------------------------------------------------------------ */

  const seekDrag = createSeekDrag(parts, timeline, {
    canSeek,
    grab() {
      const share = place.get();
      place.stop();
      isHeld = true;
      isLed = false;
      root.toggleAttribute("data-held", true);
      return share;
    },
    follow(share) {
      const reach = timeline.timeIn(HOLDS.underFinger);
      const next = cameraEventAt(options.events, timeline.momentAt(share), reach);
      leaveLive();
      standAt(next);
      place.set(next ? timeline.placeOf(next.at) : share);
    },
    letGo(velocity) {
      isHeld = false;
      root.removeAttribute("data-held");
      reportView();
      const share = clamp(place.get() + velocity * THROW, 0, 1);
      const spring = { ...RELEASE, velocity };
      goTo(share, { spring, reach: HOLDS.afterRelease, liveShare: LIVE_SHARE });
    },
    tap: (share) => goTo(share, { spring: RELEASE, reach: HOLDS.afterTap, liveShare: LIVE_SHARE }),
  });
  const lid = createLid(parts, options, () => {
    seekDrag.cancel();
    goLive();
  });
  const talk = createTalk(root, parts, options, {
    canTalk: () => !known.isIdle && !lid.isCovered(),
    onStart() {
      // One hears what is there now.
      if (isAway) goLive();
    },
  });

  const controller: CameraTileController = {
    press(down) {
      const { talkButton, track, view } = parts;
      const target = targetOf(down);
      if (!target) return;
      if (talkButton?.contains(target)) talk.press(talkButton, down);
      else if (track?.contains(target)) seekDrag.press(track, down);
      else if (view?.contains(target)) seekDrag.press(view, down);
    },
    cancel() {
      seekDrag.cancel();
      talk.cancel();
    },
    input() {
      const { slider } = parts;
      if (!slider) return;
      if (!canSeek()) return setSlider(place.get());
      timeline.measure();
      const share = slider.valueAsNumber / Number(slider.max);
      const near = cameraEventAt(options.events, timeline.momentAt(share), timeline.timeIn(HOLDS.afterKey));
      // An event holds a key that comes near, not one that leaves.
      const isLeaving = event !== undefined && near === event;
      goTo(share, { spring: STEP, reach: isLeaving ? 0 : HOLDS.afterKey });
    },
    key(down) {
      if (down.target === parts.talkButton) return talk.key(down);
      if (down.target !== parts.slider || !canSeek()) return;
      // Handled here also at the end of the slider: the browser says nothing there, and now may still be minutes away.
      const key = pageKey(down, directionOf(down.target as Element));
      if (key === "PageUp") goToNextEvent(1);
      else if (key === "PageDown") goToNextEvent(-1);
      else if (isAway && (down.key === "Escape" || down.key === "End")) goLive();
      else return;
      down.preventDefault();
    },
    goLive() {
      goLive();
      // The button that was pressed goes away.
      moveFocus(parts.slider);
    },
    seek(at) {
      if (!canSeek()) return;
      if (at === null) return goLive();
      timeline.measure();
      goTo(timeline.placeOf(at), { spring: STEP, reach: HOLDS.afterSeek });
    },
    refresh() {
      const last = known;
      known = { now: options.now, isIdle: options.isIdle ?? false };
      if (known.isIdle && !last.isIdle) becomeIdle();
      lid.refresh();
      // Time goes on; what is looked at stays the same moment.
      const isResting = isAway && !isHeld && !place.isMoving;
      if (known.now !== last.now && isResting) place.set(timeline.placeOf(told ?? options.now));
      followWish();
      marks.pull(place.get(), isHeld || isAway, isAway);
    },
    destroy() {
      seekDrag.destroy();
      talk.destroy();
      place.stop();
      lean.destroy();
      lid.destroy();
      words.destroy();
      controllers.delete(root);
    },
  };

  controllers.set(root, controller);
  if (options.at != null) startAt(options.at);
  return controller;
}
