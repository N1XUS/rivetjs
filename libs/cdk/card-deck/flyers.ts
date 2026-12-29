import { clamp, springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import type { CardDeckOptions } from "./types.ts";

/** The parts of a card that are drawn by its springs. */
interface CardParts {
  /** What moves; the element around it keeps the place in the pile. */
  face: HTMLElement;
  /** What shows on the way to a side, with that side: `1` right, `-1` left. */
  marks: readonly (readonly [HTMLElement, 1 | -1])[];
}

/** A card with the springs that move it. */
export interface Flyer extends CardParts {
  /** Its way to the side, in pixels. It turns and fades with it. */
  x: SpringValue;
  /** Its way up or down, in pixels. */
  y: SpringValue;
  /** `1` held in the upper half, `-1` in the lower one: it turns the other way. */
  grip: 1 | -1;
}

/** How a spring pulls and brakes. */
interface Spring {
  /** Pull towards the new place. */
  stiffness: number;
  /** Brake of the spring; less of it swings. */
  damping: number;
}

/** A throw counts from here on: this far, with a share of the speed added, in pixels. */
export const COMMIT = 120;
/** The marks are fully shown here, in pixels from the place of the card. */
export const MARK = 90;
/** Degrees per pixel. */
const TURN = 0.06;
/** The least a thrown card goes, in pixels. */
const FARTHEST = 460;
/** Over this last share of its way a card fades. */
const FADE = 0.35;

/** The cards of one pile with their springs, see `createFlyers`. */
export type Flyers = ReturnType<typeof createFlyers>;

/** Gives every card its springs when it moves for the first time, and keeps them as long as its element. */
export function createFlyers(deck: HTMLElement, options: CardDeckOptions) {
  const known = new WeakMap<HTMLElement, Flyer>();
  /** How far a thrown card goes until it is out of sight. */
  let far = FARTHEST;

  /** Makes the springs of a card. Both write to the face it has at that moment. */
  const create = (card: HTMLElement, parts: CardParts): Flyer => {
    const flyer: Flyer = {
      ...parts,
      grip: 1,
      x: springValue(0, {
        pose: (x) => [
          [
            flyer.face,
            {
              transform: `translate3d(${x.toFixed(2)}px, 0, 0) rotate(${(x * TURN * flyer.grip).toFixed(3)}deg)`,
              opacity: clamp((far - Math.abs(x)) / (far * FADE), 0, 1),
            },
          ],
          ...flyer.marks.map(([mark, side]) => [mark, { opacity: clamp((x * side) / MARK, 0, 1) }] as const),
        ],
        follow: createReport(card, options.onProgress),
      }),
      y: springValue(0, { pose: (y) => [[flyer.face, { translate: `0 ${y.toFixed(2)}px` }]] }),
    };
    return flyer;
  };

  return {
    /** Gives the springs of a card. Ask before every movement: the app may have rendered what stands in the card again. */
    of(card: HTMLElement): Flyer | undefined {
      const parts = partsOf(card);
      if (!parts) return undefined;
      const flyer = known.get(card);
      if (flyer) return Object.assign(flyer, parts);
      const made = create(card, parts);
      known.set(card, made);
      return made;
    },
    /** Tells whether a card has moved before. */
    has: (card: HTMLElement): boolean => known.has(card),

    /** Measures how far a card has to go to be out of sight, at least as far as the pile is wide. */
    measure(): number {
      far = Math.max(FARTHEST, deck.clientWidth);
      return far;
    },

    /** Puts a card back into its place at once. */
    reset(card: HTMLElement): void {
      const flyer = known.get(card);
      flyer?.x.set(0);
      flyer?.y.set(0);
      flyer?.face.removeAttribute("data-swiping");
    },
  };
}

/** Finds what moves in a card: its face, or its first child. */
export function partsOf(card: HTMLElement): CardParts | undefined {
  const face =
    card.querySelector<HTMLElement>("[data-deck-face]") ?? (card.firstElementChild as HTMLElement | null);
  if (!face) return undefined;
  const marks = [...face.querySelectorAll<HTMLElement>("[data-deck-mark]")];
  return { face, marks: marks.map((mark) => [mark, mark.dataset.deckMark === "right" ? 1 : -1]) };
}

/** Brings a card back into its place, from where it is. */
export function settle({ face, x, y }: Flyer, spring: Spring, vx?: number, vy?: number): void {
  face.setAttribute("data-swiping", "");
  x.to(0, { velocity: vx, ...spring, onRest: () => face.removeAttribute("data-swiping") });
  y.to(0, { velocity: vy, ...spring });
}

/** Makes the callback for every frame, only for an app that wants one: it costs script while a card flies. */
function createReport(
  card: HTMLElement,
  onProgress: CardDeckOptions["onProgress"],
): ((x: number) => void) | undefined {
  if (!onProgress) return undefined;
  const key = card.dataset.key ?? "";
  let told = 0;
  return (x) => {
    const progress = clamp(x / COMMIT, -1, 1);
    if (progress === told) return;
    told = progress;
    card.style.setProperty("--card-deck-progress", progress.toFixed(3));
    onProgress(progress, key);
  };
}
