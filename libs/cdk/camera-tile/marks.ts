import type { CameraParts } from "./parts.ts";
import type { Timeline } from "./timeline.ts";
import type { CameraTileOptions } from "./types.ts";

/** Marks this near to the needle grow, in pixels. */
const REACH = 22;
/** The mark at the needle grows by this much, in pixels. */
const GROW = 5;

/** Lets the marks around the needle stand up. `pull` runs on every frame of a move. */
export function createMarks(parts: CameraParts, options: CameraTileOptions, timeline: Timeline) {
  let marks: HTMLElement[] = [];

  /** Lists the marks, again only when the app has drawn other ones. */
  const listMarks = (): HTMLElement[] => {
    const all = parts.marks?.children;
    if (!all) return [];
    const isSame = marks.length === all.length && marks[0] === all[0] && marks.at(-1) === all[all.length - 1];
    if (!isSame) marks = [...all] as HTMLElement[];
    return marks;
  };

  return {
    /** Draws the marks for a needle at `share`; without a needle all of them are as at rest. */
    pull(share: number, hasNeedle: boolean, isAway: boolean): void {
      const all = listMarks();
      // None and some are laid out differently: all marks have a scale while there is a needle between them.
      const rest = isAway ? "1" : "";
      for (let i = 0; i < all.length; i++) {
        const distance = Math.abs(((i + 0.5) / all.length - share) * timeline.width);
        const near = hasNeedle ? Math.max(0, 1 - distance / REACH) : 0;
        const scale = near ? `1 ${(1 + (near * GROW) / (options.marks[i] ?? 4)).toFixed(3)}` : rest;
        const { style } = all[i]!;
        if (style.scale !== scale) style.scale = scale;
      }
    },
  };
}
