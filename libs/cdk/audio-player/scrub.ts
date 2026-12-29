import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { controlIn } from "../gestures/touch.ts";
import { pageKey } from "../keys/big-step.ts";
import { isRtl, timeAtPoint, timeForKey } from "./scrub-time.ts";

/** What `createScrubber` needs to know, and whom it tells. */
export interface ScrubberOptions {
  /** Current time in seconds. Read when a key is pressed. */
  position: () => number;
  /** Length in seconds; nothing moves while it is 0. */
  duration: () => number;
  /** Whether nothing can be moved right now. @default false */
  isDisabled?: () => boolean;
  /** The pointer drags over the track. */
  onScrub: (time: number) => void;
  /** The time was chosen: pointer released, key pressed. */
  onCommit: (time: number) => void;
  /** The drag was taken over (the page scrolls): go back to where it was. */
  onCancel?: () => void;
  /** Space or K was pressed: play or pause. */
  onTogglePlay?: () => void;
  /** M was pressed: sound off or on. */
  onToggleMute?: () => void;
}

/** Listeners of the track, called from the handlers of an app. */
type PointerScrub = Pick<
  Scrubber,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onPointerLeave" | "onMouseDown"
>;

/** Pointer, touch and keyboard on one track. Call each function from the listener with its name. */
export interface Scrubber {
  /** Whole second under the pointer, `undefined` when the pointer is elsewhere. */
  readonly hovered: Signal<number | undefined>;
  /** Starts a drag, and gives the focus to the slider. */
  onPointerDown(event: PointerEvent): void;
  /** Drags, or shows the time under the pointer. */
  onPointerMove(event: PointerEvent): void;
  /** Ends the drag and chooses the time. */
  onPointerUp(event: PointerEvent): void;
  /** Ends the drag without choosing a time. */
  onPointerCancel(event: PointerEvent): void;
  /** Hides the time under the pointer. */
  onPointerLeave(event: PointerEvent): void;
  /** Keeps the focus on the slider while the mouse presses the track. */
  onMouseDown(event: MouseEvent): void;
  /** Moves the time, plays, or turns the sound off. */
  onKeyDown(event: KeyboardEvent): void;
  /** `input` of the range: assistive technology moved it. */
  onInput(event: Event): void;
}

/** Scrubbing along a recording: pointer, touch and keyboard on one track. */
export function createScrubber(options: ScrubberOptions): Scrubber {
  const hovered = signal<number | undefined>(undefined);
  /** Tells whether nothing can be moved: disabled, or the length is not known. */
  const isOff = (): boolean => untrack(() => options.isDisabled?.() === true || !(options.duration() > 0));

  /** Moves the time with the arrows, the page keys, Home and End. Shift makes an arrow a page key. */
  const moveWithKey = (event: KeyboardEvent): void => {
    if (isOff()) return;
    const track = event.currentTarget as Element;
    const rtl = isRtl(track);
    const wanted = pageKey(event, rtl ? -1 : 1);
    const time = timeForKey(wanted, untrack(options.position), untrack(options.duration), rtl);
    if (time === undefined) return;
    event.preventDefault();
    options.onCommit(time);
  };

  const scrubber: Scrubber = {
    hovered,
    ...createPointerScrub(options, hovered, isOff),
    onKeyDown(event) {
      const isShortcut = event.altKey || event.ctrlKey || event.metaKey;
      if (isShortcut || untrack(() => options.isDisabled?.() === true)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === " " || key === "k") runOnce(event, options.onTogglePlay);
      else if (key === "m") runOnce(event, options.onToggleMute);
      else moveWithKey(event);
    },
    onInput(event) {
      const time = Number((event.currentTarget as HTMLInputElement).value);
      if (!isOff() && Number.isFinite(time)) options.onCommit(time);
    },
  };
  return scrubber;
}

/** Runs what a key is for, once also while it is held. The key stays free when nobody uses it. */
function runOnce(event: KeyboardEvent, run: (() => void) | undefined): void {
  if (!run) return;
  event.preventDefault();
  if (!event.repeat) run();
}

/** Follows one pointer over the track. The first that presses it drags, others are not heard. */
function createPointerScrub(
  options: ScrubberOptions,
  hovered: Signal<number | undefined>,
  isOff: () => boolean,
): PointerScrub {
  let draggedBy: number | undefined;

  /** Shows the pointer at its place on the track, and returns the time there. */
  const pointAt = (track: HTMLElement, clientX: number): number => {
    const duration = untrack(options.duration);
    const time = timeAtPoint(track, clientX, duration);
    track.style.setProperty("--scrub-hover", (time / duration).toFixed(4));
    track.setAttribute("data-hovering", "true");
    hovered.set(Math.floor(time));
    return time;
  };
  /** Hides the time under the pointer. */
  const leave = (track: HTMLElement): void => {
    track.removeAttribute("data-hovering");
    hovered.set(undefined);
  };
  /** Ends the drag, wherever the pointer is. */
  const release = (track: HTMLElement): void => {
    draggedBy = undefined;
    track.removeAttribute("data-dragging");
  };

  const listeners: PointerScrub = {
    onPointerDown(event) {
      if (event.button !== 0 || draggedBy !== undefined || isOff() || isForControl(event)) return;
      const track = event.currentTarget as HTMLElement;
      draggedBy = event.pointerId;
      capturePointer(track, draggedBy);
      track.setAttribute("data-dragging", "true");
      focusSlider(track);
      options.onScrub(pointAt(track, event.clientX));
    },
    onPointerMove(event) {
      if (isOff()) return;
      const track = event.currentTarget as HTMLElement;
      if (draggedBy === event.pointerId) options.onScrub(pointAt(track, event.clientX));
      else if (draggedBy === undefined && event.pointerType !== "touch") pointAt(track, event.clientX);
    },
    onPointerUp(event) {
      if (draggedBy !== event.pointerId) return;
      const track = event.currentTarget as HTMLElement;
      const time = pointAt(track, event.clientX);
      release(track);
      if (event.pointerType !== "mouse") leave(track);
      options.onCommit(time);
    },
    onPointerCancel(event) {
      if (draggedBy !== event.pointerId) return;
      const track = event.currentTarget as HTMLElement;
      release(track);
      leave(track);
      options.onCancel?.();
    },
    onPointerLeave(event) {
      if (draggedBy === undefined) leave(event.currentTarget as HTMLElement);
    },
    onMouseDown(event) {
      if (event.button === 0 && !isForControl(event)) event.preventDefault();
    },
  };
  return listeners;
}

/** Finds the slider of the track, which assistive technology sees. */
const sliderOf = (track: Element): HTMLInputElement | null => track.querySelector("input[type=range]");

/** Tells whether a press is for a marker of the app on the track, and not for the track. */
const isForControl = (event: Event): boolean => {
  const track = event.currentTarget as HTMLElement;
  const control = controlIn(event.target, track);
  return control !== null && control !== sliderOf(track);
};

/** Keeps the pointer on the track while it drags beside it. */
function capturePointer(track: HTMLElement, pointerId: number): void {
  try {
    track.setPointerCapture(pointerId);
  } catch {
    // The press already ended (it was replayed on a page that was still starting).
  }
}

/** Focuses the slider for the arrow keys. Without a ring: Safari draws one on what a script focuses after a touch. */
const focusSlider = (track: HTMLElement): void =>
  sliderOf(track)?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
