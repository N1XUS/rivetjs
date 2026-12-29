import type { Gesture } from "../gestures/index.tsx";
import type { CameraEvent } from "./track.ts";

/** What the tile says about a moment, or about the camera itself. */
export interface CameraWords {
  /** Written into the corner of the picture, such as "13:52". */
  tag: string;
  /** Read out by assistive technology when the slider moves. */
  text: string;
}

/** What somebody sees in the tile at this moment. */
export interface CameraView {
  /** The moment on show in milliseconds since 1970, `null` for live. */
  at: number | null;
  /** The event the picture stands at, if there is one. */
  event: CameraEvent | undefined;
  /** Whether a finger is on the picture or the track. */
  isHeld: boolean;
}

/** What the button to talk did. `short` means that it was let go before anything was sent. */
export type CameraTalk = "start" | "stop" | "short";

/** What an app passes to `attachCameraTile`. Live values are read again after `refresh`. */
export interface CameraTileOptions {
  /** The right end of the track, in milliseconds since 1970. */
  readonly now: number;
  /** How far the track goes back, in milliseconds. */
  readonly span: number;
  /** What happened. A finger and the keys stop there. */
  readonly events: readonly CameraEvent[];
  /** Heights of the marks at rest, in pixels, in the order of the marks. */
  readonly marks: readonly number[];
  /** The moment the app wants to show, `null` for live. Leave it out and the tile keeps it itself. */
  readonly at?: number | null;
  /** Whether the camera is covered: nothing of the picture is seen or read out. */
  readonly isCovered?: boolean;
  /** Whether the lid stands before the picture: it is covered, or was asked to be. */
  readonly isLidDown?: boolean;
  /** Whether there is nothing to look back at and nobody to talk to. */
  readonly isIdle?: boolean;
  /** Loudness of the voice, 0 to 1. Read while somebody talks. */
  level?: () => number;
  /** Finds the words for an earlier moment and what happened then. */
  words: (at: number, event: CameraEvent | undefined) => CameraWords;
  /** Finds the words while the picture is live, or while there is none. */
  rest: () => CameraWords;
  /** Reports the moment under the finger, on every frame that changes it; `null` when it is live again. */
  onSeek?: (at: number | null) => void;
  /** Reports the moment at which the needle came to rest. */
  onSeekEnd?: (at: number | null) => void;
  /** Reports that somebody starts or stops to talk, or let go too early. */
  onTalk?: (what: CameraTalk) => void;
  /** Reports every change of what is seen, also one the app made, on every frame that brings one. */
  onView?: (view: CameraView) => void;
}

/** Drives an attached tile from code. `press` and `cancel` come from its gestures. */
export interface CameraTileController extends Gesture {
  /** Takes the `input` event of the range input. */
  input(): void;
  /** Takes the keys pressed on the range input and on the button to talk. */
  key(event: KeyboardEvent): void;
  /** Goes back to the live picture and moves the focus to the slider. */
  goLive(): void;
  /** Goes to a moment, `null` for live, and reports it like a finger does. The focus stays where it is. */
  seek(at: number | null): void;
  /** Reads the options again after something in them changed. */
  refresh(): void;
}
