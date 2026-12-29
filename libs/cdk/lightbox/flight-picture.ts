import { springValue } from "../gestures/spring.ts";
import type { SpringOptions } from "../gestures/spring.ts";
import type { Borrowed } from "../panel-motion/layers.ts";
import { lightboxController } from "./behaviour.ts";
import { currentOrigin } from "./flight-origin.ts";
import { findWay } from "./flight-way.ts";
import type { Way } from "./flight-way.ts";
import type { LightboxState } from "./state.ts";

/** Lying on the small picture again, the large one goes in this many milliseconds. */
const LANDING = 90;
/** How often it is asked whether a thrown picture still moves. */
const NEXT_LOOK = 16;

/** Flies the shown slide between its small picture and the lightbox. 0 lies on the small one, 1 is open. */
export function createPictureFlight(overlay: HTMLElement, state: LightboxState, worn: Borrowed) {
  let way: Way | undefined;
  /** The picture on its last moment. */
  let leaving: Animation | undefined;
  const flying = springValue(0, { precision: 0.001, pose: (at) => way?.pose(at) ?? [] });

  /** Ends the flight where it is and gives the slide its own styles again. */
  const drop = (): void => {
    flying.stop();
    worn.giveBack();
    way = undefined;
  };

  /** Finds the slide that is shown, nothing before it is drawn. */
  const currentSlide = (): HTMLElement | null =>
    overlay.querySelector<HTMLElement>("[data-lightbox-slide][data-current]");

  return {
    drop,

    /** Gets ready to fly to an end. A slide that is on its way already goes on from there. Tells whether there is a way. */
    aim(to: 0 | 1): boolean {
      const slide = currentSlide();
      const isTurned = !!way && way.slide === slide;
      if (isTurned) return true;
      drop();
      way = slide ? findWay({ overlay, slide, origin: () => currentOrigin(state), worn }) : undefined;
      if (way) flying.set(to ? 0 : 1);
      // Nothing to go back to: it goes where it is.
      else if (!to) lightboxController(state)?.y.stop();
      return !!way;
    },

    /** Lets the slide fly to an end, after `aim`. */
    to: (to: 0 | 1, options: SpringOptions): void => flying.to(to, options),

    /** Fades out over the small picture, once a throw has come to rest. Without boxes around the picture it is gone at once. */
    land(isStillClosing: () => boolean, onGone: () => void): void {
      const landing = way?.landing;
      if (!landing) return onGone();
      /** Waits for what a finger threw, then fades the outermost box. */
      const fadeAfterThrow = (): void => {
        if (lightboxController(state)?.y.isMoving) return void setTimeout(fadeAfterThrow, NEXT_LOOK);
        if (!isStillClosing()) return;
        const from = Number(landing.style.opacity);
        leaving = landing.animate([{ opacity: from }, { opacity: 0 }], { duration: LANDING });
        landing.style.opacity = "0";
        leaving.onfinish = onGone;
      };
      fadeAfterThrow();
    },

    /** Stops the fade over the small picture, because it opens again. */
    cancelLanding(): void {
      leaving?.cancel();
      leaving = undefined;
    },

    /** Puts the slide at an end at once, for a window that has changed its size. */
    finishAt(to: 0 | 1): void {
      if (!way) return;
      flying.set(to);
      if (!to && way.landing) way.landing.style.opacity = "0";
    },
  };
}
