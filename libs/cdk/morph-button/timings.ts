import type { Part } from "./rest.ts";
import type { MorphButtonStatus } from "./types.ts";

/** A change from one status to the next, with what its timing depends on. */
export interface Change {
  /** The status that is left. */
  from: MorphButtonStatus;
  /** The status it goes to. */
  next: MorphButtonStatus;
  /** Whether the button closes over a bar; otherwise its word changes. */
  isBar: boolean;
  /** When the line of the loader leaves its circle, in ms. */
  lands: number;
}

/** How one number goes to its new place. */
export interface Spring {
  /** Pull towards the new place. */
  stiffness: number;
  /** Brake of the spring; less of it swings. */
  damping: number;
  /** When it begins, in ms after the change. */
  at?: number;
  /** Speed it gets when it begins, in units per second. */
  kick?: number;
}

/** What can fade or change its color by itself. */
export type FadeProperty = "opacity" | "translate" | "scale" | "color" | "backgroundColor" | "boxShadow";

/** When a style begins to change and how long it takes. */
export interface Fade {
  /** Milliseconds before the style begins to change. */
  wait: number;
  /** Milliseconds from the first to the last value. */
  duration: number;
  /** The curve in between, ours when left out. */
  easing?: string;
}

/** The fades of one part, by the style they change. */
export type Fades = Partial<Record<FadeProperty, Fade>>;

/** The parts that change beside the springs. */
export type FadingPart = "shape" | "icon" | "retry" | "done" | "label" | "amount" | "error";

/** When the old word goes and the new one comes, in ms. */
export interface WordTiming {
  /** The old word starts to leave. */
  leave: number;
  /** The new word starts to arrive. */
  come: number;
}

const BOX: Part[] = ["x", "y", "w", "h", "r", "zoom"];
const PICTURE: Part[] = ["photoX", "photoY", "photo", "photoR"];
const BADGE: Part[] = ["discX", "discY", "disc"];

/** The parts of a leaving card are seen this long before the rest moves. */
const AFTER_CARD = 50;
/** A shorter word: the shape follows when the old one has gone. */
const AFTER_WORD = 90;
/** The check in the disc begins to be drawn. */
export const TICK_AT = 450;

/** Gives several parts the same spring. */
const all = (parts: Part[], spring: Spring): Partial<Record<Part, Spring>> =>
  Object.fromEntries(parts.map((part) => [part, spring]));

/** The springs of a change. `isShorter`: the shape gets clearly narrower. */
export function springsOf(change: Change, isShorter: boolean): Partial<Record<Part, Spring>> {
  const slack = !change.isBar && isShorter ? AFTER_WORD : 0;
  return {
    nudge: { stiffness: 900, damping: 30 },
    tick: { stiffness: 120, damping: 20 },
    bar: { stiffness: 420, damping: 40 },
    ...all(BADGE, { stiffness: 420, damping: 40 }),
    ...ownSpringsOf(change, slack),
  };
}

/** The springs that belong to one status only. */
function ownSpringsOf({ next, from, isBar, lands }: Change, slack: number): Partial<Record<Part, Spring>> {
  if (next === "pending") {
    return {
      ...all(BOX, { stiffness: 380, damping: 32, at: slack }),
      ...all(PICTURE, { stiffness: 340, damping: 28 }),
      bar: { stiffness: 300, damping: 32, at: 140 },
    };
  }
  if (next === "failed") {
    const at = isBar ? 40 : slack;
    return {
      ...all(BOX, { stiffness: 380, damping: 32, at }),
      ...all(PICTURE, { stiffness: 420, damping: 40, at }),
      bar: { stiffness: 420, damping: 40, at },
      nudge: { stiffness: 900, damping: 15, at: 60, kick: -260 },
    };
  }
  if (next === "done") {
    if (!isBar) return all(BOX, { stiffness: 380, damping: 32, at: lands + slack });
    // The bar gets to its end, then it goes, the shape closes, the disc covers it, the tick is drawn.
    return {
      bar: { stiffness: 500, damping: 44, at: 180 },
      ...all([...BOX, "discX", "discY"], { stiffness: 420, damping: 36, at: 270 }),
      ...all(PICTURE, { stiffness: 340, damping: 28 }),
      disc: { stiffness: 260, damping: 26, at: 330 },
      tick: { stiffness: 120, damping: 20, at: TICK_AT },
    };
  }
  if (next === "card") {
    return {
      ...all([...BOX, ...PICTURE], { stiffness: 340, damping: 30 }),
      ...all(BADGE, { stiffness: 300, damping: 28 }),
    };
  }
  const at = from === "card" ? AFTER_CARD : slack;
  return {
    ...all(BOX, { stiffness: 340, damping: 31, at }),
    ...all(PICTURE, { stiffness: 380, damping: 36, at }),
    ...all([...BADGE, "bar"], { stiffness: 420, damping: 40, at }),
  };
}

/** The fades of a change. `isCovered`: nobody sees the color jump under the disc. */
export function fadesOf(change: Change, isCovered: boolean): Record<FadingPart, Fades> {
  const { next, from } = change;
  const colors = colorsAt(change);
  const label = next === "idle" ? 130 + (from === "card" ? AFTER_CARD : 0) : 0;
  const amount = amountAt(next);
  return {
    shape: {
      backgroundColor: { wait: colors, duration: isCovered ? 0 : 200, easing: "linear" },
      // Quick, in the middle of the other: half way between white and black words cannot be read.
      color: { wait: colors + (isCovered ? 0 : 60), duration: 80, easing: "linear" },
      boxShadow: { wait: colors, duration: 260, easing: "linear" },
    },
    icon: popAt(label),
    retry: popAt(next === "failed" ? 160 : 0),
    done: popAt(next === "done" ? 60 : 0),
    label: { opacity: { wait: label, duration: next === "idle" ? 120 : 110 } },
    amount: { opacity: { wait: amount, duration: 120 }, translate: { wait: amount, duration: 200 } },
    error:
      next === "failed"
        ? { opacity: { wait: 140, duration: 180 }, translate: { wait: 140, duration: 320 } }
        : { opacity: { wait: 0, duration: 120 }, translate: { wait: 0, duration: 140 } },
  };
}

/** Fades an icon and lets it grow a little longer. */
const popAt = (wait: number): Fades => ({
  opacity: { wait, duration: 120 },
  scale: { wait, duration: 200 },
});

/** When the shape changes its colors, in ms. */
function colorsAt({ next, from, isBar, lands }: Change): number {
  if (next === "failed" && isBar) return 40;
  if (next === "idle" && from === "card") return AFTER_CARD;
  return next === "done" && !isBar ? lands : 0;
}

/** When the amount comes or goes, in ms. */
function amountAt(next: MorphButtonStatus): number {
  if (next === "pending") return 200;
  return next === "done" ? 180 : 0;
}

/** When words change. With a photo between them two words may be further apart than without. */
export function wordTimingOf({ next, from, isBar }: Change, hasPhoto: boolean): WordTiming {
  if (!isBar) {
    if (next === "done") return { leave: 0, come: 30 };
    return { leave: 0, come: next === "pending" ? 60 : 40 };
  }
  const gap = hasPhoto ? 100 : 60;
  if (next === "done") return { leave: 180, come: gap + (from === "card" ? AFTER_CARD : 0) };
  if (next === "failed") return { leave: 40, come: gap + 30 };
  if (next === "pending") return { leave: 0, come: gap };
  return { leave: 0, come: gap + (from === "card" ? AFTER_CARD : 0) };
}
