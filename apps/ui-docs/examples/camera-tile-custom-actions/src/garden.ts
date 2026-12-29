import type { CameraEvent } from "@rivetjs/ui/camera-tile";

const HOUR = 3_600_000;
/** Thursday, 24 December 2026, 15:10 in Kyiv. */
export const NOW = Date.UTC(2026, 11, 24, 13, 10);
export const ZONE = "Europe/Kyiv";

const ago = (hours: number) => NOW - hours * HOUR;
/** What the camera noticed. `box` is where in the picture, as shares of it. */
export const EVENTS: readonly CameraEvent[] = [
  { at: ago(19.3), text: "Something at the fence", box: { x: 0.12, y: 0.5, width: 0.2, height: 0.34 } },
  { at: ago(9.4), text: "A deer between the trees", box: { x: 0.6, y: 0.46, width: 0.24, height: 0.36 } },
  { at: ago(4.6), text: "Somebody on the path", box: { x: 0.34, y: 0.58, width: 0.2, height: 0.3 } },
  { at: ago(1.3), text: "A cat", box: { x: 0.7, y: 0.5, width: 0.2, height: 0.34 } },
];

/** How dark it was then: this picture stands for the pictures your recorder keeps. */
export const darkness = (at: number) => {
  const hour = (at / HOUR + 2) % 24;
  if (hour < 7 || hour > 17.4) return 0.7;
  if (hour < 8.6) return (0.7 * (8.6 - hour)) / 1.6;
  return hour < 15.6 ? 0 : (0.7 * (hour - 15.6)) / 1.8;
};
