import type { Gesture } from "../gestures/index.tsx";

/** Which picture is on show, and whose it is. */
export interface StoryPlace {
  /** Which person, counted from 0. */
  story: number;
  /** Which of their pictures, counted from 0. */
  item: number;
}

/** What an app passes to `attachStoryViewer` to draw the pages and hear about changes. */
export interface StoryViewerOptions {
  /** How many people have a story. */
  storyCount: number;
  /** Tells how many pictures one person has. */
  itemCount: (story: number) => number;
  /** How long a picture stays, in ms. A video without a number stays as long as it is. @default 4200 */
  durationOf?: (place: StoryPlace) => number | undefined;
  /** Finds what a person pressed, to open from it and to go back into it. */
  faceOf: (story: number) => HTMLElement | null | undefined;
  /** Called for another picture. Render it before the next frame. */
  onMove: (place: StoryPlace) => void;
  /** Called when the page of this person is needed too, or no second page (`undefined`). */
  onNeighbour: (story: number | undefined) => void;
  /** Called when a person was left: by going on, or by closing. */
  onSeen?: (story: number) => void;
  /** Called when the clock is stopped or started with the button or the space key. */
  onPausedChange?: (isPaused: boolean) => void;
  /** Called when the viewer begins to close. */
  onClose?: () => void;
  /** Called when the viewer has closed; take it off the page. */
  onClosed?: () => void;
}

/** Drives an attached viewer from code, and lets go of it. */
export interface StoryViewerController extends Gesture {
  /** The person and picture on show at this moment. */
  readonly place: StoryPlace;
  /** Whether it is open; `false` as soon as it begins to close. */
  readonly isOpen: boolean;
  /** Whether a person stopped the clock, not a finger or a slow picture. */
  readonly isPaused: boolean;
  /** Opens out of the face. While another person is in sight, that one gives way to this one. */
  open(story: number): void;
  /** Closes the viewer into the face of the person in sight. */
  close(): void;
  /** Goes to the next picture or the one before; past the ends to the next person. */
  step(by: 1 | -1): void;
  /** Stops the clock or lets it run again, as the button does. */
  setPaused(isPaused: boolean): void;
}
