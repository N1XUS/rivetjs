/** Seconds one arrow key moves. Clips under 30 seconds move by 1. */
export const ARROW_SECONDS = 5;

/** Recordings shorter than this many seconds move by 1. */
const SHORT_RECORDING = 30;

/** Keeps a number between 0 and `max`. */
const clamp = (value: number, max: number): number => Math.min(max, Math.max(0, value));

/** Tells whether an element is written from right to left. */
export const isRtl = (element: Element): boolean => getComputedStyle(element).direction === "rtl";

/** The time under a point of the track. */
export function timeAtPoint(track: Element, clientX: number, duration: number): number {
  const box = track.getBoundingClientRect();
  if (!box.width) return 0;
  const share = clamp((clientX - box.left) / box.width, 1);
  return (isRtl(track) ? 1 - share : share) * duration;
}

/** Where a key moves to, or `undefined` when it does not move: arrows, Page Up / Page Down (10 %), Home, End. */
export function timeForKey(key: string, time: number, duration: number, rtl = false): number | undefined {
  const step = duration < SHORT_RECORDING ? 1 : ARROW_SECONDS;
  const page = duration / 10;
  switch (key) {
    case "ArrowRight":
      return clamp(time + (rtl ? -step : step), duration);
    case "ArrowLeft":
      return clamp(time + (rtl ? step : -step), duration);
    case "ArrowUp":
      return clamp(time + step, duration);
    case "ArrowDown":
      return clamp(time - step, duration);
    case "PageUp":
      return clamp(time + page, duration);
    case "PageDown":
      return clamp(time - page, duration);
    case "Home":
      return 0;
    case "End":
      return duration;
  }
  return undefined;
}
