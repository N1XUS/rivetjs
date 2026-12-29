import { untrack } from "@rivetjs/reactivity";
import { reducesMotion } from "../gestures/utils.ts";
import { setupGlobalFocusEvents } from "../interactions/focus-visible.tsx";
import { hasOwnMotion } from "../modal/layers.ts";
import type { DialogMotionController, DialogParts, DialogSource } from "../modal/motion.ts";
import { borrowStyles, paced } from "../panel-motion/layers.ts";
import { endLightboxTurn, lightboxFlights } from "./behaviour.ts";
import { createOpener } from "./flight-opener.ts";
import { imageIn, originOf } from "./flight-origin.ts";
import { containerOf, createPageLight } from "./flight-page.ts";
import type { FadingPictures, PageLight } from "./flight-page.ts";
import { createPictureFlight } from "./flight-picture.ts";
import { isImageSlide, lightboxSlides } from "./state.ts";
import type { LightboxState } from "./state.ts";

/** How the page is dimmed while a slide is in the hand. */
export interface LightboxFlight {
  /** Sets the light at once. `1`: as it is when the lightbox is open. */
  light(value: number): void;
  /** Lets the light come back to its end after a finger let go. */
  lightTo(value: 1): void;
}

/** The `motion` of a `Lightbox`: how it opens, closes and finds its small pictures. */
export interface LightboxMotion {
  /** Connects the motion to an overlay that has just been drawn. */
  attach(parts: DialogParts, source: DialogSource, state: LightboxState): DialogMotionController;
  /** The picture on the page that shows slide `index`. */
  pictureOf(state: LightboxState, index: number): HTMLImageElement | undefined;
}

/** Open looks finished after 300 ms, closed after 240. */
const OPENING = paced(20);
const CLOSING = paced(24);
/** How long the fade takes for people who asked for less motion. */
const FADE = 100;

/** Where the lightbox stands between the page and its open state. */
type Phase = "closed" | "opening" | "open" | "closing";

/** Lets the picture fly out of its small version on the page and back into the one shown last. */
function attach(
  { overlay, modal }: DialogParts,
  source: DialogSource,
  state: LightboxState,
): DialogMotionController {
  // Finger or key: asked when the focus goes back.
  setupGlobalFocusEvents(overlay);
  if (typeof overlay.animate !== "function") return STILL;
  const opener = createOpener(overlay, state);
  /** Styles of the slide on its way, and of the overlay while it fades. */
  const worn = borrowStyles();
  const picture = createPictureFlight(overlay, state, worn);
  const page = createPageLight(overlay);

  let phase: Phase = source.isThere ? "open" : "closed";
  /** The app moves the lightbox itself: this does nothing any more. */
  let isLeftToApp = false;
  let fading: Animation | undefined;
  let running: Promise<void> = Promise.resolve();
  /** Ends the way that is on, whoever gets there first. */
  let finish = (): void => {};
  /** Counts the ways: only the last one may end anything. */
  let turn = 0;

  /** Tells the lightbox whether its picture flies, so that it waits with the large file. */
  const setFlying = (isFlying: boolean): void => untrack(() => void state.isFlying.set(isFlying));
  /** Without a size nobody sees a motion, as in a tab that is not drawn. */
  const hasLayout = (): boolean => !!containerOf(overlay)?.offsetWidth;

  /* The way --------------------------------------------------------------------------------------- */

  /** Goes to an end from where everything is seen now. Resolves there, and never when it is turned round. */
  function travel(to: 0 | 1): Promise<void> {
    const wasClosed = phase === "closed";
    const mine = ++turn;
    picture.cancelLanding();
    phase = to ? "opening" : "closing";
    overlay.inert = !to;
    setFlying(true);
    return new Promise((resolve) => {
      finish = () => {
        if (turn !== mine) return;
        if (to) rest();
        else phase = "closed";
        resolve();
      };
      if (fading || reducesMotion()) fade(to);
      else fly(to, wasClosed);
    });
  }

  /** The lightbox is open: nothing of the way is left in the page. */
  function rest(): void {
    phase = "open";
    picture.drop();
    page.giveBack();
    setFlying(false);
  }

  /** Moves picture and light on springs. The way ends when both are there. */
  function fly(to: 0 | 1, wasClosed: boolean): void {
    const mine = turn;
    const hasWay = picture.aim(to);
    const light = wasClosed ? 0 : page.get();
    page.take(fadingPictures(hasWay, to));
    page.set(light);

    let moving = hasWay ? 2 : 1;
    /** Ends the way with the last of the two. */
    const onRest = (): void => {
      if (--moving || turn !== mine) return;
      if (to) finish();
      else picture.land(() => turn === mine, finish);
    };
    const pace = paceOf(to, state);
    if (hasWay) picture.to(to, { ...pace, onRest });
    page.to(to, { ...pace, onRest });
  }

  /** Fades the whole overlay, for people who asked for less motion. */
  function fade(to: 0 | 1): void {
    const isNew = to === 1 && !fading && !page.isTaken();
    const light = page.isTaken() ? page.get() : 1;
    const from = isNew ? 0 : Number(getComputedStyle(overlay).opacity) * light;
    picture.drop();
    page.giveBack();
    fading?.cancel();
    worn.take(overlay, ["opacity"]);
    overlay.style.opacity = String(to);
    const mine = overlay.animate([{ opacity: from }, { opacity: to }], { duration: FADE });
    fading = mine;
    mine.onfinish = () => {
      if (fading !== mine) return;
      fading = undefined;
      finish();
    };
  }

  /** The layout changes for good on the way: it is over at once. */
  function endAtOnce(): void {
    if (phase !== "opening" && phase !== "closing") return;
    fading?.cancel();
    fading = undefined;
    const to = phase === "opening" ? 1 : 0;
    picture.finishAt(to);
    page.set(to);
    finish();
  }

  /* Opening and closing --------------------------------------------------------------------------- */

  /** Lets go of everything, because an animation of the app does it. */
  function leaveToApp(): undefined {
    isLeftToApp = true;
    picture.drop();
    page.giveBack();
    overlay.removeAttribute("data-motion");
    modal.removeAttribute("data-motion");
    const container = containerOf(overlay);
    if (container) lightboxFlights.delete(container);
    return undefined;
  }

  /** Tells whether the app wants no time for this, or moves the overlay itself. */
  const isMovedByApp = (attribute: string): boolean =>
    state.fade === 0 || hasOwnMotion(overlay, modal, modal, attribute);

  /** Lets the page follow a finger that pulls the picture. */
  function shareLight(): void {
    const container = containerOf(overlay);
    if (container)
      lightboxFlights.set(
        container,
        createPulledLight(page, () => phase === "open"),
      );
  }

  const stopWatching = onNewWidth(overlay.ownerDocument.defaultView!, endAtOnce);
  if (source.isThere) shareLight();

  const controller: DialogMotionController = {
    open() {
      if (isLeftToApp) return undefined;
      if (phase === "open" || phase === "opening") return running;
      if (phase === "closed") {
        if (!hasLayout()) return void (phase = "open");
        if (isMovedByApp("data-entering")) return leaveToApp();
        shareLight();
        return (running = travel(1));
      }
      // Opened again on its way out, maybe with another picture, which is about to be drawn.
      const mine = turn;
      return (running = new Promise((resolve) => {
        queueMicrotask(() => {
          if (phase === "closing" && turn === mine) void travel(1).then(resolve);
        });
      }));
    },
    close() {
      if (isLeftToApp) return undefined;
      if (phase === "closing") return running;
      if (phase === "open") {
        if (!hasLayout()) return void (phase = "closed");
        if (isMovedByApp("data-exiting")) return leaveToApp();
      }
      const container = containerOf(overlay);
      if (container) endLightboxTurn(container);
      // Before anything is measured: the page may have to scroll.
      opener.comeBack(() => phase === "closing");
      return (running = travel(0));
    },
    destroy() {
      turn++;
      stopWatching();
      fading?.cancel();
      picture.cancelLanding();
      picture.drop();
      page.giveBack();
      setFlying(false);
    },
  };
  return controller;
}

/** What an overlay gets that cannot be animated: it is there and gone without a way. */
const STILL: DialogMotionController = { open: () => undefined, close: () => undefined, destroy() {} };

/** Says which pictures fade with the page: all of them without a way to fly, the neighbours on the way back. */
function fadingPictures(hasWay: boolean, to: 0 | 1): FadingPictures {
  if (!hasWay) return "all";
  return to ? "none" : "others";
}

/** How fast it goes: ours, or worked out from the time the app gave. */
function paceOf(to: 0 | 1, { fade }: LightboxState): typeof OPENING {
  if (fade) return paced(Math.min(60, 6000 / fade));
  return to ? OPENING : CLOSING;
}

/** The light of the page as a finger sees it that pulls the picture. It does nothing while the lightbox opens or closes. */
function createPulledLight(page: PageLight, isOpen: () => boolean): LightboxFlight {
  /** Back at rest, the page has its own styles again. */
  const onRest = (): void => {
    if (isOpen()) page.giveBack();
  };
  const flight: LightboxFlight = {
    light(value) {
      if (!isOpen()) return;
      page.take("none");
      page.set(value);
    },
    lightTo(value) {
      if (isOpen() && page.isTaken()) page.to(value, { ...CLOSING, onRest });
    },
  };
  return flight;
}

/** Calls back when the window gets another width: a phone that is turned, not a bar that comes and goes. Returns a way to stop. */
function onNewWidth(view: Window, onChange: () => void): () => void {
  let width = view.innerWidth;
  /** Compares the width with the one before. */
  const onResize = (): void => {
    if (view.innerWidth === width) return;
    width = view.innerWidth;
    onChange();
  };
  view.addEventListener("resize", onResize);
  return () => view.removeEventListener("resize", onResize);
}

/** A picture comes out of its small version on the page and goes back into the one shown last. Pass it as `motion` of `Lightbox`. */
export const lightboxMotion: LightboxMotion = {
  attach,
  pictureOf(state, index) {
    const isImage = isImageSlide(lightboxSlides(state)[index]);
    return isImage ? imageIn(originOf(state, index)) : undefined;
  },
};
