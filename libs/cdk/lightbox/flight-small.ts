import type { Box } from "../panel-motion/types.ts";
import { boxOf, coverOf, isInWindow, overlapOf, sidesOf } from "./flight-boxes.ts";
import { imageIn, isNothing, seenOf } from "./flight-origin.ts";

/** Two shapes that differ by less than this are the same picture. */
const SAME_SHAPE = 0.02;

/** Where the small picture lies on the page, in pixels of the window. */
export interface SmallPicture {
  /** What is seen of it, after everything that cuts it. */
  seen: Box;
  /** Where the whole picture would be if nothing cut it. */
  whole: Box;
  /** The roundest of its corners that is seen. */
  radius: number;
  /** Another cut of the picture, or no `<img>` at all: the two are not the same, one fades into the other. */
  isOther: boolean;
}

/** Measures the small picture. `ratio` is the shape of the large one. Nothing when it is gone or out of sight. */
export function smallOf(element: Element | undefined, ratio: number): SmallPicture | undefined {
  if (!element?.isConnected || !element.getClientRects().length) return undefined;
  const image = imageIn(element);
  const part = image ?? element;
  const rect = part.getBoundingClientRect();
  const cut = seenOf(part, rect);
  if (!cut || !isInWindow(cut.seen)) return undefined;
  if (!image?.naturalWidth) return { ...cut, whole: coverOf(cut.seen, ratio), isOther: true };

  const painted = paintedBox(image, rect);
  // `contain` leaves room at the sides: only the picture itself flies.
  const sides = overlapOf(sidesOf(cut.seen), sidesOf(painted));
  if (isNothing(sides)) return undefined;
  const seen = boxOf(sides);
  const isOther = Math.abs(painted.width / painted.height / ratio - 1) > SAME_SHAPE;
  return {
    seen,
    radius: Math.min(cut.radius, seen.width / 2, seen.height / 2),
    whole: isOther ? coverOf(painted, ratio) : painted,
    isOther,
  };
}

/** Works out where an image paints its picture, by `object-fit` and `object-position`. Parts of it may be cut off. */
function paintedBox(image: HTMLImageElement, rect: DOMRect): Box {
  const style = getComputedStyle(image);
  const scale = rect.width / (image.offsetWidth || rect.width);
  /** Border and padding on one side, in pixels of the window. */
  const edge = (side: string): number => {
    const border = parseFloat(style.getPropertyValue(`border-${side}-width`));
    return (border + parseFloat(style.getPropertyValue(`padding-${side}`))) * scale;
  };
  const [left, top] = [rect.left + edge("left"), rect.top + edge("top")];
  const width = rect.right - edge("right") - left;
  const height = rect.bottom - edge("bottom") - top;

  const own = image.naturalWidth / image.naturalHeight;
  const { objectFit: fit } = style;
  const isRoomWider = width / height > own;
  const fillsWidth = fit === "fill" || (fit === "cover") === isRoomWider;
  const paintedWidth = fillsWidth ? width : height * own;
  const paintedHeight = fit === "fill" ? height : paintedWidth / own;

  const [x = "50%", y = "50%"] = style.objectPosition.split(" ");
  /** Turns one half of `object-position` into pixels, for the room that is left. */
  const offset = (value: string, room: number): number =>
    (value.endsWith("%") ? (parseFloat(value) / 100) * room : parseFloat(value) * scale) || 0;
  return {
    left: left + offset(x, width - paintedWidth),
    top: top + offset(y, height - paintedHeight),
    width: paintedWidth,
    height: paintedHeight,
  };
}
