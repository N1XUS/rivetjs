// What the track of a camera shows, as plain numbers: the server and the browser draw the same marks.

/** Part of the picture, as shares of its width and height. */
export interface CameraBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Something that happened. */
export interface CameraEvent {
  /** Milliseconds since 1970. */
  at: number;
  /** What it was: "A cat on the lawn". */
  text?: string;
  /** Where in the picture. The picture leans in there. */
  box?: CameraBox;
}

/** Marks on the track. */
export const CAMERA_SLOTS = 72;

/** From here on a mark counts as movement. */
const MUCH = 0.5;

/** How much moved in each slot, 0 to 1: loudness of the picture as the app gives it, or a hill at each event. */
export function cameraMotion(motion: readonly number[] | undefined, events: readonly CameraEvent[], from: number, to: number): number[] {
  const wide = 0.42 / 24;
  return Array.from({ length: CAMERA_SLOTS }, (_, i) => {
    if (motion?.length) {
      const first = Math.floor((i / CAMERA_SLOTS) * motion.length);
      const last = Math.max(first + 1, Math.ceil(((i + 1) / CAMERA_SLOTS) * motion.length));
      return Math.min(1, Math.max(0, ...motion.slice(first, last)));
    }
    const share = (i + 0.5) / CAMERA_SLOTS;
    // Never quite nothing: the track is a line of marks, also on a quiet day.
    return events.reduce((most, { at }) => Math.max(most, 0.95 * Math.exp(-(((share - (at - from) / (to - from || 1)) / wide) ** 2))), 0.08);
  });
}

/** Height of a mark in pixels, and whether something moved there. */
export const cameraMarks = (motion: readonly number[]): { height: number; isMuch: boolean }[] =>
  motion.map((much) => ({ height: Math.round(4 + much * 28), isMuch: much > MUCH }));

/** The nearest event that is not further away than `reach` milliseconds. */
export function cameraEventAt(events: readonly CameraEvent[], at: number, reach: number): CameraEvent | undefined {
  let nearest: CameraEvent | undefined;
  for (const event of events) if (Math.abs(event.at - at) < (nearest ? Math.abs(nearest.at - at) : reach)) nearest = event;
  return nearest;
}

/** The next event before or after a moment. */
export function cameraNext(events: readonly CameraEvent[], at: number, way: 1 | -1): CameraEvent | undefined {
  let next: CameraEvent | undefined;
  for (const event of events) {
    const isOnWay = (event.at - at) * way > 1000;
    if (isOnWay && (!next || (next.at - event.at) * way > 0)) next = event;
  }
  return next;
}
