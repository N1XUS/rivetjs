/** Part of the picture, as shares of its width and height. */
export interface CameraBox {
  /** Left edge, as a share of the width of the picture. */
  x: number;
  /** Top edge, as a share of the height of the picture. */
  y: number;
  /** Width of the box, as a share of the picture. */
  width: number;
  /** Height of the box, as a share of the picture. */
  height: number;
}

/** Something that happened in front of the camera. */
export interface CameraEvent {
  /** When it happened, in milliseconds since 1970. */
  at: number;
  /** What it was, in words: "A cat on the lawn". */
  text?: string;
  /** Where in the picture it was. The picture leans in there. */
  box?: CameraBox;
}

/** One mark on the track, ready to draw. */
export interface CameraMark {
  /** Height of the mark at rest, in pixels. */
  height: number;
  /** Whether so much moved there that the mark stands out. */
  isMuch: boolean;
}

/** How many marks stand on the track. */
export const CAMERA_SLOTS = 72;

/** From here on a mark counts as movement. */
const MUCH = 0.5;
/** Width of the hill at an event, as a share of the track. */
const HILL = 0.42 / 24;
/** Never quite nothing: the track is a line of marks, also on a quiet day. */
const QUIET = 0.08;
/** An event nearer than this, in milliseconds, is the one somebody is at already. */
const SAME_EVENT = 1000;

/** How much moved in each slot, 0 to 1: the numbers of the app, or a hill at each event without them. */
export function cameraMotion(
  motion: readonly number[] | undefined,
  events: readonly CameraEvent[],
  from: number,
  to: number,
): number[] {
  const slots = Array.from({ length: CAMERA_SLOTS }, (_, i) => i);
  if (motion?.length) return slots.map((slot) => mostIn(motion, slot));
  const places = events.map(({ at }) => (at - from) / (to - from || 1));
  return slots.map((slot) => hillAt(places, (slot + 0.5) / CAMERA_SLOTS));
}

/** The highest number of the app that falls into a slot, kept between 0 and 1. */
function mostIn(motion: readonly number[], slot: number): number {
  const first = Math.floor((slot / CAMERA_SLOTS) * motion.length);
  const last = Math.max(first + 1, Math.ceil(((slot + 1) / CAMERA_SLOTS) * motion.length));
  return Math.min(1, Math.max(0, ...motion.slice(first, last)));
}

/** Height of the hills around the events at one place of the track. */
const hillAt = (places: readonly number[], share: number): number =>
  places.reduce((most, place) => Math.max(most, 0.95 * Math.exp(-(((share - place) / HILL) ** 2))), QUIET);

/** Turns movement into marks: how high each is, and whether something moved there. */
export const cameraMarks = (motion: readonly number[]): CameraMark[] =>
  motion.map((much) => ({ height: Math.round(4 + much * 28), isMuch: much > MUCH }));

/** The nearest event that is not further away than `reach` milliseconds. */
export function cameraEventAt(
  events: readonly CameraEvent[],
  at: number,
  reach: number,
): CameraEvent | undefined {
  let nearest: CameraEvent | undefined;
  for (const event of events) {
    const limit = nearest ? Math.abs(nearest.at - at) : reach;
    if (Math.abs(event.at - at) < limit) nearest = event;
  }
  return nearest;
}

/** The next event before (`-1`) or after (`1`) a moment. */
export function cameraNext(events: readonly CameraEvent[], at: number, way: 1 | -1): CameraEvent | undefined {
  let next: CameraEvent | undefined;
  for (const event of events) {
    const isOnWay = (event.at - at) * way > SAME_EVENT;
    if (isOnWay && (!next || (next.at - event.at) * way > 0)) next = event;
  }
  return next;
}

/** Where the needle stands, in shares of the track. The server writes the same. */
export const cameraNeedlePlace = (share: number): string =>
  `translate3d(clamp(2px, ${(share * 100).toFixed(3)}%, 100% - 2px), 0, 0)`;

/** Where a small picture at the needle stands: over it, and never past an end of the track. */
export const cameraThumbnailPlace = (share: number): string =>
  `translateX(clamp(0px, ${(share * 100).toFixed(3)}cqi - 50%, 100cqi - 100%))`;
