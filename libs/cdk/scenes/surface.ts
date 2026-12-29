import type { Read } from "./tracks.ts";

/** What an element looks like at one moment. The same keys at every moment. */
export type Pose = {
  /** Moves and scales the element, as a style. */
  transform: string;
  /** How visible it is, when that changes. */
  opacity?: number;
};

/** An element, and how it is drawn while the scene changes. */
export interface Layer {
  /** The element that gets the transform. */
  element: HTMLElement;
  /** Look of the element for the values that `read` gives. */
  pose: (read: Read) => Pose;
}

/** Adds an empty box to `host` that can be moved from its top left corner. */
export const styled = (host: Element, css: string): HTMLElement => {
  const element = host.ownerDocument.createElement("div");
  element.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;${css}`;
  host.append(element);
  return element;
};

/** The side of a band before it is scaled. */
const BAND = 100;

/**
 * Fills `host` with a rounded box of any size, made of pieces that only move and scale: four discs in the corners, two bands across.
 * Width, height and radius can then spring on the compositor, with corners that stay round. The pieces take the background color of
 * `host`, which has to be opaque because they overlap.
 */
export function surfaceLayers(
  host: HTMLElement,
  biggest: number,
  size: (read: Read) => readonly [w: number, h: number, r: number],
): Layer[] {
  const disc = Math.max(2, Math.ceil(biggest * 2));
  const pieces: Layer[] = [0, 1, 2, 3].map((corner) => ({
    element: styled(host, `width:${disc}px;height:${disc}px;border-radius:50%;background-color:inherit`),
    /** Keeps the disc in its corner. */
    pose: (read) => {
      const [w, h, r] = size(read);
      return {
        transform: `translate(${corner & 1 ? w - 2 * r : 0}px, ${corner & 2 ? h - 2 * r : 0}px) scale(${(2 * r) / disc})`,
      };
    },
  }));
  for (const isWide of [true, false])
    pieces.push({
      element: styled(host, `width:${BAND}px;height:${BAND}px;background-color:inherit`),
      /** Stretches the band between the corners. */
      pose: (read) => {
        const [w, h, r] = size(read);
        const [x, y] = isWide ? [0, r] : [r, 0];
        return {
          transform: `translate(${x}px, ${y}px) scale(${Math.max(0, w - 2 * x) / BAND}, ${Math.max(0, h - 2 * y) / BAND})`,
        };
      },
    });
  return pieces;
}

/** Id of the filter in the page. */
const GOO = "rv-scenes-goo";

/** Two shapes that come close pull at each other like drops: blurred together, then cut sharp again. */
export function goo(host: HTMLElement): string {
  if (!host.querySelector(`#${GOO}`))
    host.insertAdjacentHTML(
      "beforeend",
      `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${GOO}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="6"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10"/></filter></svg>`,
    );
  return `url(#${GOO})`;
}
