import { CLOSING, OPENING, SEEN, closedCut, joined, type Light } from "../panel-motion/cut.ts";
import type { Box } from "../panel-motion/types.ts";
import { FRAME, createFilmValue, moveAlong, trackOf, type Track } from "./track.ts";

/** What comes out of a row: a ground, and the pages that lie over it. */
export interface Opened {
  /** The ground with the name on it. */
  ground: HTMLElement;
  /** The name of the row, left out where it can be read already. */
  label?: HTMLElement | undefined;
  /** The pages; they lie over the ground as an element of their own. */
  branch: HTMLElement;
  /** Where the ground stands when all of it is out, in pixels of the styles. */
  place: Box;
  /** Where the row is, in the same pixels. */
  row: Box;
  /** The side of the row it comes out at. */
  side: "bottom" | "left" | "right";
  /** Whether the text runs from right to left. */
  isRtl: boolean;
  /** Called when all of it is out and the page holds it by itself. */
  onOut: () => void;
}

/** The way of one flyout out of its row and back into it. */
export interface FlyoutWay {
  /** Plays the way out (1) or back (0), from where it is now. The animation ends when all of it is there or gone. */
  go(to: 0 | 1): Animation;
  /** Tells whether it is on its way at the moment. */
  isRunning(): boolean;
  /** Stops it and gives back what the way needed. */
  stop(): void;
}

/** Styles an element has only while it is on its way. */
type Loan = readonly [
  element: HTMLElement,
  name: "boxSizing" | "height" | "overflow" | "width",
  value: string,
];

/** Shares of the way below this are not seen. */
const PRECISION = 0.005;

/** Writes a move of an element in pixels. */
const move = (x: number, y: number): string => `${x.toFixed(2)}px ${y.toFixed(2)}px`;

/**
 * Creates the way every panel of ours goes: it begins at the edge of its row, as wide as the row, and runs out to its size (`panel-motion`).
 * The pages stay children of their row, so no boxes can be put around both. The ground is empty and simply changes its size; the pages are
 * pushed in from the corner that opens last and cut there, and what is in them is pushed back, so no word moves with the cut. It begins
 * shut, or `isOut` when it stands there already.
 */
export function createFlyoutWay(opened: Opened, isOut = false): FlyoutWay {
  const { ground, label, branch, place, row, side, isRtl, onOut } = opened;
  const cut = closedCut(place, row, side);
  /** The words sit at the moving start edge. */
  const start = isRtl ? -cut.right : cut.left;
  const corner = {
    x: cut.left > cut.right ? cut.left : -cut.right,
    y: cut.top > cut.bottom ? cut.top : -cut.bottom,
  };
  const at = createFilmValue(isOut ? 1 : 0, { precision: PRECISION });
  const loans: Loan[] = [
    [ground, "overflow", "clip"],
    [branch, "overflow", "clip"],
    // Pages that get more meanwhile wait for the end of the way.
    [branch, "boxSizing", "border-box"],
    [branch, "height", `${branch.offsetHeight}px`],
  ];
  if (label) loans.push([label, "width", `${place.width}px`]);
  let light: Light = SEEN[1];
  let track: Track | undefined;
  let motions: Animation[] = [];

  /** Tells whether it is on its way at the moment. */
  const isRunning = (): boolean => !!track && motions[0]?.playState !== "finished";

  /** Notes where it is, and how fast. */
  function catchUp(): void {
    if (track) moveAlong(at, track, Number(motions[0]?.currentTime ?? 0));
  }

  /** Takes the animations and the styles of the way off. */
  function stop(): void {
    for (const motion of motions) motion.cancel();
    motions = [];
    track = undefined;
    for (const [element, name] of loans) element.style[name] = "";
    branch.style.pointerEvents = "";
  }

  /** Plays one element through all pictures of the way; `frame` gets the share that is out. */
  function play(element: HTMLElement, frame: (share: number) => Keyframe): Animation {
    const { places } = track!;
    const timing = { duration: (places.length - 1) * FRAME, fill: "forwards" } as const;
    const motion = element.animate(places.map(frame), timing);
    motions.push(motion);
    return motion;
  }

  /** Lights the way so that it begins with what is seen now. */
  function lightFor(to: 0 | 1): Light {
    const { place: share } = at;
    const next = SEEN[to];
    if (share <= 0 || share >= 1) return next;
    return {
      panel: joined(next.panel, share, light.panel(share), to),
      words: joined(next.words, share, light.words(share), to),
    };
  }

  /** Moves the ground; its size is the part that is seen. */
  const groundAt = (share: number): Keyframe => {
    const rest = 1 - share;
    return {
      translate: move((cut.x + cut.left) * rest, (cut.y + cut.top) * rest),
      width: `${place.width - (cut.left + cut.right) * rest}px`,
      height: `${place.height - (cut.top + cut.bottom) * rest}px`,
      opacity: light.panel(share),
    };
  };

  /** Pushes the pages in from their corner. */
  const branchAt = (share: number): Keyframe => ({
    translate: move((cut.x + corner.x) * (1 - share), (cut.y + corner.y) * (1 - share)),
    opacity: light.words(share),
  });

  /** Pushes what is in the pages back by the same way. */
  const pagesAt = (share: number): Keyframe => ({
    translate: move((start - corner.x) * (1 - share), -corner.y * (1 - share)),
  });

  return {
    isRunning,
    stop,
    /** Plays the way out or back, from the place and with the speed it has. */
    go(to) {
      catchUp();
      const next = lightFor(to);
      stop();
      light = next;
      Object.assign(at, to ? OPENING : CLOSING, { goal: to });
      track = trackOf(at);
      for (const [element, name, value] of loans) element.style[name] = value;
      if (!to) branch.style.pointerEvents = "none";
      const main = play(ground, groundAt);
      play(branch, branchAt);
      for (const pages of branch.children) play(pages as HTMLElement, pagesAt);
      if (label)
        play(label, (share) => ({ translate: move(start * (1 - share), 0), opacity: light.words(share) }));
      if (to)
        main.onfinish = () => {
          stop();
          onOut();
        };
      return main;
    },
  };
}
