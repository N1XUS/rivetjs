import { cloneWithoutIds } from "../gestures/index.tsx";
import { pullMarks } from "./mark-pull.ts";
import type { SensorParts } from "./parts.ts";
import type { SensorFollower } from "./time.ts";
import type { SensorTileOptions } from "./types.ts";

/** What the tile itself does while a moment is shown. */
interface ReaderActions {
  /** Says a moment, or now for `null`. */
  say(share: number | null): void;
  /** Called once it is now again. */
  onRest(): void;
}

/** A share of its own size, for the place of an element. No layout is read while a finger moves. */
const percent = (share: number): string => `${(share * 100).toFixed(3)}%`;

/** Shows the moment that is read on one tile: the dot, the bright part of the line, the marks and the words. */
export function createReader(
  root: HTMLElement,
  parts: SensorParts,
  options: SensorTileOptions,
  actions: ReaderActions,
) {
  /** Width of the plot in pixels, read once per finger. */
  let width = 0;
  /** Somebody reads on this tile, not on another one of the group. */
  let isActive = false;

  /** Puts a bright copy of the line into the window. */
  const copyLine = (): void => {
    const line = parts.find("line");
    if (line) parts.copy?.replaceChildren(cloneWithoutIds(line));
  };

  const follower: SensorFollower = {
    pose(share) {
      const y = options.y ? options.y(share) : 1;
      const pose: [HTMLElement, Record<string, string>][] = [];
      const dot = parts.find("dot");
      if (dot) {
        const transform = `translate3d(${percent(share)}, ${percent(y ?? 0)}, 0)`;
        pose.push([dot, { transform, opacity: y === undefined ? "0" : "1" }]);
      }
      const { window } = parts;
      const copy = window?.firstElementChild as HTMLElement | null | undefined;
      // A window whose right edge is at the finger, and the drawing back in its place.
      if (window && copy) {
        pose.push([window, { transform: `translate3d(${percent(share - 1)}, 0, 0)` }]);
        pose.push([copy, { transform: `translate3d(${percent(1 - share)}, 0, 0)` }]);
      }
      return pose;
    },
    say(share, isReading, isHeld) {
      if (isReading && !root.hasAttribute("data-reading")) {
        // Before the first pull: marks are placed by it.
        width = parts.plot.clientWidth;
        copyLine();
      }
      root.toggleAttribute("data-reading", isReading);
      root.toggleAttribute("data-held", isHeld);
      actions.say(isReading ? share : null);
      const marks = parts.find("marks")?.children;
      if (marks && options.marks) pullMarks(marks, options.marks, { share, isHeld, width });
      if (!isReading) {
        parts.copy?.replaceChildren();
        actions.onRest();
      }
      if (isActive) options.onScrub?.(isReading ? share : null);
      if (!isReading) isActive = false;
    },
  };

  return {
    follower,
    copyLine,
    /** Whether somebody reads on this tile, by finger or by keys. */
    isActive: (): boolean => isActive,
    /** Takes the time over for this tile, before the first moment is read. */
    begin(plotWidth: number): void {
      width = plotWidth;
      isActive = true;
    },
    /** Pixels of the way of a finger as a share of the time. */
    shareOf: (pixels: number): number => pixels / (width || 1),
    /** Puts dot and line back to now, for new data at rest. */
    showNow(): void {
      for (const [element, styles] of follower.pose(1)) Object.assign(element.style, styles);
    },
  };
}
