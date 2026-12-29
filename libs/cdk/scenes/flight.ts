import { surfaceOf } from "./item-layers.ts";
import type { Layer } from "./surface.ts";
import { compute, RATE, sample } from "./tracks.ts";
import type { Read, Track } from "./tracks.ts";
import type { Going, MovingPart } from "./types.ts";
import type { Dress } from "./wardrobe.ts";

/** How long background colors and corners take to change, in milliseconds. */
const COLOR_MS = 320;
/** Curve of these changes, quick at the start. */
const EASE = "cubic-bezier(0.2, 0, 0, 1)";

/** How tracks are read at this moment: from samples, or from where the finger is. */
export interface Reading {
  /** Value of a track now. */
  read: Read;
  /** Speed of a track now, per second. */
  speed: Read;
}

/** A change that plays in the browser, off the main thread. */
export interface Flight {
  /** Everything that plays, so that it can be cancelled. */
  animations: Animation[];
  /** Reads what is painted at this moment. */
  reading: Reading;
  /** The animation that tells the time, nothing when all stands still. */
  clock: Animation | undefined;
}

/** All springs of an item and of what is in it. */
const itemTracks = (item: Going): Track[] => [
  item.x,
  item.y,
  ...(item.scale ? [item.scale] : []),
  ...(item.box ? [item.box.w, item.box.h, item.box.r] : []),
  ...item.copies.flatMap(({ opacity, arrival }) => [opacity, arrival]),
  ...item.children.flatMap(itemTracks),
];

/** All springs of a shape and of what is in it. */
const partTracks = (each: MovingPart): Track[] => [
  each.x,
  each.y,
  each.box.w,
  each.box.h,
  each.box.r,
  ...each.shadows.map(({ opacity }) => opacity),
  ...each.items.flatMap(itemTracks),
];

/** Plays keyframes for a change that the compositor can not do alone. */
const paint = (element: HTMLElement, frames: PropertyIndexedKeyframes): Animation =>
  element.animate(frames, { duration: COLOR_MS, easing: EASE, fill: "both" });

/** Changes the corners of an item and the color of its box. */
function paintItem(item: Going): Animation[] {
  const { box, children, copies, corner, main } = item;
  const played: Animation[] = [];
  if (corner !== undefined)
    played.push(paint(main.element, { borderRadius: [`${corner}px`, `${main.r}px`] }));
  if (!box) return played;
  const from = copies.at(-1)!.copy.color;
  const surface = from === main.color ? null : surfaceOf(item);
  if (surface) played.push(paint(surface, { backgroundColor: [from, main.color] }));
  return [...played, ...children.flatMap(paintItem)];
}

/** Changes the color of a shape and paints its items. */
const paintPart = ({ group, color, items }: MovingPart): Animation[] => [
  ...(group && color[0] !== color[1] ? [paint(group, { backgroundColor: color })] : []),
  ...items.flatMap(paintItem),
];

/** Plays one element. What looks the same in every frame is only written, it needs no layer of its own. */
function play({ element, pose }: Layer, reads: Read[], dress: Dress): Animation | undefined {
  const frames = reads.map(pose);
  const { transform, opacity } = frames[0]!;
  if (frames.some((frame) => frame.transform !== transform || frame.opacity !== opacity))
    return element.animate(frames, { duration: (reads.length - 1) / RATE, fill: "both" });
  dress(element, opacity === undefined ? { transform } : { transform, opacity: String(opacity) });
  return undefined;
}

/** Reads the tracks at the frame that `now` gives. */
const flightReading = (now: () => number): Reading => ({
  /** Value that is painted at this moment. */
  read: (each) => sample(each, now()),
  /** What it changes in a frame, as a speed per second. */
  speed: (each) => (sample(each, now() + 1) - sample(each, now())) * RATE * 1000,
});

/** Computes every spring and plays the whole change as keyframes. */
export function fly(moving: MovingPart[], layers: Layer[], dress: Dress): Flight {
  const last = Math.ceil(Math.max(1, ...moving.flatMap(partTracks).map(compute)));
  const reads: Read[] = Array.from({ length: last + 1 }, (_, i) => (each) => sample(each, i));
  const played = layers.map((layer) => play(layer, reads, dress)).filter((each) => each !== undefined);
  // The browser's own clock for this flight, so what is read is what is painted. It is kept by reference: Safari rounds the
  // duration it gives back, so it can not be found by that.
  const clock = played[0];
  /** The frame that is painted now, between two samples most of the time. */
  const now = (): number => Number(clock?.currentTime ?? 0) * RATE;
  return {
    animations: [...played, ...moving.flatMap(paintPart)],
    clock,
    reading: flightReading(now),
  };
}
