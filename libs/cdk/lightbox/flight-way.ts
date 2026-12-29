import { exact, scaleOf, wear } from "../modal/layers.ts";
import type { Styled } from "../panel-motion/frames.ts";
import { px, ramp } from "../panel-motion/layers.ts";
import type { Borrowed } from "../panel-motion/layers.ts";
import type { Box } from "../panel-motion/types.ts";
import { centerOf, mix, mixBoxes } from "./flight-boxes.ts";
import { smallOf } from "./flight-small.ts";
import type { SmallPicture } from "./flight-small.ts";

/** How far a round corner stays behind a square one, as a part of its radius. */
const CORNER = 1 - Math.SQRT1_2;

/** The way of one slide between its small picture and its place in the lightbox. */
export interface Way {
  /** The slide that goes this way. */
  slide: HTMLElement;
  /** The styles at a share of the way: 0 on the small picture, 1 in the lightbox. */
  pose(at: number): Styled[];
  /** Fades out when it lies on the small one. */
  landing?: HTMLElement;
}

/** What `findWay` needs to know. */
interface WayOptions {
  /** The layer that covers the page. */
  overlay: HTMLElement;
  /** The slide that is shown. */
  slide: HTMLElement;
  /** Finds the small picture of the slide. Called once, while everything is measured. */
  origin: () => Element | undefined;
  /** Keeps the styles of the parts, to give them back after the flight. */
  worn: Borrowed;
}

/** Both ends of the way, in pixels of the carousel. */
interface Ends {
  /** The picture in its place in the lightbox, with its zoom. */
  open: Box;
  /** What is seen of the small picture. */
  seen: Box;
  /** The whole small picture, also what is cut off. */
  whole: Box;
  /** The roundest corner of the small picture. */
  radius: number;
  /** The small picture shows something else, so one fades into the other. */
  isOther: boolean;
}

/** Finds the way between the small picture and the slide. Reads first, then writes. Nothing without a small picture. */
export function findWay({ overlay, slide, origin, worn }: WayOptions): Way | undefined {
  const picture = slide.querySelector<HTMLElement>("[data-lightbox-picture]");
  const target = picture ?? slide.querySelector<HTMLElement>("[data-lightbox-media]");
  const carousel = slide.parentElement;
  if (!target || !carousel || !target.offsetWidth || !target.offsetHeight) return undefined;

  const scale = scaleOf(overlay);
  const open = boxInSlide(target, slide);
  const [x, y] = startOfTrack(carousel, scale);
  const small = smallOf(origin(), open.width / open.height);
  if (!small) return undefined;
  const ends: Ends = { open, ...inCarousel(small, x, y, scale) };
  return picture ? wayOfPicture(slide, picture, ends, worn) : wayOfMedia(slide, target, ends, worn);
}

/** Measures a part within its slide. The slide may be in the hand: it goes on by itself while the picture flies. */
function boxInSlide(target: HTMLElement, slide: HTMLElement): Box {
  const held = slide.getBoundingClientRect();
  const size = held.width / parseFloat(getComputedStyle(slide).width) || 1;
  const { left, top, width, height } = target.getBoundingClientRect();
  return {
    left: (left - held.left) / size,
    top: (top - held.top) / size,
    width: width / size,
    height: height / size,
  };
}

/** Measures where the track would begin if it did not turn, in pixels of the styles. */
function startOfTrack(carousel: HTMLElement, scale: number): [x: number, y: number] {
  const { m41, m42 } = new DOMMatrixReadOnly(getComputedStyle(carousel).transform);
  const { left, top } = carousel.getBoundingClientRect();
  return [left / scale - m41 + carousel.clientLeft, top / scale - m42 + carousel.clientTop];
}

/** Turns the places of the small picture from pixels of the window into those of the carousel. */
function inCarousel({ seen, whole, radius, isOther }: SmallPicture, x: number, y: number, scale: number) {
  /** The same box, seen from the start of the track. */
  const local = ({ left, top, width, height }: Box): Box => ({
    left: left / scale - x,
    top: top / scale - y,
    width: width / scale,
    height: height / scale,
  });
  return { seen: local(seen), whole: local(whole), radius: radius / scale, isOther };
}

/**
 * The way of a video or a document. Nothing can be cut around them without loading them again, so they come out of the place, not out
 * of the picture.
 */
function wayOfMedia(slide: HTMLElement, media: HTMLElement, { open, whole }: Ends, worn: Borrowed): Way {
  worn.take(media, ["transform", "opacity"]);
  const [fromX, fromY] = centerOf(whole);
  const [toX, toY] = centerOf(open);
  const style = getComputedStyle(media);
  const base = style.transform === "none" ? "" : style.transform;
  const opacity = Number(style.opacity);
  const way: Way = {
    slide,
    pose(at) {
      const by = mix(whole.width / open.width, 1, at).toFixed(5);
      const move = `translate(${px((fromX - toX) * (1 - at))}, ${px((fromY - toY) * (1 - at))})`;
      return [[media, { transform: `${move} scale(${by}) ${base}`, opacity: ramp(at, 0, 0.35) * opacity }]];
    },
  };
  return way;
}

/** The way of a picture: four boxes around it are cut like the small one and open while it grows. */
function wayOfPicture(slide: HTMLElement, picture: HTMLElement, ends: Ends, worn: Borrowed): Way | undefined {
  const frames = framesAround(picture);
  if (frames.length !== 4) return undefined;
  const { open, seen, whole, isOther } = ends;
  const lie = lieOf(picture, open);
  // The boxes are a little rounder and as much larger than the picture, so that at the end its own corners are the ones that are seen.
  const radius = Math.max(lie.corner, ends.radius, 1);
  const out = (radius - lie.corner) * CORNER;
  const end: Box = {
    left: open.left - out,
    top: open.top - out,
    width: open.width + 2 * out,
    height: open.height + 2 * out,
  };
  // One size for a corner on its way: never smaller than the opening needs, or a box would end within it.
  const start = Math.max(ends.radius / radius, seen.width / end.width, seen.height / end.height);
  const [inX, inY] = [lie.left - end.left, lie.top - end.top];
  wearFrames(frames, end, radius, worn);
  wearPicture(picture, { left: inX, top: inY, width: lie.width, height: lie.height }, worn);

  const [outer, right, bottom, left] = frames as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  const way: Way = {
    slide,
    landing: outer,
    pose(at) {
      const cut = mixBoxes(seen, end, at);
      const by = mix(start, 1, at);
      const now = mixBoxes(whole, open, at);
      const [wide, high] = [cut.width / by - end.width, cut.height / by - end.height];
      const [x, y] = [(now.left - cut.left) / by - inX, (now.top - cut.top) / by - high - inY];
      const place = `translate(${px(cut.left - end.left)}, ${px(cut.top - end.top)})`;
      const size = (now.width / lie.width / by).toFixed(5);
      return [
        [outer, { transform: `${place} scale(${by.toFixed(5)})`, opacity: isOther ? ramp(at, 0, 0.23) : 1 }],
        [right, moveBy(wide, 0)],
        [bottom, moveBy(0, high)],
        [left, moveBy(-wide, 0)],
        [picture, { transform: `translate(${px(x)}, ${px(y)}) scale(${size})` }],
      ];
    },
  };
  return way;
}

/** The style that pushes a box aside without laying anything out. */
const moveBy = (x: number, y: number): Record<string, string> => ({
  transform: `translate(${px(x)}, ${px(y)})`,
});

/** Finds the four boxes around a picture, from the outermost to the innermost. */
function framesAround(picture: HTMLElement): HTMLElement[] {
  const frames: HTMLElement[] = [];
  let box = picture.parentElement;
  while (box?.hasAttribute("data-lightbox-frame")) {
    frames.unshift(box);
    box = box.parentElement;
  }
  return frames;
}

/** Where the layout has a picture, without its zoom. */
interface Lie extends Box {
  /** The radius of its corners as it is seen, so with the zoom. */
  corner: number;
}

/** Measures the picture as the layout has it. `open` is where it is seen. */
function lieOf(picture: HTMLElement, open: Box): Lie {
  const style = getComputedStyle(picture);
  const zoom = new DOMMatrixReadOnly(style.transform);
  const [width, height] = [parseFloat(style.width), parseFloat(style.height)];
  const [x, y] = centerOf(open);
  const image = picture.querySelector("img") ?? picture;
  const corner = parseFloat(getComputedStyle(image).borderTopLeftRadius) || 0;
  return {
    left: x - zoom.m41 - width / 2,
    top: y - zoom.m42 - height / 2,
    width,
    height,
    corner: corner * (open.width / width),
  };
}

/** Gives the four boxes their size and corners. At rest they are no boxes at all. */
function wearFrames(frames: readonly HTMLElement[], end: Box, radius: number, worn: Borrowed): void {
  frames.forEach((frame, i) => {
    wear(worn, frame, {
      left: i === 0 ? exact(end.left) : "0",
      top: i === 0 ? exact(end.top) : "0",
      display: "block",
      position: "absolute",
      width: exact(end.width),
      height: exact(end.height),
      "overflow-x": "clip",
      "overflow-y": "clip",
      "border-radius": px(radius),
      "transform-origin": "0 0",
    });
    worn.take(frame, ["transform", "opacity"]);
  });
}

/** Holds the picture at its place in the innermost box, whatever its own styles say. */
function wearPicture(picture: HTMLElement, { left, top, width, height }: Box, worn: Borrowed): void {
  wear(worn, picture, {
    position: "absolute",
    left: exact(left),
    top: exact(top),
    width: exact(width),
    height: exact(height),
    "min-width": "0",
    "max-width": "none",
    "min-height": "0",
    "max-height": "none",
    "aspect-ratio": "auto",
    "transform-origin": "0 0",
  });
  worn.take(picture, ["transform"]);
}
