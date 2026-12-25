// Scrubbing along a recording: pointer, touch and keyboard on one track. The styled layer renders the track with an
// `<input type="range">` inside (the slider assistive technology sees) and passes the events here.
//
// DOM contract, on the track: `--scrub-hover` (0–1, where the pointer is), `data-hovering`, `data-dragging`.
import { signal, untrack, type Signal } from "@rivetjs/reactivity";

/** Seconds one arrow key moves. Clips under 30 seconds move by 1. */
export const ARROW_SECONDS = 5;

const clamp = (x: number, max: number): number => Math.min(max, Math.max(0, x));
const isRtl = (element: Element): boolean => getComputedStyle(element).direction === "rtl";

/** The time under a point of the track. */
export function timeAtPoint(track: Element, clientX: number, duration: number): number {
  const box = track.getBoundingClientRect();
  if (!box.width) return 0;
  const share = clamp((clientX - box.left) / box.width, 1);
  return (isRtl(track) ? 1 - share : share) * duration;
}

/** Where a key moves to, or `undefined` when it does not move: arrows, Page Up / Page Down (10 %), Home, End. */
export function timeForKey(key: string, time: number, duration: number, rtl = false): number | undefined {
  const step = duration < 30 ? 1 : ARROW_SECONDS;
  switch (key) {
    case "ArrowRight":
      return clamp(time + (rtl ? -step : step), duration);
    case "ArrowLeft":
      return clamp(time + (rtl ? step : -step), duration);
    case "ArrowUp":
      return clamp(time + step, duration);
    case "ArrowDown":
      return clamp(time - step, duration);
    case "PageUp":
      return clamp(time + duration / 10, duration);
    case "PageDown":
      return clamp(time - duration / 10, duration);
    case "Home":
      return 0;
    case "End":
      return duration;
  }
  return undefined;
}

export interface ScrubberOptions {
  /** Current time in seconds. Read when a key is pressed. */
  position: () => number;
  /** Length in seconds; nothing moves while it is 0. */
  duration: () => number;
  isDisabled?: () => boolean;
  /** The pointer drags over the track. */
  onScrub: (time: number) => void;
  /** The time was chosen: pointer released, key pressed. */
  onCommit: (time: number) => void;
  /** The drag was taken over (the page scrolls): go back to where it was. */
  onCancel?: () => void;
  /** Space or K. */
  onTogglePlay?: () => void;
  /** M. */
  onToggleMute?: () => void;
}

export interface Scrubber {
  /** Whole second under the pointer, `undefined` when the pointer is elsewhere. */
  readonly hovered: Signal<number | undefined>;
  onPointerDown(event: PointerEvent): void;
  onPointerMove(event: PointerEvent): void;
  onPointerUp(event: PointerEvent): void;
  onPointerCancel(event: PointerEvent): void;
  onPointerLeave(event: PointerEvent): void;
  /** Keeps the focus on the slider while the mouse presses the track. */
  onMouseDown(event: MouseEvent): void;
  onKeyDown(event: KeyboardEvent): void;
  /** `input` of the range: assistive technology moved it. */
  onInput(event: Event): void;
}

export function createScrubber(options: ScrubberOptions): Scrubber {
  const hovered = signal<number | undefined>(undefined);
  let pointer: number | undefined;
  const isOff = () => untrack(() => options.isDisabled?.() === true || !(options.duration() > 0));
  const lengthOf = () => untrack(options.duration);

  const point = (track: HTMLElement, clientX: number): number => {
    const duration = lengthOf();
    const time = timeAtPoint(track, clientX, duration);
    track.style.setProperty("--scrub-hover", (time / duration).toFixed(4));
    track.setAttribute("data-hovering", "true");
    hovered.set(Math.floor(time));
    return time;
  };
  const leave = (track: HTMLElement) => {
    track.removeAttribute("data-hovering");
    hovered.set(undefined);
  };
  const release = (track: HTMLElement) => {
    pointer = undefined;
    track.removeAttribute("data-dragging");
  };

  return {
    hovered,
    onPointerDown(event) {
      if (event.button !== 0 || pointer !== undefined || isOff()) return;
      const track = event.currentTarget as HTMLElement;
      pointer = event.pointerId;
      try {
        track.setPointerCapture(pointer);
      } catch {
        // The press already ended (it was replayed on a page that was still starting).
      }
      track.setAttribute("data-dragging", "true");
      track.querySelector("input")?.focus({ preventScroll: true });
      options.onScrub(point(track, event.clientX));
    },
    onPointerMove(event) {
      if (isOff()) return;
      const track = event.currentTarget as HTMLElement;
      if (pointer === event.pointerId) options.onScrub(point(track, event.clientX));
      else if (pointer === undefined && event.pointerType !== "touch") point(track, event.clientX);
    },
    onPointerUp(event) {
      if (pointer !== event.pointerId) return;
      const track = event.currentTarget as HTMLElement;
      const time = point(track, event.clientX);
      release(track);
      if (event.pointerType !== "mouse") leave(track);
      options.onCommit(time);
    },
    onPointerCancel(event) {
      if (pointer !== event.pointerId) return;
      const track = event.currentTarget as HTMLElement;
      release(track);
      leave(track);
      options.onCancel?.();
    },
    onPointerLeave(event) {
      if (pointer === undefined) leave(event.currentTarget as HTMLElement);
    },
    onMouseDown(event) {
      if (event.button === 0) event.preventDefault();
    },
    onKeyDown(event) {
      if (event.altKey || event.ctrlKey || event.metaKey || untrack(() => options.isDisabled?.() === true)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === " " || key === "k") {
        if (!options.onTogglePlay) return;
        event.preventDefault();
        if (!event.repeat) options.onTogglePlay();
        return;
      }
      if (key === "m") {
        if (!options.onToggleMute) return;
        event.preventDefault();
        if (!event.repeat) options.onToggleMute();
        return;
      }
      if (isOff()) return;
      const time = timeForKey(key, untrack(options.position), lengthOf(), isRtl(event.currentTarget as Element));
      if (time === undefined) return;
      event.preventDefault();
      options.onCommit(time);
    },
    onInput(event) {
      const time = Number((event.currentTarget as HTMLInputElement).value);
      if (!isOff() && Number.isFinite(time)) options.onCommit(time);
    },
  };
}
