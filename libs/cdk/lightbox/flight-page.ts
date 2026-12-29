import { springValue } from "../gestures/spring.ts";
import type { SpringOptions } from "../gestures/spring.ts";
import { pageLayer, scaleOf } from "../modal/layers.ts";
import type { Styled } from "../panel-motion/frames.ts";
import { borrowStyles, ramp } from "../panel-motion/layers.ts";

/**
 * Which pictures fade together with the page. `none`: the shown one is in the hand. `others`: the slides next to it, while it flies back.
 * `all`: there is no way to fly, so everything is one fade.
 */
export type FadingPictures = "none" | "others" | "all";

/** Something that fades with the page. */
interface FadingPart {
  /** The element that gets another opacity. */
  element: HTMLElement;
  /** How opaque it is by itself, which is the end of the way. */
  opacity: number;
  /** It fades together with the page, not after it. */
  isTogether: boolean;
}

/** Dims the page and fades what stands around the picture, see `createPageLight`. */
export type PageLight = ReturnType<typeof createPageLight>;

/** The dimmed page and everything around the picture. 0 is the page as it was, 1 the open lightbox. */
export function createPageLight(overlay: HTMLElement) {
  const worn = borrowStyles();
  let layer: HTMLElement | undefined;
  let parts: FadingPart[] = [];
  let isTaken = false;

  const light = springValue(1, {
    precision: 0.004,
    pose(at) {
      const styles = parts.map(({ element, opacity, isTogether }): Styled => {
        const share = isTogether ? at : ramp(at, 0.57, 0.43);
        return [element, { opacity: opacity * share }];
      });
      if (layer) styles.push([layer, { opacity: at }]);
      return styles;
    },
  });

  /** Puts the ground into a layer of its own and finds what stands around the pictures. */
  const takeAround = (container: HTMLElement, carousel: HTMLElement | null): void => {
    isTaken = true;
    const behind = pageLayer(overlay, scaleOf(overlay), worn);
    const around = ([...container.children] as HTMLElement[]).filter(
      (element) => element.style && element !== carousel && !element.contains(carousel),
    );
    parts = around.map((element) => ({
      element,
      opacity: Number(getComputedStyle(element).opacity),
      isTogether: false,
    }));
    layer = behind?.layer;
    behind?.put();
  };

  return {
    /** Tells whether the page is in the hand, so between `take` and `giveBack`. */
    isTaken: () => isTaken,
    /** How far the lightbox is there at this moment, 0 to 1. */
    get: () => light.get(),
    /** Sets the light at once, for a finger or the end of a way. */
    set: (at: number): void => light.set(at),
    /** Lets a spring carry the light to an end. */
    to: (at: number, options: SpringOptions): void => light.to(at, options),

    /** Takes the page and everything around the picture into the hand. Called again, it only adds pictures. */
    take(pictures: FadingPictures): void {
      const container = containerOf(overlay);
      if (!container) return;
      const carousel = container.querySelector<HTMLElement>("[data-lightbox-carousel]");
      if (!isTaken) takeAround(container, carousel);
      for (const element of picturesOf(container, carousel, pictures)) {
        const isKnown = parts.some((part) => part.element === element);
        if (!isKnown) parts.push({ element, opacity: 1, isTogether: true });
      }
      // Nothing comes later than the pictures when all of it is one fade.
      if (pictures === "all") for (const part of parts) part.isTogether = true;
      for (const { element } of parts) worn.take(element, ["opacity"]);
    },

    /** Gives every part its own styles again and takes the layer away. */
    giveBack(): void {
      light.stop();
      worn.giveBack();
      layer?.remove();
      layer = undefined;
      parts = [];
      isTaken = false;
    },
  };
}

/** Finds the element that holds everything in the lightbox, nothing before it is drawn. */
export const containerOf = (overlay: HTMLElement): HTMLElement | null =>
  overlay.querySelector<HTMLElement>("[data-lightbox-container]");

/** Finds the pictures that fade with the page: none, those next to the shown one, or the whole carousel. */
function picturesOf(
  container: HTMLElement,
  carousel: HTMLElement | null,
  pictures: FadingPictures,
): readonly HTMLElement[] {
  if (pictures === "all") return carousel ? [carousel] : [];
  if (pictures === "none") return [];
  return [...container.querySelectorAll<HTMLElement>("[data-lightbox-slide]:not([data-current])")];
}
