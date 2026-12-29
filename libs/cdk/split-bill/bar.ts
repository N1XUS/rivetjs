import { springValue } from "../gestures/index.tsx";
import { pickShares } from "./ledger.ts";
import type { BillParts, Part } from "./parts.ts";
import { splitBillPose } from "./pose.ts";
import type { SplitBillSizes } from "./pose.ts";

/** Width of a bar that has none yet, in pixels. */
const GUESS = 320;
/** Width of a picture that is not on the page, in pixels. */
const PHOTO = 44;
const SETTLE = { stiffness: 260, damping: 24 };

/** How the bar goes to its new places. */
interface Spring {
  /** How hard it is pulled there. */
  stiffness: number;
  /** How soon it stops swinging. */
  damping: number;
}

/** The styles of one part, by the name of the property. */
type Styles = Record<string, string | number>;

/** Moves the parts, pictures and lines of the bar from one set of shares to another. */
export function createBar(first: readonly number[]) {
  let parts: BillParts | undefined;
  /** 0 while the bar is not on the screen: in a closed receipt, in a hidden tab. */
  let width = 0;
  let sizes: SplitBillSizes = { photo: PHOTO };
  /** The bar goes from these shares to the shown ones. */
  let from = first;
  let shown = first;

  /** Gives the shares at one moment of the way, 0 to 1. */
  const between = (part: number): number[] => from.map((share, i) => share + (shown[i]! - share) * part);

  const move = springValue(1, {
    precision: 0.002,
    pose(part) {
      const styles: [HTMLElement, Styles][] = [];
      if (!parts) return styles;
      const pose = splitBillPose(between(part), width || GUESS, sizes);
      addStyles(styles, parts.frames, pose.parts);
      addStyles(styles, parts.colors, pose.fills);
      addStyles(styles, parts.photos, pose.photos);
      addStyles(styles, parts.handles, pose.handles);
      return styles;
    },
  });

  // Another width than the server thought of: only the pictures can differ.
  const observer = new ResizeObserver(([entry]) => {
    const next = entry!.contentRect.width;
    if (!parts || !next || next === width) return;
    width = next;
    sizes = readSizes(parts);
    if (!move.isMoving) move.set(1);
  });

  const bar = {
    /** The width in pixels, 0 while the bar is not on the screen. */
    get width(): number {
      return width;
    },

    /** Whether the bar is on its way right now. */
    get isMoving(): boolean {
      return move.isMoving;
    },

    /** Takes over other elements, and measures them. */
    use(next: BillParts): void {
      if (next.bar !== parts?.bar) {
        observer.disconnect();
        width = next.bar?.clientWidth ?? 0;
        if (next.bar) observer.observe(next.bar);
      }
      parts = next;
      sizes = readSizes(next);
    },

    /** Stops the bar as it is on the screen, also in the middle of a move. */
    hold(): void {
      from = between(move.get());
      move.stop();
    },

    /** Lets the bar go to other shares, from wherever it is. */
    moveTo(shares: readonly number[], spring: Spring = SETTLE): void {
      bar.hold();
      shown = shares;
      move.set(0);
      move.to(1, { velocity: 0, ...spring });
    },

    /** Shows other shares at once. */
    place(shares: readonly number[]): void {
      from = shown = shares;
      move.set(1);
    },

    /** Goes on with other people: who stays is where they were on their way. `places` are their old places. */
    rearrange(places: readonly number[], shares: readonly number[]): void {
      bar.hold();
      from = pickShares(from, places);
      shown = shares;
    },

    /** Stops the motion and the look at the width. */
    destroy(): void {
      observer.disconnect();
      move.stop();
    },
  };
  return bar;
}

/** The bar with its parts, as `createBar` makes it. */
export type Bar = ReturnType<typeof createBar>;

/** Adds the styles of one kind of parts to those of a frame. */
function addStyles(styles: [HTMLElement, Styles][], elements: readonly Part[], own: readonly Styles[]): void {
  elements.forEach((element, i) => element && styles.push([element, own[i]!]));
}

/** Reads the round corners and the pictures as the style sheet has them now. */
function readSizes({ frames, photos }: BillParts): SplitBillSizes {
  const [frame, photo] = [frames.find(Boolean), photos.find(Boolean)];
  return {
    radius: frame ? parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0.01 : undefined,
    photo: photo?.offsetWidth || PHOTO,
  };
}
