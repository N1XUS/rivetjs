import { untrack } from "@rivetjs/reactivity";
import type { Box } from "../panel-motion/types.ts";
import { boxOf, isInWindow, overlapOf, sidesOf } from "./flight-boxes.ts";
import type { Sides } from "./flight-boxes.ts";
import { lightboxIndex, lightboxSlides } from "./state.ts";
import type { LightboxState } from "./state.ts";

/** An edge this near to the one that cuts lies on it, so its corners count. */
const EDGE = 3;

/** The addresses a slide can have, whatever its kind. */
interface SlideAddresses {
  /** The file of the large picture or the video. */
  src?: string;
  /** The small picture the app names for this slide. */
  thumbnail?: string;
  /** The picture that stands for a video. */
  poster?: string;
  /** The same picture in other sizes. */
  srcSet?: readonly {
    /** The file of the picture in this size. */
    src: string;
  }[];
}

/** Finds the element a slide comes out of: what the app says, else the same picture on the page. */
export function originOf(state: LightboxState, index: number): Element | undefined {
  if (state.origin) return state.origin(index) ?? undefined;
  const slide = lightboxSlides(state)[index] as SlideAddresses | undefined;
  if (!slide) return undefined;
  const addresses = addressesOf(slide);
  let best: Element | undefined;
  let bestRank = 0;
  for (const image of document.querySelectorAll("img")) {
    const isSame = addresses.has(image.currentSrc) || addresses.has(image.src);
    if (!isSame || !isOnPage(image)) continue;
    const rank = rankOf(image);
    if (rank > bestRank) [best, bestRank] = [image, rank];
  }
  return best;
}

/** Finds the element on the page that belongs to the slide that is shown. */
export const currentOrigin = (state: LightboxState): Element | undefined =>
  untrack(() => originOf(state, lightboxIndex(state)));

/** Collects every address a small version of the slide may have, written out in full. */
function addressesOf({ thumbnail, poster, src, srcSet = [] }: SlideAddresses): Set<string | undefined> {
  const sources = srcSet.map((source) => source.src);
  const addresses = new Set([thumbnail, poster, src, ...sources].map(fullAddress));
  addresses.delete(undefined);
  return addresses;
}

/** Writes an address out in full, as `img.src` has it. Nothing for one that is none. */
function fullAddress(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url, document.baseURI).href;
  } catch {
    return undefined;
  }
}

/** Leaves out the pictures of an open lightbox and what is not drawn. */
const isOnPage = (image: Element): boolean =>
  !image.closest("[data-lightbox-overlay]") && image.getClientRects().length > 0;

/** Says how good a small picture fits: the pressed one first, then one in sight, then one that can be scrolled to. */
function rankOf(image: Element): number {
  const { activeElement: active, body } = document;
  const isPressed = !!active && active !== body && active.contains(image);
  const part = seenOf(image, image.getBoundingClientRect());
  if (!part) return 1;
  if (isPressed) return 4;
  return isInWindow(part.seen) ? 3 : 2;
}

/** Finds the one picture in an element, or takes the element when it is a picture itself. */
export function imageIn(element: Element | undefined): HTMLImageElement | undefined {
  if (!element || element instanceof HTMLImageElement) return element as HTMLImageElement | undefined;
  const images = element.querySelectorAll("img");
  return images.length === 1 ? images[0] : undefined;
}

/** What people see of an element. */
export interface SeenPart {
  /** The rest of its box after everything around it that cuts. */
  seen: Box;
  /** The roundest corner that cuts it, in pixels of the window. */
  radius: number;
}

/** Measures what is left of a box after everything around it that cuts. Nothing when all of it is cut off. */
export function seenOf(element: Element, box: Box): SeenPart | undefined {
  let sides = sidesOf(box);
  let radius = 0;
  for (
    let part: Element | null = element;
    part && part !== document.documentElement;
    part = part.parentElement
  ) {
    const style = getComputedStyle(part);
    const isAround = part !== element;
    // What the page scrolls with cuts nothing by itself.
    if (part === document.body || (isAround && !cuts(style))) continue;
    const rect = part.getBoundingClientRect();
    const scale = rect.width / ((part as HTMLElement).offsetWidth || rect.width);
    if (isAround) sides = overlapOf(sides, insideBorders(sidesOf(rect), style, scale));
    if (isNothing(sides)) return undefined;
    if (isOnEdge(sides, sidesOf(rect))) radius = Math.max(radius, roundestCorner(style, rect.width, scale));
  }
  const seen = boxOf(sides);
  return { seen, radius: Math.min(radius, seen.width / 2, seen.height / 2) };
}

/** Tells whether an element cuts what lies in it. */
const cuts = ({ overflowX, overflowY }: CSSStyleDeclaration): boolean =>
  overflowX !== "visible" || overflowY !== "visible";

/** Tells whether less than a pixel is left between the sides. */
export const isNothing = ([left, top, right, bottom]: Sides): boolean => right - left < 1 || bottom - top < 1;

/** Tells whether the sides of a box lie on those of the element that cuts it. */
const isOnEdge = (sides: Sides, edge: Sides): boolean =>
  sides.every((side, i) => Math.abs(side - edge[i]!) <= EDGE);

/** Takes the borders of an element off its sides: its content is cut within them. */
const insideBorders = (
  [left, top, right, bottom]: Sides,
  style: CSSStyleDeclaration,
  scale: number,
): Sides => [
  left + parseFloat(style.borderLeftWidth) * scale,
  top + parseFloat(style.borderTopWidth) * scale,
  right - parseFloat(style.borderRightWidth) * scale,
  bottom - parseFloat(style.borderBottomWidth) * scale,
];

/** The largest radius of the four corners, in pixels of the window. */
function roundestCorner(style: CSSStyleDeclaration, width: number, scale: number): number {
  const corners = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomLeftRadius,
    style.borderBottomRightRadius,
  ];
  const lengths = corners.map((corner) => {
    const length = parseFloat(corner) || 0;
    return corner.includes("%") ? (length / 100) * width : length * scale;
  });
  return Math.max(...lengths);
}
